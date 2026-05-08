import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import type { GameState, PlayerView } from "../types/game";
import LudoBoard from "../components/LudoBoard";
import VictoryOverlay from "../components/VictoryOverlay";
import "../styles/game.css";

const Game: React.FC = () => {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { user } = useAuth();
  const [game, setGame] = useState<GameState | null>(null);
  const [chatText, setChatText] = useState("");
  const [standings, setStandings] = useState<
    { username: string; color: "red" | "blue" | "green" | "yellow"; rank: number; stats: PlayerView["stats"] }[]
  >([]);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!socket || !gameId) {
      return;
    }
    socket.emit("game:join", { roomId: gameId });

    const handleState = (payload: { room: GameState }) => {
      setGame(payload.room);
    };

    const handleOver = (payload: { standings: typeof standings }) => {
      setStandings(payload.standings);
    };

    socket.on("game:state", handleState);
    socket.on("game:over", handleOver);

    return () => {
      socket.off("game:state", handleState);
      socket.off("game:over", handleOver);
    };
  }, [socket, gameId]);

  useEffect(() => {
    const deadline = game?.turnDeadline;
    if (!deadline) {
      setTimeLeft(0);
      return;
    }
    const update = () => {
      const delta = Math.max(0, deadline - Date.now());
      setTimeLeft(Math.ceil(delta / 1000));
    };
    update();
    const interval = setInterval(update, 500);
    return () => clearInterval(interval);
  }, [game?.turnDeadline]);

  const activePlayer = useMemo(() => {
    if (!game) return null;
    return game.players[game.turnIndex] ?? null;
  }, [game]);

  const isMyTurn = game?.activePlayerId && game.activePlayerId === user?.id;

  const handleRoll = () => {
    socket?.emit("game:roll");
  };

  const handleMove = (tokenId: string) => {
    socket?.emit("game:move", { tokenId });
  };

  const handleLeave = () => {
    socket?.emit("game:leave");
    navigate("/home");
  };

  const handleSendChat = () => {
    const trimmed = chatText.trim();
    if (!trimmed) return;
    socket?.emit("chat:send", { text: trimmed });
    setChatText("");
  };

  if (!game) {
    return (
      <div className="page">
        <div className="text-center">Loading game...</div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="topbar">
        <div className="topbar-info">
          <div>
            <span>Room: </span>
            <strong>{game.id}</strong>
          </div>
          <div>
            <span>Mode: </span>
            <strong>Classic ({game.players.length} players)</strong>
          </div>
        </div>
        <div className="timer">{timeLeft.toString().padStart(2, "0")}</div>
        <div className="flex-row gap-8px">
          <button className="btn btn-danger" type="button" onClick={handleLeave}>
            Leave Game
          </button>
        </div>
      </div>

      <div className="layout">
        <aside>
          <div className="panel">
            <div className="panel-hd">{isMyTurn ? "Your Turn - Roll Dice" : "Waiting"}</div>
            <div className="panel-bd">
              <div className="die-number">{game.currentRoll ?? "-"}</div>
              <button className="roll-btn" onClick={handleRoll} disabled={!isMyTurn || game.currentRoll !== null}>
                Roll
              </button>
              <div className="roll-hist">
                Recent: {game.rollHistory.map((roll, index) => (
                  <span key={`${roll}-${index}`} className="rp">
                    {roll}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-hd">Players</div>
            <div className="panel-bd">
              {game.players.map((player) => {
                const isActive = player.userId === game.activePlayerId;
                const tokensFinished = player.stats.finishedTokens;
                const progress = Math.round((tokensFinished / 4) * 100);
                const badgeLabel = player.userId === user?.id ? "Your Turn" : "Active";
                return (
                  <div key={player.userId} className={`player-card ${isActive ? "active" : ""}`}>
                    {isActive && <span className="active-badge">{badgeLabel}</span>}
                    <div className="p-name">
                      <div className={`p-dot dot-${player.color}`} />
                      {player.userId === user?.id ? "You" : player.username}
                    </div>
                    <div className="p-stats">
                      On board: {player.tokens.filter((t) => t.progress !== null && !t.finished).length} | Home:{" "}
                      {player.tokens.filter((t) => t.progress === null).length} | Fin: {tokensFinished}
                    </div>
                    <div className="prog-wrap">
                      <div className={`prog-fill bg-${player.color}`} style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        <LudoBoard game={game} currentUserId={user?.id ?? ""} onTokenClick={handleMove} />

        <aside>
          <div className="panel">
            <div className="panel-hd">Live Chat</div>
            <div className="chat-window">
              <div className="chat-messages">
                {game.chat.map((msg) => (
                  <div key={msg.id} className={`chat-msg ${msg.system ? "sys" : msg.userId === user?.id ? "mine" : ""}`}>
                    {!msg.system && (
                      <div className={`msg-meta ${msg.userId === user?.id ? "flex-end-justify" : ""}`}>
                        <span className="msg-sender">{msg.userId === user?.id ? "You" : msg.username}</span>
                        <span className="msg-time">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                      </div>
                    )}
                    <div className="msg-bubble">{msg.text}</div>
                  </div>
                ))}
              </div>
              <div className="chat-input-row">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                />
                <button type="button" onClick={handleSendChat}>
                  Send
                </button>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-hd">Game Log</div>
            <div className="game-log">
              {game.log.map((entry) => (
                <div key={entry.id} className={`log-entry ${entry.kind === "capture" ? "capture" : entry.kind === "finish" ? "finish" : ""}`}>
                  <span className="log-time">{new Date(entry.timestamp).toLocaleTimeString()}</span>
                  <span className="log-text">{entry.message}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-hd">Scores & Stats</div>
            <div className="panel-bd">
              <div className="score-grid">
                <div className="score-cell">
                  <div className="sc-label">Captures</div>
                  <div className="sc-value">{activePlayer?.stats.captures ?? 0}</div>
                </div>
                <div className="score-cell">
                  <div className="sc-label">Turns</div>
                  <div className="sc-value">{activePlayer?.stats.turns ?? 0}</div>
                </div>
                <div className="score-cell">
                  <div className="sc-label">Sixes</div>
                  <div className="sc-value">{activePlayer?.stats.sixes ?? 0}</div>
                </div>
                <div className="score-cell">
                  <div className="sc-label">Finished</div>
                  <div className="sc-value">{activePlayer?.stats.finishedTokens ?? 0}</div>
                </div>
              </div>
              <div className="standings-wrap">
                <div className="standings-title">Standings</div>
                {game.players
                  .filter((p) => p.finishedRank)
                  .sort((a, b) => (a.finishedRank ?? 99) - (b.finishedRank ?? 99))
                  .map((p) => (
                    <div key={p.userId} className="standing-row">
                      <span className="s-rank">{p.finishedRank}.</span>
                      <div className={`p-dot dot-${p.color}`} />
                      <span className="flex-1">{p.userId === user?.id ? "You" : p.username}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <VictoryOverlay
        open={standings.length > 0}
        standings={standings}
        onMainMenu={() => navigate("/home")}
        onPlayAgain={() => navigate("/newgame/lobby")}
      />
    </div>
  );
};

export default Game;
