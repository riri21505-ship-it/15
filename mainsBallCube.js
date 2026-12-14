import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";

// ==============================
// シーン・カメラ・レンダラー
// ==============================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202020);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Game interface
const gameUI = document.createElement("div");

gameUI.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 100;
    pointer-events: none;
    font-family: Arial, sans-serif;
    color: white;
`;

document.body.appendChild(gameUI);

// Start screen
const startScreen = document.createElement("div");

startScreen.style.cssText = `
    position: absolute;
    inset: 0;
    background: rgba(0,0,0,0.65);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    pointer-events: auto;
`;

startScreen.innerHTML = `
    <h1>Summer Countryside</h1>
    <p>Explore the countryside and find five hidden memories.</p>
    <p>WASD: Move  Mouse: Look  E: Examine</p>
    <button id="startButton">Start Game</button>
`;

gameUI.appendChild(startScreen);

// Collection counter
const counter = document.createElement("div");

counter.style.cssText = `
    position: absolute;
    top: 20px;
    left: 20px;
    background: rgba(0,0,0,0.55);
    padding: 12px 18px;
    border-radius: 8px;
    font-size: 18px;
`;

counter.textContent = "Memories: 0 / 5";
gameUI.appendChild(counter);

// Examine hint box
const hintBox = document.createElement("div");

hintBox.style.cssText = `
    position: absolute;
    top: 52%;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0,0,0,0.65);
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 15px;
    text-align: center;
    display: none;
`;

gameUI.appendChild(hintBox);

// Message area
const messageBox = document.createElement("div");

messageBox.style.cssText = `
    position: absolute;
    bottom: 50px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0,0,0,0.7);
    padding: 15px 25px;
    border-radius: 8px;
    font-size: 18px;
    text-align: center;
    display: none;
`;

gameUI.appendChild(messageBox);

// Start button
const startButton = document.getElementById("startButton");

// 編集可能なオブジェクトを管理
const editableObjects = [];

// ==============================
// カメラ初期位置・ポインターロック操作
// ==============================
const gameClock = new THREE.Clock();

// Starting position（草原 y = -1.7 の上、目線高さ付近）
camera.position.set(0, -0.1, 25);
camera.lookAt(0, -0.1, 0);

// First-person controls (Mouse look)
const pointerControls = new PointerLockControls(camera, renderer.domElement);

// Start the game when the button is clicked
startButton.addEventListener("click", () => {
    gameClock.getDelta(); // 初回 delta の跳ね上がり防止
    pointerControls.lock();
});

// Hide the start screen when mouse control begins
pointerControls.addEventListener("lock", () => {
    startScreen.style.display = "none";
});

// Show the start screen again when Escape is pressed
pointerControls.addEventListener("unlock", () => {
    startScreen.style.display = "flex";
    hintBox.style.display = "none";
});

const keys = {};

document.addEventListener("keydown", (event) => {
    keys[event.code] = true;

    if (event.code === "KeyE" && !event.repeat) {
        examineItem();
    }
});

document.addEventListener("keyup", (event) => {
    keys[event.code] = false;
});

const playerSpeed = 8;

// 障害物リスト（家・駅・木などを登録）
const obstacles = [
    { x: 30, z: 25, radius: 3.4 },  // House
    { x: 10, z: 12, radius: 3.5 },  // Station
    { x: -18, z: -18, radius: 1.5 },
    { x: -25, z: 5, radius: 1.2 },
    { x: 22, z: -20, radius: 1.5 },
    { x: 28, z: 10, radius: 1.3 },
    { x: -35, z: 25, radius: 1.8 },
    { x: 35, z: 30, radius: 1.6 }
];

function canMoveTo(x, z) {

    // Keep the player inside the grassland
    if (x < -95 || x > 95 || z < -95 || z > 95) {
        return false;
    }

    // Check obstacles
    for (const obstacle of obstacles) {

        const distance = Math.hypot(
            x - obstacle.x,
            z - obstacle.z
        );

        if (distance < obstacle.radius + 0.6) {
            return false;
        }
    }

    return true;
}

function updatePlayer(delta) {

    const forward = new THREE.Vector3();

    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();

    right.crossVectors(forward, camera.up).normalize();

    let moveForward = 0;
    let moveRight = 0;

    if (keys["KeyW"] || keys["ArrowUp"]) moveForward += 1;
    if (keys["KeyS"] || keys["ArrowDown"]) moveForward -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) moveRight += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) moveRight -= 1;

    const direction = new THREE.Vector3();

    direction.addScaledVector(forward, moveForward);
    direction.addScaledVector(right, moveRight);

    if (direction.lengthSq() > 0) {
        direction.normalize();
    }

    const distance = playerSpeed * delta;

    const nextX = camera.position.x + direction.x * distance;
    const nextZ = camera.position.z + direction.z * distance;

    // Check X and Z separately so the player can slide along obstacles
    if (canMoveTo(nextX, camera.position.z)) {
        camera.position.x = nextX;
    }

    if (canMoveTo(camera.position.x, nextZ)) {
        camera.position.z = nextZ;
    }
}

// ==============================
// ライト・座標軸
// ==============================
scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const light = new THREE.PointLight(0xffffff, 80);
light.position.set(4, 6, 5);
scene.add(light);

// scene.add(new THREE.AxesHelper(5));
// scene.add(new THREE.GridHelper(100, 100));
// ==============================
// River（川）の作成
// ==============================
const riverShape = new THREE.Shape();

riverShape.moveTo(-50, 10);

riverShape.bezierCurveTo(
    -30, 20, -20, 0, -5, 5
);

riverShape.bezierCurveTo(
    10, 10, 20, 25, 35, 15
);

riverShape.bezierCurveTo(
    45, 10, 50, 5, 55, 5
);

riverShape.lineTo(55, -3);

riverShape.bezierCurveTo(
    35, 0, 20, 15, 5, -2
);

riverShape.bezierCurveTo(
    -10, -15, -25, -8, -50, 2
);

riverShape.closePath();

const riverGeometry = new THREE.ShapeGeometry(riverShape);

const riverMaterial = new THREE.MeshStandardMaterial({
    color: 0x45b9e8,
    roughness: 0.3,
    side: THREE.DoubleSide
});

const river = new THREE.Mesh(
    riverGeometry,
    riverMaterial
);

river.rotation.x = -Math.PI / 2;
river.position.y = -1.5;

scene.add(river);

// ==============================
// Railway Bridge（鉄橋）の作成
// ==============================
const bridge = new THREE.Group();

const deckGeometry = new THREE.BoxGeometry(16, 0.5, 5);

const deckMaterial = new THREE.MeshStandardMaterial({
    color: 0x795438
});

const deck = new THREE.Mesh(deckGeometry, deckMaterial);
deck.position.y = 0.01;
bridge.add(deck);

// ==============================
// 橋の両側の柵
// ==============================
const railGeometry = new THREE.BoxGeometry(16, 0.8, 0.3);

const bridgeRailMaterial = new THREE.MeshStandardMaterial({
    color: 0x573923
});

const rail1 = new THREE.Mesh(
    railGeometry,
    bridgeRailMaterial
);
rail1.position.set(0, 0.49, -2.3);
bridge.add(rail1);

const rail2 = new THREE.Mesh(
    railGeometry,
    bridgeRailMaterial
);
rail2.position.set(0, 0.49, 2.3);
bridge.add(rail2);

// ==============================
// 橋脚
// ==============================
const pillarGeometry = new THREE.BoxGeometry(0.8, 2, 0.8);

const pillarMaterial = new THREE.MeshStandardMaterial({
    color: 0x8b8174
});

for (let x = -6; x <= 6; x += 12) {
    for (let z = -1.5; z <= 1.5; z += 3) {
        const pillar = new THREE.Mesh(
            pillarGeometry,
            pillarMaterial
        );
        pillar.position.set(x, -1.1, z);
        bridge.add(pillar);
    }
}

// ==============================
// 鉄橋の配置
// ==============================
bridge.rotation.y = Math.PI / 1.5;
bridge.position.set(6, -0.1, -5);
bridge.userData.editable = true;
editableObjects.push(bridge);

scene.add(bridge);

// ==============================
// 円形レールの作成
// ==============================
const centerRadius = 9.5;
const railWidth = 1.5;
const innerRadius = centerRadius - railWidth / 2;
const outerRadius = centerRadius + railWidth / 2;
const railThickness = 0.06;

const RailGroup = new THREE.Group();

const railMaterial = new THREE.MeshStandardMaterial({
    color: 0x777777,
    metalness: 0.7,
    roughness: 0.4
});

const innerRailGeometry = new THREE.TorusGeometry(
    innerRadius,
    railThickness,
    12,
    100
);
const innerRail = new THREE.Mesh(
    innerRailGeometry,
    railMaterial
);
innerRail.rotation.x = Math.PI / 2;
innerRail.position.y = 0.26;
RailGroup.add(innerRail);

const outerRailGeometry = new THREE.TorusGeometry(
    outerRadius,
    railThickness,
    12,
    100
);
const outerRail = new THREE.Mesh(
    outerRailGeometry,
    railMaterial
);
outerRail.rotation.x = Math.PI / 2;
outerRail.position.y = 0.26;
RailGroup.add(outerRail);

// ==============================
// 枕木の作成
// ==============================
const sleeperGeometry = new THREE.BoxGeometry(
    0.3,
    0.2,
    1.5
);

const sleeperMaterial = new THREE.MeshStandardMaterial({
    color: 0x79502b
});

const sleeperTemplate = new THREE.Mesh(
    sleeperGeometry,
    sleeperMaterial
);

const sleepersGroup = new THREE.Group();

for (let i = 0; i < 30; i++) {
    const pivot = new THREE.Group();
    const sleeper = sleeperTemplate.clone();
    sleeper.position.set(0, 0.1, 9.5);
    pivot.add(sleeper);
    pivot.rotation.y = i * Math.PI * 2 / 30;
    sleepersGroup.add(pivot);
}

RailGroup.add(sleepersGroup);
scene.add(RailGroup);

// ==============================
// 山と丘の作成
// ==============================
const hillMaterial = new THREE.MeshStandardMaterial({
    color: 0x6b9b58,
    roughness: 1
});

const hill1Geometry = new THREE.SphereGeometry(1, 24, 16);
const hill1 = new THREE.Mesh(hill1Geometry, hillMaterial);
hill1.scale.set(18, 7, 10);
hill1.position.set(-30, 3, -35);
hill1.userData.editable = true;
editableObjects.push(hill1);
scene.add(hill1);

const hill2Geometry = new THREE.SphereGeometry(1, 24, 16);
const hill2 = new THREE.Mesh(hill2Geometry, hillMaterial);
hill2.scale.set(15, 6, 12);
hill2.position.set(5, 2, -42);
hill2.userData.editable = true;
editableObjects.push(hill2);
scene.add(hill2);

const hill3Geometry = new THREE.SphereGeometry(1, 24, 16);
const hill3 = new THREE.Mesh(hill3Geometry, hillMaterial);
hill3.scale.set(20, 8, 12);
hill3.position.set(35, 4, -32);
hill3.userData.editable = true;
editableObjects.push(hill3);
scene.add(hill3);

// ==============================
// 山の作成
// ==============================
const mountainMaterial = new THREE.MeshStandardMaterial({
    color: 0x668477,
    roughness: 1
});

const mountain1Geometry = new THREE.ConeGeometry(12, 22, 8);
const mountain1 = new THREE.Mesh(
    mountain1Geometry,
    mountainMaterial
);
mountain1.position.set(-25, 11, -55);
mountain1.userData.editable = true;
editableObjects.push(mountain1);
scene.add(mountain1);

const mountain2Geometry = new THREE.ConeGeometry(16, 28, 8);
const mountain2 = new THREE.Mesh(
    mountain2Geometry,
    mountainMaterial
);
mountain2.position.set(10, 14, -60);
mountain2.userData.editable = true;
editableObjects.push(mountain2);
scene.add(mountain2);

// ==============================
// 遠くの山並み
// ==============================
const farMountainMaterial = new THREE.MeshStandardMaterial({
    color: 0x9bb9b0,
    roughness: 1
});

const farMountain1 = new THREE.Mesh(
    new THREE.ConeGeometry(25, 30, 8),
    farMountainMaterial
);
farMountain1.position.set(-35, 12, -90);
farMountain1.userData.editable = true;
editableObjects.push(farMountain1);
scene.add(farMountain1);

const farMountain2 = new THREE.Mesh(
    new THREE.ConeGeometry(30, 35, 8),
    farMountainMaterial
);
farMountain2.position.set(20, 14, -95);
farMountain2.userData.editable = true;
editableObjects.push(farMountain2);
scene.add(farMountain2);

// ==============================
// 木の作成
// ==============================
function createTree(x, z, size) {
    const tree = new THREE.Group();

    const trunkGeometry = new THREE.CylinderGeometry(
        0.4, 0.6, 3, 8
    );
    const trunkMaterial = new THREE.MeshStandardMaterial({
        color: 0x79502b
    });
    const trunk = new THREE.Mesh(
        trunkGeometry,
        trunkMaterial
    );
    trunk.position.y = 1.5;
    tree.add(trunk);

    const leavesGeometry = new THREE.ConeGeometry(
        2, 5, 8
    );
    const leavesMaterial = new THREE.MeshStandardMaterial({
        color: 0x287a38
    });
    const leaves = new THREE.Mesh(
        leavesGeometry,
        leavesMaterial
    );
    leaves.position.y = 5;
    tree.add(leaves);

    tree.position.set(x, -1.7, z);
    tree.scale.set(size, size, size);
    tree.userData.editable = true;
    editableObjects.push(tree);

    scene.add(tree);
}

// ==============================
// 線路周辺に木を配置
// ==============================
createTree(-18, -18, 1.5);
createTree(-25, 5, 1.2);
createTree(22, -20, 1.5);
createTree(28, 10, 1.3);
createTree(-35, 25, 1.8);
createTree(35, 30, 1.6);

// House group
const house = new THREE.Group();

const houseBodyGeometry = new THREE.BoxGeometry(6, 4, 5);
const houseBodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2e5c9
});
const houseBody = new THREE.Mesh(
    houseBodyGeometry,
    houseBodyMaterial
);
houseBody.position.y = 2;
house.add(houseBody);

const roofGeometry = new THREE.ConeGeometry(
    4.5, 3, 4
);
const roofMaterial = new THREE.MeshStandardMaterial({
    color: 0x9b4938
});
const roof = new THREE.Mesh(
    roofGeometry,
    roofMaterial
);
roof.rotation.y = Math.PI / 4;
roof.position.y = 5.5;
house.add(roof);

house.position.set(30, -1.7, 25);
scene.add(house);

// Create a small railway station
function createStation(x, z, rotation) {
    const station = new THREE.Group();

    const platformMaterial = new THREE.MeshStandardMaterial({
        color: 0x999999
    });
    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0xf0dfbd
    });
    const roofMaterial = new THREE.MeshStandardMaterial({
        color: 0x65432d
    });
    const woodMaterial = new THREE.MeshStandardMaterial({
        color: 0x79502b
    });

    const platform = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.5, 5),
        platformMaterial
    );
    platform.position.y = 0.25;
    station.add(platform);

    const building = new THREE.Mesh(
        new THREE.BoxGeometry(6, 3, 4),
        wallMaterial
    );
    building.position.set(-3, 2, 0);
    station.add(building);

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(7, 0.4, 5),
        roofMaterial
    );
    roof.position.set(-3, 3.7, 0);
    station.add(roof);

    for (let z = -2; z <= 2; z += 4) {
        const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.25, 3, 0.25),
            woodMaterial
        );
        post.position.set(4, 1.75, z);
        station.add(post);
    }

    const shelterRoof = new THREE.Mesh(
        new THREE.BoxGeometry(5, 0.3, 5),
        roofMaterial
    );
    shelterRoof.position.set(4, 3.3, 0);
    station.add(shelterRoof);

    const sign = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 1, 0.2),
        woodMaterial
    );
    sign.position.set(0, 4.5, -2.2);
    station.add(sign);

    const bench = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.25, 0.7),
        woodMaterial
    );
    bench.position.set(4, 1, 0);
    station.add(bench);

    station.position.set(x, -1.7, z);
    station.rotation.y = rotation;

    scene.add(station);
    return station;
}

const station = createStation(10, 12, Math.PI / 6);
station.userData.editable = true;
editableObjects.push(station);

// Create a wooden fence
function createFence(x, z, length, rotation) {
    const fence = new THREE.Group();

    const woodMaterial = new THREE.MeshStandardMaterial({
        color: 0x80552f,
    });

    const postCount = Math.floor(length / 3);

    for (let i = 0; i <= postCount; i++) {
        const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.25, 1.5, 0.25),
            woodMaterial,
        );
        post.position.set(-length / 2 + (length / postCount) * i, 0.75, 0);
        fence.add(post);
    }

    for (let y = 0.5; y <= 1; y += 0.5) {
        const rail = new THREE.Mesh(
            new THREE.BoxGeometry(length, 0.2, 0.2),
            woodMaterial,
        );
        rail.position.set(0, y, 0);
        fence.add(rail);
    }

    fence.position.set(x, -1.7, z);
    fence.rotation.y = rotation;

    scene.add(fence);
    return fence;
}

createFence(25, 30, 15, 0);
createFence(25, 40, 15, 0);
createFence(40, 15, 20, Math.PI / 2);

function createDirtRoad(points, width) {
    const curve = new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(p.x, 0, p.z)),
    );

    const roadMaterial = new THREE.MeshStandardMaterial({
        color: 0xad895f,
        roughness: 1,
        side: THREE.DoubleSide,
    });

    const roadPoints = curve.getPoints(50);
    const vertices = [];
    const indices = [];

    for (let i = 0; i < roadPoints.length; i++) {
        const point = roadPoints[i];
        const tangent = curve.getTangent(i / (roadPoints.length - 1));
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

        const left = point.clone().addScaledVector(side, width / 2);
        const right = point.clone().addScaledVector(side, -width / 2);

        vertices.push(left.x, -1.58, left.z, right.x, -1.58, right.z);

        if (i < roadPoints.length - 1) {
            const n = i * 2;
            indices.push(n, n + 2, n + 1);
            indices.push(n + 1, n + 2, n + 3);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3),
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const road = new THREE.Mesh(geometry, roadMaterial);
    scene.add(road);

    return road;
}

const road = createDirtRoad(
    [
        { x: 15, z: 25 },
        { x: 20, z: 28 },
        { x: 25, z: 25 },
        { x: 30, z: 20 },
        { x: 35, z: 22 },
        { x: 40, z: 28 },
        { x: 45, z: 30 },
    ],
    4,
);
road.userData.editable = true;
editableObjects.push(road);

// Load sky panorama image
const skyTexture = new THREE.TextureLoader().load("aaa.webp");
skyTexture.colorSpace = THREE.SRGBColorSpace;

const skyMaterial = new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.BackSide,
    depthWrite: false,
});

const skyGeometry = new THREE.CylinderGeometry(
    120,
    120,
    300,
    64,
    1,
    true,
);

const sky = new THREE.Mesh(skyGeometry, skyMaterial);
sky.position.y = 100;
scene.add(sky);

// Grassland
const grassGeometry = new THREE.PlaneGeometry(200, 200);
const grassTexture = new THREE.TextureLoader().load("bbb.jpg");
grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;
grassTexture.repeat.set(8, 8);
grassTexture.colorSpace = THREE.SRGBColorSpace;

const grassMaterial = new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 1,
});
const grassland = new THREE.Mesh(grassGeometry, grassMaterial);
grassland.rotation.x = -Math.PI / 2;
grassland.position.y = -1.7;
scene.add(grassland);

// ==============================
// Wheelクラス
// ==============================
class Wheel extends THREE.Object3D {
    constructor(radius, width, segments, color, x, y, z) {
        super();

        const geometry = new THREE.CylinderGeometry(
            radius,
            radius,
            width,
            segments
        );

        const material = new THREE.MeshStandardMaterial({
            color: color,
            wireframe: true
        });

        const mesh = new THREE.Mesh(geometry, material);

        this.position.set(x, y, z);
        mesh.rotation.x = Math.PI / 2;
        this.add(mesh);
    }

    rotateWheel(speed) {
        this.rotation.z += speed;
    }
}

// ==============================
// ToyTrainクラス
// ==============================
class ToyTrain extends THREE.Group {
    constructor() {
        super();

        const bodyGeometry = new THREE.BoxGeometry(3, 0.8, 1.2);
        const bodyMaterial = new THREE.MeshPhongMaterial({
            color: 0x159447
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.set(0, 1, 0);
        this.add(body);

        const cabinGeometry = new THREE.BoxGeometry(1.2, 1.2, 1.1);
        const cabinMaterial = new THREE.MeshPhongMaterial({
            color: 0x2030cc
        });
        const cabin = new THREE.Mesh(cabinGeometry, cabinMaterial);
        cabin.position.set(-0.65, 2, 0);
        this.add(cabin);

        const chimneyGeometry = new THREE.CylinderGeometry(
            0.18, 0.25, 0.7, 32
        );
        const chimneyMaterial = new THREE.MeshPhongMaterial({
            color: 0x493333
        });
        const chimney = new THREE.Mesh(
            chimneyGeometry,
            chimneyMaterial
        );
        chimney.position.set(0.9, 1.75, 0);
        this.add(chimney);

        this.wheelBig1 = new Wheel(
            0.48, 0.18, 32, 0xff0000,
            1.0, 0.48, 0.68
        );
        this.wheelBig2 = new Wheel(
            0.48, 0.18, 32, 0xff0000,
            1.0, 0.48, -0.68
        );
        this.add(this.wheelBig1);
        this.add(this.wheelBig2);

        this.wheelSmall1 = new Wheel(
            0.22, 0.14, 32, 0xff0000,
            -1.2, 0.35, 0.68
        );
        this.wheelSmall2 = new Wheel(
            0.22, 0.14, 32, 0xff0000,
            -1.2, 0.35, -0.68
        );
        this.wheelSmall3 = new Wheel(
            0.22, 0.14, 32, 0xff0000,
            -0.5, 0.35, 0.68
        );
        this.wheelSmall4 = new Wheel(
            0.22, 0.14, 32, 0xff0000,
            -0.5, 0.35, -0.68
        );
        this.add(this.wheelSmall1);
        this.add(this.wheelSmall2);
        this.add(this.wheelSmall3);
        this.add(this.wheelSmall4);
    }

    rotateWheels(speed) {
        this.wheelBig1.rotateWheel(speed);
        this.wheelBig2.rotateWheel(speed);
        this.wheelSmall1.rotateWheel(speed);
        this.wheelSmall2.rotateWheel(speed);
        this.wheelSmall3.rotateWheel(speed);
        this.wheelSmall4.rotateWheel(speed);
    }
}

const toytrain = new ToyTrain();
const orbitGroup = new THREE.Group();
orbitGroup.add(toytrain);
toytrain.position.set(9.5, 0, 0);
toytrain.rotation.y = Math.PI / 2;
scene.add(orbitGroup);

// ==============================
// 収集アイテム（Memories）
// ==============================
const collectibles = [];

function createCollectible(name, message, x, z) {
    const geometry = new THREE.OctahedronGeometry(0.7);
    const material = new THREE.MeshStandardMaterial({
        color: 0xFFD700,
        emissive: 0x664400,
        roughness: 0.5
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, -0.9, z);
    scene.add(mesh);

    collectibles.push({
        name: name,
        message: message,
        mesh: mesh,
        baseY: -0.9,
        time: 0,
        found: false
    });
}

createCollectible(
    "Old railway ticket",
    "A ticket from a summer long ago...",
    15, 25
);

createCollectible(
    "Red windmill",
    "The wind is blowing gently through the trees.",
    -25, 25
);

createCollectible(
    "Glass bottle",
    "The river water is cool and clear.",
    25, -20
);

createCollectible(
    "Old photograph",
    "A photograph of this village many years ago.",
    -30, -20
);

createCollectible(
    "Treasure box",
    "Congratulations! You found the last summer memory!",
    0, 40
);

let foundCount = 0;
let messageTimer;

function showMessage(message, duration = 3000) {
    messageBox.textContent = message;
    messageBox.style.display = "block";

    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        messageBox.style.display = "none";
    }, duration);
}

function getNearbyItem() {
    let nearestItem = null;
    let nearestDistance = 3.5;

    for (const item of collectibles) {
        if (item.found) continue;

        const distance = Math.hypot(
            camera.position.x - item.mesh.position.x,
            camera.position.z - item.mesh.position.z
        );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestItem = item;
        }
    }

    return nearestItem;
}

function updateItemHint() {
    const item = getNearbyItem();
    if (item) {
        hintBox.textContent = `Press E to examine: ${item.name}`;
        hintBox.style.display = "block";
    } else {
        hintBox.style.display = "none";
    }
}

function examineItem() {
    const item = getNearbyItem();

    if (item === null) {
        return;
    }

    item.found = true;
    item.mesh.visible = false;
    hintBox.style.display = "none";

    foundCount++;

    counter.textContent =
        "Memories: " + foundCount + " / " + collectibles.length;

    showMessage(item.message, 4000);

    if (foundCount === collectibles.length) {
        showMessage(
            "You found all five summer memories! Thank you for exploring!",
            7000
        );
    }
}

function updateCollectibles(delta) {
    for (const item of collectibles) {
        if (item.found) continue;

        item.time += delta;
        item.mesh.rotation.y += delta * 1.5;
        item.mesh.position.y =
            item.baseY + Math.sin(item.time * 2) * 0.15;
    }
}

// ==============================
// アニメーション
// ==============================
function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(gameClock.getDelta(), 0.05);

    // Player movement & item hint
    if (pointerControls.isLocked) {
        updatePlayer(delta);
        updateItemHint();
    } else {
        hintBox.style.display = "none";
    }

    // Collectible animation
    updateCollectibles(delta);

    // Existing ToyTrain animation
    orbitGroup.rotation.y -= 0.01;
    toytrain.rotateWheels(0.01);

    renderer.render(scene, camera);
}

animate();

// ==============================
// ウィンドウサイズ変更
// ==============================
window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});