import express from "express";
import { z } from "zod";
import { Admin } from "../models/Admin";

const router = express.Router();

const SeedSchema = z.object({
  token: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(6),
  role: z.enum(["admin", "coordinator"]).optional().default("admin")
});

router.post("/admin/seed", async (req, res) => {
  try {
    const parsed = SeedSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.issues } });
    }
    const { token, username, password, role } = parsed.data;
    const expected = process.env.SEED_TOKEN;
    if (!expected || token !== expected) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Invalid seed token" } });
    }

    const existing = await Admin.findOne({ username });
    if (existing) {
      return res.status(200).json({ message: "Admin already exists", admin: { id: existing._id, username: existing.username, role: existing.role } });
    }

    const bcrypt = await import("bcryptjs");
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const admin = await Admin.create({ username, passwordHash, role });
    return res.status(201).json({ message: "Admin created", admin: { id: admin._id, username: admin.username, role: admin.role } });
  } catch (error) {
    console.error("Seed admin error:", error);
    return res.status(500).json({ error: { code: "SEED_FAILED", message: "Failed to seed admin" } });
  }
});

export default router;


