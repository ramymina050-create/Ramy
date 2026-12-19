import * as THREE from 'three';
import { CreatedPlayer, StoreBootItem } from './careerTypes';
import { KitColors } from './types';
import { drawClubCrestOnCanvas } from './clubCrestCanvas';

export interface MenuShowcaseRig {
  root: THREE.Group;
  animate: (elapsed: number) => void;
  disposables: Array<{ dispose: () => void }>;
}

function adjustHex(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0.02 * Math.sign(amount), amount);
  return `#${c.getHexString()}`;
}

function createClothFoldBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal & vertical realistic fabric tension folds
  for (let i = 0; i < 42; i++) {
    const x = (i * 29) % 512;
    const y = (i * 67) % 512;
    const grad = ctx.createLinearGradient(x, y, x + 70, y + 110);
    grad.addColorStop(0, 'rgba(128,128,128,0)');
    grad.addColorStop(0.5, i % 2 === 0 ? 'rgba(205,205,205,0.28)' : 'rgba(60,60,60,0.28)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4 + (i % 5);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 32, y + 48, x + 68, y + 112);
    ctx.stroke();
  }

  // Fine athletic jersey mesh weave
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 512; y += 6) {
    for (let x = 0; x < 512; x += 6) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createFaceSkinTexture(skinTone: string, hairColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle cheekbone warmth & natural facial shading centered at u = 0.5 (x = 512)
  const cheekGradL = ctx.createRadialGradient(428, 275, 8, 428, 275, 62);
  cheekGradL.addColorStop(0, 'rgba(210, 105, 85, 0.22)');
  cheekGradL.addColorStop(1, 'rgba(210, 105, 85, 0)');
  ctx.fillStyle = cheekGradL;
  ctx.fillRect(350, 210, 160, 140);

  const cheekGradR = ctx.createRadialGradient(596, 275, 8, 596, 275, 62);
  cheekGradR.addColorStop(0, 'rgba(210, 105, 85, 0.22)');
  cheekGradR.addColorStop(1, 'rgba(210, 105, 85, 0)');
  ctx.fillStyle = cheekGradR;
  ctx.fillRect(514, 210, 160, 140);

  // Subtle forehead & jawline depth shading
  const jawShade = ctx.createLinearGradient(0, 320, 0, 500);
  jawShade.addColorStop(0, 'rgba(0,0,0,0)');
  jawShade.addColorStop(1, 'rgba(35,18,10,0.28)');
  ctx.fillStyle = jawShade;
  ctx.fillRect(0, 320, 1024, 192);

  // Micro skin pores (deterministic stipple)
  let seed = 4099;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4200; i++) {
    const px = rand() * 1024;
    const py = 120 + rand() * 340;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(60,30,15,0.06)' : 'rgba(255,235,215,0.05)';
    ctx.fillRect(px, py, 1.6, 1.6);
  }

  // Soft under-eye shadow & smile nasolabial contour
  ctx.strokeStyle = 'rgba(70, 35, 18, 0.14)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(474, 282);
  ctx.quadraticCurveTo(454, 316, 456, 344);
  ctx.moveTo(550, 282);
  ctx.quadraticCurveTo(570, 316, 568, 344);
  ctx.stroke();

  // 1mm realistic short stubble beard & mustache around jawline, chin & upper lip
  const beardCol = new THREE.Color(hairColor);
  const bR = Math.round(beardCol.r * 255);
  const bG = Math.round(beardCol.g * 255);
  const bB = Math.round(beardCol.b * 255);

  for (let i = 0; i < 3600; i++) {
    const rx = 385 + rand() * 254;
    const ry = 290 + rand() * 165;
    const dx = (rx - 512) / 118;
    const dy = (ry - 355) / 86;
    const rDist = dx * dx + dy * dy;

    // Exclude center mouth/cheekbone interior so stubble traces jaw, chin & light mustache naturally
    const inMouthGap = Math.abs(rx - 512) < 38 && ry > 322 && ry < 358;
    const inMustache = Math.abs(rx - 512) < 42 && ry >= 306 && ry <= 324;
    const inChinPatch = Math.abs(rx - 512) < 58 && ry >= 358 && ry <= 428;
    const inJawCurve = rDist > 0.45 && rDist < 1.05 && ry > 295 && ry < 438;

    if (!inMouthGap && (inMustache || inChinPatch || inJawCurve)) {
      const alpha = 0.16 + rand() * 0.24;
      ctx.fillStyle = `rgba(${bR}, ${bG}, ${bB}, ${alpha.toFixed(2)})`;
      ctx.fillRect(rx, ry, 1.4, 2.2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  grad.addColorStop(0, '#09090b');
  grad.addColorStop(0.32, '#09090b');
  grad.addColorStop(0.35, '#4b2a14');
  grad.addColorStop(0.74, '#6e4020');
  grad.addColorStop(0.95, '#2b1609');
  grad.addColorStop(1, '#1e1007');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle iris striations
  ctx.strokeStyle = 'rgba(180, 120, 65, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22);
    ctx.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
    ctx.stroke();
  }

  // Crisp bright eye catchlight glint
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(52, 48, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createJerseyTexture(
  kit: KitColors,
  jerseyNumber: number,
  playerName: string,
  sponsorLabel: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const baseHex = kit.primaryHex || '#c81e2b';
  const trimHex = kit.trimHex || '#ffffff';

  // Rich shaded jersey fabric base
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  bgGrad.addColorStop(0, adjustHex(baseHex, 0.04));
  bgGrad.addColorStop(0.5, baseHex);
  bgGrad.addColorStop(1, adjustHex(baseHex, -0.06));
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle vertical jacquard stripes
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let x = 0; x < 1024; x += 48) {
    ctx.fillRect(x, 0, 22, 1024);
  }

  // White shoulder stripes & crisp V-collar trim
  // Note: thetaStart = Math.PI/2 places Back at u=0.25 (x=256) & Front at u=0.75 (x=768)
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 1024, 42);
  ctx.fillStyle = 'rgba(15,23,42,0.18)';
  ctx.fillRect(0, 42, 1024, 8);

  // Shoulder 3-stripe accent bands
  ctx.fillStyle = trimHex;
  for (const sx of [512, 1024]) {
    ctx.fillRect(sx - 44, 24, 12, 220);
    ctx.fillRect(sx - 20, 24, 12, 220);
    ctx.fillRect(sx + 4, 24, 12, 220);
  }

  // ---- FRONT CHEST (centered at u = 0.75 -> x = 768) ----
  const fX = 768;

  // Club Crest Badge on Left Chest (player's left = +X side = u slightly left/right depending on theta dir)
  // For CylinderGeometry(thetaStart=PI/2, thetaLength=2PI):
  // x = r * sin(theta). At u=0.75, theta=2PI (x=0, z=+r).
  // At u=0.69, theta=1.88PI => sin(theta) < 0 (x < 0, player's right).
  // At u=0.81, theta=2.12PI => sin(theta) > 0 (x > 0, player's LEFT chest!).
  const badgeX = 832;
  const badgeY = 235;
  drawClubCrestOnCanvas(ctx, badgeX, badgeY, 82, {
    teamName: kit.clubTag || 'مصر',
    primaryHex: kit.primaryHex,
    trimHex: kit.trimHex,
  });

  // Small manufacturer emblem on right chest (x = 704)
  ctx.fillStyle = trimHex;
  ctx.font = '900 22px sans-serif';
  ctx.fillText('PRO', 704, 224);

  // Front Small Jersey Number (#10) cleanly above sponsor
  ctx.fillStyle = trimHex;
  ctx.font = '900 54px sans-serif';
  ctx.fillText(String(jerseyNumber), fX, 275);

  // Middle Chest White Sponsor Logo ("etisalat" by default or active Sponsor)
  const spText = sponsorLabel || 'etisalat';
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.font = 'italic 900 54px sans-serif';
  ctx.fillText(spText, fX + 2, 412);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 54px sans-serif';
  ctx.fillText(spText, fX, 408);

  // Subtle sponsor underline flourish
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(fX - 96, 444, 192, 5);

  // ---- BACK (centered at u = 0.25 -> x = 256) ----
  const bX = 256;
  ctx.fillStyle = trimHex;
  ctx.font = '900 44px Cairo, sans-serif';
  ctx.fillText(playerName.slice(0, 12) || 'البطل', bX, 175);
  ctx.font = '900 230px sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillText(String(jerseyNumber), bX + 4, 424);
  ctx.fillStyle = trimHex;
  ctx.fillText(String(jerseyNumber), bX, 418);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createShortsTexture(kit: KitColors, jerseyNumber: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = kit.shortsHex || adjustHex(kit.primaryHex, -0.1);
  ctx.fillRect(0, 0, 512, 512);

  // White athletic side trim stripes
  ctx.fillStyle = kit.trimHex || '#ffffff';
  ctx.fillRect(0, 0, 44, 512);
  ctx.fillRect(468, 0, 44, 512);

  // Number on right front thigh area
  ctx.fillStyle = kit.trimHex || '#ffffff';
  ctx.font = '900 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(jerseyNumber), 336, 320);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStuddedBootGroup(
  bootHex: string,
  trimHex: string,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();

  const upperMat = new THREE.MeshStandardMaterial({ color: bootHex, roughness: 0.34, metalness: 0.16 });
  const soleMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.42, metalness: 0.2 });
  const laceMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 });
  const studMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.28, metalness: 0.72 });
  disposables.push(upperMat, soleMat, laceMat, studMat);

  // Main upper shoe body (pointing +Z)
  const mainGeo = new THREE.CapsuleGeometry(0.047, 0.15, 8, 16);
  mainGeo.rotateX(Math.PI / 2);
  const mainMesh = new THREE.Mesh(mainGeo, upperMat);
  mainMesh.scale.set(1.06, 0.78, 1.0);
  mainMesh.position.set(0, 0.048, 0.048);
  mainMesh.castShadow = true;

  // Ankle collar cuff
  const cuffGeo = new THREE.CylinderGeometry(0.045, 0.048, 0.06, 16);
  const cuffMesh = new THREE.Mesh(cuffGeo, upperMat);
  cuffMesh.position.set(0, 0.078, -0.025);
  cuffMesh.castShadow = true;

  // Soleplate
  const soleGeo = new THREE.BoxGeometry(0.092, 0.016, 0.245);
  const soleMesh = new THREE.Mesh(soleGeo, soleMat);
  soleMesh.position.set(0, 0.018, 0.046);
  soleMesh.castShadow = true;

  // White athletic side stripes
  const stripeGeo = new THREE.BoxGeometry(0.098, 0.018, 0.065);
  const stripeMesh = new THREE.Mesh(stripeGeo, laceMat);
  stripeMesh.position.set(0, 0.048, 0.022);

  // White crisscross laces on top instep
  const laceGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.052, 6);
  laceGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const lace = new THREE.Mesh(laceGeo, laceMat);
    lace.position.set(0, 0.081 - i * 0.005, 0.025 + i * 0.02);
    lace.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.22;
    g.add(lace);
  }

  // 8 metallic/white molded studs under soleplate touching y = 0
  const studGeo = new THREE.CylinderGeometry(0.007, 0.005, 0.014, 8);
  const studPositions: Array<[number, number]> = [
    [-0.028, -0.05],
    [0.028, -0.05],
    [-0.032, 0.015],
    [0.032, 0.015],
    [-0.03, 0.085],
    [0.03, 0.085],
    [-0.024, 0.138],
    [0.024, 0.138],
  ];
  for (const [sx, sz] of studPositions) {
    const stud = new THREE.Mesh(studGeo, studMat);
    stud.position.set(sx, 0.007, sz);
    g.add(stud);
  }

  g.add(mainMesh, cuffMesh, soleMesh, stripeMesh);
  disposables.push(mainGeo, cuffGeo, soleGeo, stripeGeo, laceGeo, studGeo);
  return g;
}

function createSculptedFiveFingerHand(
  side: -1 | 1, // -1 = Right hand, +1 = Left hand
  pose: 'hip' | 'relaxed',
  skinMat: THREE.Material,
  nailMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const hand = new THREE.Group();

  // Palm
  const palmGeo = new THREE.BoxGeometry(0.036, 0.072, 0.068);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.032, 0.005);
  palm.castShadow = true;
  hand.add(palm);

  // 5 Distinct Separated Fingers (Thumb + Index, Middle, Ring, Pinky)
  const fingerSpecs = [
    { name: 'index', z: 0.025, len: 0.064, rad: 0.0078, curl: pose === 'hip' ? 0.55 : 0.25 },
    { name: 'middle', z: 0.008, len: 0.070, rad: 0.0082, curl: pose === 'hip' ? 0.62 : 0.30 },
    { name: 'ring', z: -0.010, len: 0.065, rad: 0.0076, curl: pose === 'hip' ? 0.68 : 0.34 },
    { name: 'pinky', z: -0.026, len: 0.052, rad: 0.0066, curl: pose === 'hip' ? 0.72 : 0.38 },
  ];

  const nailGeo = new THREE.BoxGeometry(0.005, 0.011, 0.009);
  disposables.push(palmGeo, nailGeo);

  for (const f of fingerSpecs) {
    const fGroup = new THREE.Group();
    fGroup.position.set(0, -0.064, f.z);
    fGroup.rotation.z = side * -f.curl;

    const seg1Geo = new THREE.CapsuleGeometry(f.rad, f.len * 0.45, 4, 8);
    const seg1 = new THREE.Mesh(seg1Geo, skinMat);
    seg1.position.y = -f.len * 0.26;
    fGroup.add(seg1);

    const tipGroup = new THREE.Group();
    tipGroup.position.y = -f.len * 0.52;
    tipGroup.rotation.z = side * -f.curl * 0.65;

    const seg2Geo = new THREE.CapsuleGeometry(f.rad * 0.88, f.len * 0.38, 4, 8);
    const seg2 = new THREE.Mesh(seg2Geo, skinMat);
    seg2.position.y = -f.len * 0.22;
    tipGroup.add(seg2);

    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.position.set(side * (f.rad * 0.78), -f.len * 0.34, 0);
    tipGroup.add(nail);

    fGroup.add(tipGroup);
    hand.add(fGroup);
    disposables.push(seg1Geo, seg2Geo);
  }

  // Thumb separated forward & inward
  const thumbGroup = new THREE.Group();
  thumbGroup.position.set(side * -0.008, -0.022, 0.036);
  thumbGroup.rotation.x = pose === 'hip' ? 0.45 : 0.35;
  thumbGroup.rotation.z = side * (pose === 'hip' ? 0.65 : -0.35);
  const thumbGeo = new THREE.CapsuleGeometry(0.0088, 0.036, 4, 8);
  const thumbMesh = new THREE.Mesh(thumbGeo, skinMat);
  thumbMesh.position.y = -0.022;
  const thumbNail = new THREE.Mesh(nailGeo, nailMat);
  thumbNail.position.set(side * 0.007, -0.036, 0.003);
  thumbGroup.add(thumbMesh, thumbNail);
  hand.add(thumbGroup);
  disposables.push(thumbGeo);

  return hand;
}

function resolveBootColors(bootId: string, catalog: StoreBootItem[]): { upper: string; trim: string } {
  const item = catalog.find((b) => b.id === bootId);
  if (item) {
    if (item.bootColor === 'white') return { upper: '#f8fafc', trim: '#111827' };
    if (item.bootColor === 'red') return { upper: '#dc2626', trim: '#ffffff' };
    if (item.bootColor === 'blue') return { upper: '#2563eb', trim: '#f8fafc' };
    if (item.id.includes('gold')) return { upper: '#eab308', trim: '#111827' };
    if (item.id.includes('green')) return { upper: '#16a34a', trim: '#ffffff' };
    if (item.id.includes('orange')) return { upper: '#ea580c', trim: '#111827' };
  }
  return { upper: '#111827', trim: '#ffffff' };
}

export function buildMenuShowcasePlayer(params: {
  player: CreatedPlayer;
  kit: KitColors;
  bootId: string;
  bootCatalog: StoreBootItem[];
  sponsorLabel: string;
}): MenuShowcaseRig {
  const { player, kit, bootId, bootCatalog, sponsorLabel } = params;
  const disposables: Array<{ dispose: () => void }> = [];

  const root = new THREE.Group();
  const hScale = THREE.MathUtils.clamp((player.heightCm || 180) / 180, 0.9, 1.12);
  root.scale.setScalar(hScale);

  const skinHex = player.skinTone || '#d69e74';
  const hairHex = player.hairColor || '#1e1612';
  const jerseyNo = player.jerseyNumber || 10;
  const pName = player.name.trim() || 'البطل';

  // Textures & PBR Materials
  const faceTex = createFaceSkinTexture(skinHex, hairHex);
  const irisTex = createIrisTexture();
  const foldBump = createClothFoldBumpTexture();
  const jerseyTex = createJerseyTexture(kit, jerseyNo, pName, sponsorLabel);
  const shortsTex = createShortsTexture(kit, jerseyNo);
  disposables.push(faceTex, irisTex, foldBump, jerseyTex, shortsTex);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    roughness: 0.62,
    metalness: 0.03,
  });
  const headSkinMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.6,
    metalness: 0.03,
  });
  const nailMat = new THREE.MeshStandardMaterial({ color: '#f3d5c0', roughness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairHex,
    roughness: 0.46,
    metalness: 0.08,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ map: irisTex, roughness: 0.2 });
  const lipMat = new THREE.MeshStandardMaterial({ color: adjustHex(skinHex, -0.14), roughness: 0.48 });
  const teethMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.3 });

  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    bumpMap: foldBump,
    bumpScale: 0.015,
    roughness: 0.72,
    metalness: 0.04,
  });
  const jerseySolidMat = new THREE.MeshStandardMaterial({
    color: kit.primaryHex || '#c81e2b',
    bumpMap: foldBump,
    bumpScale: 0.012,
    roughness: 0.72,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: kit.trimHex || '#ffffff',
    roughness: 0.6,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    map: shortsTex,
    bumpMap: foldBump,
    bumpScale: 0.014,
    roughness: 0.76,
    metalness: 0.03,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: kit.socksHex || kit.primaryHex || '#c81e2b',
    roughness: 0.78,
  });
  disposables.push(skinMat, headSkinMat, nailMat, hairMat, scleraMat, irisMat, lipMat, teethMat, jerseyMat, jerseySolidMat, trimMat, shortsMat, sockMat);

  // ---- TORSO & BREATHING GROUP (Pelvis -> Chest -> Collar) ----
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.90, 0);
  root.add(upperBody);

  // Athletic V-taper jersey torso: shoulders ~0.44m wide (x-scale 1.24, z-scale 0.74)
  // thetaStart = Math.PI/2 makes Front = u=0.75 (+Z), Back = u=0.25 (-Z)!
  const torsoGeo = new THREE.CylinderGeometry(0.185, 0.148, 0.56, 36, 12, false, Math.PI / 2, Math.PI * 2);
  torsoGeo.scale(1.24, 1.0, 0.76);
  const torsoMesh = new THREE.Mesh(torsoGeo, jerseyMat);
  torsoMesh.position.set(0, 0.28, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  upperBody.add(torsoMesh);

  // Pectoral chest contour (breathes subtly)
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.36, 0.02);
  const chestPecGeo = new THREE.SphereGeometry(0.132, 24, 18);
  chestPecGeo.scale(1.42, 0.95, 0.72);
  const chestMesh = new THREE.Mesh(chestPecGeo, jerseySolidMat);
  chestMesh.castShadow = true;
  chestGroup.add(chestMesh);
  upperBody.add(chestGroup);

  // Crisp White Collar Trim around neck base
  const collarGeo = new THREE.TorusGeometry(0.088, 0.017, 12, 28);
  collarGeo.rotateX(Math.PI / 2 + 0.12);
  const collarMesh = new THREE.Mesh(collarGeo, trimMat);
  collarMesh.position.set(0, 0.565, 0.012);
  upperBody.add(collarMesh);

  // Muscular Neck
  const neckGeo = new THREE.CylinderGeometry(0.056, 0.072, 0.125, 20);
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.set(0, 0.615, 0.008);
  neckMesh.castShadow = true;
  upperBody.add(neckMesh);

  disposables.push(torsoGeo, chestPecGeo, collarGeo, neckGeo);

  // ---- HEAD, SCULPTED FACE, EYES (BLINK), HAIR & EARS ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.755, 0.014);
  upperBody.add(headGroup);

  // Smooth sculpted oval head with cheekbones & tapered Egyptian chin (phiStart=-PI/2 => u=0.5 is exact +Z)
  const headGeo = new THREE.SphereGeometry(0.108, 36, 28, -Math.PI / 2, Math.PI * 2);
  const posAttr = headGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);

    // Oval stretch + slight jaw taper below cheeks
    x *= 0.85;
    y *= 1.15;
    z *= 0.96;
    if (y < -0.01) {
      const t = Math.min(1, (-y - 0.01) / 0.11);
      x *= 1 - t * 0.22;
      z *= 1 - t * 0.08;
    }
    // Slight brow & cheekbone fullness on +Z
    if (z > 0.04 && y > -0.02 && y < 0.05) {
      z += 0.008;
    }
    posAttr.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, headSkinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Left & Right Ears
  const earGeo = new THREE.SphereGeometry(0.022, 12, 10);
  earGeo.scale(0.42, 1.12, 0.68);
  for (const s of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(s * 0.091, -0.006, -0.006);
    ear.rotation.z = s * -0.14;
    ear.rotation.y = s * 0.22;
    headGroup.add(ear);
  }

  // Forward Eyes (White Sclera + Iris + Pupil + Eyelashes + Animated Blink Eyelids + Thick Eyebrows)
  const eyelidLeftGroup = new THREE.Group();
  const eyelidRightGroup = new THREE.Group();
  const eyeBallGeo = new THREE.SphereGeometry(0.0155, 16, 14);
  const irisPlaneGeo = new THREE.CircleGeometry(0.0092, 18);
  const browGeo = new THREE.BoxGeometry(0.031, 0.0085, 0.013);
  const lashGeo = new THREE.BoxGeometry(0.028, 0.0038, 0.009);
  const lidGeo = new THREE.SphereGeometry(0.0168, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);

  for (const s of [-1, 1] as const) {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(s * 0.035, 0.018, 0.088);

    const sclera = new THREE.Mesh(eyeBallGeo, scleraMat);
    sclera.scale.set(1.08, 0.86, 0.85);
    eyeRoot.add(sclera);

    const iris = new THREE.Mesh(irisPlaneGeo, irisMat);
    iris.position.set(0, 0, 0.0136);
    eyeRoot.add(iris);

    // Upper Eyelash ridge
    const lash = new THREE.Mesh(lashGeo, hairMat);
    lash.position.set(0, 0.011, 0.011);
    lash.rotation.z = s * -0.06;
    eyeRoot.add(lash);

    // Animated Upper Eyelid for natural 4-second blinking
    const lidPivot = s === -1 ? eyelidRightGroup : eyelidLeftGroup;
    lidPivot.position.set(0, 0, 0);
    const lidMesh = new THREE.Mesh(lidGeo, skinMat);
    lidMesh.rotation.x = -0.35;
    lidPivot.add(lidMesh);
    eyeRoot.add(lidPivot);

    // Natural Thick Arched Eyebrow
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(s * 0.035, 0.038, 0.095);
    brow.rotation.z = s * -0.09;
    brow.rotation.y = s * 0.14;
    headGroup.add(brow);
    headGroup.add(eyeRoot);
  }

  // Real Sculpted Nose (Bridge + Tip + 2 Nostrils)
  const noseBridgeGeo = new THREE.CapsuleGeometry(0.0095, 0.028, 6, 10);
  const noseBridge = new THREE.Mesh(noseBridgeGeo, skinMat);
  noseBridge.position.set(0, -0.002, 0.104);
  noseBridge.rotation.x = -0.24;
  headGroup.add(noseBridge);

  const noseTipGeo = new THREE.SphereGeometry(0.0125, 12, 10);
  noseTipGeo.scale(1.12, 0.82, 0.95);
  const noseTip = new THREE.Mesh(noseTipGeo, skinMat);
  noseTip.position.set(0, -0.018, 0.111);
  headGroup.add(noseTip);

  const nostrilMat = new THREE.MeshStandardMaterial({ color: adjustHex(skinHex, -0.25), roughness: 0.8 });
  const nostrilGeo = new THREE.SphereGeometry(0.0042, 8, 6);
  for (const s of [-1, 1] as const) {
    const nos = new THREE.Mesh(nostrilGeo, nostrilMat);
    nos.position.set(s * 0.0082, -0.023, 0.104);
    headGroup.add(nos);
  }

  // Natural Confident Smiling Mouth & Lips + Hint of Teeth
  const upperLipGeo = new THREE.TorusGeometry(0.019, 0.0042, 8, 16, Math.PI * 0.82);
  const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
  upperLip.position.set(0, -0.056, 0.095);
  upperLip.rotation.z = Math.PI + 0.28;
  upperLip.rotation.x = 0.2;
  headGroup.add(upperLip);

  const lowerLipGeo = new THREE.TorusGeometry(0.017, 0.0046, 8, 16, Math.PI * 0.78);
  const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
  lowerLip.position.set(0, -0.056, 0.094);
  lowerLip.rotation.z = 0.34;
  lowerLip.rotation.x = -0.22;
  headGroup.add(lowerLip);

  const teethGeo = new THREE.BoxGeometry(0.026, 0.006, 0.008);
  const teeth = new THREE.Mesh(teethGeo, teethMat);
  teeth.position.set(0, -0.055, 0.093);
  headGroup.add(teeth);

  // ---- 3D VOLUMETRIC LAYERED MODERN EGYPTIAN HAIRCUT (Never covers eyes!) ----
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  if (player.hairStyle !== 'bald') {
    // Tapered crown cap sitting strictly behind forehead hairline
    const crownGeo = new THREE.SphereGeometry(0.112, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
    crownGeo.scale(0.87, 1.15, 0.99);
    const crownMesh = new THREE.Mesh(crownGeo, hairMat);
    crownMesh.position.set(0, 0.012, -0.012);
    crownMesh.rotation.x = -0.26; // tilts back so forehead stays clean above eyebrows
    crownMesh.castShadow = true;
    hairGroup.add(crownMesh);
    disposables.push(crownGeo);

    // Sculpted layered top hair tufts (modern Egyptian textured wave)
    const tuftGeo = new THREE.CapsuleGeometry(0.019, 0.044, 6, 10);
    disposables.push(tuftGeo);

    const tuftCount = player.hairStyle === 'curly' ? 28 : player.hairStyle === 'long' ? 24 : 22;
    for (let i = 0; i < tuftCount; i++) {
      const row = Math.floor(i / 5);
      const col = (i % 5) - 2;
      const tuft = new THREE.Mesh(tuftGeo, hairMat);
      const baseX = col * 0.025 + Math.sin(i * 1.9) * 0.008;
      const baseZ = 0.036 - row * 0.027;
      const baseY = 0.114 - Math.abs(col) * 0.009 - row * 0.006;

      if (player.hairStyle === 'mohawk' && Math.abs(col) >= 1) continue;

      tuft.position.set(baseX, baseY, baseZ);
      tuft.rotation.x = -0.45 - row * 0.12;
      tuft.rotation.z = col * -0.14 + Math.sin(i * 2.3) * 0.15;
      tuft.scale.setScalar(player.hairStyle === 'curly' ? 0.95 : 1.05);
      tuft.castShadow = true;
      hairGroup.add(tuft);
    }
  }

  disposables.push(
    headGeo,
    earGeo,
    eyeBallGeo,
    irisPlaneGeo,
    browGeo,
    lashGeo,
    lidGeo,
    noseBridgeGeo,
    noseTipGeo,
    nostrilMat,
    nostrilGeo,
    upperLipGeo,
    lowerLipGeo,
    teethGeo
  );

  // ---- ARMS & HERO STANCE (Right arm on Hip, Left arm relaxed with 5-finger sculpted hands!) ----
  // Left Arm (+X side, viewer's right): relaxed down by side
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.245, 0.495, 0.0);
  leftShoulder.rotation.z = 0.13;
  leftShoulder.rotation.x = 0.05;
  upperBody.add(leftShoulder);

  const sleeveGeo = new THREE.CylinderGeometry(0.062, 0.056, 0.16, 18);
  const leftSleeve = new THREE.Mesh(sleeveGeo, jerseySolidMat);
  leftSleeve.position.y = -0.07;
  leftSleeve.castShadow = true;
  leftShoulder.add(leftSleeve);

  const sleeveTrimGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.022, 18);
  const leftSleeveTrim = new THREE.Mesh(sleeveTrimGeo, trimMat);
  leftSleeveTrim.position.y = -0.148;
  leftShoulder.add(leftSleeveTrim);

  const upperArmGeo = new THREE.CapsuleGeometry(0.044, 0.14, 8, 14);
  const leftUpperArm = new THREE.Mesh(upperArmGeo, skinMat);
  leftUpperArm.position.y = -0.19;
  leftUpperArm.castShadow = true;
  leftShoulder.add(leftUpperArm);

  // Bright yellow Captain Armband with crisp "C" on left upper arm (FIFA hero identity!)
  const bandCanvas = document.createElement('canvas');
  bandCanvas.width = 256;
  bandCanvas.height = 64;
  const bandCtx = bandCanvas.getContext('2d')!;
  bandCtx.fillStyle = '#facc15';
  bandCtx.fillRect(0, 0, 256, 64);
  bandCtx.fillStyle = '#111827';
  bandCtx.fillRect(0, 0, 256, 8);
  bandCtx.fillRect(0, 56, 256, 8);
  bandCtx.font = '900 44px Arial, sans-serif';
  bandCtx.textAlign = 'center';
  bandCtx.textBaseline = 'middle';
  bandCtx.fillText('C', 64, 34);
  bandCtx.fillText('C', 192, 34);
  const bandTex = new THREE.CanvasTexture(bandCanvas);
  bandTex.colorSpace = THREE.SRGBColorSpace;
  const bandGeo = new THREE.CylinderGeometry(0.052, 0.05, 0.052, 20);
  const bandMat = new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.55, metalness: 0.05 });
  const captainBand = new THREE.Mesh(bandGeo, bandMat);
  captainBand.position.y = -0.175;
  leftShoulder.add(captainBand);
  disposables.push(bandTex, bandGeo, bandMat);

  const leftElbow = new THREE.Group();
  leftElbow.position.set(0, -0.285, 0);
  leftElbow.rotation.x = -0.24;
  leftElbow.rotation.z = -0.08;
  leftShoulder.add(leftElbow);

  const forearmGeo = new THREE.CapsuleGeometry(0.036, 0.185, 8, 14);
  const leftForearm = new THREE.Mesh(forearmGeo, skinMat);
  leftForearm.position.y = -0.115;
  leftForearm.castShadow = true;
  leftElbow.add(leftForearm);

  const leftHand = createSculptedFiveFingerHand(1, 'relaxed', skinMat, nailMat, disposables);
  leftHand.position.set(0, -0.23, 0);
  leftElbow.add(leftHand);

  // Right Arm (-X side, viewer's left): Hero confident HAND-ON-HIP pose!
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.245, 0.495, 0.0);
  rightShoulder.rotation.z = -0.58; // elbow angled out
  rightShoulder.rotation.x = 0.08;
  upperBody.add(rightShoulder);

  const rightSleeve = new THREE.Mesh(sleeveGeo, jerseySolidMat);
  rightSleeve.position.y = -0.07;
  rightSleeve.castShadow = true;
  rightShoulder.add(rightSleeve);

  const rightSleeveTrim = new THREE.Mesh(sleeveTrimGeo, trimMat);
  rightSleeveTrim.position.y = -0.148;
  rightShoulder.add(rightSleeveTrim);

  const rightUpperArm = new THREE.Mesh(upperArmGeo, skinMat);
  rightUpperArm.position.y = -0.19;
  rightUpperArm.castShadow = true;
  rightShoulder.add(rightUpperArm);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0, -0.285, 0);
  rightElbow.rotation.z = 1.15; // forearm bends neatly inward so hand lands squarely on waist/hip!
  rightElbow.rotation.x = -0.24;
  rightShoulder.add(rightElbow);

  const rightForearm = new THREE.Mesh(forearmGeo, skinMat);
  rightForearm.position.y = -0.115;
  rightForearm.castShadow = true;
  rightElbow.add(rightForearm);

  const rightHand = createSculptedFiveFingerHand(-1, 'hip', skinMat, nailMat, disposables);
  rightHand.position.set(0, -0.23, 0);
  rightHand.rotation.z = 0.35;
  rightElbow.add(rightHand);

  disposables.push(sleeveGeo, sleeveTrimGeo, upperArmGeo, forearmGeo);

  // ---- ATHLETIC PELVIS, SHORTS, THIGHS, KNEES, CALVES, SOCKS & STUDDED BOOTS ----
  const shortsPelvisGeo = new THREE.CylinderGeometry(0.156, 0.168, 0.14, 24);
  shortsPelvisGeo.scale(1.2, 1.0, 0.86);
  const pelvisMesh = new THREE.Mesh(shortsPelvisGeo, shortsMat);
  pelvisMesh.position.set(0, 0.89, 0);
  pelvisMesh.castShadow = true;
  root.add(pelvisMesh);
  disposables.push(shortsPelvisGeo);

  const bootColors = resolveBootColors(bootId, bootCatalog);

  const thighLegGeo = new THREE.CylinderGeometry(0.088, 0.098, 0.25, 22);
  const thighSkinGeo = new THREE.CapsuleGeometry(0.072, 0.19, 10, 16);
  const calfGeo = new THREE.CapsuleGeometry(0.056, 0.12, 10, 14);
  const sockGeo = new THREE.CylinderGeometry(0.055, 0.044, 0.28, 20);
  const sockBandGeo = new THREE.CylinderGeometry(0.057, 0.056, 0.032, 20);
  disposables.push(thighLegGeo, thighSkinGeo, calfGeo, sockGeo, sockBandGeo);

  // Right leg slightly relaxed back, Left leg slightly stepped forward (+0.06m Z)
  for (const s of [-1, 1] as const) {
    const legRoot = new THREE.Group();
    legRoot.position.set(s * 0.115, 0.87, s === 1 ? 0.025 : -0.02);
    legRoot.rotation.x = s === 1 ? -0.08 : 0.05;
    legRoot.rotation.z = s * 0.04;
    root.add(legRoot);

    const shortsLeg = new THREE.Mesh(thighLegGeo, shortsMat);
    shortsLeg.position.y = -0.11;
    shortsLeg.castShadow = true;
    legRoot.add(shortsLeg);

    const thighSkin = new THREE.Mesh(thighSkinGeo, skinMat);
    thighSkin.position.y = -0.25;
    thighSkin.castShadow = true;
    legRoot.add(thighSkin);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.39, 0);
    kneeGroup.rotation.x = s === 1 ? 0.08 : -0.04;
    legRoot.add(kneeGroup);

    const upperCalf = new THREE.Mesh(calfGeo, skinMat);
    upperCalf.position.y = -0.075;
    upperCalf.castShadow = true;
    kneeGroup.add(upperCalf);

    const sockMesh = new THREE.Mesh(sockGeo, sockMat);
    sockMesh.position.y = -0.245;
    sockMesh.castShadow = true;
    kneeGroup.add(sockMesh);

    const sockBand = new THREE.Mesh(sockBandGeo, trimMat);
    sockBand.position.y = -0.115;
    kneeGroup.add(sockBand);

    const boot = createStuddedBootGroup(bootColors.upper, bootColors.trim, disposables);
    boot.position.set(0, -0.47, 0);
    boot.rotation.y = s * 0.12;
    kneeGroup.add(boot);
  }

  // Keep references to both legs so the idle loop can perform realistic leg-stretch warmup & small jump!
  const legRefs: Array<{ legRoot: THREE.Group; kneeGroup: THREE.Group; side: -1 | 1 }> = [];
  for (const child of root.children) {
    if (child instanceof THREE.Group && Math.abs(Math.abs(child.position.x) - 0.115) < 0.01) {
      const knee = child.children.find((c) => c instanceof THREE.Group) as THREE.Group | undefined;
      if (knee) {
        legRefs.push({ legRoot: child, kneeGroup: knee, side: child.position.x > 0 ? 1 : -1 });
      }
    }
  }
  const rightLeg = legRefs.find((l) => l.side === -1);
  const leftLeg = legRefs.find((l) => l.side === 1);

  // ---- 8-SECOND FIFA IDLE ANIMATION LOOP (Never frozen, real human presence!) ----
  const animate = (elapsed: number) => {
    const breath = Math.sin(elapsed * 2.2);
    chestGroup.scale.set(1 + breath * 0.018, 1 + breath * 0.014, 1 + breath * 0.026);

    const t = elapsed % 8.0;

    // Default neutral targets
    let targetLSz = 0.56;
    let targetLSx = 0.08;
    let targetLEz = -1.12;
    let targetLEx = -0.24;

    let targetRSz = -0.56;
    let targetRSx = 0.08;
    let targetREz = 1.12;
    let targetREx = -0.24;

    let targetHeadY = 0;
    let targetHeadX = 0;
    let targetHeadZ = 0;
    let targetBodyX = 0;
    let targetRootY = 0;
    let targetRightLegX = 0.05;
    let targetRightKneeX = -0.04;
    let targetLeftLegX = -0.08;
    let targetLeftKneeX = 0.08;

    if (t < 2.0) {
      // 0-2s: Hands on both waists, scans left -> right confidently
      targetHeadY = Math.sin((t / 2.0) * Math.PI * 2) * 0.24;
      targetHeadX = Math.sin(t * 2.2) * 0.04;
    } else if (t < 4.0) {
      // 2-4s: Claps both hands twice in front of chest, smiles & bounces
      const ct = t - 2.0;
      const clapWave = Math.abs(Math.sin(ct * Math.PI * 2));
      targetLSz = 0.22 - clapWave * 0.14;
      targetLSx = -0.95;
      targetLEz = -0.65 - (1 - clapWave) * 0.25;
      targetLEx = -0.55;

      targetRSz = -0.22 + clapWave * 0.14;
      targetRSx = -0.95;
      targetREz = 0.65 + (1 - clapWave) * 0.25;
      targetREx = -0.55;

      targetHeadX = -0.05 + clapWave * 0.06;
      targetHeadY = Math.sin(ct * Math.PI) * 0.08;
      targetRootY = Math.abs(Math.sin(ct * Math.PI * 2)) * 0.018;
    } else if (t < 6.0) {
      // 4-6s: Holds right leg behind back to stretch quad (warm-up!)
      const st = Math.sin(((t - 4.0) / 2.0) * Math.PI);
      targetRightLegX = 0.05 + st * 0.42;
      targetRightKneeX = -0.04 + st * 1.55;
      targetRSz = -0.18;
      targetRSx = 0.65 * st;
      targetREz = 0.25;
      targetREx = -0.25 * st;
      targetLSz = 0.58 + st * 0.22; // balance arm out
      targetLEz = -0.25;
      targetBodyX = st * 0.1;
      targetHeadX = st * 0.08;
    } else {
      // 6-8s: Stretches arms high up, neck roll left+right, then 1 small jump!
      const ut = t - 6.0;
      if (ut < 1.25) {
        const lift = Math.sin((ut / 1.25) * Math.PI);
        targetLSz = 2.75 * lift + 0.35 * (1 - lift);
        targetRSz = -2.75 * lift - 0.35 * (1 - lift);
        targetLEz = -0.15;
        targetREz = 0.15;
        targetLSx = -0.15;
        targetRSx = -0.15;
        targetHeadZ = Math.sin((ut / 1.25) * Math.PI * 2) * 0.18;
        targetHeadX = -0.08 * lift;
      } else {
        // Small athletic hop ready for kickoff!
        const jt = (ut - 1.25) / 0.75;
        const hop = Math.sin(jt * Math.PI);
        targetRootY = hop * 0.16;
        targetLeftLegX = -0.08 - hop * 0.22;
        targetLeftKneeX = 0.08 + hop * 0.44;
        targetRightLegX = 0.05 - hop * 0.22;
        targetRightKneeX = -0.04 + hop * 0.44;
        targetLSz = 0.52;
        targetRSz = -0.52;
        targetLEz = -0.85;
        targetREz = 0.85;
      }
    }

    const k = 0.14;
    leftShoulder.rotation.z = THREE.MathUtils.lerp(leftShoulder.rotation.z, targetLSz, k);
    leftShoulder.rotation.x = THREE.MathUtils.lerp(leftShoulder.rotation.x, targetLSx, k);
    leftElbow.rotation.z = THREE.MathUtils.lerp(leftElbow.rotation.z, targetLEz, k);
    leftElbow.rotation.x = THREE.MathUtils.lerp(leftElbow.rotation.x, targetLEx, k);

    rightShoulder.rotation.z = THREE.MathUtils.lerp(rightShoulder.rotation.z, targetRSz, k);
    rightShoulder.rotation.x = THREE.MathUtils.lerp(rightShoulder.rotation.x, targetRSx, k);
    rightElbow.rotation.z = THREE.MathUtils.lerp(rightElbow.rotation.z, targetREz, k);
    rightElbow.rotation.x = THREE.MathUtils.lerp(rightElbow.rotation.x, targetREx, k);

    headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadY, k);
    headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetHeadX, k);
    headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, targetHeadZ, k);

    upperBody.rotation.x = THREE.MathUtils.lerp(upperBody.rotation.x, targetBodyX, k);
    upperBody.position.y = 0.90 + breath * 0.005;
    root.position.y = THREE.MathUtils.lerp(root.position.y, targetRootY, 0.22);

    if (rightLeg) {
      rightLeg.legRoot.rotation.x = THREE.MathUtils.lerp(rightLeg.legRoot.rotation.x, targetRightLegX, k);
      rightLeg.kneeGroup.rotation.x = THREE.MathUtils.lerp(rightLeg.kneeGroup.rotation.x, targetRightKneeX, k);
    }
    if (leftLeg) {
      leftLeg.legRoot.rotation.x = THREE.MathUtils.lerp(leftLeg.legRoot.rotation.x, targetLeftLegX, k);
      leftLeg.kneeGroup.rotation.x = THREE.MathUtils.lerp(leftLeg.kneeGroup.rotation.x, targetLeftKneeX, k);
    }

    // Natural eye blink every ~4.0 seconds (closes smoothly for 0.16s)
    const blinkCycle = elapsed % 4.0;
    const isBlinking = blinkCycle > 3.84;
    const blinkProgress = isBlinking ? Math.sin(((blinkCycle - 3.84) / 0.16) * Math.PI) : 0;
    const lidPitch = THREE.MathUtils.lerp(-0.52, 1.38, blinkProgress);
    eyelidLeftGroup.rotation.x = lidPitch;
    eyelidRightGroup.rotation.x = lidPitch;
  };

  return { root, animate, disposables };
}
