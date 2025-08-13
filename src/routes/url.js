import { Router } from "express";
import { nanoid } from "nanoid";
import validator from "validator";
import Url from "../models/Url.js";

const router = Router();

/**
 * POST /api/shorten
 * body: { longUrl: string, customCode?: string, expiresInDays?: number }
 */
router.post("/shorten", async (req, res) => {
  try {
    const { longUrl, customCode, expiresInDays } = req.body || {};
    const BASE_URL = process.env.BASE_URL;

    if (!longUrl || !validator.isURL(longUrl, { require_protocol: true })) {
      return res.status(400).json({ error: "Provide a valid URL (include http/https)." });
    }

    let code = (customCode || "").trim();
    if (code && !/^[a-zA-Z0-9_-]{3,32}$/.test(code)) {
      return res.status(400).json({ error: "customCode must be 3-32 chars [a-zA-Z0-9_-]." });
    }
    if (!code) code = nanoid(7);

    // Prevent collisions
    const existing = await Url.findOne({ code });
    if (existing) return res.status(409).json({ error: "This code is already taken." });

    let expiresAt = null;
    if (Number.isFinite(expiresInDays) && expiresInDays > 0 && expiresInDays <= 3650) {
      expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
    }

    const doc = await Url.create({
      code,
      longUrl,
      createdByIp: req.ip,
      expiresAt
    });

    return res.status(201).json({
      code: doc.code,
      longUrl: doc.longUrl,
      shortUrl: `${BASE_URL.replace(/\/$/, "")}/${doc.code}`,
      expiresAt: doc.expiresAt
    });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
});

/**
 * GET /api/lookup/:code  -> returns details (no redirect)
 */
router.get("/lookup/:code", async (req, res) => {
  try {
    const doc = await Url.findOne({ code: req.params.code });
    if (!doc) return res.status(404).json({ error: "Not found" });
    return res.json({
      code: doc.code,
      longUrl: doc.longUrl,
      clicks: doc.clicks,
      createdAt: doc.createdAt,
      expiresAt: doc.expiresAt
    });
  } catch {
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
