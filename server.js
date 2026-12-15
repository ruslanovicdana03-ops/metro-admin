
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json());

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
  throw new Error("ADMIN_PASSWORD environment variable is required");
}

const sessions = new Set();
const players = [];
const announcements = [];

function requireAdmin(req, res, next) {
  const token = req.headers.authorization;

  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
}

app.get("/", (req, res) => {
  res.send("METRO SERVER ONLINE");
});

app.post("/api/login", (req, res) => {
  const { password } = req.body;

  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Wrong password" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  sessions.add(token);

  res.json({ success: true, token });
});

app.get("/api/players", requireAdmin, (req, res) => {
  res.json(players);
});

app.post("/api/register", (req, res) => {
  const { name } = req.body;

  if (!name || typeof name !== "string" || name.length > 30) {
    return res.status(400).json({ error: "Invalid name" });
  }

  const player = {
    id: crypto.randomUUID(),
    name,
    online: true,
    joined: new Date().toISOString()
  };

  players.push(player);
  res.json(player);
});

app.post("/api/announcement", requireAdmin, (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== "string" || message.length > 500) {
    return res.status(400).json({ error: "Invalid message" });
  }

  announcements.push({
    id: crypto.randomUUID(),
    message,
    date: new Date().toISOString()
  });

  res.json({ success: true });
});

app.get("/api/announcements", (req, res) => {
  res.json(announcements);
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("METRO SERVER running on port " + PORT);
});

