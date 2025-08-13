import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import urlRouter from "./routes/url.js";

dotenv.config();

const app = express();

// Security & parsing
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(morgan("tiny"));

// CORS (allow multiple origins via env)
const allowed = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowed.length === 0 || allowed.includes(origin)) return cb(null, true);
    return cb(new Error("Not allowed by CORS"));
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
  max: parseInt(process.env.RATE_LIMIT_MAX || "30", 10),
  standardHeaders: true,
  legacyHeaders: false
});
app.use("/api/", limiter);

// Health
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// API routes
app.use("/api", urlRouter);

// Redirect route (must be last)
import Url from "./models/Url.js";
app.get("/:code", async (req, res) => {
  try {
    const doc = await Url.findOne({ code: req.params.code });
    if (!doc) return res.status(404).send("Link not found");
    // optional: increment clicks
    doc.clicks += 1;
    await doc.save();
    return res.redirect(doc.longUrl);
  } catch (e) {
    return res.status(500).send("Server error");
  }
});

const PORT = process.env.PORT || 8080;

// DB + start
(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, { dbName: "urlshortener" });
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`API running on :${PORT}`));
  } catch (err) {
    console.error("Failed to start:", err);
    process.exit(1);
  }
})();
