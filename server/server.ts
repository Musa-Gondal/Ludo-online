import crypto from "crypto";
import { Server, Socket } from "socket.io";
import http from "http";
import mongoose from "mongoose";
import { app } from "./app.ts";
import { config } from "dotenv";
import { User } from "./models/User.ts";
import { Game } from "./models/Game.ts";
import { getTokenFromCookie } from "./utils/cookies.ts";
import { rollDice } from "./utils/dice.ts";
import {
  addLobbyPlayer,
  createRoomFromLobby,
  findRoomByUserId,
  getLobbyHostId,
  getLobbyPlayers,
  getRoom,
  removeLobbyPlayer,
} from "./utils/roomStore.ts";
import {
  applyMove,
  assignFinishRank,
  coinsForRank,
  createLogEntry,
  getLegalMoves,
  isPlayerFinished,
} from "./utils/gameLogic.ts";
import type { PlayerState, RoomState } from "./utils/types.ts";

config({
  path: "./config.env",
});

const PORT = Number(process.env.PORT ?? 8000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
const TURN_TIMEOUT_MS = 1000;
const NO_MOVE_PAUSE_MS = 1200;

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const scheduleTurnTimer = (room: RoomState): void => {
  if (room.timer) {
    clearTimeout(room.timer);
  }
  room.turnDeadline = Date.now() + TURN_TIMEOUT_MS;
  room.timer = setTimeout(() => handleAutoTurn(room), TURN_TIMEOUT_MS);

  const active = room.players[room.turnIndex];
  if (active?.isAI) {
    setTimeout(() => handleAutoTurn(room), 600);
  }
};

const advanceTurn = (room: RoomState, keepSamePlayer: boolean): void => {
  room.currentRoll = null;
  if (!keepSamePlayer) {
    const total = room.players.length;
    let nextIndex = room.turnIndex;
    for (let i = 0; i < total; i += 1) {
      nextIndex = (nextIndex + 1) % total;
      if (!room.players[nextIndex].finishedRank) {
        room.turnIndex = nextIndex;
        break;
      }
    }
  }
  scheduleTurnTimer(room);
};

const scheduleNoMoveAdvance = (room: RoomState): void => {
  const turnIndexSnapshot = room.turnIndex;
  const rollSnapshot = room.currentRoll;
  setTimeout(() => {
    if (room.status !== "playing") {
      return;
    }
    if (room.turnIndex !== turnIndexSnapshot) {
      return;
    }
    if (room.currentRoll !== rollSnapshot) {
      return;
    }
    advanceTurn(room, false);
    emitGameState(room);
  }, NO_MOVE_PAUSE_MS);
};

const buildGameState = (room: RoomState) => {
  const activePlayer = room.players[room.turnIndex];
  const movableTokenIds =
    room.currentRoll !== null && activePlayer
      ? getLegalMoves(activePlayer, room.currentRoll).map((t) => t.id)
      : [];

  return {
    id: room.id,
    status: room.status,
    players: room.players.map((p) => ({
      userId: p.userId,
      username: p.username,
      color: p.color,
      isConnected: p.isConnected,
      isAI: p.isAI,
      stats: p.stats,
      finishedRank: p.finishedRank ?? null,
      tokens: p.tokens,
    })),
    turnIndex: room.turnIndex,
    activePlayerId: activePlayer?.userId ?? null,
    currentRoll: room.currentRoll,
    rollHistory: room.rollHistory,
    log: room.log,
    chat: room.chat,
    turnDeadline: room.turnDeadline,
    movableTokenIds,
  };
};

const emitGameState = (room: RoomState): void => {
  io.to(room.id).emit("game:state", { room: buildGameState(room) });
};

const emitLobbyUpdate = (): void => {
  const players = getLobbyPlayers();
  io.to("lobby").emit("lobby:update", {
    players: players.map((p) => ({
      userId: p.userId,
      username: p.username,
      color: p.color,
    })),
    hostId: getLobbyHostId() ?? null,
    canStart: players.length >= 2,
    maxPlayers: 4,
  });
};

const finalizeGame = async (room: RoomState): Promise<void> => {
  room.status = "finished";
  room.finishedAt = Date.now();
  if (room.timer) {
    clearTimeout(room.timer);
  }

  const standings = [...room.players].sort((a, b) => {
    const rankA = a.finishedRank ?? 99;
    const rankB = b.finishedRank ?? 99;
    return rankA - rankB;
  });

  const totalPlayers = room.players.length;
  const gameDoc = new Game({
    total_players: totalPlayers,
    players: standings.map((p) => ({
      user_id: new mongoose.Types.ObjectId(p.userId),
      username: p.username,
      color: p.color,
      rank: p.finishedRank ?? totalPlayers,
      coins_earned: coinsForRank(totalPlayers, p.finishedRank ?? totalPlayers),
    })),
    status: "finished",
    started_at: room.startedAt ? new Date(room.startedAt) : undefined,
    finished_at: room.finishedAt ? new Date(room.finishedAt) : undefined,
  });

  await gameDoc.save();

  await Promise.all(
    standings.map((p) =>
      User.updateOne(
        { _id: p.userId },
        {
          $inc: {
            coins: coinsForRank(totalPlayers, p.finishedRank ?? totalPlayers),
            total_played: 1,
          },
        }
      )
    )
  );

  io.to(room.id).emit("game:over", {
    roomId: room.id,
    standings: standings.map((p) => ({
      username: p.username,
      color: p.color,
      rank: p.finishedRank ?? totalPlayers,
      stats: p.stats,
    })),
  });
};

const handleAfterMove = async (
  room: RoomState,
  player: PlayerState,
  roll: number,
  finishedToken: boolean
): Promise<void> => {
  if (finishedToken && isPlayerFinished(player)) {
    assignFinishRank(room, player);
    room.log.push(createLogEntry(`${player.username} finished all tokens.`, "finish"));
  }

  const allFinished = room.players.every((p) => p.finishedRank);
  if (allFinished) {
    await finalizeGame(room);
    return;
  }

  if (roll === 6 && !player.finishedRank) {
    advanceTurn(room, true);
  } else {
    advanceTurn(room, false);
  }
  emitGameState(room);
};

const handleAutoTurn = (room: RoomState): void => {
  if (room.status !== "playing") {
    return;
  }
  const player = room.players[room.turnIndex];
  if (!player || player.finishedRank) {
    advanceTurn(room, false);
    emitGameState(room);
    return;
  }

  if (room.currentRoll === null) {
    const roll = rollDice();
    room.currentRoll = roll;
    room.rollHistory = [roll, ...room.rollHistory].slice(0, 5);
    player.stats.turns += 1;
    if (roll === 6) {
      player.stats.sixes += 1;
    }
    room.log.push(createLogEntry(`${player.username} rolled ${roll}.`, "roll"));
  }

  const roll = room.currentRoll ?? 0;
  const movable = getLegalMoves(player, roll);
  if (movable.length === 0) {
    room.log.push(createLogEntry(`${player.username} has no valid moves possible.`, "system"));
    emitGameState(room);
    scheduleNoMoveAdvance(room);
    return;
  }

  const token = movable[Math.floor(Math.random() * movable.length)];
  const result = applyMove(room, player, token.id, roll);
  if (result.captureCount > 0) {
    room.log.push(
      createLogEntry(`${player.username} captured ${result.captureCount} token(s).`, "capture")
    );
  } else {
    room.log.push(createLogEntry(`${player.username} moved ${token.id}.`, "move"));
  }

  void handleAfterMove(room, player, roll, result.finishedToken);
};

io.use(async (socket: Socket, next: (err?: Error) => void) => {
  try {
    const token = getTokenFromCookie(socket.handshake.headers.cookie);
    if (!token) {
      next(new Error("Unauthorized"));
      return;
    }
    const user = await User.findOne({ sessionToken: token });
    if (!user) {
      next(new Error("Unauthorized"));
      return;
    }
    socket.data.userId = user._id.toString();
    socket.data.username = user.username;
    next();
  } catch (error) {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket: Socket) => {
  const userId = socket.data.userId as string;
  const username = socket.data.username as string;

  socket.on("room:join-lobby", () => {
    const result = addLobbyPlayer({ userId, username, socketId: socket.id });
    if (!result.ok) {
      socket.emit("lobby:error", { message: result.reason ?? "Unable to join lobby" });
      return;
    }
    socket.join("lobby");
    emitLobbyUpdate();
  });

  socket.on("room:leave-lobby", () => {
    removeLobbyPlayer(userId);
    socket.leave("lobby");
    emitLobbyUpdate();
  });

  socket.on("room:start", () => {
    const hostId = getLobbyHostId();
    if (hostId !== userId) {
      return;
    }
    const room = createRoomFromLobby();
    if (!room) {
      socket.emit("lobby:error", { message: "Need at least 2 players" });
      return;
    }

    room.players.forEach((player) => {
      const playerSocket = io.sockets.sockets.get(player.socketId ?? "");
      if (playerSocket) {
        playerSocket.join(room.id);
        playerSocket.emit("game:start", { roomId: room.id });
      }
    });

    emitGameState(room);
    scheduleTurnTimer(room);
    emitLobbyUpdate();
  });

  socket.on("game:join", ({ roomId }: { roomId: string }) => {
    const room = getRoom(roomId);
    if (!room) {
      socket.emit("game:error", { message: "Room not found" });
      return;
    }
    const player = room.players.find((p) => p.userId === userId);
    if (!player) {
      socket.emit("game:error", { message: "Not part of this game" });
      return;
    }
    player.socketId = socket.id;
    player.isConnected = true;
    player.isAI = false;
    socket.join(room.id);
    emitGameState(room);
  });

  socket.on("game:roll", () => {
    const room = findRoomByUserId(userId);
    if (!room || room.status !== "playing") {
      return;
    }
    const player = room.players[room.turnIndex];
    if (!player || player.userId !== userId) {
      return;
    }
    if (room.currentRoll !== null) {
      return;
    }
    const roll = rollDice();
    room.currentRoll = roll;
    room.rollHistory = [roll, ...room.rollHistory].slice(0, 5);
    player.stats.turns += 1;
    if (roll === 6) {
      player.stats.sixes += 1;
    }
    room.log.push(createLogEntry(`${player.username} rolled ${roll}.`, "roll"));

    const movable = getLegalMoves(player, roll);
    if (movable.length === 0) {
      room.log.push(createLogEntry(`${player.username} has no valid moves possible.`, "system"));
      emitGameState(room);
      scheduleNoMoveAdvance(room);
      return;
    }
    emitGameState(room);
  });

  socket.on("game:move", async ({ tokenId }: { tokenId: string }) => {
    const room = findRoomByUserId(userId);
    if (!room || room.status !== "playing") {
      return;
    }
    const player = room.players[room.turnIndex];
    if (!player || player.userId !== userId) {
      return;
    }
    if (room.currentRoll === null) {
      return;
    }
    const roll = room.currentRoll;
    const movable = getLegalMoves(player, roll);
    if (!movable.some((t) => t.id === tokenId)) {
      return;
    }

    const result = applyMove(room, player, tokenId, roll);
    if (result.captureCount > 0) {
      room.log.push(
        createLogEntry(`${player.username} captured ${result.captureCount} token(s).`, "capture")
      );
    } else {
      room.log.push(createLogEntry(`${player.username} moved ${tokenId}.`, "move"));
    }

    await handleAfterMove(room, player, roll, result.finishedToken);
  });

  socket.on("chat:send", ({ text }: { text: string }) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    const room = findRoomByUserId(userId);
    if (!room) {
      return;
    }
    room.chat.push({
      id: crypto.randomUUID(),
      userId,
      username,
      text: trimmed.slice(0, 200),
      timestamp: Date.now(),
    });
    room.chat = room.chat.slice(-100);
    emitGameState(room);
  });

  socket.on("game:leave", () => {
    const room = findRoomByUserId(userId);
    if (!room) {
      return;
    }
    const player = room.players.find((p) => p.userId === userId);
    if (!player) {
      return;
    }
    player.isConnected = false;
    player.isAI = true;
    emitGameState(room);
  });

  socket.on("disconnect", () => {
    removeLobbyPlayer(userId);
    emitLobbyUpdate();
    const room = findRoomByUserId(userId);
    if (!room) {
      return;
    }
    const player = room.players.find((p) => p.userId === userId);
    if (!player) {
      return;
    }
    player.isConnected = false;
    player.isAI = true;
    emitGameState(room);
  });
});

const startServer = async (): Promise<void> => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not set");
  }
  await mongoose.connect(mongoUri);

  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
