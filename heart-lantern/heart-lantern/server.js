/* Heart Lantern 心燈 — Full-Stack Node.js + Express Backend */
"use strict";

const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "database.json");
// No default password: the admin delete route stays off until ADMIN_SECRET is set.
const ADMIN_SECRET = process.env.ADMIN_SECRET || "";
const VALID_KEY = /^[\w-]{8,80}$/;

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadDB() {
  try {
    if (fs.existsSync(DB_FILE)) {
      return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
    }
  } catch (err) {
    console.error("Failed to read DB, initializing fresh store:", err);
  }
  return { users: {}, lanterns: [] };
}

let db = loadDB();
let saveTimeout = null;

function saveDB() {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const tmp = DB_FILE + ".tmp";
    fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8", (err) => {
      if (!err) fs.rename(tmp, DB_FILE, () => {});
    });
  }, 150);
}

function getUserBucket(syncKey) {
  const cleanKey = syncKey;
  if (!Object.prototype.hasOwnProperty.call(db.users, cleanKey)) {
    db.users[cleanKey] = {
      checkins: {},
      exams: [],
      quests: {},
      xp: 0,
      pomo: {},
      chat: [],
      updatedAt: Date.now()
    };
    saveDB();
  }
  return db.users[cleanKey];
}

// Server-side safety check against student IDs, phone numbers & slurs
const PII_OR_ABUSE = /\b([sS]?1[0-4]\d{5,6}|09\d{2}[-\s]?\d{3}[-\s]?\d{3})\b|(fuck|bitch|slut|whore|kys|幹你娘|靠北|去死|白痴|智障)/i;

app.use(express.json({ limit: "1mb" }));

// Serve only the website's own folders. Never serve the project root: it holds data/database.json.
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/js", express.static(path.join(__dirname, "js")));

// Sync codes must be long and plain.
app.use(["/api/state", "/api/chat"], (req, res, next) => {
  const key = String(req.headers["x-sync-key"] || req.query.key || (req.body && req.body.key) || "");
  if (!VALID_KEY.test(key) || key in Object.prototype) return res.status(400).json({ error: "Bad sync key" });
  req.syncKey = key;
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get("/api/state", (req, res) => {
  const user = getUserBucket(req.syncKey);
  res.json({
    checkins: user.checkins,
    exams: user.exams,
    quests: user.quests,
    xp: user.xp,
    pomo: user.pomo,
    chat: user.chat
  });
});

app.post("/api/state", (req, res) => {
  const user = getUserBucket(req.syncKey);
  const body = req.body || {};

  if (body.checkins && typeof body.checkins === "object") {
    user.checkins = Object.assign({}, user.checkins, body.checkins);
  }
  if (Array.isArray(body.exams)) {
    user.exams = body.exams.slice(0, 50);
  }
  if (body.quests && typeof body.quests === "object") {
    user.quests = Object.assign({}, user.quests, body.quests);
  }
  if (typeof body.xp === "number") {
    user.xp = Math.max(user.xp || 0, body.xp);
  }
  if (body.pomo && typeof body.pomo === "object") {
    user.pomo = Object.assign({}, user.pomo, body.pomo);
  }
  user.updatedAt = Date.now();
  saveDB();
  res.json({ ok: true, updatedAt: user.updatedAt });
});

app.post("/api/chat", (req, res) => {
  const user = getUserBucket(req.syncKey);

  if (req.body && req.body.reset) {
    user.chat = [];
  } else if (Array.isArray(req.body.chat)) {
    user.chat = req.body.chat.slice(-60);
  }
  user.updatedAt = Date.now();
  saveDB();
  res.json({ ok: true, count: user.chat.length });
});

// Get shared community lanterns (excluding hidden ones)
app.get("/api/lanterns", (req, res) => {
  const visible = db.lanterns.filter((l) => !l.hidden).slice(0, 100).map(({ token, ...l }) => l);
  res.json({ lanterns: visible });
});

// Create new lantern with privacy/safety validation
app.post("/api/lanterns", (req, res) => {
  const { tag, text, handle } = req.body || {};
  const cleanText = String(text || "").trim();
  if (cleanText.length < 3) {
    return res.status(400).json({ error: "Lantern text too short" });
  }
  if (PII_OR_ABUSE.test(cleanText)) {
    return res.status(400).json({ error: "Contains personal ID, phone number, or inappropriate language." });
  }
  const lantern = {
    id: "srv_" + crypto.randomBytes(8).toString("hex"),
    token: crypto.randomBytes(16).toString("hex"),
    tag: String(tag || "Venting").slice(0, 32),
    text: cleanText.slice(0, 400),
    handle: String(handle || "Quiet Lantern").slice(0, 40),
    ts: Date.now(),
    light: 0,
    reports: 0,
    hidden: false
  };
  db.lanterns.unshift(lantern);
  db.lanterns = db.lanterns.slice(0, 150);
  saveDB();
  const { token, ...shown } = lantern;
  res.json({ ok: true, lantern: shown, token });
});

// The author can remove their own lantern with the token they got when posting
app.delete("/api/lanterns/:id", (req, res) => {
  const given = req.headers["x-delete-token"];
  const before = db.lanterns.length;
  db.lanterns = db.lanterns.filter((l) => !(l.id === req.params.id && l.token && l.token === given));
  saveDB();
  res.json({ ok: before !== db.lanterns.length });
});

// Light a lantern with a hug
app.post("/api/lanterns/:id/light", (req, res) => {
  const item = db.lanterns.find((l) => l.id === req.params.id);
  if (item) {
    item.light = (item.light || 0) + 1;
    saveDB();
  }
  res.json({ ok: true, light: item ? item.light : 1 });
});

// Report inappropriate lantern (auto-hides after 3 reports)
app.post("/api/lanterns/:id/report", (req, res) => {
  const item = db.lanterns.find((l) => l.id === req.params.id);
  if (item) {
    item.reports = (item.reports || 0) + 1;
    if (item.reports >= 3) {
      item.hidden = true;
    }
    saveDB();
  }
  res.json({ ok: true });
});

// Developer / Admin permanent delete endpoint
app.delete("/api/admin/lanterns/:id", (req, res) => {
  const secret = req.headers["x-admin-secret"];
  if (!ADMIN_SECRET || secret !== ADMIN_SECRET) {
    return res.status(403).json({ error: "Invalid developer password" });
  }
  const before = db.lanterns.length;
  db.lanterns = db.lanterns.filter((l) => l.id !== req.params.id);
  saveDB();
  res.json({ ok: true, deleted: before !== db.lanterns.length });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Heart Lantern 心燈 server running at http://localhost:${PORT}`);
});