"use strict";

/* ==================================
   METRO PLAYER 3D ULTIMATE V3
================================== */

let scene, camera, renderer;
let player, train;
let firstPerson = false;
let animationId;

const keys = {};
const clock = new THREE.Clock();

const WORLD = {
    width: 34,
    length: 120,
    playerSpeed: 5.5
};

/* ==================================
   INITIALIZATION
================================== */

function startMetroGame() {
    const canvas = document.getElementById("world");

    if (!window.THREE || !canvas) {
        showStatus("ОШИБКА ЗАГРУЗКИ");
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

    resizeGame();

    createLighting();
    createMaterials();
    createStation();
    createRails();
    createTrain();
    createPlayer();
    createPassengers();
    createSigns();
    setupControls();

    camera.position.set(-11, 5, 18);
    camera.lookAt(-7, 1.5, 10);

    showStatus("METRO WORLD ONLINE");

    animate();

    console.log("METRO PLAYER 3D ULTIMATE V3 STARTED");
}

/* ==================================
   LIGHTING
================================== */

let materials = {};

function createLighting() {
    const ambient = new THREE.HemisphereLight(
        0xc8ddf5,
        0x28212a,
        1.7
    );

    scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(
        0xffe8d0,
        2.0
    );

    mainLight.position.set(-15, 28, 15);
    mainLight.castShadow = true;

    mainLight.shadow.mapSize.set(2048, 2048);
    mainLight.shadow.camera.left = -35;
    mainLight.shadow.camera.right = 35;
    mainLight.shadow.camera.top = 35;
    mainLight.shadow.camera.bottom = -35;

    scene.add(mainLight);

    for (let z = -48; z <= 48; z += 16) {
        const light = new THREE.PointLight(
            0xffe8cf,
            22,
            24
        );

        light.position.set(0, 10.5, z);
        scene.add(light);
    }
}

/* ==================================
   MATERIALS
================================== */

function createMaterials() {
    materials.floor = new THREE.MeshStandardMaterial({
        color: 0x777d83,
        roughness: 0.75
    });

    materials.wall = new THREE.MeshStandardMaterial({
        color: 0xb0b4b8,
        roughness: 0.8
    });

    materials.dark = new THREE.MeshStandardMaterial({
        color: 0x121b24,
        roughness: 0.55
    });

    materials.metal = new THREE.MeshStandardMaterial({
        color: 0x87939c,
        metalness: 0.85,
        roughness: 0.25
    });

    materials.yellow = new THREE.MeshStandardMaterial({
        color: 0xffc629,
        roughness: 0.6
    });

    materials.glass = new THREE.MeshPhysicalMaterial({
        color: 0x76b7d5,
        metalness: 0.35,
        roughness: 0.12,
        transparent: true,
        opacity: 0.78
    });

    materials.train = new THREE.MeshPhysicalMaterial({
        color: 0x155b8d,
        metalness: 0.6,
        roughness: 0.24,
        clearcoat: 0.8
    });

    materials.white = new THREE.MeshStandardMaterial({
        color: 0xe6e8e9,
        roughness: 0.3
    });

    materials.black = new THREE.MeshStandardMaterial({
        color: 0x090e13,
        roughness: 0.3
    });

    materials.light = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 2
    });
}

/* ==================================
   OBJECT HELPERS
================================== */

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

function cylinder(radius, height, x, y, z, material, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(
            radius,
            radius,
            height,
            24
        ),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);
    return mesh;
}

/* ==================================
   STATION
================================== */

function createStation() {

    // MAIN FLOOR

    box(
        34, 0.5, 120,
        0, -0.3, 0,
        materials.floor
    );

    // WALLS

    box(0.8, 13, 120, -17, 6, 0, materials.wall);
    box(0.8, 13, 120, 17, 6, 0, materials.wall);

    // CEILING

    box(34, 0.7, 120, 0, 13, 0, materials.dark);

    // PLATFORM

    box(8, 0.45, 120, -7, 0.1, 0, materials.wall);
    box(8, 0.45, 120, 7, 0.1, 0, materials.wall);

    // PLATFORM EDGE

    box(
        0.25, 0.07, 120,
        -3, 0.35, 0,
        materials.yellow
    );

    box(
        0.25, 0.07, 120,
        3, 0.35, 0,
        materials.yellow
    );

    // WALL PANELS

    for (let z = -54; z <= 54; z += 9) {
        box(
            0.12, 0.5, 8,
            -16.5, 4, z,
            materials.yellow
        );

        box(
            0.12, 0.5, 8,
            16.5, 4, z,
            materials.yellow
        );
    }

    // COLUMNS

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

    // CEILING LIGHT PANELS

    for (let z = -48; z <= 48; z += 12) {
        box(
            5, 0.12, 1.5,
            0, 12.55, z,
            materials.light
        );
    }

    // FLOOR DECORATION

    for (let z = -55; z <= 55; z += 5) {
        box(
            7.5, 0.025, 0.035,
            -7, 0.34, z,
            materials.dark
        );
    }
}

/* ==================================
   RAILWAY
================================== */

function createRails() {

    const sleeperMaterial = new THREE.MeshStandardMaterial({
        color: 0x493b31,
        roughness: 0.95
    });

    const gravelMaterial = new THREE.MeshStandardMaterial({
        color: 0x34383b,
        roughness: 1
    });

    box(
        5.5, 0.15, 120,
        0, -0.08, 0,
        gravelMaterial
    );

    // SLEEPERS

    for (let z = -58; z <= 58; z += 1.8) {
        box(
            5, 0.2, 0.38,
            0, -0.03, z,
            sleeperMaterial
        );
    }

    // METAL RAILS

    for (const x of [-1.5, 1.5]) {

        box(
            0.18, 0.22, 120,
            x, 0.15, 0,
            materials.metal
        );
    }
}

/* ==================================
   DETAILED TRAIN
================================== */

function createTrain() {

    train = new THREE.Group();
    scene.add(train);

    // MAIN BODY

    box(
        5.2, 3.3, 25,
        0, 2.15, 0,
        materials.train,
        train
    );

    // LOWER BODY

    box(
        5.35, 0.65, 25.3,
        0, 0.65, 0,
        materials.dark,
        train
    );

    // ROOF

    box(
        5.0, 0.3, 24.5,
        0, 3.95, 0,
        materials.metal,
        train
    );

    // ROOF EQUIPMENT

    box(
        2.5, 0.18, 7,
        0, 4.17, -3,
        materials.dark,
        train
    );

    // SIDE DETAILS

    for (const side of [-1, 1]) {

        // WINDOWS

        for (let z = -10; z <= 10; z += 5) {

            box(
                0.045, 1.25, 3.4,
                side * 2.625, 2.75, z,
                materials.glass,
                train
            );

            // WINDOW FRAME

            for (const y of [2.08, 3.42]) {
                box(
                    0.08, 0.09, 3.55,
                    side * 2.65, y, z,
                    materials.metal,
                    train
                );
            }

            for (const zz of [-1.8, 1.8]) {
                box(
                    0.08, 1.45, 0.09,
                    side * 2.65, 2.75, z + zz,
                    materials.metal,
                    train
                );
            }
        }

        // DOORS

        for (const z of [-5, 5]) {

            box(
                0.07, 2.3, 0.95,
                side * 2.67, 1.95, z,
                materials.dark,
                train
            );

            box(
                0.09, 2.15, 0.07,
                side * 2.72, 1.95, z,
                materials.metal,
                train
            );

            box(
                0.1, 0.07, 1,
                side * 2.72, 3.05, z,
                materials.metal,
                train
            );
        }

        // SIDE STRIPE

        box(
            0.04, 0.17, 24,
            side * 2.65, 1.25, 0,
            materials.yellow,
            train
        );

        // WHEELS

        for (const z of [-9, 9]) {

            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.48, 0.48, 0.32, 28
                ),
                materials.black
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(side * 2.55, 0.48, z);
            train.add(wheel);

            cylinder(
                0.2, 0.34,
                side * 2.56, 0.48, z,
                materials.metal,
                train
            );
        }
    }

    // FRONT NOSE

    const nose = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 20),
        materials.train
    );

    nose.scale.set(2.6, 1.65, 1.15);
    nose.position.set(0, 2.15, 12.2);
    train.add(nose);

    // FRONT WINDSHIELD

    box(
        3.8, 1.15, 0.08,
        0, 2.95, 12.78,
        materials.black,
        train
    );

    box(
        3.55, 0.91, 0.04,
        0, 2.97, 12.84,
        materials.glass,
        train
    );

    // FRONT LIGHTS

    for (const x of [-1.85, 1.85]) {

        box(
            0.55, 0.32, 0.13,
            x, 1.35, 12.9,
            materials.light,
            train
        );

        const lamp = new THREE.PointLight(
            0xffffff,
            5,
            12
        );

        lamp.position.set(x, 1.35, 13.5);
        train.add(lamp);
    }

    // FRONT LOWER PANEL

    box(
        4.2, 0.4, 0.25,
        0, 0.85, 12.95,
        materials.dark,
        train
    );

    // DESTINATION SIGN

    const destination = createTextTexture(
        "ЦЕНТРАЛЬНАЯ",
        "#102a40",
        "#ffffff"
    );

    const destinationMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.45),
        new THREE.MeshBasicMaterial({
            map: destination
        })
    );

    destinationMesh.position.set(0, 3.7, 12.92);
    train.add(destinationMesh);

    train.position.set(0, 0, -27);
}

/* ==================================
   PLAYER CHARACTER
================================== */

function createPlayer() {

    player = new THREE.Group();

    scene.add(player);

    const clothes = new THREE.MeshStandardMaterial({
        color: 0x245b99,
        roughness: 0.85
    });

    const skin = new THREE.MeshStandardMaterial({
        color: 0xc99576,
        roughness: 0.9
    });

    const pants = new THREE.MeshStandardMaterial({
        color: 0x202b39,
        roughness: 0.9
    });

    const shoes = new THREE.MeshStandardMaterial({
        color: 0x10151b,
        roughness: 0.8
    });

    const hair = new THREE.MeshStandardMaterial({
        color: 0x29201b
    });

    // BODY

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.36, 0.72, 5, 12),
        clothes
    );

    body.position.y = 1.2;
    body.castShadow = true;
    player.add(body);

    // HEAD

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 24, 24),
        skin
    );

    head.position.y = 2.05;
    head.castShadow = true;
    player.add(head);

    // HAIR

    const hairMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.275, 20, 12),
        hair
    );

    hairMesh.scale.set(1, 0.48, 1);
    hairMesh.position.y = 2.2;
    player.add(hairMesh);

    // ARMS

    player.userData.limbs = [];

    for (const side of [-1, 1]) {

        const arm = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.11, 0.55, 4, 10),
            clothes
        );

        arm.position.set(side * 0.46, 1.3, 0);
        arm.rotation.z = side * -0.13;
        arm.castShadow = true;
        player.add(arm);

        player.userData.limbs.push(arm);

        // HANDS

        const hand = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 12, 12),
            skin
        );

        hand.position.set(side * 0.48, 0.91, 0);
        player.add(hand);

        // LEGS

        const leg = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.14, 0.52, 4, 10),
            pants
        );

        leg.position.set(side * 0.19, 0.45, 0);
        leg.castShadow = true;
        player.add(leg);

        player.userData.limbs.push(leg);

        // SHOES

        const shoe = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.17, 0.48),
            shoes
        );

        shoe.position.set(side * 0.19, 0.12, -0.08);
        player.add(shoe);
    }

    player.position.set(-7, 0.35, 10);
}

/* ==================================
   PASSENGERS
================================== */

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

        const shirt = new THREE.MeshStandardMaterial({
            color: colors[i % colors.length],
            roughness: 0.9
        });

        const skin = new THREE.MeshStandardMaterial({
            color: 0xc99576
        });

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
            const leg = new THREE.Mesh(
                new THREE.BoxGeometry(0.18, 0.65, 0.2),
                materials.dark
            );

            leg.position.set(side * 0.15, 0.35, 0);
            person.add(leg);
        }

        person.position.set(
            -7 + (i % 2) * 2,
            0.35,
            -42 + i * 11
        );

        person.rotation.y = Math.PI;

        scene.add(person);
    }
}

/* ==================================
   TEXTURE AND SIGNS
================================== */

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

        box(
            8, 1.8, 0.25,
            0, 9, z,
            materials.dark
        );

        const texture = createTextTexture(
            text,
            "#12324d",
            "#ffffff"
        );

        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(7.7, 1.5),
            new THREE.MeshBasicMaterial({
                map: texture
            })
        );

        sign.position.set(0, 9, z + 0.15);
        scene.add(sign);
    }
}

/* ==================================
   CONTROLS
================================== */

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
    });

    window.addEventListener("keyup", event => {

        const key = event.key.toLowerCase();

        if (map[key]) {
            keys[map[key]] = false;
        }
    });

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

    window.addEventListener("blur", () => {
        Object.keys(keys).forEach(key => keys[key] = false);
    });

    const cameraButton = document.getElementById("cameraToggle");

    cameraButton.addEventListener("click", () => {

        firstPerson = !firstPerson;

        cameraButton.textContent =
            firstPerson ? "1 ЛИЦО" : "3 ЛИЦО";

        if (player) {
            player.visible = !firstPerson;
        }
    });
}

/* ==================================
   MOVEMENT
================================== */

function updatePlayer(delta) {

    const speed = WORLD.playerSpeed * delta;

    let moving = false;

    if (keys.forward) {
        player.position.z -= speed;
        moving = true;
    }

    if (keys.back) {
        player.position.z += speed;
        moving = true;
    }

    if (keys.left) {
        player.position.x -= speed;
        moving = true;
    }

    if (keys.right) {
        player.position.x += speed;
        moving = true;
    }

    player.position.x = THREE.MathUtils.clamp(
        player.position.x,
        -14,
        14
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z,
        -55,
        55
    );

    if (moving) {

        const angle = Math.atan2(
            (keys.left ? -1 : 0) + (keys.right ? 1 : 0),
            (keys.forward ? -1 : 0) + (keys.back ? 1 : 0)
        );

        if (keys.forward || keys.back || keys.left || keys.right) {
            player.rotation.y = angle;
        }

        player.position.y =
            0.35 + Math.abs(Math.sin(clock.elapsedTime * 10)) * 0.035;
    } else {
        player.position.y = 0.35;
    }

    const speedText = document.getElementById("speed");

    if (speedText) {
        speedText.textContent = moving ? "5 км/ч" : "0 км/ч";
    }
}

/* ==================================
   CAMERA
================================== */

function updateCamera(delta) {

    let targetPosition;

    if (firstPerson) {

        const forward = new THREE.Vector3(0, 0, -1)
            .applyQuaternion(player.quaternion);

        targetPosition = new THREE.Vector3(
            player.position.x,
            player.position.y + 2.05,
            player.position.z
        );

        targetPosition.add(
            forward.multiplyScalar(0.12)
        );

        camera.position.lerp(targetPosition, 1 - Math.exp(-12 * delta));

        const lookTarget = camera.position.clone()
            .add(
                new THREE.Vector3(0, 0, -1)
                    .applyQuaternion(player.quaternion)
                    .multiplyScalar(10)
            );

        camera.lookAt(lookTarget);

    } else {

        const offset = new THREE.Vector3(
            0,
            4.1,
            7.5
        );

        offset.applyQuaternion(player.quaternion);

        targetPosition = player.position.clone().add(offset);

        camera.position.lerp(
            targetPosition,
            1 - Math.exp(-5 * delta)
        );

        camera.lookAt(
            player.position.x,
            player.position.y + 1.25,
            player.position.z
        );
    }
}

/* ==================================
   GAME LOOP
================================== */

function animate() {

    animationId = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    updatePlayer(delta);
    updateCamera(delta);

    renderer.render(scene, camera);
}

/* ==================================
   RESIZE
================================== */

function resizeGame() {

    if (!renderer || !camera) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
}

window.addEventListener("resize", resizeGame);

function showStatus(text) {

    const status = document.getElementById("status");

    if (status) {
        status.textContent = text;
    }
}

/* ==================================
   START
================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        startMetroGame
    );

} else {

    startMetroGame();
                }
