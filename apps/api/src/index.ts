import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { loadEnv } from "./env";
import publicRoutes from "./routes/public";
import adminAuthRoutes from "./routes/adminAuth";
import adminSeedRoutes from "./routes/adminSeed";
import adminEventsRoutes from "./routes/adminEvents";

loadEnv();

const app = express();

// Middleware
app.use(cors({ 
  origin: process.env.CORS_ORIGIN || "*", 
  credentials: true 
}));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api", publicRoutes);
app.use("/api", adminAuthRoutes);
app.use("/api", adminSeedRoutes);
app.use("/api", adminEventsRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "api", ts: new Date().toISOString() });
});

// Error handling
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ 
    error: { 
      code: "INTERNAL_ERROR", 
      message: "Internal server error" 
    } 
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ 
    error: { 
      code: "NOT_FOUND", 
      message: "Endpoint not found" 
    } 
  });
});

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || "";

async function start() {
  try {
    if (!MONGODB_URI) {
      console.warn("MONGODB_URI not set; starting without DB connection");
    } else {
      await mongoose.connect(MONGODB_URI);
      console.log("Connected to MongoDB");
    }
    app.listen(PORT, () => console.log(`API listening on :${PORT}`));
  } catch (err) {
    console.error("Failed to start server", err);
    process.exit(1);
  }
}

start();
