import React from "react";
import type { Color } from "../types/game";

type Standing = {
  username: string;
  color: Color;
  rank: number;
  stats: {
    captures: number;
    turns: number;
    sixes: number;
    finishedTokens: number;
  };
};

type VictoryOverlayProps = {
  open: boolean;
  standings: Standing[];
  onMainMenu: () => void;
  onPlayAgain: () => void;
};

const colorClass: Record<Color, string> = {
  red: "color-red",
  blue: "color-blue",
  green: "color-green",
  yellow: "color-yellow",
};

const VictoryOverlay: React.FC<VictoryOverlayProps> = ({ open, standings, onMainMenu, onPlayAgain }) => {
  if (!open || standings.length === 0) {
    return null;
  }
  const winner = standings[0];

  return (
    <div className="victory-overlay" style={{ display: "flex" }}>
      <div className="victory-card">
        <div className="vc-trophy">Trophy</div>
        <h2>Victory!</h2>
        <div className={`vc-winner ${colorClass[winner.color]}`}>
          {winner.username} wins
        </div>
        <div className="vc-stats">
          Captures: {winner.stats.captures} | Turns: {winner.stats.turns} | Sixes: {winner.stats.sixes}
        </div>
        <div className="vc-actions">
          <button className="btn btn-success" onClick={onPlayAgain} type="button">
            Play Again
          </button>
          <button className="btn btn-muted" onClick={onMainMenu} type="button">
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

export default VictoryOverlay;
