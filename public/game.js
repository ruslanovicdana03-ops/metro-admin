
let scene, camera, renderer, player;
let keys = { forward:false, back:false, left:false, right:false };
let running = false;

function startMetroGame() {
    const canvas = document.getElementById("world");
    if (!canvas || !window.THREE) {
        console.error("Canvas или Three.js не найден");
        return;
    }

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101827);
    scene.fog = new THREE.Fog(0x101827, 20, 65);

    camera = new THREE.PerspectiveCamera(
        70,
        canvas.clientWidth / canvas.clientHeight,
        0.1,
        200
    );

    renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x303040, 2));

    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(5, 12, 5);
    scene.add(light);

    // Пол станции
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshStandardMaterial({color:0x454b55})
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Стены
    createWall(0, 4, -15, 40, 8, 1);
    createWall(0, 4, 15, 40, 8, 1);
    createWall(-20, 4, 0, 1, 8, 30);
    createWall(20, 4, 0, 1, 8, 30);

    // Рельсы
    for(let z of [-2, 2]) {
        const rail = new THREE.Mesh(
            new THREE.BoxGeometry(40, 0.15, 0.18),
            new THREE.MeshStandardMaterial({color:0x999999, metalness:0.8})
        );
        rail.position.set(0, 0.15, z);
        scene.add(rail);
    }

    // Персонаж
    player = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 1.3, 0.5),
        new THREE.MeshStandardMaterial({color:0x1689ed})
    );
    body.position.y = 1.1;
    player.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 20, 20),
        new THREE.MeshStandardMaterial({color:0xffc99b})
    );
    head.position.y = 2;
    player.add(head);

    scene.add(player);

    camera.position.set(0, 4, 7);
    running = true;
    animate();
}

function createWall(x,y,z,w,h,d) {
    const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),
        new THREE.MeshStandardMaterial({color:0x26374c})
    );
    wall.position.set(x,y,z);
    scene.add(wall);
}

function animate() {
    if(!running) return;

    requestAnimationFrame(animate);

    const speed = 0.12;

    if(keys.forward) player.position.z -= speed;
    if(keys.back) player.position.z += speed;
    if(keys.left) player.position.x -= speed;
    if(keys.right) player.position.x += speed;

    player.position.x = Math.max(-18,Math.min(18,player.position.x));
    player.position.z = Math.max(-13,Math.min(13,player.position.z));

    camera.position.set(
        player.position.x,
        player.position.y + 4,
        player.position.z + 7
    );
    camera.lookAt(
        player.position.x,
        player.position.y + 1,
        player.position.z
    );

    renderer.render(scene,camera);
}

document.querySelectorAll("[data-move]").forEach(button => {
    const direction = button.dataset.move;

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[direction] = true;
    });

    ["pointerup","pointercancel","pointerleave"].forEach(event => {
        button.addEventListener(event, () => {
            keys[direction] = false;
        });
    });
});

window.addEventListener("resize", () => {
    if(!renderer || !camera) return;
    const canvas = renderer.domElement;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
});

window.addEventListener("beforeunload", () => running = false);
