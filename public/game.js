
"use strict";

/* =====================================
   METRO PLAYER 3D ULTIMATE V4
===================================== */

let scene, camera, renderer;
let player, train, clock;
let firstPerson = false;
let jumping = false;
let verticalVelocity = 0;
let animationId = null;
let passengers = [];
let doors = [];

const keys = {
    forward: false,
    back: false,
    left: false,
    right: false
};

const WORLD = {
    speed: 5.5,
    gravity: 19,
    jumpPower: 7.5,
    floorY: 0.35
};

let materials = {};

function showStatus(text) {
    const el = document.getElementById("message");
    if (el) el.textContent = text;
}

function mat(color, roughness = 0.7, metalness = 0) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness
    });
}

function box(w, h, d, x, y, z, material, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function cylinder(r, h, x, y, z, material, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, h, 24),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

/* =====================================
   INITIALIZATION
===================================== */

function startMetroGame() {
    const canvas = document.getElementById("world");

    if (!window.THREE || !canvas) {
        showStatus("ОШИБКА ЗАГРУЗКИ THREE.JS");
        return;
    }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101923);
    scene.fog = new THREE.Fog(0x101923, 65, 165);

    camera = new THREE.PerspectiveCamera(
        70,
        innerWidth / innerHeight,
        0.1,
        300
    );

    renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
        Math.min(devicePixelRatio || 1, 1.5)
    );

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    clock = new THREE.Clock();

    createMaterials();
    createLighting();
    createStation();
    createRails();
    createTrain();
    createPlayer();
    createPassengers();
    createSigns();
    setupControls();

    resizeGame();

    window.addEventListener("resize", resizeGame);

    camera.position.set(-7, 4, 18);
    camera.lookAt(-7, 1.5, 10);

    showStatus("METRO PLAYER 3D V4");

    animate();

    console.log("METRO PLAYER V4 READY");
}

/* =====================================
   MATERIALS
===================================== */

function createMaterials() {
    materials.floor = mat(0x777d83, 0.8);
    materials.wall = mat(0xb0b4b8, 0.85);
    materials.dark = mat(0x121b24, 0.6);
    materials.metal = mat(0x87939c, 0.25, 0.85);
    materials.yellow = mat(0xffc629);
    materials.train = mat(0x155b8d, 0.25, 0.6);
    materials.black = mat(0x090e13, 0.35);
    materials.white = mat(0xe6e8e9, 0.35);

    materials.glass = new THREE.MeshPhysicalMaterial({
        color: 0x76b7d5,
        metalness: 0.35,
        roughness: 0.12,
        transparent: true,
        opacity: 0.78
    });

    materials.light = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 2
    });
}

/* =====================================
   LIGHTING
===================================== */

function createLighting() {
    scene.add(
        new THREE.HemisphereLight(
            0xc8ddf5,
            0x28212a,
            1.7
        )
    );

    const main = new THREE.DirectionalLight(
        0xffe8d0,
        2
    );

    main.position.set(-15, 28, 15);
    main.castShadow = true;
    main.shadow.mapSize.set(1024, 1024);
    main.shadow.camera.left = -35;
    main.shadow.camera.right = 35;
    main.shadow.camera.top = 35;
    main.shadow.camera.bottom = -35;

    scene.add(main);

    for (let z = -48; z <= 48; z += 16) {
        const light = new THREE.PointLight(
            0xffe8cf,
            18,
            24
        );

        light.position.set(0, 10.5, z);
        scene.add(light);
    }
}

/* =====================================
   STATION
===================================== */

function createStation() {
    box(34, 0.5, 120, 0, -0.3, 0, materials.floor);

    box(0.8, 13, 120, -17, 6, 0, materials.wall);
    box(0.8, 13, 120, 17, 6, 0, materials.wall);

    box(34, 0.7, 120, 0, 13, 0, materials.dark);

    // Platforms
    box(8, 0.45, 120, -7, 0.1, 0, materials.wall);
    box(8, 0.45, 120, 7, 0.1, 0, materials.wall);

    // Safety lines
    for (const x of [-3, 3]) {
        box(
            0.25, 0.07, 120,
            x, 0.35, 0,
            materials.yellow
        );
    }

    // Wall details
    for (let z = -54; z <= 54; z += 9) {
        for (const x of [-16.5, 16.5]) {
            box(
                0.12, 0.5, 8,
                x, 4, z,
                materials.yellow
            );
        }
    }

    // Columns
    for (let z = -48; z <= 48; z += 16) {
        for (const x of [-12, 12]) {
            box(
                1.2, 10.5, 1.2,
                x, 5, z,
                materials.metal
            );

            box(
                1.7, 0.4, 1.7,
                x, 10.4, z,
                materials.dark
            );
        }
    }

    // Ceiling lamps
    for (let z = -48; z <= 48; z += 12) {
        box(
            5, 0.12, 1.5,
            0, 12.55, z,
            materials.light
        );
    }
}

/* =====================================
   RAILWAY
===================================== */

function createRails() {
    const sleepers = mat(0x493b31);
    const gravel = mat(0x34383b);

    box(5.5, 0.15, 120, 0, -0.08, 0, gravel);

    for (let z = -58; z <= 58; z += 1.8) {
        box(
            5, 0.2, 0.38,
            0, -0.03, z,
            sleepers
        );
    }

    for (const x of [-1.5, 1.5]) {
        box(
            0.18, 0.22, 120,
            x, 0.15, 0,
            materials.metal
        );
    }
}

/* =====================================
   TRAIN
===================================== */

function createTrain() {
    train = new THREE.Group();
    scene.add(train);

    box(5.2, 3.3, 25, 0, 2.15, 0, materials.train, train);
    box(5.35, 0.65, 25.3, 0, 0.65, 0, materials.dark, train);
    box(5, 0.3, 24.5, 0, 3.95, 0, materials.metal, train);

    box(2.5, 0.18, 7, 0, 4.17, -3, materials.dark, train);

    for (const side of [-1, 1]) {
        for (let z = -10; z <= 10; z += 5) {
            box(
                0.045, 1.25, 3.4,
                side * 2.625, 2.75, z,
                materials.glass,
                train
            );
        }

        // Doors with two sliding panels
        for (const z of [-5, 5]) {
            const doorGroup = new THREE.Group();
            doorGroup.position.set(side * 2.68, 1.95, z);
            train.add(doorGroup);

            const leftDoor = box(
                0.08, 2.25, 0.45,
                0, 0, -0.24,
                materials.dark,
                doorGroup
            );

            const rightDoor = box(
                0.08, 2.25, 0.45,
                0, 0, 0.24,
                materials.dark,
                doorGroup
            );

            doors.push({
                left: leftDoor,
                right: rightDoor,
                progress: 0,
                open: false
            });
        }

        box(
            0.04, 0.17, 24,
            side * 2.65, 1.25, 0,
            materials.yellow,
            train
        );

        for (const z of [-9, 9]) {
            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.48, 0.48, 0.32, 24
                ),
                materials.black
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(side * 2.55, 0.48, z);
            train.add(wheel);
        }
    }

    // Front nose
    const nose = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 20),
        materials.train
    );

    nose.scale.set(2.6, 1.65, 1.15);
    nose.position.set(0, 2.15, 12.2);
    train.add(nose);

    // Windshield
    box(3.8, 1.15, 0.08, 0, 2.95, 12.78, materials.black, train);
    box(3.55, 0.91, 0.04, 0, 2.97, 12.84, materials.glass, train);

    // Front lights
    for (const x of [-1.85, 1.85]) {
        box(
            0.55, 0.32, 0.13,
            x, 1.35, 12.9,
            materials.light,
            train
        );

        const lamp = new THREE.PointLight(0xffffff, 4, 12);
        lamp.position.set(x, 1.35, 13.5);
        train.add(lamp);
    }

    box(4.2, 0.4, 0.25, 0, 0.85, 12.95, materials.dark, train);

    train.position.set(0, 0, -27);
}

/* =====================================
   PLAYER
===================================== */

function createPlayer() {
    player = new THREE.Group();
    scene.add(player);

    const clothes = mat(0x245b99);
    const skin = mat(0xc99576);
    const pants = mat(0x202b39);
    const shoes = mat(0x10151b);
    const hair = mat(0x29201b);

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.36, 0.72, 5, 12),
        clothes
    );

    body.position.y = 1.2;
    player.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 24, 24),
        skin
    );

    head.position.y = 2.05;
    player.add(head);

    const hairMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.275, 20, 12),
        hair
    );

    hairMesh.scale.set(1, 0.48, 1);
    hairMesh.position.y = 2.2;
    player.add(hairMesh);

    player.userData.limbs = [];

    for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.11, 0.55, 4, 10),
            clothes
        );

        arm.position.set(side * 0.46, 1.3, 0);
        player.add(arm);

        const leg = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.14, 0.52, 4, 10),
            pants
        );

        leg.position.set(side * 0.19, 0.45, 0);
        player.add(leg);

        player.userData.limbs.push({
            mesh: arm,
            type: "arm",
            side
        });

        player.userData.limbs.push({
            mesh: leg,
            type: "leg",
            side
        });

        const hand = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 12, 12),
            skin
        );

        hand.position.set(side * 0.48, 0.91, 0);
        player.add(hand);

        const shoe = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.17, 0.48),
            shoes
        );

        shoe.position.set(side * 0.19, 0.12, -0.08);
        player.add(shoe);
    }

    player.position.set(-7, WORLD.floorY, 10);
}

/* =====================================
   PASSENGERS
===================================== */

function createPassengers() {
    const colors = [
        0x3b6fa2,
        0x7d453b,
        0x384b40,
        0x806c9b,
        0x9b743c,
        0x454e5b
    ];

    for (let i = 0; i < 8; i++) {
        const person = new THREE.Group();

        const shirt = mat(colors[i % colors.length]);
        const skin = mat(0xc99576);

        const body = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.29, 0.65, 4, 10),
            shirt
        );

        body.position.y = 1.1;
        person.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.23, 16, 16),
            skin
        );

        head.position.y = 1.85;
        person.add(head);

        for (const side of [-1, 1]) {
            box(
                0.18, 0.65, 0.2,
                side * 0.15, 0.35, 0,
                materials.dark,
                person
            );
        }

        person.position.set(
            -7 + (i % 2) * 2,
            WORLD.floorY,
            -42 + i * 11
        );

        person.userData.phase = i * 1.7;
        passengers.push(person);
        scene.add(person);
    }
}

/* =====================================
   SIGNS
===================================== */

function createTextTexture(text, background, color) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.fillStyle = color;
    ctx.font = "bold 100px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 512, 128);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
}

function createSigns() {
    const signs = [
        ["ЦЕНТРАЛЬНАЯ", -22],
        ["ВЫХОД", 25]
    ];

    for (const [text, z] of signs) {
        box(8, 1.8, 0.25, 0, 9, z, materials.dark);

        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(7.7, 1.5),
            new THREE.MeshBasicMaterial({
                map: createTextTexture(text, "#12324d", "#ffffff")
            })
        );

        sign.position.set(0, 9, z + 0.15);
        scene.add(sign);
    }
}

/* =====================================
   CONTROLS
===================================== */

function setupControls() {
    const map = {
        w: "forward",
        arrowup: "forward",
        s: "back",
        arrowdown: "back",
        a: "left",
        arrowleft: "left",
        d: "right",
        arrowright: "right"
    };

    window.addEventListener("keydown", event => {
        const key = event.key.toLowerCase();

        if (map[key]) {
            keys[map[key]] = true;
            event.preventDefault();
        }

        if (key === " " && !event.repeat) {
            jump();
            event.preventDefault();
        }
    });

    window.addEventListener("keyup", event => {
        const key = event.key.toLowerCase();

        if (map[key]) {
            keys[map[key]] = false;
        }
    });

    window.addEventListener("blur", clearKeys);

    document.querySelectorAll("[data-move]").forEach(button => {
        const direction = button.dataset.move;

        button.addEventListener("pointerdown", event => {
            event.preventDefault();
            keys[direction] = true;

            if (button.setPointerCapture) {
                button.setPointerCapture(event.pointerId);
            }
        });

        const release = () => {
            keys[direction] = false;
        };

        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
    });

    const cameraButton = document.getElementById("cameraToggle");

    if (cameraButton) {
        cameraButton.addEventListener("click", toggleCamera);
    }

    const jumpButton = document.getElementById("jumpButton");

    if (jumpButton) {
        jumpButton.addEventListener("click", jump);
    }
}

function clearKeys() {
    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });
}

function toggleCamera() {
    firstPerson = !firstPerson;

    if (player) {
        player.visible = !firstPerson;
    }

    const button = document.getElementById("cameraToggle");

    if (button) {
        button.textContent = firstPerson ? "1 ЛИЦО" : "КАМЕРА";
    }
}

/* =====================================
   JUMP PHYSICS
===================================== */

function jump() {
    if (!player || jumping) return;

    jumping = true;
    verticalVelocity = WORLD.jumpPower;
}

/* =====================================
   COLLISION AND MOVEMENT
===================================== */

function updatePlayer(delta) {
    let dx = 0;
    let dz = 0;

    if (keys.forward) dz -= 1;
    if (keys.back) dz += 1;
    if (keys.left) dx -= 1;
    if (keys.right) dx += 1;

    const moving = dx !== 0 || dz !== 0;

    if (moving) {
        const length = Math.hypot(dx, dz);
        dx /= length;
        dz /= length;

        const oldX = player.position.x;
        const oldZ = player.position.z;

        const nextX = oldX + dx * WORLD.speed * delta;
        const nextZ = oldZ + dz * WORLD.speed * delta;

        // Only walk on the two platforms.
        const side = oldX < 0 ? -1 : 1;

        const minX = side < 0 ? -15.8 : 3.8;
        const maxX = side < 0 ? -3.8 : 15.8;

        player.position.x = THREE.MathUtils.clamp(
            nextX,
            minX,
            maxX
        );

        player.position.z = THREE.MathUtils.clamp(
            nextZ,
            -58,
            58
        );

        // Correct direction of character rotation.
        player.rotation.y = Math.atan2(-dx, dz);

        // Train collision safety.
        const inTrainZone =
            player.position.z > -41 &&
            player.position.z < -12.5 &&
            Math.abs(player.position.x) < 3.3;

        if (inTrainZone) {
            player.position.x = oldX;
            player.position.z = oldZ;
        }
    }

    // Jump physics
    if (jumping) {
        verticalVelocity -= WORLD.gravity * delta;
        player.position.y += verticalVelocity * delta;

        if (player.position.y <= WORLD.floorY) {
            player.position.y = WORLD.floorY;
            verticalVelocity = 0;
            jumping = false;
        }
    } else if (!moving) {
        player.position.y = WORLD.floorY;
    }

    // Walking animation
    const t = clock.elapsedTime;

    for (const limb of player.userData.limbs) {
        if (moving && !jumping) {
            const swing = Math.sin(t * 9) * 0.45;

            limb.mesh.rotation.x =
                swing * (limb.type === "arm" ? -1 : 1) *
                limb.side;
        } else {
            limb.mesh.rotation.x *= 0.8;
        }
    }

    const speedText = document.getElementById("speed");

    if (speedText) {
        speedText.textContent = moving ? "5 км/ч" : "0 км/ч";
    }
}

/* =====================================
   CAMERA
===================================== */

function updateCamera(delta) {
    if (firstPerson) {
        const forward = new THREE.Vector3(0, 0, -1)
            .applyQuaternion(player.quaternion);

        const target = new THREE.Vector3(
            player.position.x,
            player.position.y + 2.05,
            player.position.z
        );

        camera.position.lerp(
            target,
            1 - Math.exp(-12 * delta)
        );

        const lookTarget = camera.position.clone().add(
            forward.multiplyScalar(10)
        );

        camera.lookAt(lookTarget);
    } else {
        const offset = new THREE.Vector3(0, 4.1, 7.5);

        offset.applyQuaternion(player.quaternion);

        const target = player.position.clone().add(offset);

        camera.position.lerp(
            target,
            1 - Math.exp(-5 * delta)
        );

        camera.lookAt(
            player.position.x,
            player.position.y + 1.25,
            player.position.z
        );
    }
}

/* =====================================
   PASSENGER ANIMATION
===================================== */

function updatePassengers() {
    const t = clock.elapsedTime;

    for (const person of passengers) {
        person.position.y =
            WORLD.floorY +
            Math.sin(t * 1.4 + person.userData.phase) * 0.025;
    }
}

/* =====================================
   DOOR ANIMATION
===================================== */

function updateDoors(delta) {
    for (const door of doors) {
        const target = door.open ? 0.48 : 0;

        door.progress = THREE.MathUtils.damp(
            door.progress,
            target,
            3,
            delta
        );

        door.left.position.z = -0.24 - door.progress;
        door.right.position.z = 0.24 + door.progress;
    }
}

/* =====================================
   GAME LOOP
===================================== */

function animate() {
    animationId = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    updatePlayer(delta);
    updateCamera(delta);
    updatePassengers();
    updateDoors(delta);

    renderer.render(scene, camera);
}

/* =====================================
   RESIZE
===================================== */

function resizeGame() {
    if (!renderer || !camera) return;

    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(innerWidth, innerHeight);
}

/* =====================================
   START
===================================== */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startMetroGame,
        { once: true }
    );
} else {
    startMetroGame();
}
