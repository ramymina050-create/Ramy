import * as THREE from 'three';
import { BootColor, PlayerProfile } from './types';
import { drawClubCrestOnCanvas } from './clubCrestCanvas';

export interface HumanoidRig {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  torsoPivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  hairGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  selectionRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  warmupJacketGroup?: THREE.Group;
  setWarmupJacket?: (visible: boolean) => void;
  setDirtyRatio?: (ratio: number) => void;
  // Referee-specific attachments
  cardMesh?: THREE.Mesh;
  flagGroup?: THREE.Group;
  boardMesh?: THREE.Mesh;
  boardTexture?: THREE.CanvasTexture;
  boardCtx?: CanvasRenderingContext2D;
  disposables: Array<{ dispose: () => void }>;
}

const BOOT_HEX: Record<BootColor, number> = {
  black: 0x16181c,
  white: 0xf1f5f9,
  red: 0xdc2626,
  blue: 0x2563eb,
};

function createJerseyTexture(
  primaryHex: string,
  trimHex: string,
  number: number | null,
  nameAr: string,
  isReferee: boolean,
  clubTag = 'etisalat',
  isEgyptNational = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp shoulder & collar trim stripes
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillRect(116, 0, 14, 512);
  ctx.fillRect(380, 0, 14, 512);

  const frontX = 128;
  const backX = 384;

  if (isReferee) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(frontX - 48, 120, 34, 42);
    ctx.fillRect(frontX + 14, 120, 34, 42);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(frontX - 44, 114, 24, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(frontX + 18, 114, 24, 10);
  } else {
    // Subtle athletic fabric vertical knit & diagonal wrinkle highlights
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let sx = 0; sx < 512; sx += 24) ctx.fillRect(sx, 0, 10, 512);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(frontX - 54, 150);
    ctx.quadraticCurveTo(frontX, 178, frontX + 54, 148);
    ctx.moveTo(frontX - 48, 285);
    ctx.quadraticCurveTo(frontX, 310, frontX + 48, 280);
    ctx.stroke();

    // Exact matching club crest on left chest!
    drawClubCrestOnCanvas(ctx, frontX + 43, 122, 42, {
      clubId: isEgyptNational ? 'egypt' : undefined,
      teamName: isEgyptNational ? 'منتخب مصر' : clubTag,
      primaryHex,
      trimHex,
    });

    if (number !== null) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 38px JetBrains Mono, Cairo, sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 4;
      ctx.strokeText(String(number), frontX - 39, 124);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(number), frontX - 39, 124);
    }

    // Main chest sponsor ("etisalat" crisp white/navy wordmark or "مصر" for National Team)
    const isLightShirt =
      primaryHex.toLowerCase() === '#f8fafc' ||
      primaryHex.toLowerCase() === '#ffffff' ||
      primaryHex.toLowerCase() === '#facc15' ||
      primaryHex.toLowerCase() === '#eab308';
    ctx.fillStyle = isLightShirt ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)';
    ctx.font = isEgyptNational ? 'bold 34px Cairo, sans-serif' : 'bold 32px Inter, Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isEgyptNational ? 'مصر' : 'etisalat', frontX, 208);

    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.fillStyle = isLightShirt ? 'rgba(51,65,85,0.75)' : 'rgba(255,255,255,0.72)';
    ctx.fillText(clubTag, frontX, 236);

    if (number !== null) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = 'bold 38px Cairo, Tajawal, sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,0.88)';
      ctx.lineWidth = 6;
      ctx.strokeText(nameAr, backX, 92);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(nameAr, backX, 92);

      ctx.font = 'bold 182px JetBrains Mono, Cairo, sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,0.88)';
      ctx.lineWidth = 11;
      ctx.strokeText(String(number), backX, 272);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(number), backX, 272);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createShortsTexture(shortsHex: string, trimHex: string, number: number | null): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = shortsHex;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 112, 256, 16);
  // Subtle vertical side stripes on shorts
  ctx.fillRect(58, 0, 8, 128);
  ctx.fillRect(190, 0, 8, 128);
  if (number !== null) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px JetBrains Mono, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 5;
    for (const nx of [64, 128, 192]) {
      ctx.strokeText(String(number), nx, 73);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(number), nx, 73);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function drawFourthOfficialBoard(
  ctx: CanvasRenderingContext2D,
  outNum: number,
  inNum: number,
  extraMinutes: number
) {
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 152);

  ctx.font = 'bold 64px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ef4444';
  ctx.fillText(String(outNum).padStart(2, '0'), 72, 72);

  ctx.fillStyle = '#22c55e';
  ctx.fillText(String(inNum).padStart(2, '0'), 184, 72);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px Cairo, sans-serif';
  ctx.fillText(`+${extraMinutes} د`, 128, 132);
}

function buildHairMesh(
  hairGroup: THREE.Group,
  style: PlayerProfile['hairStyle'],
  hairColor: string,
  disposables: Array<{ dispose: () => void }>
) {
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hairColor),
    roughness: 0.78,
    metalness: 0.04,
  });
  disposables.push(hairMat);

  if (style === 'bald') {
    // Realistic buzz-cut subtle stubble crown
    const buzzMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hairColor),
      roughness: 0.9,
      transparent: true,
      opacity: 0.35,
    });
    const buzzGeo = new THREE.SphereGeometry(0.103, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48);
    const buzz = new THREE.Mesh(buzzGeo, buzzMat);
    buzz.position.y = 0.015;
    hairGroup.add(buzz);
    disposables.push(buzzMat, buzzGeo);
    return;
  }

  if (style === 'curly') {
    const curlGeo = new THREE.SphereGeometry(0.052, 7, 6);
    disposables.push(curlGeo);
    const curlOffsets: Array<[number, number, number]> = [
      [0, 0.116, 0],
      [0.058, 0.095, 0.048],
      [0.058, 0.095, -0.048],
      [-0.058, 0.095, 0.048],
      [-0.058, 0.095, -0.048],
      [-0.08, 0.062, 0],
      [0.068, 0.078, 0],
      [0.02, 0.11, 0.065],
      [0.02, 0.11, -0.065],
    ];
    for (const [cx, cy, cz] of curlOffsets) {
      const curl = new THREE.Mesh(curlGeo, hairMat);
      curl.position.set(cx, cy, cz);
      hairGroup.add(curl);
    }
  } else if (style === 'short') {
    const capGeo = new THREE.SphereGeometry(0.115, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.y = 0.016;
    cap.rotation.z = 0.16;
    const frontQuiffGeo = new THREE.BoxGeometry(0.07, 0.04, 0.11);
    const quiff = new THREE.Mesh(frontQuiffGeo, hairMat);
    quiff.position.set(0.045, 0.102, 0);
    quiff.rotation.z = -0.2;
    hairGroup.add(cap, quiff);
    disposables.push(capGeo, frontQuiffGeo);
  } else if (style === 'long') {
    const capGeo = new THREE.SphereGeometry(0.116, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.y = 0.016;
    cap.rotation.z = 0.2;
    const tailGeo = new THREE.CapsuleGeometry(0.042, 0.14, 4, 7);
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.position.set(-0.105, -0.04, 0);
    tail.rotation.z = -0.35;
    hairGroup.add(cap, tail);
    disposables.push(capGeo, tailGeo);
  } else if (style === 'mohawk') {
    const crestGeo = new THREE.BoxGeometry(0.18, 0.08, 0.046);
    const crest = new THREE.Mesh(crestGeo, hairMat);
    crest.position.set(-0.004, 0.128, 0);
    hairGroup.add(crest);
    disposables.push(crestGeo);
  }
}

export interface BuildHumanoidOptions {
  profile: PlayerProfile;
  roleKind?: 'player' | 'ref_main' | 'ref_linesman' | 'ref_fourth';
  scaleMultiplier?: number;
  castShadow?: boolean;
}

/**
 * Builds an articulated procedural 3D footballer or referee grounded at y = 0:
 * - Proportional 1/8 head + contoured face & jaw + 4 realistic hairstyles
 * - Muscular athletic V-taper chest (2x head width), articulated arms w/ 5-finger hand + thumb
 * - Strong legs (50% height) + studded 3D boots
 * - Optional sideline warmup bib/jacket & weather mud tint hook
 */
export function buildHumanoidRig(options: BuildHumanoidOptions): HumanoidRig {
  const { profile, roleKind = 'player', scaleMultiplier = 1, castShadow = true } = options;
  const isRef = roleKind !== 'player';
  const disposables: Array<{ dispose: () => void }> = [];

  const root = new THREE.Group();
  if (scaleMultiplier !== 1) {
    root.scale.setScalar(scaleMultiplier);
  }
  const scaleH = profile.heightCm / 180;
  // Natural muscular shoulder scale
  const sW = profile.shoulderScale * 1.06;

  let primaryHex = '#c81e2b';
  let trimHex = '#ffffff';
  let shortsHex = '#b91c1c';
  let socksHex = '#c81e2b';
  let clubTag = 'الدوري المصري';

  if (isRef) {
    primaryHex = '#15181e';
    trimHex = '#334155';
    shortsHex = '#111318';
    socksHex = '#15181e';
  } else if (profile.isEgyptNational) {
    primaryHex = '#dc2626';
    trimHex = '#111827';
    shortsHex = '#f8fafc';
    socksHex = '#111827';
    clubTag = 'منتخب مصر';
  } else if (profile.role === 'GK') {
    if (profile.team === 'red') {
      primaryHex = '#10b981';
      trimHex = '#064e3b';
      shortsHex = '#059669';
      socksHex = '#10b981';
    } else {
      primaryHex = '#eab308';
      trimHex = '#1e293b';
      shortsHex = '#ca8a04';
      socksHex = '#eab308';
    }
  } else if (profile.kitColors) {
    primaryHex = profile.kitColors.primaryHex;
    trimHex = profile.kitColors.trimHex;
    shortsHex = profile.kitColors.shortsHex;
    socksHex = profile.kitColors.socksHex;
    clubTag = profile.kitColors.clubTag ?? clubTag;
  } else if (profile.team === 'blue') {
    primaryHex = '#1d4ed8';
    trimHex = '#ffffff';
    shortsHex = '#1e40af';
    socksHex = '#1d4ed8';
  }

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(profile.skinTone),
    roughness: 0.6,
    metalness: 0.03,
  });
  const jerseyTex = createJerseyTexture(
    primaryHex,
    trimHex,
    isRef ? null : profile.number,
    profile.nameAr,
    isRef,
    clubTag,
    Boolean(profile.isEgyptNational)
  );
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryHex),
    roughness: 0.78,
    metalness: 0.02,
  });
  const shortsTex = createShortsTexture(shortsHex, trimHex, isRef ? null : profile.number);
  const shortsMat = new THREE.MeshStandardMaterial({
    map: shortsTex,
    roughness: 0.82,
    metalness: 0.02,
  });
  const socksMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(socksHex),
    roughness: 0.85,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: isRef ? 0x111317 : BOOT_HEX[profile.bootColor],
    roughness: 0.34,
    metalness: 0.14,
  });
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.85,
  });
  disposables.push(skinMat, jerseyTex, jerseyMat, sleeveMat, shortsTex, shortsMat, socksMat, bootMat, studMat);

  // Store clean tint colors for rainy 2nd half mud effect (mutated cleanly without allocations)
  const cleanWhite = new THREE.Color(0xffffff);
  const mudBrown = new THREE.Color(0x7c6246);
  const baseSleeveCol = new THREE.Color(primaryHex);
  const baseSocksCol = new THREE.Color(socksHex);
  const mudSocksCol = new THREE.Color(0x523e28);
  let lastMudRatio = -1;

  const setDirtyRatio = (ratio: number) => {
    const r = Math.max(0, Math.min(1, ratio));
    if (Math.abs(r - lastMudRatio) < 0.02) return;
    lastMudRatio = r;
    jerseyMat.color.copy(cleanWhite).lerp(mudBrown, r * 0.55);
    shortsMat.color.copy(cleanWhite).lerp(mudBrown, r * 0.7);
    sleeveMat.color.copy(baseSleeveCol).lerp(mudSocksCol, r * 0.45);
    socksMat.color.copy(baseSocksCol).lerp(mudSocksCol, r * 0.85);
  };

  // Contact shadow & selection ring
  const shadowGeo = new THREE.CircleGeometry(0.42, 18);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const ringGeo = new THREE.RingGeometry(0.44, 0.58, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.018;
  selectionRing.visible = false;
  root.add(selectionRing);
  disposables.push(shadowGeo, shadowMat, ringGeo, ringMat);

  // Skeleton Root: Hips Pivot at ~0.96m * scaleH (~50% body height in athletic legs!)
  const hipHeight = 0.96 * scaleH;
  const hipsPivot = new THREE.Group();
  hipsPivot.position.y = hipHeight;
  root.add(hipsPivot);

  // Pelvis / Shorts waist
  const pelvisGeo = new THREE.CylinderGeometry(0.144 * sW, 0.152 * sW, 0.16 * scaleH, 12);
  const pelvis = new THREE.Mesh(pelvisGeo, shortsMat);
  pelvis.castShadow = castShadow;
  hipsPivot.add(pelvis);
  disposables.push(pelvisGeo);

  // Torso Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.07 * scaleH;
  hipsPivot.add(torsoPivot);

  // Broad muscular chest & back taper (2x head width at shoulders -> sleek waist)
  const torsoGeo = new THREE.CylinderGeometry(0.184 * sW, 0.136 * sW, 0.425 * scaleH, 14);
  const torso = new THREE.Mesh(torsoGeo, jerseyMat);
  torso.position.y = 0.212 * scaleH;
  torso.scale.set(0.79, 1.0, 1.12);
  torso.castShadow = castShadow;
  torsoPivot.add(torso);

  // Sloped shoulder / trapezius bridge
  const shoulderSlopeGeo = new THREE.CylinderGeometry(0.068, 0.182 * sW, 0.074 * scaleH, 12);
  const shoulderSlope = new THREE.Mesh(shoulderSlopeGeo, sleeveMat);
  shoulderSlope.position.y = 0.456 * scaleH;
  shoulderSlope.scale.set(0.79, 1.0, 1.12);
  torsoPivot.add(shoulderSlope);
  disposables.push(torsoGeo, shoulderSlopeGeo);

  // Sideline Warmup Jacket / Neon Bib (shown ONLY when sub is warming up on touchline)
  let warmupJacketGroup: THREE.Group | undefined;
  let setWarmupJacket: ((visible: boolean) => void) | undefined;
  if (!isRef) {
    warmupJacketGroup = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({
      color: profile.team === 'red' ? 0x84cc16 : 0xf97316,
      roughness: 0.55,
      metalness: 0.05,
    });
    const jacketGeo = new THREE.CylinderGeometry(0.194 * sW, 0.148 * sW, 0.41 * scaleH, 12);
    const jacketMesh = new THREE.Mesh(jacketGeo, jacketMat);
    jacketMesh.position.y = 0.215 * scaleH;
    jacketMesh.scale.set(0.81, 1.0, 1.14);
    warmupJacketGroup.add(jacketMesh);
    warmupJacketGroup.visible = false;
    torsoPivot.add(warmupJacketGroup);
    disposables.push(jacketMat, jacketGeo);
    setWarmupJacket = (v: boolean) => {
      if (warmupJacketGroup) warmupJacketGroup.visible = v;
    };
  }

  // Thick Athletic Neck + Proportional 1/8 Contoured Head
  const neckPivot = new THREE.Group();
  neckPivot.position.y = 0.486 * scaleH;
  torsoPivot.add(neckPivot);

  const neckGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.08 * scaleH, 10);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.032 * scaleH;
  neckPivot.add(neck);
  disposables.push(neckGeo);

  const headPivot = new THREE.Group();
  headPivot.position.y = 0.134 * scaleH;
  neckPivot.add(headPivot);

  // Cranium + subtle jaw contour
  const headGeo = new THREE.SphereGeometry(0.099, 14, 12);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.scale.set(0.98, 1.13, 0.9);
  headPivot.add(head);

  const jawGeo = new THREE.BoxGeometry(0.095, 0.062, 0.096);
  const jaw = new THREE.Mesh(jawGeo, skinMat);
  jaw.position.set(0.02, -0.052, 0);
  headPivot.add(jaw);
  disposables.push(headGeo, jawGeo);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.024, 8, 8);
  for (const ez of [-0.095, 0.095]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(0, 0.0, ez);
    ear.scale.set(0.6, 1.0, 0.5);
    headPivot.add(ear);
  }
  disposables.push(earGeo);

  // Nose bridge + tip
  const noseGeo = new THREE.BoxGeometry(0.028, 0.04, 0.021);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0.104, -0.004, 0);
  headPivot.add(nose);
  disposables.push(noseGeo);

  // Eyes (sclera + iris) + Brows + Mouth
  const scleraGeo = new THREE.SphereGeometry(0.015, 8, 8);
  const irisGeo = new THREE.SphereGeometry(0.009, 6, 6);
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfafafa });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
  const browMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(profile.hairColor), roughness: 0.8 });
  const browGeo = new THREE.BoxGeometry(0.008, 0.009, 0.032);
  const mouthGeo = new THREE.BoxGeometry(0.008, 0.009, 0.036);
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x5c2c24 });

  for (const ez of [-0.038, 0.038]) {
    const eye = new THREE.Mesh(scleraGeo, scleraMat);
    eye.position.set(0.096, 0.022, ez);
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0.105, 0.022, ez);
    headPivot.add(eye, iris);
  }

  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(0.102, 0.044, -0.038);
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(0.102, 0.044, 0.038);
  const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
  mouthMesh.position.set(0.098, -0.044, 0);
  headPivot.add(leftBrow, rightBrow, mouthMesh);
  disposables.push(scleraGeo, irisGeo, scleraMat, irisMat, browMat, browGeo, mouthGeo, mouthMat);

  if (profile.hasBeard) {
    const beardMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(profile.beardColor ?? profile.hairColor),
      roughness: 0.85,
    });
    const beardGeo = new THREE.SphereGeometry(0.106, 12, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48);
    const beard = new THREE.Mesh(beardGeo, beardMat);
    beard.position.set(0.012, -0.014, 0);
    beard.scale.set(0.98, 1.05, 0.92);
    headPivot.add(beard);
    disposables.push(beardMat, beardGeo);
  }

  const hairGroup = new THREE.Group();
  headPivot.add(hairGroup);
  buildHairMesh(hairGroup, profile.hairStyle, profile.hairColor, disposables);

  if (roleKind === 'ref_main') {
    const whistleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.032, 8);
    const whistleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    const whistle = new THREE.Mesh(whistleGeo, whistleMat);
    whistle.rotation.z = Math.PI / 2;
    whistle.position.set(0.115, -0.044, 0);
    headPivot.add(whistle);
    disposables.push(whistleGeo, whistleMat);
  }

  // Arms + 5-finger palm & thumb articulated hand (or GK padded gloves)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.415 * scaleH, side * 0.172 * sW);
    shoulder.rotation.x = side * -0.14;
    torsoPivot.add(shoulder);

    const sleeveGeo = new THREE.CylinderGeometry(0.048, 0.043, 0.14 * scaleH, 8);
    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.y = -0.06 * scaleH;
    shoulder.add(sleeve);

    if (side === -1 && profile.isCaptain && !isRef) {
      const bandGeo = new THREE.CylinderGeometry(0.05, 0.047, 0.045, 8);
      const bandMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.y = -0.1 * scaleH;
      shoulder.add(band);
      disposables.push(bandGeo, bandMat);
    }

    const isGkLongSleeve = profile.role === 'GK' && !isRef;
    const armClothMat = isGkLongSleeve ? sleeveMat : skinMat;

    const upperArmGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.16 * scaleH, 8);
    const upperArm = new THREE.Mesh(upperArmGeo, armClothMat);
    upperArm.position.y = -0.175 * scaleH;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.25 * scaleH;
    shoulder.add(elbow);

    const forearmGeo = new THREE.CylinderGeometry(0.038, 0.031, 0.23 * scaleH, 8);
    const forearm = new THREE.Mesh(forearmGeo, armClothMat);
    forearm.position.y = -0.11 * scaleH;
    elbow.add(forearm);

    if (isGkLongSleeve) {
      const gloveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
      const gloveGeo = new THREE.BoxGeometry(0.055, 0.095, 0.044);
      const glove = new THREE.Mesh(gloveGeo, gloveMat);
      glove.position.y = -0.245 * scaleH;
      elbow.add(glove);
      disposables.push(gloveMat, gloveGeo);
    } else {
      // Articulated 5-finger hand (palm + 4 finger cluster + thumb)
      const palmGeo = new THREE.BoxGeometry(0.032, 0.044, 0.022);
      const fingerGeo = new THREE.BoxGeometry(0.008, 0.032, 0.007);
      const thumbGeo = new THREE.BoxGeometry(0.01, 0.024, 0.01);
      const handGroup = new THREE.Group();
      handGroup.position.y = -0.235 * scaleH;
      const palm = new THREE.Mesh(palmGeo, skinMat);
      handGroup.add(palm);
      for (let f = 0; f < 4; f++) {
        const finger = new THREE.Mesh(fingerGeo, skinMat);
        finger.position.set((f - 1.5) * 0.0085, -0.032, 0);
        handGroup.add(finger);
      }
      const thumb = new THREE.Mesh(thumbGeo, skinMat);
      thumb.position.set(0.022, -0.006, side * -0.008);
      thumb.rotation.z = -0.45;
      handGroup.add(thumb);
      elbow.add(handGroup);
      disposables.push(palmGeo, fingerGeo, thumbGeo);
    }

    if (roleKind === 'ref_main' && side === -1) {
      const watchGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.025, 10);
      const watchMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 });
      const watch = new THREE.Mesh(watchGeo, watchMat);
      watch.position.y = -0.205 * scaleH;
      elbow.add(watch);
      disposables.push(watchGeo, watchMat);
    }

    disposables.push(sleeveGeo, upperArmGeo, forearmGeo);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Referee attachments
  let cardMesh: THREE.Mesh | undefined;
  let flagGroup: THREE.Group | undefined;
  let boardMesh: THREE.Mesh | undefined;
  let boardTexture: THREE.CanvasTexture | undefined;
  let boardCtx: CanvasRenderingContext2D | undefined;

  if (roleKind === 'ref_main') {
    const cGeo = new THREE.BoxGeometry(0.015, 0.14, 0.1);
    const cMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
    cardMesh = new THREE.Mesh(cGeo, cMat);
    cardMesh.position.set(0.03, -0.28 * scaleH, 0);
    cardMesh.visible = false;
    rightArm.elbow.add(cardMesh);
    disposables.push(cGeo, cMat);
  } else if (roleKind === 'ref_linesman') {
    flagGroup = new THREE.Group();
    flagGroup.position.set(0.02, -0.24 * scaleH, 0);
    const handleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.45, 8);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.y = -0.18;
    const clothGeo = new THREE.PlaneGeometry(0.4, 0.3);
    const clothMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      roughness: 0.55,
    });
    const cloth = new THREE.Mesh(clothGeo, clothMat);
    cloth.position.set(0.2, -0.28, 0);
    flagGroup.add(handle, cloth);
    rightArm.elbow.add(flagGroup);
    disposables.push(handleGeo, handleMat, clothGeo, clothMat);
  } else if (roleKind === 'ref_fourth') {
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 256;
    bCanvas.height = 160;
    boardCtx = bCanvas.getContext('2d')!;
    drawFourthOfficialBoard(boardCtx, 10, 22, 3);
    boardTexture = new THREE.CanvasTexture(bCanvas);
    boardTexture.colorSpace = THREE.SRGBColorSpace;
    const bGeo = new THREE.BoxGeometry(0.04, 0.38, 0.62);
    const bMat = new THREE.MeshStandardMaterial({
      map: boardTexture,
      emissiveMap: boardTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    boardMesh = new THREE.Mesh(bGeo, bMat);
    boardMesh.position.set(0.26, 0.22 * scaleH, 0);
    torsoPivot.add(boardMesh);
    disposables.push(boardTexture, bGeo, bMat);
  }

  // Legs (Muscular thigh + knee + calf/sock + detailed studded 3D boot grounded at y=0)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(0, -0.02 * scaleH, side * 0.098 * sW);
    hipsPivot.add(hip);

    const shortLegGeo = new THREE.CylinderGeometry(0.088, 0.078, 0.185 * scaleH, 9);
    const shortLeg = new THREE.Mesh(shortLegGeo, shortsMat);
    shortLeg.position.y = -0.092 * scaleH;
    hip.add(shortLeg);

    const thighGeo = new THREE.CylinderGeometry(0.076, 0.06, 0.25 * scaleH, 9);
    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.y = -0.3 * scaleH;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44 * scaleH;
    hip.add(knee);

    const sockGeo = new THREE.CylinderGeometry(0.061, 0.044, 0.415 * scaleH, 9);
    const sock = new THREE.Mesh(sockGeo, socksMat);
    sock.position.y = -0.21 * scaleH;
    knee.add(sock);

    const stripeGeo = new THREE.CylinderGeometry(0.063, 0.062, 0.038, 9);
    const stripeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(trimHex), roughness: 0.7 });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.y = -0.035 * scaleH;
    knee.add(stripe);

    const bootY = -0.465 * scaleH;
    const bootGeo = new THREE.BoxGeometry(0.24, 0.074, 0.102);
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0.045, bootY, 0);
    knee.add(boot);

    // 4 subtle bottom studs on sole
    const studGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.014, 6);
    for (const [sx, sz] of [
      [-0.04, -0.03],
      [-0.04, 0.03],
      [0.11, -0.03],
      [0.11, 0.03],
    ]) {
      const stud = new THREE.Mesh(studGeo, studMat);
      stud.position.set(sx, bootY - 0.042, sz);
      knee.add(stud);
    }

    disposables.push(shortLegGeo, thighGeo, sockGeo, stripeGeo, stripeMat, bootGeo, studGeo);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    hipsPivot,
    torsoPivot,
    neckPivot,
    headPivot,
    hairGroup,
    leftBrow,
    rightBrow,
    mouthMesh,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    selectionRing,
    contactShadow,
    warmupJacketGroup,
    setWarmupJacket,
    setDirtyRatio,
    cardMesh,
    flagGroup,
    boardMesh,
    boardTexture,
    boardCtx,
    disposables,
  };
}

export interface PhotographerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  flashMesh: THREE.Mesh;
  flashMat: THREE.MeshBasicMaterial;
  tripodGroup: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

export function buildPhotographerRig(seed: number): PhotographerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinColors = [0xe0ad87, 0xc68b59, 0x9c663b, 0xf1c7a6];
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColors[seed % skinColors.length], roughness: 0.65 });
  const camMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 });
  disposables.push(vestMat, pantsMat, skinMat, camMat, lensMat, flashMat);

  const legsGeo = new THREE.BoxGeometry(0.28, 0.42, 0.26);
  const legs = new THREE.Mesh(legsGeo, pantsMat);
  legs.position.y = 0.21;
  bodyGroup.add(legs);

  const vestGeo = new THREE.BoxGeometry(0.26, 0.46, 0.34);
  const vest = new THREE.Mesh(vestGeo, vestMat);
  vest.position.y = 0.64;
  bodyGroup.add(vest);

  const headGeo = new THREE.SphereGeometry(0.105, 8, 6);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0.03, 0.99, 0);
  bodyGroup.add(head);

  const camBodyGeo = new THREE.BoxGeometry(0.14, 0.11, 0.16);
  const camBody = new THREE.Mesh(camBodyGeo, camMat);
  camBody.position.set(0.2, 0.86, 0);
  const lensGeo = new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10);
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0.36, 0.86, 0);
  bodyGroup.add(camBody, lens);

  const flashGeo = new THREE.SphereGeometry(0.22, 8, 8);
  const flashMesh = new THREE.Mesh(flashGeo, flashMat);
  flashMesh.position.set(0.52, 0.92, 0);
  bodyGroup.add(flashMesh);

  const tripodGroup = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.012, 0.01, 0.92, 6);
  for (const ang of [-0.45, 0, 0.45]) {
    const tLeg = new THREE.Mesh(legGeo, camMat);
    tLeg.position.set(0.36, 0.44, ang * 0.22);
    tLeg.rotation.x = ang * 0.35;
    tripodGroup.add(tLeg);
  }
  root.add(tripodGroup);

  disposables.push(legsGeo, vestGeo, headGeo, camBodyGeo, lensGeo, flashGeo, legGeo);

  return { root, bodyGroup, flashMesh, flashMat, tripodGroup, disposables };
}

export function buildSecurityGuardRig(): THREE.Group {
  const root = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const neonMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68b59, roughness: 0.65 });

  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.3), suitMat);
  leg.position.y = 0.425;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.55, 0.38), neonMat);
  torso.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), skinMat);
  head.position.y = 1.54;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), suitMat);
  cap.position.y = 1.63;
  root.add(leg, torso, head, cap);
  return root;
}
