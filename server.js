
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);

const wss = new WebSocket.Server({
  noServer: true,
  maxPayload: 16 * 1024
});

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
  console.error("ADMIN_PASSWORD is missing!");
  process.exit(1);
}

app.use(express.json({ limit: "32kb" }));
app.use(express.static("public"));

const players = new Map();
const adminTokens = new Map();
const announcements = [];

const TOKEN_LIFETIME = 12 * 60 * 60 * 1000;
const MAX_ANNOUNCEMENTS = 50;

function send(ws, data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function broadcastAdmins(data) {
  wss.clients.forEach(ws => {
    if (ws.role === "admin") send(ws, data);
  });
}

function broadcastPlayers(data) {
  players.forEach(player => send(player.ws, data));
}

function getToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ")
    ? header.slice(7)
    : "";
}

function isAdmin(req) {
  const token = getToken(req);
  const expires = adminTokens.get(token);

  if (!expires || expires < Date.now()) {
    adminTokens.delete(token);
    return false;
  }

  return true;
}

function adminOnly(req, res, next) {
  if (!isAdmin(req)) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized"
    });
  }

  next();
}

function getPlayerList() {
  return Array.from(players.values()).map(p => ({
    id: p.id,
    name: p.name,
    connectedAt: p.connectedAt,
    status: p.status
  }));
}

// LOGIN

app.post("/api/login", (req, res) => {
  const password = req.body?.password;

  if (typeof password !== "string" ||
      password !== ADMIN_PASSWORD) {
    return res.status(401).json({
      success: false,
      message: "Wrong password"
    });
  }

  const token = crypto.randomBytes(32).toString("hex");

  adminTokens.set(token, Date.now() + TOKEN_LIFETIME);

  res.json({
    success: true,
    token,
    expiresIn: TOKEN_LIFETIME
  });
});

// SERVER STATUS

app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    status: "online",
    online: players.size,
    admins: Array.from(wss.clients)
      .filter(ws => ws.role === "admin").length,
    uptime: Math.floor(process.uptime()),
    announcements: announcements.length
  });
});

// PLAYER LIST

app.get("/api/players", adminOnly, (req, res) => {
  res.json({
    success: true,
    players: getPlayerList()
  });
});

// ANNOUNCEMENTS

app.get("/api/announcements", adminOnly, (req, res) => {
  res.json({
    success: true,
    announcements
  });
});

app.post("/api/announcement", adminOnly, (req, res) => {
  const message = req.body?.message;

  if (typeof message !== "string" ||
      !message.trim() || message.length > 300) {
    return res.status(400).json({
      success: false,
      message: "Invalid announcement"
    });
  }

  const announcement = {
    id: crypto.randomUUID(),
    message: message.trim(),
    time: Date.now()
  };

  announcements.push(announcement);

  if (announcements.length > MAX_ANNOUNCEMENTS) {
    announcements.shift();
  }

  broadcastPlayers({
    type: "announcement",
    ...announcement
  });

  broadcastAdmins({
    type: "announcement_sent",
    ...announcement
  });

  res.json({
    success: true,
    announcement
  });
});

// ADMIN COMMANDS

app.post("/api/command", adminOnly, (req, res) => {
  const { command, playerId } = req.body || {};

  const allowed = ["stop", "resume", "kick"];

  if (!allowed.includes(command)) {
    return res.status(400).json({
      success: false,
      message: "Unknown command"
    });
  }

  if (command === "stop" || command === "resume") {
    broadcastPlayers({ type: command });
  } else {
    const player = players.get(playerId);

    if (!player) {
      return res.status(404).json({
        success: false,
        message: "Player not found"
      });
    }

    send(player.ws, { type: "kick" });
    player.ws.close(1000, "Kicked by admin");
  }

  res.json({ success: true });
});

// WEBSOCKET CONNECTION

server.on("upgrade", (request, socket, head) => {
  let url;

  try {
    url = new URL(request.url, "http://localhost");
  } catch {
    socket.destroy();
    return;
  }

  if (url.pathname === "/admin") {
    const token = url.searchParams.get("token");
    const expires = adminTokens.get(token);

    if (!expires || expires < Date.now()) {
      socket.destroy();
      return;
    }

    request.role = "admin";
  } else if (url.pathname === "/player") {
    request.role = "player";
  } else {
    socket.destroy();
    return;
  }

  wss.handleUpgrade(request, socket, head, ws => {
    wss.emit("connection", ws, request);
  });
});

// CONNECTION HANDLER

wss.on("connection", (ws, request) => {
  ws.isAlive = true;

  ws.on("pong", () => {
    ws.isAlive = true;
  });

  if (request.role === "admin") {
    ws.role = "admin";

    send(ws, {
      type: "admin_connected",
      online: players.size,
      players: getPlayerList()
    });

    ws.on("message", raw => {
      let data;

      try {
        data = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (data.type === "stop_all") {
        broadcastPlayers({ type: "stop" });
      }

      if (data.type === "resume_all") {
        broadcastPlayers({ type: "resume" });
      }

      if (data.type === "announcement" &&
          typeof data.message === "string" &&
          data.message.trim() &&
          data.message.length <= 300) {

        const announcement = {
          id: crypto.randomUUID(),
          message: data.message.trim(),
          time: Date.now()
        };

        announcements.push(announcement);

        if (announcements.length > MAX_ANNOUNCEMENTS) {
          announcements.shift();
        }

        broadcastPlayers({
          type: "announcement",
          ...announcement
        });
      }
    });

    return;
  }

  if (request.role === "player") {
    ws.role = "player";

    const id = crypto.randomUUID();

    const player = {
      id,
      ws,
      name: "Player",
      status: "online",
      connectedAt: Date.now()
    };

    players.set(id, player);

    send(ws, {
      type: "connected",
      id,
      server: "METRO ADMIN"
    });

    broadcastAdmins({
      type: "player_joined",
      player: {
        id,
        name: player.name,
        status: player.status
      },
      online: players.size
    });

    ws.on("message", raw => {
      let data;

      try {
        data = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (data.type === "player_info" &&
          typeof data.name === "string") {

        player.name = data.name.trim().slice(0, 30) || "Player";

        broadcastAdmins({
          type: "player_updated",
          player: {
            id,
            name: player.name,
            status: player.status
          }
        });
      }

      if (data.type === "status" &&
          typeof data.status === "string") {

        player.status = data.status.slice(0, 30);

        broadcastAdmins({
          type: "player_updated",
          player: {
            id,
            name: player.name,
            status: player.status
          }
        });
      }

      if (data.type === "game_state") {
        broadcastAdmins({
          type: "game_state",
          playerId: id,
          state: data.state
        });
      }
    });

    ws.on("close", () => {
      players.delete(id);

      broadcastAdmins({
        type: "player_left",
        id,
        online: players.size
      });
    });

    return;
  }
});

// CONNECTION CHECK

const heartbeat = setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) {
      ws.terminate();
      return;
    }

    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

wss.on("close", () => {
  clearInterval(heartbeat);
});

// CLEAN EXPIRED TOKENS

setInterval(() => {
  const now = Date.now();

  for (const [token, expires] of adminTokens) {
    if (expires < now) {
      adminTokens.delete(token);
    }
  }
}, 60000);

server.listen(PORT, "0.0.0.0", () => {
  console.log("METRO ADMIN server started");
  console.log("Port:", PORT);
});
