import express from "express";
import { z } from "zod";
import { Admin } from "../models/Admin";
import { signJwt, cookieOptions } from "../utils/jwt";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";

const router = express.Router();

const LoginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

router.post("/auth/login", async (req, res) => {
  try {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid credentials payload", details: parsed.error.issues } });
    }

    const { username, password } = parsed.data;
    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" } });

    // Check password using bcrypt directly
    const bcrypt = await import("bcryptjs");
    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" } });

    const token = signJwt({ sub: String(admin._id), username: admin.username, role: admin.role });
    res.cookie("token", token, cookieOptions());
    res.json({ message: "Logged in", admin: { id: admin._id, username: admin.username, role: admin.role } });
  } catch (error) {
    console.error("Login failed:", error);
    res.status(500).json({ error: { code: "LOGIN_FAILED", message: "Failed to login" } });
  }
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie("token", { path: "/" });
  res.json({ message: "Logged out" });
});

router.get("/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ admin: req.admin });
});

export default router;


