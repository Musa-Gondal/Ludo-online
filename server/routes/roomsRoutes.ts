import { Router } from "express";
import { getLobbyInfo } from "../controllers/roomsController.ts";
import { requireAuth } from "../utils/auth.ts";

const router = Router();

router.get("/lobby", requireAuth, getLobbyInfo);

export default router;
