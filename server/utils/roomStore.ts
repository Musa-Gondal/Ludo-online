import crypto from "crypto";
import { TURN_ORDER } from "./gameConstants.ts";
import type { LobbyPlayer, PlayerState, RoomState } from "./types.ts";
import { createTokens } from "./gameLogic.ts";

const lobbyState: { players: LobbyPlayer[] } = { players: [] };
const rooms = new Map<string, RoomState>();

export const getLobbyPlayers = (): LobbyPlayer[] => lobbyState.players;

export const addLobbyPlayer = (player: Omit<LobbyPlayer, "color">): {
  ok: boolean;
  reason?: string;
} => {
  const existing = lobbyState.players.find((p) => p.userId === player.userId);
  if (existing) {
    existing.socketId = player.socketId;
    return { ok: true };
  }
  if (lobbyState.players.length >= 4) {
    return { ok: false, reason: "Lobby is full" };
  }
  const color = TURN_ORDER[lobbyState.players.length];
  lobbyState.players.push({ ...player, color });
  return { ok: true };
};

export const removeLobbyPlayer = (userId: string): void => {
  lobbyState.players = lobbyState.players.filter((p) => p.userId !== userId);
};

export const getLobbyHostId = (): string | undefined => lobbyState.players[0]?.userId;

const sortPlayersByTurnOrder = (players: PlayerState[]): PlayerState[] => {
  return [...players].sort((a, b) => TURN_ORDER.indexOf(a.color) - TURN_ORDER.indexOf(b.color));
};

export const createRoomFromLobby = (): RoomState | null => {
  if (lobbyState.players.length < 2) {
    return null;
  }
  const roomId = `LUDO-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const players: PlayerState[] = lobbyState.players.map((p) => ({
    userId: p.userId,
    username: p.username,
    color: p.color,
    socketId: p.socketId,
    isConnected: true,
    isAI: false,
    tokens: createTokens(p.color),
    stats: {
      captures: 0,
      turns: 0,
      sixes: 0,
      finishedTokens: 0,
    },
  }));

  const sortedPlayers = sortPlayersByTurnOrder(players);
  const room: RoomState = {
    id: roomId,
    status: "playing",
    players: sortedPlayers,
    hostId: sortedPlayers[0]?.userId ?? "",
    turnIndex: 0,
    currentRoll: null,
    rollHistory: [],
    log: [],
    chat: [],
    startedAt: Date.now(),
  };

  rooms.set(roomId, room);
  lobbyState.players = [];
  return room;
};

export const getRoom = (roomId: string): RoomState | undefined => rooms.get(roomId);

export const getRooms = (): Map<string, RoomState> => rooms;

export const removeRoom = (roomId: string): void => {
  rooms.delete(roomId);
};

export const findRoomByUserId = (userId: string): RoomState | undefined => {
  for (const room of rooms.values()) {
    if (room.players.some((p) => p.userId === userId)) {
      return room;
    }
  }
  return undefined;
};
