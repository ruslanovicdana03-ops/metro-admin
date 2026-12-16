let isOwner = false;
let godMode = false;
let flying = false;

function initAdmin(ownerStatus) {
    isOwner = ownerStatus === true;

    const button = document.getElementById("adminButton");

    if (button) {
        button.style.display = isOwner ? "block" : "none";
    }
}

function toggleAdmin() {
    if (!isOwner) return;

    const panel = document.getElementById("adminPanel");

    if (!panel) return;

    panel.style.display =
        panel.style.display === "block" ? "none" : "block";
}

function toggleGodMode() {
    if (!isOwner) return;

    godMode = !godMode;

    sendAdminCommand("god", {
        enabled: godMode
    });

    notify("GOD MODE: " + (godMode ? "ON" : "OFF"));
}

function toggleFly() {
    if (!isOwner) return;

    flying = !flying;

    sendAdminCommand("fly", {
        enabled: flying
    });

    notify("FLY: " + (flying ? "ON" : "OFF"));
}

function spawnTrain() {
    if (!isOwner) return;

    sendAdminCommand("spawn", {
        type: "train"
    });
}

function spawnBigObject() {
    if (!isOwner) return;

    sendAdminCommand("spawn", {
        type: "big_object"
    });
}

function removeObjects() {
    if (!isOwner) return;

    sendAdminCommand("remove_all", {});
}

function teleportPlayer(x, y, z) {
    if (!isOwner) return;

    sendAdminCommand("teleport", {
        x: x,
        y: y,
        z: z
    });
}

function changeTrainSpeed(speed) {
    if (!isOwner) return;

    sendAdminCommand("train_speed", {
        speed: Number(speed)
    });
}

function changeWeather(weather) {
    if (!isOwner) return;

    sendAdminCommand("weather", {
        weather: weather
    });
}

function sendAdminCommand(command, data) {
    if (!isOwner) return;

    if (!window.metroSocket ||
        window.metroSocket.readyState !== WebSocket.OPEN) {
        notify("Нет подключения к серверу");
        return;
    }

    window.metroSocket.send(JSON.stringify({
        type: "admin",
        command: command,
        data: data
    }));
}

function notify(text) {
    let box = document.getElementById("adminMessage");

    if (!box) {
        box = document.createElement("div");
        box.id = "adminMessage";

        box.style.cssText = `
            position:fixed;
            top:15px;
            left:50%;
            transform:translateX(-50%);
            background:#101a2c;
            border:1px solid #49a8ff;
            padding:12px 20px;
            border-radius:10px;
            color:white;
            z-index:99999;
        `;

        document.body.appendChild(box);
    }

    box.textContent = text;
    box.style.display = "block";
}

console.log("METRO ADMIN SYSTEM LOADED");
