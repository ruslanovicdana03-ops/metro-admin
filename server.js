
const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static("public"));
app.use(express.json());

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

app.post("/api/login", (req, res) => {
  const { password } = req.body || {};

  if (!ADMIN_PASSWORD) {
    return res.status(503).json({
      success: false,
      message: "Admin password is not configured"
    });
  }

  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({
      success: false,
      message: "Wrong password"
    });
  }

  res.json({ success: true });
});

const players = new Map();

wss.on("connection", (ws) => {
  const id = Date.now().toString() + Math.random();

  players.set(id, ws);

  ws.send(JSON.stringify({
    type: "connected",
    id
  }));

  ws.on("close", () => {
    players.delete(id);
  });
});

app.get("/api/status", (req, res) => {
  res.json({
    online: players.size,
    status: "online"
  });
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("METRO ADMIN server started");
});
