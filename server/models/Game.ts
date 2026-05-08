import mongoose, { Schema, Document } from "mongoose";
import type { Color } from "../utils/types";

export interface IGamePlayer {
  user_id: mongoose.Types.ObjectId;
  username: string;
  color: Color;
  rank: number;
  coins_earned: number;
}

export interface IGame extends Document {
  total_players: number;
  players: IGamePlayer[];
  status: "waiting" | "playing" | "finished";
  started_at?: Date;
  finished_at?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const gameSchema = new Schema<IGame>(
  {
    total_players: { type: Number, required: true },
    players: [
      {
        user_id: { type: Schema.Types.ObjectId, required: true, ref: "User" },
        username: { type: String, required: true },
        color: { type: String, enum: ["red", "blue", "green", "yellow"], required: true },
        rank: { type: Number, required: true },
        coins_earned: { type: Number, required: true },
      },
    ],
    status: { type: String, enum: ["waiting", "playing", "finished"], default: "waiting" },
    started_at: { type: Date },
    finished_at: { type: Date },
  },
  { timestamps: true }
);

export const Game = mongoose.model<IGame>("Game", gameSchema);
