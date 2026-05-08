import { Router } from "express";
import { login, logout, me, signup, updateProfile } from "../controllers/authController.ts";
import { requireAuth } from "../utils/auth.ts";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, me);
router.put("/profile", requireAuth, updateProfile);

export default router;
