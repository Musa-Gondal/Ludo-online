import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiFetch } from "../api/api";
import { useAuth } from "../context/AuthContext";
import "../styles/home.css";

type OverviewStats = {
  totalGames: number;
  wins: number;
  winRate: number;
  coins: number;
};

const Home: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<OverviewStats | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ stats: OverviewStats }>("/api/stats/overview")
      .then((data) => {
        if (active) setStats(data.stats);
      })
      .catch(() => {
        if (active) setStats(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page">
      <Navbar />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h2>Welcome, {user?.username ?? "Player"}!</h2>
          <p>Choose an option below to continue</p>
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-card play-card">
            <div className="card-icon">Play</div>
            <h3>Play Game</h3>
            <p>Join a lobby and play with other players</p>
            <Link to="/newgame/lobby" className="card-button">
              Start Playing
            </Link>
          </div>
          <div className="dashboard-card leaderboard-card">
            <div className="card-icon">Leaderboard</div>
            <h3>Leaderboard</h3>
            <p>Check global rankings and player stats</p>
            <Link to="/leaderboard" className="card-button">
              View Rankings
            </Link>
          </div>
          <div className="dashboard-card history-card">
            <div className="card-icon">History</div>
            <h3>Game History</h3>
            <p>Review your past matches and results</p>
            <Link to="/history" className="card-button">
              View History
            </Link>
          </div>
        </div>

        <div className="stats-section">
          <h3>Your Stats</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">Total Games</span>
              <span className="stat-value">{stats?.totalGames ?? 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Wins</span>
              <span className="stat-value">{stats?.wins ?? 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Win Rate</span>
              <span className="stat-value">{stats?.winRate ?? 0}%</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Total Coins</span>
              <span className="stat-value">{stats?.coins ?? user?.coins ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
