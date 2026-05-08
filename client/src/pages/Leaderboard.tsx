import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { apiFetch } from "../api/api";
import "../styles/leaderboard.css";

type LeaderboardEntry = {
  rank: number;
  username: string;
  coins: number;
  total_played: number;
};

const Leaderboard: React.FC = () => {
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    const url = query.trim() ? `/api/stats/leaderboard?q=${encodeURIComponent(query.trim())}` : "/api/stats/leaderboard";
    apiFetch<{ players: LeaderboardEntry[] }>(url)
      .then((data) => {
        if (active) setPlayers(data.players);
      })
      .catch(() => {
        if (active) setPlayers([]);
      });
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="page">
      <Navbar />
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <div className="header-top">
            <h2>Global Leaderboard</h2>
          </div>
          <div className="search-section">
            <input
              type="text"
              className="search-input"
              placeholder="Search by username..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="leaderboard-wrapper">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th className="rank-col">Rank</th>
                <th className="name-col">Username</th>
                <th className="games-col">Games Played</th>
                <th className="coins-col">Coins</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player) => (
                <tr key={player.username}>
                  <td className="rank">{player.rank}</td>
                  <td className="username">{player.username}</td>
                  <td className="games">{player.total_played}</td>
                  <td className="coins">{player.coins}</td>
                </tr>
              ))}
              {players.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center">
                    No players found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
