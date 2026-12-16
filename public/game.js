
"use strict";

let scene, camera, renderer, player;
let running = false;

const keys = {
    forward: false,
    back: false,
    left: false,
    right: false
};

function startMetroGame() {
    const canvas = document.getElementById("world");

    if (!canvas) {
        console.error("METRO: canvas #world не найден");
        return;
    }

    if (!window.THREE) {
        console.error("METRO: Three.js не загружен");
        return;
    }

    try {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x101827);
        scene.fog = new THREE.Fog(0x101827, 30, 100);

        camera = new THREE.PerspectiveCamera(
            70,
            1,
            0.1,
            300
        );

        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            powerPreference: "high-performance"
        });

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 1.5)
        );

        resizeGame();

        scene.add(
            new THREE.HemisphereLight(
                0xffffff,
                0x303040,
                2
            )
        );

        const light = new THREE.DirectionalLight(
            0xffffff,
            2
        );

        light.position.set(10, 20, 10);
        scene.add(light);

        // ПОЛ СТАНЦИИ

        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(100, 100),
            new THREE.MeshStandardMaterial({
                color: 0x454b55,
                roughness: 0.85
            })
        );

        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.1;
        scene.add(floor);

        // СТЕНЫ

        createWall(0, 4, -15, 40, 8, 1);
        createWall(0, 4, 15, 40, 8, 1);
        createWall(-20, 4, 0, 1, 8, 30);
        createWall(20, 4, 0, 1, 8, 30);

        // РЕЛЬСЫ

        for (const z of [-2, 2]) {
            const rail = new THREE.Mesh(
                new THREE.BoxGeometry(100, 0.15, 0.18),
                new THREE.MeshStandardMaterial({
                    color: 0xaaaaaa,
                    metalness: 0.7,
                    roughness: 0.3
                })
            );

            rail.position.set(0, 0.15, z);
            scene.add(rail);
        }

        // ШПАЛЫ

        for (let x = -48; x <= 48; x += 2) {
            const sleeper = new THREE.Mesh(
                new THREE.BoxGeometry(0.25, 0.15, 5),
                new THREE.MeshStandardMaterial({
                    color: 0x302b27
                })
            );

            sleeper.position.set(x, 0.05, 0);
            scene.add(sleeper);
        }

        // ИГРОК

        player = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, 1.3, 0.5),
            new THREE.MeshStandardMaterial({
                color: 0x1689ed
            })
        );

        body.position.y = 1.1;
        player.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.35, 24, 24),
            new THREE.MeshStandardMaterial({
                color: 0xffc99b
            })
        );

        head.position.y = 2;
        player.add(head);

        scene.add(player);

        camera.position.set(0, 4, 7);
        camera.lookAt(0, 1, 0);

        running = true;

        animate();

        console.log("METRO PLAYER 3D: игра запущена");

    } catch (error) {
        console.error("METRO ERROR:", error);
    }
}

function createWall(x, y, z, w, h, d) {
    const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
            color: 0x26374c,
            roughness: 0.8
        })
    );

    wall.position.set(x, y, z);
    scene.add(wall);
}

function resizeGame() {
    if (!renderer || !camera) return;

    const canvas = renderer.domElement;

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
}

function animate() {
    if (!running) return;

    requestAnimationFrame(animate);

    const speed = 0.12;

    if (keys.forward) player.position.z -= speed;
    if (keys.back) player.position.z += speed;
    if (keys.left) player.position.x -= speed;
    if (keys.right) player.position.x += speed;

    player.position.x = THREE.MathUtils.clamp(
        player.position.x, -18, 18
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z, -13, 13
    );

    camera.position.set(
        player.position.x,
        4,
        player.position.z + 7
    );

    camera.lookAt(
        player.position.x,
        1,
        player.position.z
    );

    renderer.render(scene, camera);
}

// УПРАВЛЕНИЕ

document.querySelectorAll("[data-move]").forEach(button => {
    const direction = button.dataset.move;

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        keys[direction] = true;
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(event => {
        button.addEventListener(event, () => {
            keys[direction] = false;
        });
    });
});

window.addEventListener("resize", resizeGame);

window.addEventListener("beforeunload", () => {
    running = false;
});

// АВТОЗАПУСК

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startMetroGame);
} else {
    startMetroGame();
}
