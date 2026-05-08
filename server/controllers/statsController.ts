import type { Request, Response } from "express";
import { Game } from "../models/Game.ts";
import { User } from "../models/User.ts";
import type { IUser } from "../models/User.ts";

export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const query = (req.query.q as string | undefined)?.trim();
    const filter = query ? { username: { $regex: query, $options: "i" } } : {};
    const users = await User.find(filter)
      .sort({ coins: -1, total_played: 1 })
      .select("username coins total_played")
      .lean();

    res.status(200).json({
      players: users.map((u, index) => ({
        rank: index + 1,
        username: u.username,
        coins: u.coins,
        total_played: u.total_played,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load leaderboard" });
  }
};

export const getHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as Request & { user: IUser }).user;
    const games = await Game.find({ "players.user_id": user._id })
      .sort({ finished_at: -1 })
      .lean();

    const history = games.map((game) => {
      const playerEntry = game.players.find((p) => p.user_id.toString() === user._id.toString());
      return {
        gameId: game._id.toString(),
        totalPlayers: game.total_players,
        players: game.players.map((p) => ({
          username: p.username,
          color: p.color,
          rank: p.rank,
        })),
        coinsEarned: playerEntry?.coins_earned ?? 0,
        rank: playerEntry?.rank ?? null,
        finishedAt: game.finished_at ?? game.updatedAt,
      };
    });

    res.status(200).json({ history });
  } catch (error) {
    res.status(500).json({ message: "Failed to load history" });
  }
};

export const getOverview = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as Request & { user: IUser }).user;
    const games = await Game.find({ "players.user_id": user._id }).lean();
    const totalGames = games.length;
    const wins = games.filter((game) =>
      game.players.some((p) => p.user_id.toString() === user._id.toString() && p.rank === 1)
    ).length;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    res.status(200).json({
      stats: {
        totalGames,
        wins,
        winRate,
        coins: user.coins,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load overview" });
  }
};
