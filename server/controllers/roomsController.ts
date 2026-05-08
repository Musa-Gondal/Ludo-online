import type { Request, Response } from "express";
import { getLobbyPlayers } from "../utils/roomStore.ts";

export const getLobbyInfo = async (_req: Request, res: Response): Promise<void> => {
  const players = getLobbyPlayers();
  res.status(200).json({
    lobbyId: "public",
    maxPlayers: 4,
    currentPlayers: players.length,
  });
};
