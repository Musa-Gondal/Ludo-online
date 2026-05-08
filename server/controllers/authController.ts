import type { Request, Response } from "express";
import { User } from "../models/User.ts";
import type { IUser } from "../models/User.ts";
import { clearAuthCookie, generateToken, setAuthCookie } from "../utils/auth.ts";

const sanitizeUser = (user: IUser) => ({
  id: user._id.toString(),
  username: user.username,
  dob: user.dob,
  coins: user.coins,
  total_played: user.total_played,
});

export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password, confirmPassword, dob } = req.body as {
      username?: string;
      password?: string;
      confirmPassword?: string;
      dob?: string;
    };

    if (!username || !password || !confirmPassword || !dob) {
      res.status(400).json({ message: "Missing required fields" });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ message: "Passwords do not match" });
      return;
    }
    const existing = await User.findOne({ username });
    if (existing) {
      res.status(409).json({ message: "Username already exists" });
      return;
    }
    const user = await User.create({
      username,
      password,
      dob: new Date(dob),
      coins: 100,
      total_played: 0,
    });

    const token = generateToken();
    user.sessionToken = token;
    await user.save();

    setAuthCookie(res, token);
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Failed to create account" });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
      res.status(400).json({ message: "Missing credentials" });
      return;
    }
    const user = await User.findOne({ username });
    if (!user || user.password !== password) {
      res.status(401).json({ message: "Invalid username or password" });
      return;
    }

    const token = generateToken();
    user.sessionToken = token;
    await user.save();

    setAuthCookie(res, token);
    res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Failed to login" });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as Request & { user: IUser }).user;
    if (user) {
      user.sessionToken = undefined;
      await user.save();
    }
    clearAuthCookie(res);
    res.status(200).json({ message: "Logged out" });
  } catch (error) {
    res.status(500).json({ message: "Failed to logout" });
  }
};

export const me = async (req: Request, res: Response): Promise<void> => {
  const user = (req as Request & { user: IUser }).user;
  res.status(200).json({ user: sanitizeUser(user) });
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as Request & { user: IUser }).user;
    const { username, dob, currentPassword, newPassword } = req.body as {
      username?: string;
      dob?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    if (username && username !== user.username) {
      const exists = await User.findOne({ username });
      if (exists) {
        res.status(409).json({ message: "Username already taken" });
        return;
      }
      user.username = username;
    }

    if (dob) {
      user.dob = new Date(dob);
    }

    if (newPassword) {
      if (!currentPassword || currentPassword !== user.password) {
        res.status(400).json({ message: "Current password is incorrect" });
        return;
      }
      user.password = newPassword;
    }

    await user.save();
    res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Failed to update profile" });
  }
};
