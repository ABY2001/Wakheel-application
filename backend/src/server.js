import http from "http";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables (from backend/.env or root .env)
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import citizenRoutes from "./routes/citizenRoutes.js";
import advocateRoutes from "./routes/advocateRoutes.js";
import copilotRoutes from "./routes/copilotRoutes.js";
import csRoutes from "./routes/csRoutes.js";
import caRoutes from "./routes/caRoutes.js";
import challanDscRoutes from "./routes/challanDscRoutes.js";
import boardDossierRoutes from "./routes/boardDossierRoutes.js";
import dueDiligenceRoutes from "./routes/dueDiligenceRoutes.js";
import statutoryNoticeRoutes from "./routes/statutoryNoticeRoutes.js";
import mdpGovernanceRoutes from "./routes/mdpGovernanceRoutes.js";
import academyRoutes from "./routes/academyRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import pdfRoutes from "./routes/pdfRoutes.js";
import newsRoutes from "./routes/newsRoutes.js";
import { runNewsAgentCycle } from "./services/newsAgentService.js";
import { ROOT_UPLOAD_DIR } from "./middleware/upload.js";
import { initWebSocketServer } from "./socket.js";

// Connect to MongoDB
connectDB();

const app = express();

// Middlewares
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = [
        process.env.CLIENT_URL,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://wakheel-application.vercel.app",
      ].filter(Boolean);

      if (allowed.includes(origin) || origin.endsWith(".vercel.app")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json());

// Serve uploaded legal briefs, audio files, and exhibits statically
app.use("/uploads", express.static(ROOT_UPLOAD_DIR));

// Fallback: if a file was stored under uploads/general before category routing, serve it cleanly
app.get("/uploads/:category/:filename", (req, res, next) => {
  const safeName = path.basename(req.params.filename);
  const fallbackDirs = ["general", "books", "documents", "exhibits", "audio", "videos", "courses"];
  for (const dir of fallbackDirs) {
    const candidate = path.join(ROOT_UPLOAD_DIR, dir, safeName);
    if (fs.existsSync(candidate)) {
      return res.sendFile(candidate);
    }
  }
  return next();
});

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "Wakheel Backend API",
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use("/api/auth", authRoutes);
app.use("/api/citizen", citizenRoutes);
app.use("/api/advocate", advocateRoutes);
app.use("/api/copilot", copilotRoutes);
app.use("/api/cs", csRoutes);
app.use("/api/ca", caRoutes);
app.use("/api/dsc-challan", challanDscRoutes);
app.use("/api/board-dossier", boardDossierRoutes);
app.use("/api/due-diligence", dueDiligenceRoutes);
app.use("/api/statutory-notices", statutoryNoticeRoutes);
app.use("/api/mdp-governance", mdpGovernanceRoutes);
app.use("/api/academy", academyRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/pdf", pdfRoutes);
app.use("/api/news", newsRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.stack);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

let PORT = Number(process.env.PORT) || 5000;

const server = http.createServer(app);
initWebSocketServer(server);

const startServer = (portToTry) => {
  server.listen(portToTry, () => {
    console.log(`🚀 Wakheel Server running on http://localhost:${portToTry}`);
    // Run initial Politics & Courts agentic news cycle shortly after boot, then every 15 minutes
    setTimeout(() => {
      runNewsAgentCycle().catch((err) =>
        console.warn("[NewsAgent] Initial cycle failed:", err.message)
      );
    }, 3000);
    setInterval(() => {
      runNewsAgentCycle().catch((err) =>
        console.warn("[NewsAgent] Scheduled cycle failed:", err.message)
      );
    }, 15 * 60 * 1000);
  });
};

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.warn(`⚠️ Port ${PORT} is already in use or reserved by Windows. Trying port ${PORT + 1}...`);
    PORT = PORT + 1;
    startServer(PORT);
  } else {
    console.error("Server listen error:", err);
  }
});

startServer(PORT);
