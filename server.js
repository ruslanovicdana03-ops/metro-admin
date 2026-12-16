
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
const OWNER_NAME = "danya728228";

if (!ADMIN_PASSWORD) {
    console.error("ADMIN_PASSWORD is missing!");
    process.exit(1);
}

const players = new Map();
const adminTokens = new Set();
const world = {
    objects: [],
    trainSpeed: 0,
    weather: "clear",
    godMode: false
};

function send(ws, data) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
    }
}

function broadcast(data) {
    for (const player of players.values()) {
        send(player.ws, data);
    }
}

app.post("/api/login", (req, res) => {
    const password = req.body?.password;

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

    if (url.pathname === "/admin" && token && adminTokens.has(token)) {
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

            if (!data || typeof data !== "object") return;

            if (data.type === "announcement") {
                if (typeof data.message !== "string") return;

                broadcast({
                    type: "announcement",
                    message: data.message.slice(0, 300)
                });
            }
        });

        return;
    }

    const id = crypto.randomUUID();

    const player = {
        ws,
        id,
        name: "Игрок",
        x: 0,
        y: 0,
        z: 0
    };

    players.set(id, player);

    send(ws, {
        type: "connected",
        id,
        players: [...players.values()].map(p => ({
            id: p.id,
            name: p.name,
            x: p.x,
            y: p.y,
            z: p.z
        })),
        world
    });

    broadcast({
        type: "player_joined",
        id,
        name: player.name
    });

    ws.on("message", raw => {
        let data;

        try {
            data = JSON.parse(raw);
        } catch {
            return;
        }

        if (!data || typeof data !== "object") return;

        if (data.type === "join" &&
            typeof data.name === "string") {
            player.name = data.name.slice(0, 24);
            broadcast({
                type: "player_name",
                id,
                name: player.name
            });
        }

        if (data.type === "position") {
            const { x, y, z } = data;

            if (![x, y, z].every(Number.isFinite)) return;

            player.x = Math.max(-100, Math.min(100, x));
            player.y = Math.max(0, Math.min(100, y));
            player.z = Math.max(-100, Math.min(100, z));

            broadcast({
                type: "player_position",
                id,
                x: player.x,
                y: player.y,
                z: player.z
            });
        }
    });

    ws.on("close", () => {
        players.delete(id);
        broadcast({
            type: "player_left",
            id
        });
    });
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
    console.log("METRO PLAYER server started");
});
