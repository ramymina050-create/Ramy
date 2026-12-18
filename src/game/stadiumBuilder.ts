import * as THREE from 'three';
import { buildPhotographerRig, buildSecurityGuardRig, PhotographerRig } from './humanoidMesh';
import { HALF_L, HALF_W } from './pitchBuilder';
import { CrowdMood, WeatherType } from './types';

export type PhotographerMode = 'entrance' | 'team_photo' | 'match' | 'corner' | 'goal' | 'fulltime';

export interface StadiumController {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    mood: CrowdMood,
    redScore: number,
    blueScore: number,
    isGoalReplay: boolean,
    ballX?: number,
    ballZ?: number
  ) => void;
  setTunnelDoorOpen: (open: boolean) => void;
  setPhotographerMode: (mode: PhotographerMode, focusX?: number, focusZ?: number) => void;
  setTifo: (playerName: string, playerNumber: number, fameTier: number, active: boolean) => void;
  setWeather: (weather: WeatherType, elapsed: number, focusX: number, focusZ: number, dt: number) => void;
  setSponsorBoard: (sponsorLabel?: string) => void;
  triggerConfetti: () => void;
  disposables: Array<{ dispose: () => void }>;
}

interface CrowdShaderUniforms {
  uTime: { value: number };
  uMood: { value: number }; // 0=normal, 1=home_attack, 2=home_goal, 3=away_goal, 4=miss, 5=foul
  uBallPos: { value: THREE.Vector2 };
}

function createArabicSignTexture(
  text: string,
  bgHex: string,
  fgHex: string,
  width = 512,
  height = 96,
  fontSize = 38
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  ctx.fillStyle = fgHex;
  ctx.font = `bold ${fontSize}px Cairo, Tajawal, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFlagTexture(c1: string, c2: string, c3: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 64, 16);
  ctx.fillStyle = c2;
  ctx.fillRect(0, 16, 64, 16);
  ctx.fillStyle = c3;
  ctx.fillRect(0, 32, 64, 16);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawBigScreen(
  ctx: CanvasRenderingContext2D,
  redScore: number,
  blueScore: number,
  isGoalReplay: boolean
) {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ستاد القاهرة الدولي · الدوري المصري', 256, 24);

  if (isGoalReplay) {
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 46px Cairo, sans-serif';
    ctx.fillText('هدف! إعادة الهدف', 256, 114);
  } else {
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 18px Cairo, sans-serif';
    ctx.fillText('البث المباشر للمباراة', 256, 84);
  }

  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 38px Cairo, sans-serif';
  ctx.fillText('الأهلي', 118, 174);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px JetBrains Mono, monospace';
  ctx.fillText(`${redScore} - ${blueScore}`, 256, 174);

  ctx.fillStyle = '#3b82f6';
  ctx.font = 'bold 38px Cairo, sans-serif';
  ctx.fillText('الزمالك', 394, 174);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 250);
}

/**
 * GPU-driven 3D crowd wave shader — animates all 3D fans smoothly at 60 FPS with minimal CPU cost.
 */
function attachCrowdVertexShader(
  material: THREE.MeshStandardMaterial,
  uniforms: CrowdShaderUniforms,
  partKind: 'torso' | 'head' | 'arms' | 'legs'
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uMood = uniforms.uMood;
    shader.uniforms.uBallPos = uniforms.uBallPos;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aFanData; // x=phase, y=scale, z=isHome(1/0), w=sectionWave
        attribute vec2 aFanPos;  // world X and Z
        uniform float uTime;
        uniform float uMood;
        uniform vec2 uBallPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float phase = aFanData.x;
        float isHome = aFanData.z;
        float wave = aFanData.w;
        float t = uTime;

        float bounce = 0.0;
        float armLift = 0.0;
        float headNod = 0.0;

        // Proximity to ball: spectators in the stand section nearest to the action react live!
        float distToBall = length(aFanPos - uBallPos);
        float nearBall = clamp((38.0 - distToBall) / 22.0, 0.0, 1.0);
        if (nearBall > 0.01) {
          bounce += nearBall * (0.24 + sin(t * 7.5 + phase) * 0.12);
          armLift = max(armLift, nearBall * (0.45 + sin(t * 9.0 + phase) * 0.16));
        }

        if (uMood > 1.5 && uMood < 2.5) {
          // Home Goal: Home stands leap up together, jump in rhythm, arms raised high!
          if (isHome > 0.5) {
            bounce = 0.38 + abs(sin(t * 8.2 + phase * 0.35)) * 0.44;
            armLift = 0.82 + sin(t * 11.0 + phase) * 0.18;
          } else {
            bounce = -0.06;
            headNod = -0.12;
            armLift = 0.0;
          }
        } else if (uMood > 2.5 && uMood < 3.5) {
          // Away Goal: Away stands jump up together, home fans heads down
          if (isHome < 0.5) {
            bounce = 0.38 + abs(sin(t * 8.2 + phase * 0.35)) * 0.44;
            armLift = 0.82 + sin(t * 11.0 + phase) * 0.18;
          } else {
            bounce = -0.06;
            headNod = -0.12;
            armLift = 0.0;
          }
        } else if (uMood > 0.5 && uMood < 1.5) {
          // Home Attack
          if (isHome > 0.5) {
            bounce += max(0.0, sin(t * 5.5 + wave * 0.5 + phase * 0.4)) * 0.26;
            armLift = max(armLift, 0.42 + sin(t * 8.5 + phase) * 0.15);
          } else {
            bounce += sin(t * 2.2 + phase) * 0.03;
          }
        } else if (uMood > 3.5 && uMood < 4.5) {
          // Miss / Ooh!
          if (isHome > 0.5) {
            bounce += 0.12;
            armLift = max(armLift, 0.55);
            headNod = -0.08;
          } else {
            bounce += abs(sin(t * 5.2 + phase)) * 0.22;
            armLift = max(armLift, 0.32);
          }
        } else if (uMood > 4.5) {
          // Foul / Whistle
          bounce += abs(sin(t * 6.2 + phase)) * 0.18;
          armLift = max(armLift, 0.35 + sin(t * 9.2 + phase) * 0.18);
        } else {
          // Normal idle chant & wave
          bounce += sin(t * 2.8 + phase + wave * 0.25) * 0.055;
          armLift = max(armLift, max(0.0, sin(t * 4.8 + phase)) * 0.22);
          headNod = sin(t * 2.0 + phase * 2.0) * 0.035;
        }

        ${
          partKind === 'torso'
            ? 'transformed.y += bounce;'
            : partKind === 'head'
            ? 'transformed.y += bounce + headNod; transformed.x += sin(t * 1.6 + phase) * 0.025;'
            : partKind === 'arms'
            ? 'transformed.y += bounce + armLift * step(0.0, transformed.y); transformed.z *= (1.0 - armLift * 0.18);'
            : 'transformed.y += bounce * 0.4;'
        }
        `
      );
  };
}

/**
 * Builds a bright, open-sky FIFA 3-tier closed stadium:
 * - 3 distinct levels of stands with Grey & Blue seats on all 4 sides + corners
 * - Bright sponsor ad boards placed ~1m outside pitch touchlines & behind goals
 * - Open roof canopy ring framing blue sky above (no grey void)
 * - 4 tall corner floodlight towers + live crowd + waving flags
 * - Optimized instancing for smooth 60 FPS mobile performance
 */
export function buildCairoStadium(parentGroup: THREE.Group): StadiumController {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Stadium Ground Perimeter & Bright Turf Track (176m x 136m)
  const trackGeo = new THREE.PlaneGeometry(240, 195);
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x2d7d28, roughness: 0.88 });
  const track = new THREE.Mesh(trackGeo, trackMat);
  track.rotation.x = -Math.PI / 2;
  track.position.y = -0.025;
  track.receiveShadow = true;
  group.add(track);
  disposables.push(trackGeo, trackMat);

  // Subtle dark-blue/slate perimeter walkway between ad boards and front stand walls
  const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const walkNS = new THREE.BoxGeometry(118, 0.03, 4.2);
  const walkEW = new THREE.BoxGeometry(4.2, 0.03, 80);
  for (const sz of [-1, 1]) {
    const w = new THREE.Mesh(walkNS, walkwayMat);
    w.position.set(0, -0.005, sz * (HALF_W + 3.2));
    group.add(w);
  }
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(walkEW, walkwayMat);
    w.position.set(sx * (HALF_L + 3.6), -0.005, 0);
    group.add(w);
  }
  disposables.push(walkwayMat, walkNS, walkEW);

  // 2. Bright Sponsor LED Ad Boards — placed ~1m-1.5m from touchlines & behind goal nets!
  const adSpecs = [
    { text: 'الدوري المصري العالمي', bg: '#1d4ed8', fg: '#ffffff' },
    { text: 'الدوري المصري الممتاز', bg: '#b91c1c', fg: '#ffffff' },
    { text: 'etisalat · اتصالات', bg: '#0f172a', fg: '#a3e635' },
    { text: 'EGYPTAIR · مصر للطيران', bg: '#991b1b', fg: '#ffffff' },
    { text: 'PEPSI · بيبسي', bg: '#1e40af', fg: '#ffffff' },
    { text: 'ADIDAS · أديداس', bg: '#047857', fg: '#ffffff' },
  ];
  const adMaterials: THREE.MeshStandardMaterial[] = [];
  const adBoardGeoNS = new THREE.BoxGeometry(17.2, 1.0, 0.25);
  const adBoardGeoEW = new THREE.BoxGeometry(16.6, 1.0, 0.25);
  disposables.push(adBoardGeoNS, adBoardGeoEW);

  for (const spec of adSpecs) {
    const tex = createArabicSignTexture(spec.text, spec.bg, spec.fg, 512, 96, 34);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.62,
      roughness: 0.3,
    });
    adMaterials.push(mat);
    disposables.push(tex, mat);
  }

  // Side touchlines: ~1.3m outside lines
  for (let i = 0; i < 6; i++) {
    const xPos = -44 + i * 17.6;
    const nBoard = new THREE.Mesh(adBoardGeoNS, adMaterials[i % adMaterials.length]);
    nBoard.position.set(xPos, 0.5, -HALF_W - 1.35);
    const sBoard = new THREE.Mesh(adBoardGeoNS, adMaterials[(i + 2) % adMaterials.length]);
    sBoard.position.set(xPos, 0.5, HALF_W + 1.35);
    sBoard.rotation.y = Math.PI;
    group.add(nBoard, sBoard);
  }
  // Behind goals: right behind the 2.05m net (~2.65m behind goal line, directly in front of stands!)
  for (let i = 0; i < 4; i++) {
    const zPos = -25.5 + i * 17.0;
    const wBoard = new THREE.Mesh(adBoardGeoEW, adMaterials[(i + 1) % adMaterials.length]);
    wBoard.rotation.y = Math.PI / 2;
    wBoard.position.set(-HALF_L - 2.65, 0.5, zPos);
    const eBoard = new THREE.Mesh(adBoardGeoEW, adMaterials[(i + 3) % adMaterials.length]);
    eBoard.rotation.y = -Math.PI / 2;
    eBoard.position.set(HALF_L + 2.65, 0.5, zPos);
    group.add(wBoard, eBoard);
  }

  // 3. Compact FIFA Players Tunnel & Bench Dugouts
  const tunnelGroup = new THREE.Group();
  const gateFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const gateSignTex = createArabicSignTexture('ستاد القاهرة الدولي', '#1e3a8a', '#ffffff', 512, 96, 36);
  const gateSignMat = new THREE.MeshStandardMaterial({
    map: gateSignTex,
    emissiveMap: gateSignTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.55,
  });
  const gateSign = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.9, 0.4), gateSignMat);
  gateSign.position.set(0, 3.2, -HALF_W - 4.2);

  const doorGeo = new THREE.BoxGeometry(2.0, 2.6, 0.14);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const doorLeft = new THREE.Mesh(doorGeo, doorMat);
  const doorRight = new THREE.Mesh(doorGeo, doorMat);
  doorLeft.position.set(-2.35, 1.3, -HALF_W - 4.3);
  doorRight.position.set(2.35, 1.3, -HALF_W - 4.3);

  const guardL = buildSecurityGuardRig();
  guardL.position.set(-3.0, 0, -HALF_W - 3.6);
  const guardR = buildSecurityGuardRig();
  guardR.position.set(3.0, 0, -HALF_W - 3.6);
  tunnelGroup.add(gateSign, doorLeft, doorRight, guardL, guardR);
  group.add(tunnelGroup);
  disposables.push(gateFrameMat, gateSignTex, gateSignMat, gateSign.geometry, doorGeo, doorMat);

  // Team Dugouts along North sideline
  const dugoutFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
  const dugoutGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.28,
    roughness: 0.12,
    side: THREE.DoubleSide,
  });
  const dugoutRoofGeo = new THREE.BoxGeometry(11.5, 0.12, 2.2);
  const dugoutBackGeo = new THREE.BoxGeometry(11.5, 2.0, 0.08);
  const benchSeatGeo = new THREE.BoxGeometry(10.8, 0.42, 0.52);
  const redBenchMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const blueBenchMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 });
  for (const [bx, isHome] of [
    [-16, true],
    [16, false],
  ] as Array<[number, boolean]>) {
    const dRoof = new THREE.Mesh(dugoutRoofGeo, dugoutFrameMat);
    dRoof.position.set(bx, 2.05, -HALF_W - 2.9);
    const dBack = new THREE.Mesh(dugoutBackGeo, dugoutGlassMat);
    dBack.position.set(bx, 1.0, -HALF_W - 3.9);
    const dSeat = new THREE.Mesh(benchSeatGeo, isHome ? redBenchMat : blueBenchMat);
    dSeat.position.set(bx, 0.25, -HALF_W - 2.9);
    group.add(dRoof, dBack, dSeat);
  }
  disposables.push(dugoutFrameMat, dugoutGlassMat, dugoutRoofGeo, dugoutBackGeo, benchSeatGeo, redBenchMat, blueBenchMat);

  // 4. 10 Pitchside Photographers (behind goal lines)
  const PHOTOGRAPHER_COUNT = 10;
  const photographers: Array<{
    rig: PhotographerRig;
    matchX: number;
    matchZ: number;
    matchRot: number;
    flashPhase: number;
  }> = [];

  for (let i = 0; i < PHOTOGRAPHER_COUNT; i++) {
    const rig = buildPhotographerRig(i);
    const isLeft = i < 5;
    const matchX = isLeft ? -HALF_L - 3.6 : HALF_L + 3.6;
    const matchZ = -12 + (i % 5) * 6;
    const matchRot = isLeft ? 0 : Math.PI;
    rig.root.position.set(matchX, 0, matchZ);
    rig.root.rotation.y = matchRot;
    group.add(rig.root);
    disposables.push(...rig.disposables);
    photographers.push({ rig, matchX, matchZ, matchRot, flashPhase: (i * 1.37) % 5.0 });
  }

  // 5. 3-TIER FIFA STADIUM STANDS (Seating Blocks, Aisles/Stairs & Organized Home/Away Fans)
  const MAX_FANS = 14800;
  type BlockKind = 'home_ultra' | 'home_general' | 'away_ultra' | 'vip';
  const seatPositions: Array<{
    x: number;
    y: number;
    z: number;
    rotY: number;
    isHome: boolean;
    block: BlockKind;
    wave: number;
  }> = [];

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55 });
  const fasciaWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
  disposables.push(concreteMat, fasciaMat, fasciaWhiteMat);

  const rowDepth = 1.05;
  const rowRise = 0.62;
  const slopeAngle = Math.atan2(rowRise, rowDepth);

  // Add a tiered stand with 3 explicit levels separated by stairs/aisles & blue/white tier fascia!
  const addThreeTierStand = (
    standType: 'north' | 'south' | 'west' | 'east',
    tiers: Array<{ rows: number; cols: number; baseY: number; baseDist: number }>,
    lengthSpan: number,
    defaultBlock: BlockKind
  ) => {
    for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
      const tier = tiers[tIdx];
      const seatStep = lengthSpan / tier.cols;
      const slopeLen = Math.hypot(tier.rows * rowDepth, tier.rows * rowRise) + 1.4;
      const midY = tier.baseY + ((tier.rows - 1) * rowRise) / 2 - 0.85;
      const midDist = tier.baseDist + ((tier.rows - 1) * rowDepth) / 2;

      const riserGeo =
        standType === 'north' || standType === 'south'
          ? new THREE.BoxGeometry(lengthSpan + 5, 0.95, slopeLen)
          : new THREE.BoxGeometry(slopeLen, 0.95, lengthSpan + 5);
      const fasciaGeo =
        standType === 'north' || standType === 'south'
          ? new THREE.BoxGeometry(lengthSpan + 5, 0.95, 0.45)
          : new THREE.BoxGeometry(0.45, 0.95, lengthSpan + 5);
      disposables.push(riserGeo, fasciaGeo);

      const riser = new THREE.Mesh(riserGeo, concreteMat);
      const fascia = new THREE.Mesh(fasciaGeo, tIdx % 2 === 0 ? fasciaMat : fasciaWhiteMat);

      if (standType === 'north') {
        riser.position.set(0, midY, -midDist);
        riser.rotation.x = slopeAngle;
        fascia.position.set(0, tier.baseY - 0.4, -tier.baseDist + 0.45);
      } else if (standType === 'south') {
        riser.position.set(0, midY, midDist);
        riser.rotation.x = -slopeAngle;
        fascia.position.set(0, tier.baseY - 0.4, tier.baseDist - 0.45);
      } else if (standType === 'west') {
        riser.position.set(-midDist, midY, 0);
        riser.rotation.z = -slopeAngle;
        fascia.position.set(-tier.baseDist + 0.45, tier.baseY - 0.4, 0);
      } else {
        riser.position.set(midDist, midY, 0);
        riser.rotation.z = slopeAngle;
        fascia.position.set(tier.baseDist - 0.45, tier.baseY - 0.4, 0);
      }
      group.add(riser, fascia);

      for (let r = 0; r < tier.rows; r++) {
        const y = tier.baseY + r * rowRise;
        const dist = tier.baseDist + r * rowDepth;
        for (let c = 0; c < tier.cols; c++) {
          if (seatPositions.length >= MAX_FANS) break;

          // Real FIFA Stadium Aisles: every 14 seats leave an aisle for concrete stairs!
          const isAisle = c % 14 === 0 || c === tier.cols - 1;
          if (isAisle) continue;

          const along = -lengthSpan / 2 + (c + 0.5) * seatStep;
          let x = 0;
          let z = 0;
          let rotY = 0;
          if (standType === 'north') {
            x = along;
            z = -dist;
            rotY = 0;
          } else if (standType === 'south') {
            x = -along;
            z = dist;
            rotY = Math.PI;
          } else if (standType === 'west') {
            x = -dist;
            z = along;
            rotY = Math.PI / 2;
          } else {
            x = dist;
            z = -along;
            rotY = -Math.PI / 2;
          }

          // Dedicated Seating Blocks: East upper tier is Zamalek Away block, South lower tier is VIP!
          let block = defaultBlock;
          if (standType === 'east' && tIdx >= 1 && along > -8) {
            block = 'away_ultra';
          } else if (standType === 'south' && tIdx === 0) {
            block = 'vip';
          }

          seatPositions.push({
            x,
            y,
            z,
            rotY,
            isHome: block !== 'away_ultra',
            block,
            wave: (x + z) * 0.08,
          });
        }
      }
    }
  };

  // Closed 4 stands with 3 tiers around pitch
  const threeTiers = (startDist: number) => [
    { rows: 11, cols: 118, baseY: 1.4, baseDist: startDist },
    { rows: 10, cols: 118, baseY: 9.4, baseDist: startDist + 12.6 },
    { rows: 9, cols: 118, baseY: 17.2, baseDist: startDist + 24.4 },
  ];
  const goalTiers = (startDist: number) => [
    { rows: 11, cols: 86, baseY: 1.4, baseDist: startDist },
    { rows: 10, cols: 86, baseY: 9.4, baseDist: startDist + 12.6 },
    { rows: 9, cols: 86, baseY: 17.2, baseDist: startDist + 24.4 },
  ];

  addThreeTierStand('north', threeTiers(HALF_W + 5.2), 116, 'home_ultra');
  addThreeTierStand('west', goalTiers(HALF_L + 5.4), 76, 'home_ultra');
  addThreeTierStand('east', goalTiers(HALF_L + 5.4), 76, 'home_general');
  addThreeTierStand(
    'south',
    [
      { rows: 11, cols: 112, baseY: 1.4, baseDist: HALF_W + 5.2 },
      { rows: 8, cols: 112, baseY: 9.4, baseDist: HALF_W + 17.8 },
    ],
    116,
    'home_general'
  );

  // Corner bowl connectors with stair aisles
  const addCornerBowl = (sx: -1 | 1, sz: -1 | 1, rows: number, cols: number, block: BlockKind) => {
    const startAngle =
      sx === -1 && sz === -1
        ? Math.PI
        : sx === 1 && sz === -1
        ? (3 * Math.PI) / 2
        : sx === 1 && sz === 1
        ? 0
        : Math.PI / 2;
    const anchorX = sx * (HALF_L - 1.5);
    const anchorZ = sz * (HALF_W - 1.5);

    for (let r = 0; r < rows; r++) {
      const y = 1.4 + r * 0.65;
      const rad = 8.2 + r * 1.15;
      for (let c = 0; c < cols; c++) {
        if (seatPositions.length >= MAX_FANS) break;
        if (c % 12 === 0 || c === cols - 1) continue; // corner aisle stair gap
        const t = (c + 0.5) / cols;
        const ang = startAngle + t * (Math.PI / 2);
        const x = anchorX + Math.cos(ang) * rad * 1.05;
        const z = anchorZ + Math.sin(ang) * rad * 0.92;
        const rotY = Math.atan2(-x, -z);
        seatPositions.push({
          x,
          y,
          z,
          rotY,
          isHome: block !== 'away_ultra',
          block,
          wave: (x + z) * 0.08,
        });
      }
    }
  };

  addCornerBowl(-1, -1, 22, 26, 'home_ultra');
  addCornerBowl(1, -1, 22, 26, 'away_ultra');
  addCornerBowl(-1, 1, 16, 22, 'home_ultra');
  addCornerBowl(1, 1, 16, 22, 'home_general');

  // Clean outer stadium bowl perimeter wall behind South lower stand so zero grey void ever shows
  const outerRimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(190, 16, 12), outerRimMat);
  southWall.position.set(0, 8, HALF_W + 33);
  group.add(southWall);
  disposables.push(outerRimMat, southWall.geometry);

  const count = seatPositions.length;

  // 3D Stadium Plastic Chairs: Seat Pan + Backrest with Shadows & Depth
  const chairPanGeo = new THREE.BoxGeometry(0.54, 0.12, 0.44);
  const chairBackGeo = new THREE.BoxGeometry(0.54, 0.46, 0.10);
  const chairMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.08 });
  const chairPanInst = new THREE.InstancedMesh(chairPanGeo, chairMat, count);
  const chairBackInst = new THREE.InstancedMesh(chairBackGeo, chairMat, count);
  chairPanInst.frustumCulled = false;
  chairBackInst.frustumCulled = false;

  // 3D Seated Fans: Head with Hair/Cap + Torso with Block Jersey + Arms + Seated Legs
  const fanTorsoGeo = new THREE.BoxGeometry(0.44, 0.58, 0.28);
  const fanHeadGeo = new THREE.BoxGeometry(0.24, 0.26, 0.24);
  const fanArmsGeo = new THREE.BoxGeometry(0.66, 0.42, 0.18);
  const fanLegsGeo = new THREE.BoxGeometry(0.40, 0.36, 0.40);

  const crowdUniforms: CrowdShaderUniforms = {
    uTime: { value: 0 },
    uMood: { value: 0 },
    uBallPos: { value: new THREE.Vector2(0, 0) },
  };

  const fanTorsoMat = new THREE.MeshStandardMaterial({ roughness: 0.72 });
  const fanHeadMat = new THREE.MeshStandardMaterial({ roughness: 0.62 });
  const fanArmsMat = new THREE.MeshStandardMaterial({ roughness: 0.72 });
  const fanLegsMat = new THREE.MeshStandardMaterial({ roughness: 0.82 });

  attachCrowdVertexShader(fanTorsoMat, crowdUniforms, 'torso');
  attachCrowdVertexShader(fanHeadMat, crowdUniforms, 'head');
  attachCrowdVertexShader(fanArmsMat, crowdUniforms, 'arms');
  attachCrowdVertexShader(fanLegsMat, crowdUniforms, 'legs');

  const fanTorsoInst = new THREE.InstancedMesh(fanTorsoGeo, fanTorsoMat, count);
  const fanHeadInst = new THREE.InstancedMesh(fanHeadGeo, fanHeadMat, count);
  const fanArmsInst = new THREE.InstancedMesh(fanArmsGeo, fanArmsMat, count);
  const fanLegsInst = new THREE.InstancedMesh(fanLegsGeo, fanLegsMat, count);
  fanTorsoInst.frustumCulled = false;
  fanHeadInst.frustumCulled = false;
  fanArmsInst.frustumCulled = false;
  fanLegsInst.frustumCulled = false;

  const fanDataAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  const fanPosAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2);

  fanTorsoGeo.setAttribute('aFanData', fanDataAttr);
  fanTorsoGeo.setAttribute('aFanPos', fanPosAttr);
  fanHeadGeo.setAttribute('aFanData', fanDataAttr);
  fanHeadGeo.setAttribute('aFanPos', fanPosAttr);
  fanArmsGeo.setAttribute('aFanData', fanDataAttr);
  fanArmsGeo.setAttribute('aFanPos', fanPosAttr);
  fanLegsGeo.setAttribute('aFanData', fanDataAttr);
  fanLegsGeo.setAttribute('aFanPos', fanPosAttr);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const skinPalette = [0xf1c7a6, 0xe0ad87, 0xc68b59, 0x9c663b, 0x6e4324];
  const pantsPalette = [0x1e293b, 0x0f172a, 0x1e3a8a, 0x334155, 0x111827];

  for (let i = 0; i < count; i++) {
    const s = seatPositions[i];
    const ageRand = ((i * 7919) % 100) / 100;
    const ageScale = ageRand < 0.14 ? 0.82 : ageRand > 0.88 ? 0.94 : 1.0 + (ageRand - 0.5) * 0.1;

    // 1. 3D Stadium Chair with Backrest & Pan
    dummy.position.set(s.x, s.y + 0.06, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    chairPanInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, s.y + 0.35, s.z);
    dummy.updateMatrix();
    chairBackInst.setMatrixAt(i, dummy.matrix);

    const chairHex =
      s.block === 'home_ultra'
        ? 0xb91c1c
        : s.block === 'away_ultra'
        ? 0x1d4ed8
        : s.block === 'vip'
        ? 0x334155
        : i % 3 === 0
        ? 0x2563eb
        : 0x94a3b8;
    color.setHex(chairHex);
    chairPanInst.setColorAt(i, color);
    chairBackInst.setColorAt(i, color);

    // 2. 3D Seated Legs (sitting with knees forward on seat pan)
    dummy.position.set(s.x, s.y + 0.22 * ageScale, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(ageScale, ageScale, ageScale);
    dummy.updateMatrix();
    fanLegsInst.setMatrixAt(i, dummy.matrix);
    color.setHex(pantsPalette[i % pantsPalette.length]);
    fanLegsInst.setColorAt(i, color);

    // 3. 3D Fan Torso (Authentic FIFA Block Jersey Colors)
    dummy.position.set(s.x, s.y + 0.52 * ageScale, s.z);
    dummy.updateMatrix();
    fanTorsoInst.setMatrixAt(i, dummy.matrix);

    let shirtHex = 0xdc2626;
    const rVar = (i * 13) % 100;
    if (s.block === 'home_ultra') {
      // 82% Al Ahly Red, 12% White, 6% Black
      shirtHex = rVar < 82 ? 0xdc2626 : rVar < 94 ? 0xffffff : 0x111827;
    } else if (s.block === 'away_ultra') {
      // 80% Zamalek White & Royal Blue, 20% Dark Navy
      shirtHex = rVar < 50 ? 0xffffff : rVar < 82 ? 0x2563eb : 0x0f172a;
    } else if (s.block === 'vip') {
      // VIP: Navy, Charcoal, Crisp White, Red
      shirtHex = rVar < 40 ? 0x1e293b : rVar < 70 ? 0x475569 : rVar < 90 ? 0xffffff : 0xb91c1c;
    } else {
      // Home General: 58% Red, 24% White, 10% Navy, 8% Gold/Green
      shirtHex = rVar < 58 ? 0xdc2626 : rVar < 82 ? 0xffffff : rVar < 92 ? 0x1e293b : 0xfacc15;
    }
    color.setHex(shirtHex);
    fanTorsoInst.setColorAt(i, color);

    // 4. 3D Fan Head
    dummy.position.set(s.x, s.y + 0.94 * ageScale, s.z);
    dummy.updateMatrix();
    fanHeadInst.setMatrixAt(i, dummy.matrix);
    color.setHex(skinPalette[i % skinPalette.length]);
    fanHeadInst.setColorAt(i, color);

    // 5. 3D Fan Arms (matching shirt color / sleeve)
    dummy.position.set(s.x, s.y + 0.60 * ageScale, s.z);
    dummy.updateMatrix();
    fanArmsInst.setMatrixAt(i, dummy.matrix);
    color.setHex(shirtHex);
    fanArmsInst.setColorAt(i, color);

    fanDataAttr.setXYZW(i, (i % 97) * 0.13, ageScale, s.isHome ? 1.0 : 0.0, s.wave);
    fanPosAttr.setXY(i, s.x, s.z);
  }

  chairPanInst.instanceMatrix.needsUpdate = true;
  if (chairPanInst.instanceColor) chairPanInst.instanceColor.needsUpdate = true;
  chairBackInst.instanceMatrix.needsUpdate = true;
  if (chairBackInst.instanceColor) chairBackInst.instanceColor.needsUpdate = true;
  fanLegsInst.instanceMatrix.needsUpdate = true;
  if (fanLegsInst.instanceColor) fanLegsInst.instanceColor.needsUpdate = true;
  fanTorsoInst.instanceMatrix.needsUpdate = true;
  if (fanTorsoInst.instanceColor) fanTorsoInst.instanceColor.needsUpdate = true;
  fanHeadInst.instanceMatrix.needsUpdate = true;
  if (fanHeadInst.instanceColor) fanHeadInst.instanceColor.needsUpdate = true;
  fanArmsInst.instanceMatrix.needsUpdate = true;
  if (fanArmsInst.instanceColor) fanArmsInst.instanceColor.needsUpdate = true;
  fanDataAttr.needsUpdate = true;
  fanPosAttr.needsUpdate = true;

  group.add(chairPanInst, chairBackInst, fanLegsInst, fanTorsoInst, fanHeadInst, fanArmsInst);
  disposables.push(
    chairPanGeo,
    chairBackGeo,
    chairMat,
    fanLegsGeo,
    fanLegsMat,
    fanTorsoGeo,
    fanTorsoMat,
    fanHeadGeo,
    fanHeadMat,
    fanArmsGeo,
    fanArmsMat
  );

  // 6. Open-Sky FIFA Stadium Roof Canopy Ring (bright white architectural steel over N/W/E stands, open to blue sky!)
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  const roofEdgeMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
  const underLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  disposables.push(roofMat, roofEdgeMat, underLightMat);

  const roofN = new THREE.Mesh(new THREE.BoxGeometry(176, 0.85, 36), roofMat);
  roofN.position.set(0, 29.0, -HALF_W - 26);
  roofN.rotation.x = 0.07;
  const roofW = new THREE.Mesh(new THREE.BoxGeometry(36, 0.85, 146), roofMat);
  roofW.position.set(-HALF_L - 26, 29.0, 0);
  roofW.rotation.z = -0.07;
  const roofE = new THREE.Mesh(new THREE.BoxGeometry(36, 0.85, 146), roofMat);
  roofE.position.set(HALF_L + 26, 29.0, 0);
  roofE.rotation.z = 0.07;

  const stripGeoN = new THREE.BoxGeometry(122, 0.4, 0.9);
  const stripN = new THREE.Mesh(stripGeoN, underLightMat);
  stripN.position.set(0, 27.6, -HALF_W - 10);
  group.add(roofN, roofW, roofE, stripN);
  disposables.push(roofN.geometry, roofW.geometry, roofE.geometry, stripGeoN);

  // 7. 4 Tall Corner Floodlight Towers (Bright White Light!)
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.32 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pylonGeo = new THREE.CylinderGeometry(0.75, 1.3, 52, 8);
  const headGeo = new THREE.BoxGeometry(9.0, 4.4, 1.4);
  disposables.push(towerMat, lampMat, pylonGeo, headGeo);

  for (const [cx, cz] of [
    [-66, -46],
    [66, -46],
    [-66, 46],
    [66, 46],
  ] as Array<[number, number]>) {
    const pylon = new THREE.Mesh(pylonGeo, towerMat);
    pylon.position.set(cx, 26, cz);
    const head = new THREE.Mesh(headGeo, lampMat);
    head.position.set(cx, 52.5, cz);
    head.lookAt(0, 0, 0);
    group.add(pylon, head);
  }

  // 8. 2 Stadium Big Scoreboard Screens
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 256;
  const screenCtx = screenCanvas.getContext('2d')!;
  drawBigScreen(screenCtx, 0, 0, false);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.68,
  });
  const screenGeo = new THREE.BoxGeometry(18, 9, 0.7);
  const screenW = new THREE.Mesh(screenGeo, screenMat);
  screenW.rotation.y = Math.PI / 2;
  screenW.position.set(-HALF_L - 16, 22, 0);
  const screenE = new THREE.Mesh(screenGeo, screenMat);
  screenE.rotation.y = -Math.PI / 2;
  screenE.position.set(HALF_L + 16, 22, 0);
  group.add(screenW, screenE);
  disposables.push(screenTex, screenMat, screenGeo);

  // 9. Waving Stadium Crowd & Rooftop Flags
  const redFlagTex = createFlagTexture('#dc2626', '#ffffff', '#111827');
  const blueFlagTex = createFlagTexture('#2563eb', '#ffffff', '#1e3a8a');
  const redFlagMat = new THREE.MeshStandardMaterial({ map: redFlagTex, side: THREE.DoubleSide, roughness: 0.6 });
  const blueFlagMat = new THREE.MeshStandardMaterial({ map: blueFlagTex, side: THREE.DoubleSide, roughness: 0.6 });
  const flagPoleGeo = new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6);
  const flagClothGeo = new THREE.PlaneGeometry(2.6, 1.6, 4, 2);
  const flagCloths: THREE.Mesh[] = [];

  for (let i = 0; i < 16; i++) {
    const fx = -48 + i * 6.4;
    const fz = -HALF_W - 14 - (i % 3) * 6;
    const fy = 6 + (i % 3) * 7.5;
    const pole = new THREE.Mesh(flagPoleGeo, towerMat);
    pole.position.set(fx, fy, fz);
    const cloth = new THREE.Mesh(flagClothGeo, i % 2 === 0 ? redFlagMat : blueFlagMat);
    cloth.position.set(fx + 1.3, fy + 1.2, fz);
    group.add(pole, cloth);
    flagCloths.push(cloth);
  }
  disposables.push(redFlagTex, blueFlagTex, redFlagMat, blueFlagMat, flagPoleGeo, flagClothGeo);

  // 10. Goal Celebration Confetti System (600 ribbons)
  const CONFETTI_COUNT = 600;
  const confGeo = new THREE.PlaneGeometry(0.45, 0.25);
  const confMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const confInst = new THREE.InstancedMesh(confGeo, confMat, CONFETTI_COUNT);
  confInst.visible = false;
  confInst.frustumCulled = false;

  const confPos = new Float32Array(CONFETTI_COUNT * 3);
  const confVel = new Float32Array(CONFETTI_COUNT * 3);
  const confColors = [0xef4444, 0xffffff, 0xfacc15, 0x22c55e];
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    color.setHex(confColors[i % confColors.length]);
    confInst.setColorAt(i, color);
  }
  if (confInst.instanceColor) confInst.instanceColor.needsUpdate = true;
  group.add(confInst);
  disposables.push(confGeo, confMat);

  // 11. Pre-Kickoff North-Stand TIFO Banner + Stand Flares
  const tifoCanvas = document.createElement('canvas');
  tifoCanvas.width = 1024;
  tifoCanvas.height = 512;
  const tifoCtx = tifoCanvas.getContext('2d')!;
  const tifoTex = new THREE.CanvasTexture(tifoCanvas);
  tifoTex.colorSpace = THREE.SRGBColorSpace;
  const tifoMat = new THREE.MeshBasicMaterial({
    map: tifoTex,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
  });
  const tifoGeo = new THREE.PlaneGeometry(42, 16);
  const tifoBanner = new THREE.Mesh(tifoGeo, tifoMat);
  tifoBanner.position.set(0, 14.5, -HALF_W - 14.5);
  tifoBanner.rotation.x = 0.48;
  tifoBanner.visible = false;
  group.add(tifoBanner);

  const flareMat = new THREE.MeshBasicMaterial({
    color: 0xff4500,
    transparent: true,
    opacity: 0.8,
  });
  const flareGeo = new THREE.SphereGeometry(1.15, 8, 8);
  const flareMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const fl = new THREE.Mesh(flareGeo, flareMat);
    fl.position.set(-28 + i * 11.2, 8.5, -HALF_W - 10);
    fl.visible = false;
    group.add(fl);
    flareMeshes.push(fl);
  }
  disposables.push(tifoTex, tifoMat, tifoGeo, flareMat, flareGeo);

  // 12. Localized Rain Streaks Pool (zero GC per frame)
  const RAIN_COUNT = 420;
  const rainPositions = new Float32Array(RAIN_COUNT * 6); // 2 vertices per streak
  const rainOffsets = new Float32Array(RAIN_COUNT * 3);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainOffsets[i * 3] = (Math.random() - 0.5) * 68;
    rainOffsets[i * 3 + 1] = Math.random() * 26;
    rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 52;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.48,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  rainLines.frustumCulled = false;
  group.add(rainLines);
  disposables.push(rainGeo, rainMat);

  parentGroup.add(group);

  let lastRed = -1;
  let lastBlue = -1;
  let lastReplay = false;
  let confettiTimer = 0;
  let tunnelDoorTarget = 0;
  let tunnelDoorAnim = 0;
  let photoFocusX = 0;
  let photoFocusZ = 0;
  let lastTifoKey = '';

  const drawTifoCanvas = (playerName: string, playerNum: number, fameTier: number) => {
    const grd = tifoCtx.createLinearGradient(0, 0, 1024, 512);
    grd.addColorStop(0, '#991b1b');
    grd.addColorStop(0.5, '#dc2626');
    grd.addColorStop(1, '#111827');
    tifoCtx.fillStyle = grd;
    tifoCtx.fillRect(0, 0, 1024, 512);

    tifoCtx.strokeStyle = '#facc15';
    tifoCtx.lineWidth = 14;
    tifoCtx.strokeRect(10, 10, 1004, 492);

    tifoCtx.fillStyle = 'rgba(255,255,255,0.14)';
    tifoCtx.font = 'bold 310px JetBrains Mono, sans-serif';
    tifoCtx.textAlign = 'center';
    tifoCtx.textBaseline = 'middle';
    tifoCtx.fillText(String(playerNum), 512, 265);

    tifoCtx.fillStyle = '#facc15';
    tifoCtx.font = 'bold 72px Cairo, sans-serif';
    tifoCtx.fillText(fameTier >= 3 ? 'الأسطورة' : fameTier >= 2 ? 'نجم الجماهير' : 'بطل الملعب', 512, 130);

    tifoCtx.fillStyle = '#ffffff';
    tifoCtx.font = 'bold 104px Cairo, sans-serif';
    tifoCtx.fillText(`${playerName} #${playerNum}`, 512, 310);

    tifoTex.needsUpdate = true;
  };

  const moodToFloat = (m: CrowdMood): number => {
    switch (m) {
      case 'home_attack':
        return 1.0;
      case 'home_goal':
        return 2.0;
      case 'away_goal':
        return 3.0;
      case 'miss':
        return 4.0;
      case 'foul':
        return 5.0;
      default:
        return 0.0;
    }
  };

  return {
    group,
    setTunnelDoorOpen: (open: boolean) => {
      tunnelDoorTarget = open ? 1 : 0;
    },
    setPhotographerMode: (_mode: PhotographerMode, focusX = 0, focusZ = 0) => {
      photoFocusX = focusX;
      photoFocusZ = focusZ;
    },
    setTifo: (playerName: string, playerNumber: number, fameTier: number, active: boolean) => {
      tifoBanner.visible = active;
      const scale = 0.72 + Math.min(3, Math.max(0, fameTier)) * 0.16;
      tifoBanner.scale.set(scale, scale, 1);
      for (let i = 0; i < flareMeshes.length; i++) {
        flareMeshes[i].visible = active && fameTier >= 1;
      }
      if (active) {
        const key = `${playerName}_${playerNumber}_${fameTier}`;
        if (key !== lastTifoKey) {
          lastTifoKey = key;
          drawTifoCanvas(playerName, playerNumber, fameTier);
        }
      }
    },
    setWeather: (weather: WeatherType, elapsed: number, focusX: number, focusZ: number, dt: number) => {
      rainLines.visible = weather === 'rain';
      if (weather === 'rain') {
        const pos = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < RAIN_COUNT; i++) {
          let ry = rainOffsets[i * 3 + 1] - dt * 24;
          if (ry < 0) ry += 26;
          rainOffsets[i * 3 + 1] = ry;
          const rx = focusX + rainOffsets[i * 3];
          const rz = focusZ + rainOffsets[i * 3 + 2];
          const idx = i * 6;
          rainPositions[idx] = rx;
          rainPositions[idx + 1] = ry;
          rainPositions[idx + 2] = rz;
          rainPositions[idx + 3] = rx - 0.18;
          rainPositions[idx + 4] = ry - 0.95;
          rainPositions[idx + 5] = rz + 0.08;
        }
        pos.needsUpdate = true;
      }
      for (let i = 0; i < flareMeshes.length; i++) {
        if (flareMeshes[i].visible) {
          const s = 0.8 + Math.sin(elapsed * 9 + i) * 0.35;
          flareMeshes[i].scale.setScalar(s);
        }
      }
    },
    setSponsorBoard: (sponsorLabel?: string) => {
      if (!sponsorLabel || !sponsorLabel.trim()) return;
      const customTex = createArabicSignTexture(sponsorLabel.trim(), '#0b1220', '#fde047', 512, 96, 36);
      disposables.push(customTex);
      if (adMaterials[2]) {
        adMaterials[2].map = customTex;
        adMaterials[2].emissiveMap = customTex;
        adMaterials[2].needsUpdate = true;
      }
      if (adMaterials[4]) {
        adMaterials[4].map = customTex;
        adMaterials[4].emissiveMap = customTex;
        adMaterials[4].needsUpdate = true;
      }
    },
    triggerConfetti: () => {
      confettiTimer = 5.0;
      confInst.visible = true;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        confPos[i * 3] = (Math.random() - 0.5) * 100;
        confPos[i * 3 + 1] = 18 + Math.random() * 14;
        confPos[i * 3 + 2] = (Math.random() - 0.5) * 68;
        confVel[i * 3] = (Math.random() - 0.5) * 4;
        confVel[i * 3 + 1] = -(3.2 + Math.random() * 3.5);
        confVel[i * 3 + 2] = (Math.random() - 0.5) * 4;
      }
    },
    update: (dt, elapsed, mood, redScore, blueScore, isGoalReplay, ballX = 0, ballZ = 0) => {
      crowdUniforms.uTime.value = elapsed;
      crowdUniforms.uMood.value = moodToFloat(mood);
      crowdUniforms.uBallPos.value.set(ballX, ballZ);

      tunnelDoorAnim = THREE.MathUtils.damp(tunnelDoorAnim, tunnelDoorTarget, 4.5, dt);
      const doorSlide = THREE.MathUtils.lerp(1.03, 2.38, tunnelDoorAnim);
      doorLeft.position.x = -doorSlide;
      doorRight.position.x = doorSlide;

      for (let i = 0; i < photographers.length; i++) {
        const ph = photographers[i];
        ph.rig.root.rotation.y = Math.atan2(
          -(photoFocusZ - ph.rig.root.position.z),
          photoFocusX - ph.rig.root.position.x
        );
        const fWave = Math.sin(elapsed * 2.1 + ph.flashPhase * 7.1);
        const flashOn = fWave > 0.94 ? (fWave - 0.94) / 0.06 : 0;
        ph.rig.flashMat.opacity = flashOn * 0.9;
      }

      if (redScore !== lastRed || blueScore !== lastBlue || isGoalReplay !== lastReplay) {
        lastRed = redScore;
        lastBlue = blueScore;
        lastReplay = isGoalReplay;
        drawBigScreen(screenCtx, redScore, blueScore, isGoalReplay);
        screenTex.needsUpdate = true;
      }

      for (let i = 0; i < flagCloths.length; i++) {
        flagCloths[i].rotation.y = Math.sin(elapsed * 4.2 + i) * 0.35;
      }

      if (confettiTimer > 0) {
        confettiTimer -= dt;
        for (let i = 0; i < CONFETTI_COUNT; i++) {
          confPos[i * 3] += confVel[i * 3] * dt;
          confPos[i * 3 + 1] += confVel[i * 3 + 1] * dt;
          confPos[i * 3 + 2] += confVel[i * 3 + 2] * dt;
          dummy.position.set(confPos[i * 3], Math.max(0.1, confPos[i * 3 + 1]), confPos[i * 3 + 2]);
          dummy.rotation.set(elapsed * 3 + i, elapsed * 2 + i, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          confInst.setMatrixAt(i, dummy.matrix);
        }
        confInst.instanceMatrix.needsUpdate = true;
        if (confettiTimer <= 0) {
          confInst.visible = false;
        }
      }
    },
    disposables,
  };
}
