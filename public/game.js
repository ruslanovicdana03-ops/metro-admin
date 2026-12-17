
import * as THREE from "three";

const canvas = document.querySelector("#world");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x091522);
scene.fog = new THREE.FogExp2(0x091522, 0.012);

const camera = new THREE.PerspectiveCamera(
  68, innerWidth / innerHeight, 0.1, 500
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const clock = new THREE.Clock();

const mat = (color, roughness=.72, metalness=0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness});

const concrete = mat(0x46515b);
const darkConcrete = mat(0x202d38);
const floorMat = mat(0x68727a);
const metal = mat(0x283b49,.35,.78);
const railMat = mat(0x9aaab1,.25,.85);
const yellow = mat(0xe6bd42);
const glass = new THREE.MeshStandardMaterial({
  color:0x183b50,metalness:.5,roughness:.18
});
const cyanLight = new THREE.MeshBasicMaterial({color:0x5bdcf2});
const warmLight = new THREE.MeshBasicMaterial({color:0xffd18a});

const world = new THREE.Group();
scene.add(world);

scene.add(new THREE.HemisphereLight(0x9abbd4,0x1a2028,1.15));

const sun = new THREE.DirectionalLight(0xc4e4ff,1.35);
sun.position.set(-18,28,12);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-35;
sun.shadow.camera.right=35;
sun.shadow.camera.top=35;
sun.shadow.camera.bottom=-35;
scene.add(sun);

function box(parent,x,y,z,sx,sy,sz,material,cast=true,receive=true){
  const m=new THREE.Mesh(
    new THREE.BoxGeometry(sx,sy,sz),material
  );
  m.position.set(x,y,z);
  m.castShadow=cast;
  m.receiveShadow=receive;
  parent.add(m);
  return m;
}

function cylinder(parent,x,y,z,r1,r2,h,material,segments=16){
  const m=new THREE.Mesh(
    new THREE.CylinderGeometry(r1,r2,h,segments),material
  );
  m.position.set(x,y,z);
  m.castShadow=true;
  parent.add(m);
  return m;
}

function tube(parent,a,b,r,material){
  const p1=new THREE.Vector3(...a);
  const p2=new THREE.Vector3(...b);
  const d=p2.clone().sub(p1);
  const m=new THREE.Mesh(
    new THREE.CylinderGeometry(r,r,d.length(),10),material
  );
  m.position.copy(p1).add(p2).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(
    new THREE.Vector3(0,1,0),d.normalize()
  );
  parent.add(m);
  return m;
}

// Станция
box(world,0,-.45,0,30,.9,190,floorMat);
box(world,0,7.2,-4,30,.45,190,darkConcrete);
box(world,-14.8,3,0,.5,6.5,190,concrete);
box(world,14.8,3,0,.5,6.5,190,concrete);

box(world,-5.1,.12,0,8.2,.25,190,concrete);
box(world,5.1,.12,0,8.2,.25,190,concrete);
box(world,-9.3,.23,0,3.5,.5,190,darkConcrete);
box(world,9.3,.23,0,3.5,.5,190,darkConcrete);

// Рельсы и шпалы
box(world,0,-.1,0,5,.25,190,mat(0x151d25));

for(const x of [-1.65,1.65]){
  box(world,x,.12,0,.16,.22,190,railMat);
}

for(let z=-92;z<96;z+=2.1){
  box(world,0,-.005,z,4.5,.16,.32,mat(0x343d43));
}

// Платформы
for(const side of [-1,1]){
  box(world,side*6.65,.28,0,.18,.08,190,yellow);

  for(let z=-90;z<95;z+=1.1){
    box(world,side*6.35,.28,z,.35,.035,.45,mat(0xb9a66c));
  }
}

// Потолочные балки, колонны, свет
for(let z=-88;z<=88;z+=11){
  box(world,0,6.8,z,29,.22,.38,metal);

  for(const x of [-11.8,11.8]){
    box(world,x,3.1,z,.65,6.2,.65,mat(0x344451));
    box(world,x,5.9,z,.82,.16,.82,metal);
  }

  box(world,0,6.48,z,3.2,.07,.28,cyanLight,false,false);

  const pl=new THREE.PointLight(0x72d9f0,1.2,17,2);
  pl.position.set(0,6.1,z);
  scene.add(pl);
}

// Стены, указатели, скамейки
for(let z=-84;z<=84;z+=14){
  box(world,-14.48,2.8,z,.08,2.4,8,mat(0x263a49),false);
  box(world,-14.4,4.15,z,.12,.12,7.5,cyanLight,false);
  box(world,14.48,2.8,z,.08,2.4,8,mat(0x263a49),false);

  box(world,8.5,.78,z,2.6,.16,.62,metal);

  for(const x of [7.5,9.5]){
    box(world,x,.4,z,.12,.65,.12,metal);
  }

  box(world,-10.8,4.65,z,4.2,.82,.12,mat(0x092536));
  box(world,-10.8,4.65,z-.075,3.95,.58,.025,mat(0x0b3144));
  box(world,-10.8,4.65,z-.1,2.6,.035,.03,cyanLight,false);

  for(let i=0;i<4;i++){
    box(world,-12.25+i*.75,4.5,z-.11,.5,.035,.025,mat(0xc6e9ef),false);
  }
}

// Лестницы
for(const side of [-1,1]){
  const baseX=side*10;

  for(let i=0;i<13;i++){
    box(world,baseX,.25+i*.19,77-i*.72,3,.16,.72,mat(0x65717a));
  }

  tube(world,[baseX-1.7,.6,78],[baseX-1.7,3.1,68],.07,railMat);
  tube(world,[baseX+1.7,.6,78],[baseX+1.7,3.1,68],.07,railMat);
}

// Поезд
const train=new THREE.Group();
world.add(train);

const bodyMat=mat(0x1b526d,.32,.55);
const roofMat=mat(0x263b49,.4,.65);
const trimMat=mat(0x101d29,.35,.6);
const doorMat=mat(0x17394a,.25,.55);

function makeCar(zOffset){
  const car=new THREE.Group();
  train.add(car);
  car.position.z=zOffset;

  box(car,0,1.75,0,5.15,3.15,17,bodyMat);
  box(car,0,3.34,0,5.05,.22,16.9,roofMat);
  box(car,0,.22,0,5.1,.3,16.8,trimMat);

  for(const end of [-1,1]){
    box(car,0,1.85,end*8.52,4.9,2.8,.15,bodyMat);
    box(car,0,2.85,end*8.62,1.25,.45,.08,glass);

    for(const x of [-1.8,1.8]){
      box(car,x,.65,end*8.62,.38,.22,.1,warmLight,false);
    }
  }

  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const z=-6.3+i*4.2;

      box(car,side*2.59,2.25,z,.045,1.35,2.15,trimMat);
      box(car,side*2.62,2.28,z,.04,1.15,1.92,glass,false);

      box(car,side*2.65,2.28,z-1.02,.07,1.4,.08,metal);
      box(car,side*2.65,2.28,z+1.02,.07,1.4,.08,metal);

      const dz=z+2.05;

      box(car,side*2.62,1.72,dz,.05,2.25,.82,doorMat);
      box(car,side*2.65,1.72,dz-.42,.04,2.12,.035,metal);
      box(car,side*2.65,1.72,dz+.42,.04,2.12,.035,metal);
      box(car,side*2.68,1.7,dz,.03,.16,.12,cyanLight,false);
    }

    box(car,side*2.62,1.05,0,.06,.08,16.4,mat(0x4cc5d4),false);
  }

  for(const z of [-5.8,5.8]){
    box(car,0,.12,z,3.7,.48,2.5,trimMat);

    for(const x of [-1.55,1.55]){
      for(const zz of [z-.72,z+.72]){
        cylinder(car,x,-.08,zz,.43,.43,.2,metal,20);
        cylinder(car,x,-.08,zz,.19,.19,.22,mat(0x77858d),20);
      }
    }
  }

  return car;
}

makeCar(-17.5);
makeCar(0);
makeCar(17.5);
train.position.set(0,0,-8);

// Кабина машиниста
const cab=new THREE.Group();
train.add(cab);
cab.position.set(0,0,-24.8);

box(cab,0,1.55,0,4.5,2.7,.25,bodyMat);
box(cab,0,2.25,.16,3.7,1.25,.06,glass);
box(cab,0,.65,-1.1,3.7,.25,trimMat);
box(cab,0,1.05,-1.2,3.6,.55,mat(0x172a38));

for(let x=-1.25;x<=1.26;x+=.62){
  cylinder(cab,x,1.38,-1.0,.12,.12,.12,cyanLight,12);
}

box(cab,0,1.5,-1.4,1.1,.12,.4,mat(0x07111c));

// Персонаж
const player=new THREE.Group();
world.add(player);
player.position.set(8.5,0,8);

const skin=mat(0xc58d69);
const jacket=mat(0x263f55);
const pants=mat(0x18232e);
const shoe=mat(0x111820);

box(player,0,1.25,0,.72,.9,.38,jacket);

const head=new THREE.Mesh(
  new THREE.SphereGeometry(.24,16,12),skin
);
head.position.y=1.95;
player.add(head);

const hair=new THREE.Mesh(
  new THREE.SphereGeometry(.245,16,8,0,Math.PI*2,0,Math.PI*.55),
  mat(0x20232a)
);
hair.position.y=2.04;
player.add(hair);

box(player,-.48,1.3,0,.2,.75,.22,jacket);
box(player,.48,1.3,0,.2,.75,.22,jacket);
box(player,-.2,.48,0,.25,.78,.28,pants);
box(player,.2,.48,0,.25,.78,.28,pants);
box(player,-.2,.1,.08,.3,.18,.45,shoe);
box(player,.2,.1,.08,.3,.18,.45,shoe);

player.traverse(o=>{
  if(o.isMesh)o.castShadow=true;
});

// Управление и камера
let yaw=0;
let pitch=-.04;
let mode="walk";
let started=false;
let paused=false;
let doorsOpen=false;
let throttle=0;
let speed=0;
let run=false;

const keys={};
const move={
  forward:false,
  back:false,
  left:false,
  right:false
};

let dragging=false;
let lastX=0;
let lastY=0;

const $=id=>document.getElementById(id);

function toast(t){
  $("toast").textContent=t;
  $("toast").classList.add("show");

  clearTimeout(window.toastTimer);

  window.toastTimer=setTimeout(()=>{
    $("toast").classList.remove("show");
  },2100);
}

function setMode(m){
  mode=m;

  $("modeLabel").textContent=
    m==="walk"?"ПАССАЖИР":"МАШИНИСТ";

  $("walkControls").style.display=
    m==="walk"&&innerWidth<701?"flex":"none";

  $("driverControls").style.display=
    m==="drive"?"grid":"none";

  $("speedPanel").style.display=
    m==="drive"?"block":"none";

  $("bottomHint").style.display=
    m==="walk"&&innerWidth>=701?"block":"none";

  $("crosshair").style.display=
    m==="walk"?"block":"none";

  $("objectiveText").textContent=
    m==="walk"
      ?"Найдите кабину машиниста"
      :"Управляйте поездом и следите за скоростью";

  $("locationLabel").textContent=
    m==="walk"
      ?"Платформа 1 · Центр"
      :"Кабина · Состав №01";
}

function enterTrain(){
  setMode("drive");
  toast("Вы в кабине машиниста");
}

function exitTrain(){
  setMode("walk");
  player.position.set(8.5,0,train.position.z+4);
  toast("Вы вышли на платформу");
}

function interact(){
  if(mode==="walk"){
    const d=player.position.distanceTo(
      new THREE.Vector3(0,0,train.position.z-24)
    );

    if(d<15){
      enterTrain();
    }else{
      toast("Подойдите ближе к кабине поезда");
    }
  }else{
    toast("Управление поездом активно");
  }
}

function updateCamera(){
  if(mode==="drive"){
    const p=new THREE.Vector3(
      0,2.15,train.position.z-24.2
    );

    camera.position.copy(p);
    camera.rotation.order="YXZ";
    camera.rotation.set(0,0,0);
    camera.lookAt(0,2.1,train.position.z-42);
  }else{
    const offset=new THREE.Vector3(
      Math.sin(yaw)*5,
      2.8+pitch*3,
      Math.cos(yaw)*5
    );

    const target=player.position.clone().add(
      new THREE.Vector3(0,1.68,-.4)
    );

    camera.position.copy(player.position).add(offset);
    camera.lookAt(target);
  }
}

function clampPlayer(){
  player.position.x=THREE.MathUtils.clamp(
    player.position.x,-12.8,12.8
  );

  player.position.z=THREE.MathUtils.clamp(
    player.position.z,-88,88
  );
}

function updateWalk(dt){
  const f=(keys.KeyW||keys.ArrowUp||move.forward)?1:0;
  const b=(keys.KeyS||keys.ArrowDown||move.back)?1:0;
  const l=(keys.KeyA||keys.ArrowLeft||move.left)?1:0;
  const r=(keys.KeyD||keys.ArrowRight||move.right)?1:0;

  const forward=new THREE.Vector3(
    -Math.sin(yaw),0,-Math.cos(yaw)
  );

  const right=new THREE.Vector3(
    Math.cos(yaw),0,-Math.sin(yaw)
  );

  const dir=forward.multiplyScalar(f-b)
    .add(right.multiplyScalar(r-l));

  if(dir.lengthSq()>0){
    dir.normalize();

    player.position.addScaledVector(
      dir,dt*(run?7:4)
    );

    player.rotation.y=
      Math.atan2(-dir.z,dir.x)-Math.PI/2;
  }

  clampPlayer();
}

function updateTrain(dt){
  const target=throttle>0?throttle*.8:0;

  if(target>speed){
    speed=Math.min(target,speed+dt*5.5);
  }else{
    speed=Math.max(
      target,
      speed-dt*(target===0?10:7)
    );
  }

  train.position.z-=speed*dt*.55;

  if(train.position.z < -55){
    train.position.z=25;
    toast("Состав прибыл на следующую станцию");
  }

  $("speed").textContent=Math.round(speed);
  $("speedFill").style.width=(speed/80*100)+"%";

  $("status").textContent=
    speed>1
      ?"ПОЕЗД В ДВИЖЕНИИ"
      :"СТАНЦИЯ «ЦЕНТРАЛЬНАЯ»";
}

function animate(){
  requestAnimationFrame(animate);

  const dt=Math.min(clock.getDelta(),.04);

  if(started&&!paused){
    if(mode==="walk"){
      updateWalk(dt);
    }else{
      updateTrain(dt);
    }
  }

  updateCamera();
  renderer.render(scene,camera);
}

animate();

// Кнопки меню
$("startBtn").addEventListener("click",()=>{
  $("centerMessage").classList.add("hidden");
  started=true;
  toast("Игра началась");
});

$("pauseBtn").addEventListener("click",()=>{
  paused=true;
  $("pauseOverlay").classList.add("show");
});

$("resumeBtn").addEventListener("click",()=>{
  paused=false;
  $("pauseOverlay").classList.remove("show");
});

$("interactBtn").addEventListener("click",interact);

$("jumpBtn").addEventListener("click",()=>{
  toast("Прыжок доступен в режиме исследования");
});

$("runBtn").addEventListener("touchstart",e=>{
  e.preventDefault();
  run=true;
});

$("runBtn").addEventListener("touchend",()=>{
  run=false;
});

$("exitBtn").addEventListener("click",exitTrain);

$("throttle").addEventListener("input",e=>{
  throttle=Number(e.target.value);
});

$("brakeBtn").addEventListener("pointerdown",()=>{
  throttle=0;
  $("throttle").value=0;
  speed=Math.max(0,speed-8);
  toast("Торможение");
});

$("doorBtn").addEventListener("click",()=>{
  if(speed>1){
    toast("Нельзя открыть двери во время движения");
    return;
  }

  doorsOpen=!doorsOpen;
  toast(doorsOpen?"Двери открыты":"Двери закрыты");
});

$("hornBtn").addEventListener("click",()=>{
  toast("Сигнал поезда");
});

// Мобильные кнопки движения
document.querySelectorAll("[data-move]").forEach(btn=>{
  const k=btn.dataset.move;

  const on=e=>{
    e.preventDefault();
    move[k]=true;
  };

  const off=e=>{
    e.preventDefault();
    move[k]=false;
  };

  btn.addEventListener("pointerdown",on);
  btn.addEventListener("pointerup",off);
  btn.addEventListener("pointerleave",off);
  btn.addEventListener("pointercancel",off);
});

// Клавиатура
addEventListener("keydown",e=>{
  keys[e.code]=true;

  if(e.code==="KeyE"&&!e.repeat)interact();
  if(e.code==="Escape")$("pauseBtn").click();
  if(e.code==="ShiftLeft")run=true;
});

addEventListener("keyup",e=>{
  keys[e.code]=false;

  if(e.code==="ShiftLeft")run=false;
});

// Обзор свайпом
canvas.addEventListener("pointerdown",e=>{
  dragging=true;
  lastX=e.clientX;
  lastY=e.clientY;
});

addEventListener("pointerup",()=>{
  dragging=false;
});

addEventListener("pointermove",e=>{
  if(!dragging||mode!=="walk"||!started)return;

  const dx=e.clientX-lastX;
  const dy=e.clientY-lastY;

  lastX=e.clientX;
  lastY=e.clientY;

  yaw-=dx*.004;

  pitch=THREE.MathUtils.clamp(
    pitch-dy*.002,-.35,.3
  );
});

// Изменение размеров
addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(
    Math.min(devicePixelRatio,1.7)
  );

  renderer.setSize(innerWidth,innerHeight);

  if(started)setMode(mode);
});

setMode("walk");
