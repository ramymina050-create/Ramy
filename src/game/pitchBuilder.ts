import * as THREE from 'three';
import { buildCairoStadium, StadiumController } from './stadiumBuilder';
import { WeatherType } from './types';

export const PITCH_LENGTH = 105; // X: -52.5 to +52.5
export const PITCH_WIDTH = 68;   // Z: -34.0 to +34.0
export const HALF_L = PITCH_LENGTH / 2; // 52.5
export const HALF_W = PITCH_WIDTH / 2;  // 34.0
export const LINE_W = 0.12; // 12 cm regulation line width

export interface PitchAssets {
  root: THREE.Group;
  stadiumGroup: THREE.Group;
  stadium: StadiumController;
  ballMesh: THREE.Group;
  leftGoalGroup: THREE.Group;
  rightGoalGroup: THREE.Group;
  leftNetMesh: THREE.Mesh;
  rightNetMesh: THREE.Mesh;
  leftNetBasePos: Float32Array;
  rightNetBasePos: Float32Array;
  spawnSlideTrail: (x: number, z: number, angle: number) => void;
  setWeatherVisuals: (weather: WeatherType, isSecondHalf: boolean, dt: number) => void;
  setNewTurf: (enabled: boolean) => void;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Generates FIFA-grade scanned real grass textures:
 * - 10 alternating light green / dark green stripes, each 6.8m wide (10 * 6.8 = 68m)
 * - Tiny grass blade variation, mowing sheen, wear around 6-yard boxes & penalty spots
 * - Crisp 12cm white regulation markings drawn right into high-res albedo + raised line decals
 */
function createScannedGrassTextures(maxAnisotropy: number) {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // 10 crisp alternating dark green / light green longitudinal stripes across the 105m pitch
  const stripeCount = 10;
  const stripePxW = width / stripeCount;

  for (let i = 0; i < stripeCount; i++) {
    const isLight = i % 2 === 0;
    ctx.fillStyle = isLight ? '#3eb33a' : '#2c8f29';
    ctx.fillRect(i * stripePxW, 0, stripePxW + 1, height);

    // Mowing direction subtle sheen difference (sunlight/floodlight reflection)
    rCtx.fillStyle = isLight ? '#bdbdbd' : '#dcdcdc';
    rCtx.fillRect(i * stripePxW, 0, stripePxW + 1, height);
  }

  // Subtle sunlight / floodlight specular sheen across midfield
  const sheenGrad = ctx.createRadialGradient(width * 0.5, height * 0.45, 40, width * 0.5, height * 0.5, width * 0.55);
  sheenGrad.addColorStop(0, 'rgba(255,255,230,0.09)');
  sheenGrad.addColorStop(0.55, 'rgba(255,255,255,0.02)');
  sheenGrad.addColorStop(1, 'rgba(0,20,0,0.08)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, width, height);

  // Micro grass blade scanning detail (visible close up, smooth & clean from broadcast)
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const bData = bCtx.createImageData(width, height);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const stripeIdx = Math.floor((x / width) * stripeCount);
      const isLight = stripeIdx % 2 === 0;
      const idx = (y * width + x) * 4;
      const n1 = rand();
      const n2 = Math.sin(x * 0.6 + y * 0.28) * 0.5 + 0.5;
      const bladeShade = (n1 - 0.5) * 16 + (n2 - 0.5) * 7;

      data[idx] = Math.min(255, Math.max(0, data[idx] + bladeShade * 0.55));
      data[idx + 1] = Math.min(255, Math.max(0, data[idx + 1] + bladeShade));
      data[idx + 2] = Math.min(255, Math.max(0, data[idx + 2] + bladeShade * 0.45));

      const bVal = Math.min(255, Math.max(0, 128 + (n1 - 0.5) * 84 + (isLight ? 10 : -10)));
      bData.data[idx] = bVal;
      bData.data[idx + 1] = bVal;
      bData.data[idx + 2] = bVal;
      bData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  bCtx.putImageData(bData, 0, 0);

  // Subtle realistic wear: center circle slightly lighter, 6-yard goal areas slightly darker/worn
  const centerWear = ctx.createRadialGradient(width * 0.5, height * 0.5, 4, width * 0.5, height * 0.5, 62);
  centerWear.addColorStop(0, 'rgba(195,220,140,0.16)');
  centerWear.addColorStop(1, 'rgba(195,220,140,0)');
  ctx.fillStyle = centerWear;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.5, 62, 0, Math.PI * 2);
  ctx.fill();

  for (const gx of [46, width - 46]) {
    const goalWear = ctx.createRadialGradient(gx, height * 0.5, 6, gx, height * 0.5, 58);
    goalWear.addColorStop(0, 'rgba(65,55,28,0.28)');
    goalWear.addColorStop(0.55, 'rgba(42,72,22,0.14)');
    goalWear.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = goalWear;
    ctx.beginPath();
    ctx.arc(gx, height * 0.5, 58, 0, Math.PI * 2);
    ctx.fill();
  }

  const aniso = Math.min(maxAnisotropy, 4);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = aniso;
  colorMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = aniso;
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = aniso;
  bumpMap.needsUpdate = true;

  return { colorMap, roughnessMap, bumpMap };
}

function createNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  // 10cm x 10cm crisp white rope grid — clearly visible from broadcast camera while showing crowd through
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 6);
  return tex;
}

function createBallShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(2, 6, 4, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 4, 0.36)');
  grad.addColorStop(1, 'rgba(2, 6, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Pure match-ball white leather base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle stitched hexagon grid seams across all 32 panels
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
  ctx.lineWidth = 3;
  const hexR = 64;
  for (let row = 0; row <= 6; row++) {
    for (let col = -1; col <= 10; col++) {
      const cx = col * hexR * 1.732 + (row % 2 === 1 ? hexR * 0.866 : 0);
      const cy = row * hexR * 1.5;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const px = cx + Math.cos(a) * hexR;
        const py = cy + Math.sin(a) * hexR;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  // 12 Black Pentagons (authentic Telstar / World Cup 32-panel layout) + Red/Blue World Cup trim
  const pentagons: Array<[number, number, boolean]> = [
    [128, 86, true],
    [384, 86, false],
    [640, 86, true],
    [896, 86, false],
    [256, 256, false],
    [512, 256, true],
    [768, 256, false],
    [1024, 256, true],
    [128, 426, false],
    [384, 426, true],
    [640, 426, false],
    [896, 426, true],
  ];

  for (const [cx, cy, redAccent] of pentagons) {
    // Thin red / blue World Cup panel trim ring
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * 52;
      const py = cy + Math.sin(a) * 52;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = redAccent ? '#dc2626' : '#2563eb';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Inner matte-black pentagon panel
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * 44;
      const py = cy + Math.sin(a) * 44;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Crisp small official logos: "FIFA" & "الدوري المصري" on white hexagon panels
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('PRO', 384, 256);
  ctx.fillText('EGY', 896, 256);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 17px Cairo, sans-serif';
  ctx.fillText('الدوري المصري', 640, 256);
  ctx.fillText('الدوري المصري', 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildFifaPitch(scene: THREE.Scene, maxAnisotropy: number): PitchAssets {
  const root = new THREE.Group();
  const stadiumGroup = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Outer grass apron (seamless bright FIFA turf surrounding 105x68m pitch lines)
  const apronGeo = new THREE.PlaneGeometry(148, 108);
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x2e9b26,
    roughness: 0.86,
    metalness: 0.02,
  });
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.y = -0.015;
  apronMesh.receiveShadow = true;
  root.add(apronMesh);
  disposables.push(apronGeo, apronMat);

  // 2. Exact FIFA 105m x 68m Scanned Grass Pitch
  const { colorMap, roughnessMap, bumpMap } = createScannedGrassTextures(maxAnisotropy);
  const pitchGeo = new THREE.PlaneGeometry(PITCH_LENGTH, PITCH_WIDTH, 1, 1);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: colorMap,
    roughnessMap,
    bumpMap,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.02,
  });
  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = true;
  root.add(pitchMesh);
  disposables.push(pitchGeo, pitchMat, colorMap, roughnessMap, bumpMap);

  // 2b. Rain 2nd-Half Center Pitch Mud Overlay + Reusable 2s Slide Mud Trail Decals
  const mudCanvas = document.createElement('canvas');
  mudCanvas.width = 256;
  mudCanvas.height = 256;
  const mudCtx = mudCanvas.getContext('2d')!;
  const mudGrad = mudCtx.createRadialGradient(128, 128, 14, 128, 128, 124);
  mudGrad.addColorStop(0, 'rgba(92, 66, 40, 0.56)');
  mudGrad.addColorStop(0.55, 'rgba(84, 62, 38, 0.32)');
  mudGrad.addColorStop(1, 'rgba(72, 56, 36, 0.0)');
  mudCtx.fillStyle = mudGrad;
  mudCtx.fillRect(0, 0, 256, 256);
  const mudTex = new THREE.CanvasTexture(mudCanvas);
  const mudOverlayMat = new THREE.MeshBasicMaterial({
    map: mudTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const mudCenterGeo = new THREE.PlaneGeometry(34, 24);
  const mudCenterMesh = new THREE.Mesh(mudCenterGeo, mudOverlayMat);
  mudCenterMesh.rotation.x = -Math.PI / 2;
  mudCenterMesh.position.set(0, 0.006, 0);
  mudCenterMesh.visible = false;
  root.add(mudCenterMesh);
  disposables.push(mudTex, mudOverlayMat, mudCenterGeo);

  const TRAIL_COUNT = 12;
  const trailGeo = new THREE.PlaneGeometry(2.4, 0.68);
  const trailItems: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; timer: number }> = [];
  for (let i = 0; i < TRAIL_COUNT; i++) {
    const tMat = new THREE.MeshBasicMaterial({
      color: 0x5c4028,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const tMesh = new THREE.Mesh(trailGeo, tMat);
    tMesh.rotation.x = -Math.PI / 2;
    tMesh.position.y = 0.008;
    tMesh.visible = false;
    root.add(tMesh);
    trailItems.push({ mesh: tMesh, mat: tMat, timer: 0 });
    disposables.push(tMat);
  }
  disposables.push(trailGeo);
  let trailCursor = 0;

  const spawnSlideTrail = (x: number, z: number, angle: number) => {
    const slot = trailItems[trailCursor];
    trailCursor = (trailCursor + 1) % TRAIL_COUNT;
    slot.mesh.position.set(x, 0.008, z);
    slot.mesh.rotation.z = -angle;
    slot.timer = 2.0;
    slot.mesh.visible = true;
    slot.mat.opacity = 0.58;
  };

  const setWeatherVisuals = (weather: WeatherType, isSecondHalf: boolean, dt: number) => {
    const showMud = weather === 'rain' && isSecondHalf;
    mudCenterMesh.visible = showMud;
    if (showMud) {
      mudOverlayMat.opacity = Math.min(0.85, mudOverlayMat.opacity + dt * 0.12);
      pitchMat.roughness = 0.42; // wet sheen
    } else if (weather === 'rain') {
      mudOverlayMat.opacity = 0;
      pitchMat.roughness = 0.46;
    } else {
      mudOverlayMat.opacity = 0;
      pitchMat.roughness = 0.78;
    }

    for (let i = 0; i < trailItems.length; i++) {
      const it = trailItems[i];
      if (it.timer > 0) {
        it.timer = Math.max(0, it.timer - dt);
        it.mat.opacity = (it.timer / 2.0) * 0.55;
        if (it.timer <= 0) it.mesh.visible = false;
      }
    }
  };

  // 3. All FIFA White Lines (12 cm = 0.12m thick, crisp bright white)
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.12,
    roughness: 0.6,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(lineMat);

  const linesGroup = new THREE.Group();
  linesGroup.position.y = 0.004;

  const addLineRect = (cx: number, cz: number, lenX: number, lenZ: number) => {
    const geo = new THREE.PlaneGeometry(lenX, lenZ);
    const mesh = new THREE.Mesh(geo, lineMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    linesGroup.add(mesh);
    disposables.push(geo);
  };

  // Perimeter touchlines & goal lines
  addLineRect(0, -HALF_W, PITCH_LENGTH + LINE_W, LINE_W);
  addLineRect(0, HALF_W, PITCH_LENGTH + LINE_W, LINE_W);
  addLineRect(-HALF_L, 0, LINE_W, PITCH_WIDTH + LINE_W);
  addLineRect(HALF_L, 0, LINE_W, PITCH_WIDTH + LINE_W);

  // Halfway line (at 52.5m)
  addLineRect(0, 0, LINE_W, PITCH_WIDTH);

  // Center circle (radius 9.15m) & Center spot
  const centerCircleGeo = new THREE.RingGeometry(9.15 - LINE_W / 2, 9.15 + LINE_W / 2, 72);
  const centerCircle = new THREE.Mesh(centerCircleGeo, lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.receiveShadow = true;
  linesGroup.add(centerCircle);
  disposables.push(centerCircleGeo);

  const centerSpotGeo = new THREE.CircleGeometry(0.22, 24);
  const centerSpot = new THREE.Mesh(centerSpotGeo, lineMat);
  centerSpot.rotation.x = -Math.PI / 2;
  linesGroup.add(centerSpot);
  disposables.push(centerSpotGeo);

  // Left & Right Penalty Boxes (40.32m wide x 16.5m deep) & 6-Yard Boxes (18.32m wide x 5.5m deep)
  for (const side of [-1, 1]) {
    const goalX = side * HALF_L;

    // 6-yard box
    const sixInnerX = goalX - side * 5.5;
    addLineRect(sixInnerX, 0, LINE_W, 18.32 + LINE_W);
    addLineRect((goalX + sixInnerX) / 2, -9.16, 5.5, LINE_W);
    addLineRect((goalX + sixInnerX) / 2, 9.16, 5.5, LINE_W);

    // 18-yard penalty box
    const penInnerX = goalX - side * 16.5;
    addLineRect(penInnerX, 0, LINE_W, 40.32 + LINE_W);
    addLineRect((goalX + penInnerX) / 2, -20.16, 16.5, LINE_W);
    addLineRect((goalX + penInnerX) / 2, 20.16, 16.5, LINE_W);

    // Penalty spot (11m from goal line)
    const spotX = goalX - side * 11;
    const spotGeo = new THREE.CircleGeometry(0.2, 20);
    const spot = new THREE.Mesh(spotGeo, lineMat);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(spotX, 0, 0);
    spot.receiveShadow = true;
    linesGroup.add(spot);
    disposables.push(spotGeo);

    // Penalty arc (radius 9.15m from spot, clipped outside 16.5m box)
    // Distance from spot (11m) to penalty box edge (16.5m) is 5.5m. cos(theta) = 5.5 / 9.15
    const halfArcAngle = Math.acos(5.5 / 9.15);
    const startAngle = side === -1 ? -halfArcAngle : Math.PI - halfArcAngle;
    const arcGeo = new THREE.RingGeometry(
      9.15 - LINE_W / 2,
      9.15 + LINE_W / 2,
      40,
      1,
      startAngle,
      halfArcAngle * 2
    );
    const arcMesh = new THREE.Mesh(arcGeo, lineMat);
    arcMesh.rotation.x = -Math.PI / 2;
    arcMesh.position.set(spotX, 0, 0);
    arcMesh.receiveShadow = true;
    linesGroup.add(arcMesh);
    disposables.push(arcGeo);
  }

  // 4 Corner Arcs (radius 1.0m)
  const cornerConfigs: Array<[number, number, number]> = [
    [-HALF_L, -HALF_W, 0],
    [HALF_L, -HALF_W, Math.PI / 2],
    [HALF_L, HALF_W, Math.PI],
    [-HALF_L, HALF_W, (3 * Math.PI) / 2],
  ];
  for (const [cx, cz, thetaStart] of cornerConfigs) {
    const cGeo = new THREE.RingGeometry(1.0 - LINE_W / 2, 1.0 + LINE_W / 2, 20, 1, thetaStart, Math.PI / 2);
    const cMesh = new THREE.Mesh(cGeo, lineMat);
    cMesh.rotation.x = -Math.PI / 2;
    cMesh.position.set(cx, 0, cz);
    linesGroup.add(cMesh);
    disposables.push(cGeo);
  }

  root.add(linesGroup);

  // 4. Two Exact FIFA Goals (7.32m wide x 2.44m high, 12cm round white posts, sloped 2.0m 10cm-square transparent net)
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf9fafb,
    roughness: 0.32,
    metalness: 0.22,
  });
  const netTex = createNetTexture();
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    alphaTest: 0.05,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.72,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
  });
  disposables.push(postMat, netTex, netMat);

  let leftGoalGroup!: THREE.Group;
  let rightGoalGroup!: THREE.Group;
  let leftNetMesh!: THREE.Mesh;
  let rightNetMesh!: THREE.Mesh;
  let leftNetBasePos!: Float32Array;
  let rightNetBasePos!: Float32Array;

  const buildGoal = (side: -1 | 1) => {
    const goalGroup = new THREE.Group();
    const goalX = side * HALF_L;
    goalGroup.position.set(goalX, 0, 0);

    const goalW = 7.32;
    const goalH = 2.44;
    const postR = 0.06; // 12cm diameter round posts
    const topDepth = 1.5; // Deeper FIFA net: 1.5m at top, 2.05m at ground!
    const botDepth = 2.05;

    const postGeo = new THREE.CylinderGeometry(postR, postR, goalH, 16);
    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(0, goalH / 2, -goalW / 2);
    leftPost.castShadow = true;

    const rightPost = new THREE.Mesh(postGeo, postMat);
    rightPost.position.set(0, goalH / 2, goalW / 2);
    rightPost.castShadow = true;

    const barGeo = new THREE.CylinderGeometry(postR, postR, goalW + postR * 2, 16);
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, goalH, 0);
    crossbar.castShadow = true;

    // Sloped rear support frame (top horizontal 1.0m -> diagonal back down to 2.05m ground bar)
    const topSideGeo = new THREE.CylinderGeometry(0.032, 0.032, topDepth, 10);
    const botSideGeo = new THREE.CylinderGeometry(0.032, 0.032, botDepth, 10);
    const diagLen = Math.hypot(botDepth - topDepth, goalH);
    const diagGeo = new THREE.CylinderGeometry(0.03, 0.03, diagLen, 10);
    const diagTilt = Math.atan2(botDepth - topDepth, goalH);

    for (const zSign of [-1, 1]) {
      const topSide = new THREE.Mesh(topSideGeo, postMat);
      topSide.rotation.z = Math.PI / 2;
      topSide.position.set(side * (topDepth / 2), goalH, zSign * (goalW / 2));

      const botSide = new THREE.Mesh(botSideGeo, postMat);
      botSide.rotation.z = Math.PI / 2;
      botSide.position.set(side * (botDepth / 2), 0.035, zSign * (goalW / 2));

      const diagPost = new THREE.Mesh(diagGeo, postMat);
      diagPost.rotation.z = side * diagTilt;
      diagPost.position.set(side * ((topDepth + botDepth) / 2), goalH / 2, zSign * (goalW / 2));

      goalGroup.add(topSide, botSide, diagPost);
    }

    const rearBar = new THREE.Mesh(barGeo, postMat);
    rearBar.rotation.x = Math.PI / 2;
    rearBar.scale.set(0.6, 1, 0.6);
    rearBar.position.set(side * botDepth, 0.035, 0);
    goalGroup.add(leftPost, rightPost, crossbar, rearBar);

    // 1. Sloped Deformable Back Net (20x12 segments so ball bulges locally when hitting net!)
    const backNetGeo = new THREE.PlaneGeometry(goalW, diagLen, 20, 12);
    const backNet = new THREE.Mesh(backNetGeo, netMat);
    backNet.position.set(side * ((topDepth + botDepth) / 2), goalH / 2, 0);
    backNet.rotation.order = 'YXZ';
    backNet.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    backNet.rotation.x = diagTilt;
    goalGroup.add(backNet);

    // 2. Top Roof Net (sloped/taut over top 1.0m)
    const topNetGeo = new THREE.PlaneGeometry(topDepth, goalW, 4, 18);
    const topNet = new THREE.Mesh(topNetGeo, netMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(side * (topDepth / 2), goalH, 0);
    goalGroup.add(topNet);

    // 3. Trapezoidal Side Nets (exact 0..1.0m top, 0..2.05m bottom, 0..2.44m height)
    const sidePos = new Float32Array([
      0, 0, 0,
      side * botDepth, 0, 0,
      side * topDepth, goalH, 0,
      0, goalH, 0,
    ]);
    const sideUvs = new Float32Array([0, 0, 0.35, 0, 0.2, 0.5, 0, 0.5]);
    const sideNetGeo = new THREE.BufferGeometry();
    sideNetGeo.setAttribute('position', new THREE.BufferAttribute(sidePos, 3));
    sideNetGeo.setAttribute('uv', new THREE.BufferAttribute(sideUvs, 2));
    sideNetGeo.setIndex([0, 1, 2, 0, 2, 3]);
    sideNetGeo.computeVertexNormals();
    for (const zSign of [-1, 1]) {
      const sNet = new THREE.Mesh(sideNetGeo, netMat);
      sNet.position.set(0, 0, zSign * (goalW / 2));
      goalGroup.add(sNet);
    }

    disposables.push(postGeo, barGeo, topSideGeo, botSideGeo, diagGeo, backNetGeo, topNetGeo, sideNetGeo);
    root.add(goalGroup);

    const posArr = backNetGeo.attributes.position.array as Float32Array;
    if (side === -1) {
      leftGoalGroup = goalGroup;
      leftNetMesh = backNet;
      leftNetBasePos = new Float32Array(posArr);
    } else {
      rightGoalGroup = goalGroup;
      rightNetMesh = backNet;
      rightNetBasePos = new Float32Array(posArr);
    }
  };

  buildGoal(-1);
  buildGoal(1);

  // 5. Corner Flags (1.5m flexible white pole + vibrant team pennant)
  const poleGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8);
  const flagGeo = new THREE.PlaneGeometry(0.45, 0.3);
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xe63946, side: THREE.DoubleSide, roughness: 0.6 });
  disposables.push(poleGeo, flagGeo, flagMat);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, postMat);
      pole.position.set(sx * HALF_L, 0.75, sz * HALF_W);
      pole.castShadow = true;
      const pennant = new THREE.Mesh(flagGeo, flagMat);
      pennant.position.set(sx * HALF_L + (sx === -1 ? 0.22 : -0.22), 1.33, sz * HALF_W);
      root.add(pole, pennant);
    }
  }

  // 6. Full PES/eFootball Cairo International Stadium + 40,000 Seated 3D Fans
  const stadium = buildCairoStadium(stadiumGroup);
  disposables.push(...stadium.disposables);
  root.add(stadiumGroup);

  // 7. Match Football (regulation 32-panel FIFA finish, sits 100% ON TOP of grass with soft radial shadow underneath)
  const ballGroup = new THREE.Group();
  const ballRadius = 0.135;
  const ballGeo = new THREE.SphereGeometry(ballRadius, 32, 32);
  const ballTex = createBallTexture();
  ballTex.anisotropy = maxAnisotropy;
  const ballMat = new THREE.MeshStandardMaterial({
    map: ballTex,
    roughness: 0.22,
    metalness: 0.08,
  });
  const ballSphere = new THREE.Mesh(ballGeo, ballMat);
  ballSphere.castShadow = true;
  ballSphere.receiveShadow = true;
  ballGroup.add(ballSphere);

  // Soft radial contact shadow flush on grass (worldY maintained at 0.012 in engine, never slicing ball!)
  const ballShadowGeo = new THREE.PlaneGeometry(0.46, 0.46);
  const ballShadowTex = createBallShadowTexture();
  const ballShadowMat = new THREE.MeshBasicMaterial({
    map: ballShadowTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const ballShadow = new THREE.Mesh(ballShadowGeo, ballShadowMat);
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.012 - ballRadius;
  ballGroup.add(ballShadow);
  ballGroup.userData.ballSphere = ballSphere;
  ballGroup.userData.ballShadow = ballShadow;
  disposables.push(ballGeo, ballTex, ballMat, ballShadowGeo, ballShadowTex, ballShadowMat);

  scene.add(root);
  scene.add(ballGroup);

  return {
    root,
    stadiumGroup,
    stadium,
    ballMesh: ballGroup,
    leftGoalGroup,
    rightGoalGroup,
    leftNetMesh,
    rightNetMesh,
    leftNetBasePos,
    rightNetBasePos,
    spawnSlideTrail,
    setWeatherVisuals,
    setNewTurf: (enabled: boolean) => {
      pitchMat.color.setHex(enabled ? 0xf8fff6 : 0xffffff);
      pitchMat.bumpScale = enabled ? 0.014 : 0.018;
      apronMat.color.setHex(enabled ? 0x33ad2a : 0x2e9b26);
    },
    disposables,
  };
}

/**
 * Bright, even stadium floodlight illumination (1 single shadow-casting light + wide white sky/corner fills)
 * so the pitch has zero dark spots and runs smoothly at 60 FPS on mobile GPUs.
 */
export function setupStadiumLighting(scene: THREE.Scene) {
  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x3b8532, 1.15);
  scene.add(hemi);

  const ambient = new THREE.AmbientLight(0xffffff, 0.25);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
  keyLight.position.set(-42, 52, 36);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 12;
  keyLight.shadow.camera.far = 160;
  keyLight.shadow.camera.left = -60;
  keyLight.shadow.camera.right = 60;
  keyLight.shadow.camera.top = 42;
  keyLight.shadow.camera.bottom = -42;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 2.0;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf0f9ff, 1.05);
  fillLight.position.set(45, 48, -36);
  fillLight.castShadow = false;
  scene.add(fillLight);

  scene.userData.lighting = { hemi, ambient, keyLight, fillLight };
}
