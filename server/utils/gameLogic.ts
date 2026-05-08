import crypto from "crypto";
import {
  COLOR_PREFIX,
  FINISH_PROGRESS,
  SAFE_INDICES,
  START_INDEX_BY_COLOR,
  TRACK_LENGTH,
} from "./gameConstants.ts";
import type { PlayerState, RoomState, TokenState, Color } from "./types.ts";

export const createTokens = (color: Color): TokenState[] => {
  const prefix = COLOR_PREFIX[color];
  return Array.from({ length: 4 }).map((_, index) => ({
    id: `${prefix}${index + 1}`,
    progress: null,
    finished: false,
  }));
};

export const getTrackIndex = (color: Color, progress: number): number =>
  (START_INDEX_BY_COLOR[color] + progress) % TRACK_LENGTH;

export const isSafeIndex = (index: number): boolean => SAFE_INDICES.has(index);

export const getLegalMoves = (player: PlayerState, roll: number): TokenState[] => {
  return player.tokens.filter((token) => {
    if (token.finished) {
      return false;
    }
    if (token.progress === null) {
      return roll === 6;
    }
    return token.progress + roll <= FINISH_PROGRESS;
  });
};

export const applyMove = (
  room: RoomState,
  player: PlayerState,
  tokenId: string,
  roll: number
): { moved: boolean; captureCount: number; finishedToken: boolean } => {
  const token = player.tokens.find((t) => t.id === tokenId);
  if (!token || token.finished) {
    return { moved: false, captureCount: 0, finishedToken: false };
  }

  if (token.progress === null) {
    if (roll !== 6) {
      return { moved: false, captureCount: 0, finishedToken: false };
    }
    token.progress = 0;
  } else {
    const nextProgress = token.progress + roll;
    if (nextProgress > FINISH_PROGRESS) {
      return { moved: false, captureCount: 0, finishedToken: false };
    }
    token.progress = nextProgress;
  }

  if (token.progress === FINISH_PROGRESS) {
    token.finished = true;
    player.stats.finishedTokens += 1;
    return { moved: true, captureCount: 0, finishedToken: true };
  }

  if (token.progress !== null && token.progress <= 51) {
    const landedIndex = getTrackIndex(player.color, token.progress);
    if (!isSafeIndex(landedIndex)) {
      let captures = 0;
      room.players.forEach((opponent) => {
        if (opponent.userId === player.userId) {
          return;
        }
        opponent.tokens.forEach((oppToken) => {
          if (oppToken.finished || oppToken.progress === null) {
            return;
          }
          if (oppToken.progress <= 51) {
            const oppIndex = getTrackIndex(opponent.color, oppToken.progress);
            if (oppIndex === landedIndex) {
              oppToken.progress = null;
              oppToken.finished = false;
              captures += 1;
            }
          }
        });
      });
      player.stats.captures += captures;
      return { moved: true, captureCount: captures, finishedToken: false };
    }
  }

  return { moved: true, captureCount: 0, finishedToken: false };
};

export const isPlayerFinished = (player: PlayerState): boolean =>
  player.tokens.every((token) => token.finished);

export const assignFinishRank = (room: RoomState, player: PlayerState): number | null => {
  if (player.finishedRank) {
    return null;
  }
  const nextRank =
    room.players.filter((p) => typeof p.finishedRank === "number").length + 1;
  player.finishedRank = nextRank;
  return nextRank;
};

export const coinsForRank = (totalPlayers: number, rank: number): number => {
  if (totalPlayers === 4) {
    if (rank === 1) return 100;
    if (rank === 2) return 50;
    if (rank === 3) return 25;
    return 0;
  }
  if (totalPlayers === 3) {
    if (rank === 1) return 50;
    if (rank === 2) return 25;
    return 0;
  }
  if (totalPlayers === 2) {
    if (rank === 1) return 25;
    return 0;
  }
  return 0;
};

export const createLogEntry = (message: string, kind: RoomState["log"][number]["kind"]): RoomState["log"][number] => ({
  id: crypto.randomUUID(),
  message,
  timestamp: Date.now(),
  kind,
});
