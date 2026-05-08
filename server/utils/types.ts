export type Color = "red" | "blue" | "green" | "yellow";

export type TokenState = {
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

export type PlayerState = {
  userId: string;
  username: string;
  color: Color;
  socketId?: string;
  isConnected: boolean;
  isAI: boolean;
  tokens: TokenState[];
  stats: PlayerStats;
  finishedRank?: number;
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

export type RoomState = {
  id: string;
  status: "waiting" | "playing" | "finished";
  players: PlayerState[];
  hostId: string;
  turnIndex: number;
  currentRoll: number | null;
  rollHistory: number[];
  log: GameLogEntry[];
  chat: ChatMessage[];
  startedAt?: number;
  finishedAt?: number;
  timer?: NodeJS.Timeout;
  turnDeadline?: number;
};

export type LobbyPlayer = {
  userId: string;
  username: string;
  color: Color;
  socketId: string;
};
