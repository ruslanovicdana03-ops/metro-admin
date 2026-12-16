
const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });

app.use(express.static("public"));
app.use(express.json());

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
  console.error("ADMIN_PASSWORD is missing!");
  process.exit(1);
}

const players = new Map();
const adminTokens = new Set();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

app.post("/api/login", (req, res) => {
  const { password } = req.body || {};

  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({
      success: false,
      message: "Wrong password"
    });
  }

  const token = crypto.randomBytes(32).toString("hex");
  adminTokens.add(token);

  res.json({ success: true, token });
});

app.get("/api/status", (req, res) => {
  res.json({
    online: players.size,
    status: "online"
  });
});

server.on("upgrade", (request, socket, head) => {
  const url = new URL(request.url, "http://localhost");
  const token = url.searchParams.get("token");

  if (token && adminTokens.has(token)) {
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

wss.on("connection", (ws, request) => {
  if (request.role === "admin") {
    ws.role = "admin";
    send(ws, {
      type: "admin_connected",
      online: players.size
    });

    ws.on("message", raw => {
      let data;

      try {
        data = JSON.parse(raw);
      } catch {
        return;
      }

      if (data.type === "stop_all") {
        players.forEach(player => {
          send(player, { type: "stop" });
        });
      }

      if (data.type === "announcement" &&
          typeof data.message === "string") {
        players.forEach(player => {
          send(player, {
            type: "announcement",
            message: data.message.slice(0, 300)
          });
        });
      }
    });

    return;
  }

  if (request.role === "player") {
    const id = crypto.randomUUID();
    players.set(id, ws);

    send(ws, {
      type: "connected",
      id
    });

    ws.on("close", () => {
      players.delete(id);
    });

    return;
  }
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("METRO ADMIN server started");
});
