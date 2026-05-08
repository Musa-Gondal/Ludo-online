import { Router } from "express";
import { getHistory, getLeaderboard, getOverview } from "../controllers/statsController.ts";
import { requireAuth } from "../utils/auth.ts";

const router = Router();

router.get("/leaderboard", requireAuth, getLeaderboard);
router.get("/history", requireAuth, getHistory);
router.get("/overview", requireAuth, getOverview);

export default router;
