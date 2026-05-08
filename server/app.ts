import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import { config } from "dotenv";
import authRoutes from "./routes/authRoutes.ts";
import statsRoutes from "./routes/statsRoutes.ts";
import roomsRoutes from "./routes/roomsRoutes.ts";

export const app = express();

config({
	path: "./config.env",
});

const allowedOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

app.use(
	cors({
		origin: allowedOrigin,
		credentials: true,
	})
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req: Request, res: Response) => {
	res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/rooms", roomsRoutes);

app.use((req: Request, res: Response) => {
	res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
});
