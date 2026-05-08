import React, { useMemo } from "react";
import type { Color, GameState } from "../types/game";
import { CENTER_COORD, HOME_PATHS, SAFE_INDICES, START_INDEX_BY_COLOR, TRACK_POSITIONS, getTokenCoord } from "../utils/board";

const BOARD_SIZE = 15;

const getCellClass = (row: number, col: number): string => {
  if (row <= 5 && col <= 5) return "sq sq--home-red";
  if (row <= 5 && col >= 9) return "sq sq--home-blue";
  if (row >= 9 && col <= 5) return "sq sq--home-green";
  if (row >= 9 && col >= 9) return "sq sq--home-yellow";
  if (row >= 6 && row <= 8 && col >= 6 && col <= 8) return "sq sq--center";

  const trackIndex = TRACK_POSITIONS.findIndex((pos) => pos.row === row && pos.col === col);
  if (trackIndex >= 0) {
    const isSafe = SAFE_INDICES.has(trackIndex);
    let startClass = "";
    if (trackIndex === START_INDEX_BY_COLOR.red) startClass = " sq--start-red";
    if (trackIndex === START_INDEX_BY_COLOR.blue) startClass = " sq--start-blue";
    if (trackIndex === START_INDEX_BY_COLOR.green) startClass = " sq--start-green";
    if (trackIndex === START_INDEX_BY_COLOR.yellow) startClass = " sq--start-yellow";
    return `sq${isSafe ? " sq--safe" : ""}${startClass}`;
  }

  for (const [color, path] of Object.entries(HOME_PATHS)) {
    if (path.some((pos) => pos.row === row && pos.col === col)) {
      return `sq sq--home-${color}`;
    }
  }

  return "sq sq--empty";
};

const colorTokenClass: Record<Color, string> = {
  red: "token token--red",
  blue: "token token--blue",
  green: "token token--green",
  yellow: "token token--yel",
};

type LudoBoardProps = {
  game: GameState;
  currentUserId: string;
  onTokenClick: (tokenId: string) => void;
};

type TokenRender = {
  id: string;
  color: Color;
  isMovable: boolean;
};

const LudoBoard: React.FC<LudoBoardProps> = ({ game, currentUserId, onTokenClick }) => {
  const activePlayerId = game.activePlayerId;
  const tokenMap = useMemo(() => {
    const map = new Map<string, TokenRender[]>();
    const movableIds = new Set(game.movableTokenIds);

    game.players.forEach((player) => {
      const isActivePlayer = player.userId === currentUserId && player.userId === activePlayerId;
      player.tokens.forEach((token, index) => {
        const pos = getTokenCoord(player.color, token, index);
        const key = `${pos.row}-${pos.col}`;
        const entry: TokenRender = {
          id: token.id,
          color: player.color,
          isMovable: isActivePlayer && movableIds.has(token.id),
        };
        const list = map.get(key);
        if (list) {
          list.push(entry);
        } else {
          map.set(key, [entry]);
        }
      });
    });

    return map;
  }, [game.players, game.movableTokenIds, currentUserId, activePlayerId]);

  return (
    <div className="board-area">
      <div className="ludo-board board-grid">
        {Array.from({ length: BOARD_SIZE * BOARD_SIZE }).map((_, cellIndex) => {
          const row = Math.floor(cellIndex / BOARD_SIZE);
          const col = cellIndex % BOARD_SIZE;
          const className = getCellClass(row, col);
          const cellKey = `${row}-${col}`;
          const cellTokens = tokenMap.get(cellKey) ?? [];
          const isStacked = cellTokens.length > 1;

          return (
            <div key={`cell-${row}-${col}`} className={className}>
              {row === CENTER_COORD.row && col === CENTER_COORD.col && <div className="center-star">*</div>}
              {cellTokens.length > 0 && (
                <div className={`cell-tokens${isStacked ? " cell-tokens--stacked" : ""}`}>
                  {cellTokens.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className={`${colorTokenClass[entry.color]}${entry.isMovable ? " token--active" : ""}${isStacked ? " token--stacked" : ""}`}
                      onClick={() => entry.isMovable && onTokenClick(entry.id)}
                      disabled={!entry.isMovable}
                      aria-label={`Move ${entry.id}`}
                    >
                      {entry.id}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LudoBoard;
