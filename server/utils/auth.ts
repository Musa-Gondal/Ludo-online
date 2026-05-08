import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";
import { User } from "../models/User.ts";
import type { IUser } from "../models/User.ts";
import { getTokenFromCookie } from "./cookies.ts";

export const generateToken = (): string => crypto.randomUUID();

export const setAuthCookie = (res: Response, token: string): void => {
  const isProd = process.env.NODE_ENV === "production";
  res.cookie("auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });
};

export const clearAuthCookie = (res: Response): void => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("auth_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
  });
};

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = getTokenFromCookie(req.headers.cookie);
    if (!token) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    const user = await User.findOne({ sessionToken: token });
    if (!user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    (req as Request & { user: IUser }).user = user;
    next();
  } catch (error) {
    res.status(500).json({ message: "Failed to authenticate" });
  }
};
