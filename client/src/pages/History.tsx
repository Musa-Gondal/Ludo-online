import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { apiFetch } from "../api/api";
import "../styles/history.css";

type HistoryEntry = {
  gameId: string;
  totalPlayers: number;
  players: { username: string; color: string; rank: number }[];
  coinsEarned: number;
  rank: number | null;
  finishedAt?: string;
};

const History: React.FC = () => {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    let active = true;
    apiFetch<{ history: HistoryEntry[] }>("/api/stats/history")
      .then((data) => {
        if (active) setHistory(data.history);
      })
      .catch(() => {
        if (active) setHistory([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page">
      <Navbar />
      <div className="history-container">
        <div className="history-header">
          <div className="header-top">
            <h2>Game History</h2>
          </div>
          <p className="header-subtitle">Review all your past matches</p>
        </div>

        <div className="history-list">
          {history.map((game) => (
            <div key={game.gameId} className="history-item">
              <div className="game-header">
                <span className="game-id">Game #{game.gameId.slice(0, 6)}</span>
                <span className="game-date">
                  {game.finishedAt ? new Date(game.finishedAt).toLocaleString() : ""}
                </span>
              </div>
              <div className="game-details">
                <div className="detail-row">
                  <span className="label">Players:</span>
                  <span className="value">
                    {game.players.map((p) => p.username).join(", ")}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="label">Finish Position:</span>
                  <span className="value">{game.rank ? `${game.rank} place` : "-"}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Coins Earned:</span>
                  <span className="coins">+{game.coinsEarned}</span>
                </div>
              </div>
            </div>
          ))}
          {history.length === 0 && <div className="text-center">No games yet.</div>}
        </div>
      </div>
    </div>
  );
};

export default History;
