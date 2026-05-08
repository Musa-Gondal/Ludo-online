import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import "../styles/lobby.css";

type LobbyPlayer = {
  userId: string;
  username: string;
  color: "red" | "blue" | "green" | "yellow";
};

type LobbyState = {
  players: LobbyPlayer[];
  hostId: string | null;
  canStart: boolean;
  maxPlayers: number;
};

const Lobby: React.FC = () => {
  const navigate = useNavigate();
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const [lobby, setLobby] = useState<LobbyState>({
    players: [],
    hostId: null,
    canStart: false,
    maxPlayers: 4,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!socket || !connected) {
      return;
    }
    socket.emit("room:join-lobby");

    const handleUpdate = (data: LobbyState) => {
      setLobby(data);
      setError(null);
    };

    const handleStart = (data: { roomId: string }) => {
      navigate(`/newgame/${data.roomId}`);
    };

    const handleError = (data: { message: string }) => {
      setError(data.message);
    };

    socket.on("lobby:update", handleUpdate);
    socket.on("game:start", handleStart);
    socket.on("lobby:error", handleError);

    return () => {
      socket.emit("room:leave-lobby");
      socket.off("lobby:update", handleUpdate);
      socket.off("game:start", handleStart);
      socket.off("lobby:error", handleError);
    };
  }, [socket, connected, navigate]);

  const handleStartGame = () => {
    socket?.emit("room:start");
  };

  const handleBack = () => {
    socket?.emit("room:leave-lobby");
    navigate("/home");
  };

  const playerSlots = Array.from({ length: lobby.maxPlayers }).map((_, index) => {
    const player = lobby.players[index];
    if (!player) {
      return (
        <div key={`slot-${index}`} className="player-slot empty">
          <div className="player-slot-label">Player {index + 1}</div>
          <div className="player-slot-name">Waiting...</div>
          <div className="player-slot-color none" />
        </div>
      );
    }
    return (
      <div key={player.userId} className="player-slot filled">
        <div className="player-slot-label">Player {index + 1}</div>
        <div className="player-slot-name">{player.userId === user?.id ? "You" : player.username}</div>
        <div className={`player-slot-color ${player.color}`} />
      </div>
    );
  });

  const isHost = lobby.hostId === user?.id;

  return (
    <div className="page">
      <div className="lobby-container">
        <div className="lobby-header">
          <h1 className="lobby-title">LUDO</h1>
          <p className="lobby-subtitle">Classic Board Game Experience</p>
        </div>

        <div className="lobby-card">
          <h2>Game Lobby</h2>
          <div className="players-grid">{playerSlots}</div>
          {error && <div className="form-error">{error}</div>}
          <button
            className="start-button"
            type="button"
            onClick={handleStartGame}
            disabled={!isHost || !lobby.canStart}
          >
            {lobby.canStart ? `Start Game (${lobby.players.length}/${lobby.maxPlayers})` : "Need 2+ Players"}
          </button>
          <div className="lobby-footer">
            <span id="player-count">{lobby.players.length} player(s) ready</span>
            <button className="back-button" type="button" onClick={handleBack}>
              Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Lobby;
