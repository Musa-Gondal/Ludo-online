export type Color = "red" | "blue" | "green" | "yellow";

export type TokenView = {
  id: string;
  progress: number | null;
  finished: boolean;
};

export type PlayerStats = {
  captures: number;
  turns: number;
  sixes: number;
  finishedTokens: number;
};

export type PlayerView = {
  userId: string;
  username: string;
  color: Color;
  isConnected: boolean;
  isAI: boolean;
  stats: PlayerStats;
  finishedRank: number | null;
  tokens: TokenView[];
};

export type GameLogEntry = {
  id: string;
  message: string;
  timestamp: number;
  kind: "roll" | "move" | "capture" | "finish" | "system";
};

export type ChatMessage = {
  id: string;
  userId?: string;
  username?: string;
  text: string;
  timestamp: number;
  system?: boolean;
};

export type GameState = {
  id: string;
  status: "waiting" | "playing" | "finished";
  players: PlayerView[];
  turnIndex: number;
  activePlayerId: string | null;
  currentRoll: number | null;
  rollHistory: number[];
  log: GameLogEntry[];
  chat: ChatMessage[];
  turnDeadline?: number;
  movableTokenIds: string[];
};
