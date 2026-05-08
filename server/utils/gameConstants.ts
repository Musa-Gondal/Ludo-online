import type { Color } from "./types.ts";

export const TRACK_LENGTH = 52;
export const HOME_PATH_LENGTH = 5;
export const FINISH_PROGRESS = 57;

export const TURN_ORDER: Color[] = ["red", "blue", "green", "yellow"];

export const TRACK_ORDER: Color[] = ["red", "blue", "yellow", "green"];

export const START_INDEX_BY_COLOR: Record<Color, number> = {
  red: 0,
  blue: 13,
  yellow: 26,
  green: 39,
};

export const SAFE_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const COLOR_PREFIX: Record<Color, string> = {
  red: "R",
  blue: "B",
  green: "G",
  yellow: "Y",
};
