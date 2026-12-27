import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { execSync } from "child_process";
import apiRoutes from "./routes/api.routes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

function resolveCommitSha() {
  if (process.env.RENDER_GIT_COMMIT) return process.env.RENDER_GIT_COMMIT.slice(0, 7);
  if (process.env.COMMIT_SHA) return process.env.COMMIT_SHA.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "unknown";
  }
}

const COMMIT_SHA = resolveCommitSha();
const ROLL_NO = process.env.ROLL_NO || "2500321530008";
const PROBLEM_NUMBER = Number(process.env.PROBLEM_NUMBER) || 2;

// Security & JSON parsing
app.use(helmet());
app.use(express.json({ limit: "256kb" }));

// CORS configuration supporting comma-separated origins
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Allow Vercel preview deployments if needed
      if (/\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: false,
  })
);

/**
 * MANDATORY Hackathon health endpoint.
 * Format required by Page 2:
 * { "roll_no": "2300320100147", "problem": 2, "commit": "a1b2c3d" }
 */
app.get("/health", (_req, res) => {
  res.json({
    roll_no: ROLL_NO,
    problem: PROBLEM_NUMBER,
    commit: COMMIT_SHA,
  });
});

// Root friendly message
app.get("/", (_req, res) => {
  res.json({
    service: "CloudWise API",
    problem: PROBLEM_NUMBER,
    health: "/health",
    docs: "See README.md for full REST API documentation",
  });
});

// Main REST API routes
app.use("/api", apiRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("[CloudWise Error]", err.message);
  res.status(500).json({ error: err.message || "Internal server error" });
});

async function start() {
  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log("✅ Connected to MongoDB Atlas");
    } catch (err) {
      console.error("⚠️ MongoDB connection failed:", err.message);
      console.error("   /api/estimate and /health will still run; scenario persistence requires MongoDB.");
    }
  } else {
    console.warn("⚠️ MONGODB_URI is not set. Running in stateless estimate-only mode until configured.");
  }

  app.listen(PORT, () => {
    console.log(`🚀 CloudWise API running on port ${PORT} (commit: ${COMMIT_SHA})`);
  });
}

start();
