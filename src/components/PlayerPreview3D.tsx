import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STORE_BOOTS_10, STORE_KITS_10 } from '../game/careerStore';
import { CreatedPlayer } from '../game/careerTypes';
import { buildMenuShowcasePlayer, MenuShowcaseRig } from '../game/menuPlayerMesh';
import { KitColors } from '../game/types';

interface PlayerPreview3DProps {
  player: CreatedPlayer;
  kit?: KitColors;
  bootId?: string;
  clubTag?: string;
  sponsorLabel?: string;
  pose?: 'idle' | 'celebrate';
  interactive?: boolean;
  className?: string;
}

function createPodiumGrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#22c55e');
  grad.addColorStop(0.55, '#16a34a');
  grad.addColorStop(1, '#14532d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mowed grass blades & stripes
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 32, 512);
  }
  let seed = 771;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(187,247,208,0.14)' : 'rgba(5,46,22,0.16)';
    ctx.fillRect(rand() * 512, rand() * 512, 2, 4);
  }

  // Crisp subtle white outer turf border ring
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 238, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const PlayerPreview3D: React.FC<PlayerPreview3DProps> = ({
  player,
  kit,
  bootId = 'boot_spd_white',
  clubTag,
  sponsorLabel = 'etisalat',
  interactive = true,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<MenuShowcaseRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  // Start at 0 radians so player faces directly +Z toward chest-height front camera!
  const yawOffsetRef = useRef<number>(0);
  const dragStateRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const [webglError, setWebglError] = useState(false);

  // Build scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(container.clientWidth, 240);
    const h = Math.max(container.clientHeight, 300);
    renderer.setSize(w, h);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Front chest-height camera framing head-to-boot (~65-70% of frame height)
    const camera = new THREE.PerspectiveCamera(31, w / h, 0.2, 40);
    camera.position.set(0, 1.08, 3.45);
    camera.lookAt(0, 0.96, 0);

    // Stadium Broadcast Lighting: Front-Top Warm Key + Cool Fill + Rim Edge + Ambient
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.62);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.35);
    keyLight.position.set(1.8, 4.4, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    fillLight.position.set(-2.6, 2.2, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 1.05);
    rimLight.position.set(-1.8, 2.8, -3.2);
    scene.add(rimLight);

    // Circular Textured Green Stadium Podium Disc
    const turfTex = createPodiumGrassTexture();
    const turfGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.08, 48);
    const turfMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    const turfDisc = new THREE.Mesh(turfGeo, turfMat);
    turfDisc.position.y = -0.04;
    turfDisc.receiveShadow = true;
    scene.add(turfDisc);

    // Brushed metallic outer podium ring
    const ringGeo = new THREE.TorusGeometry(0.99, 0.022, 12, 56);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.78,
    });
    const podiumRing = new THREE.Mesh(ringGeo, ringMat);
    podiumRing.position.y = 0.002;
    scene.add(podiumRing);

    // Soft contact shadow directly beneath player boots
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(0.86, 0.62);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.position.y = 0.004;
    scene.add(contactShadow);

    const handleResize = () => {
      if (!container) return;
      const cw = Math.max(container.clientWidth, 240);
      const ch = Math.max(container.clientHeight, 300);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      if (rigRef.current) {
        rigRef.current.root.rotation.y = yawOffsetRef.current;
        rigRef.current.animate(elapsed);
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        for (const d of rigRef.current.disposables) d.dispose();
        rigRef.current = null;
      }
      turfTex.dispose();
      turfGeo.dispose();
      turfMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild showcase rig instantaneously whenever appearance, kit, boot, or sponsor changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      for (const d of rigRef.current.disposables) d.dispose();
      rigRef.current = null;
    }

    const baseKit = kit ?? STORE_KITS_10[0].kit;
    const rig = buildMenuShowcasePlayer({
      player,
      kit: {
        ...baseKit,
        clubTag: clubTag ?? baseKit.clubTag ?? 'مصر',
      },
      bootId,
      bootCatalog: STORE_BOOTS_10,
      sponsorLabel,
    });
    scene.add(rig.root);
    rigRef.current = rig;
  }, [player, kit, bootId, clubTag, sponsorLabel]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !dragStateRef.current.active) return;
    const isPortraitRotated = window.matchMedia('(orientation: portrait)').matches;
    const delta = isPortraitRotated
      ? e.clientY - dragStateRef.current.lastY
      : e.clientX - dragStateRef.current.lastX;
    yawOffsetRef.current += delta * 0.014;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  if (webglError) {
    return (
      <div className={`flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-neutral-900/70 p-4 text-center ${className}`}>
        <div
          className="flex h-28 w-24 items-center justify-center rounded-2xl border-2 border-red-500 shadow-lg"
          style={{ backgroundColor: kit?.primaryHex ?? '#dc2626' }}
        >
          <span className="font-mono-num text-4xl font-black text-white">{player.jerseyNumber}</span>
        </div>
        <div className="mt-2 font-display text-sm font-bold text-white">{player.name.trim() || 'البطل'}</div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`touch-control relative cursor-grab overflow-hidden active:cursor-grabbing ${className}`}
      style={{
        background:
          'radial-gradient(ellipse at 50% 35%, rgba(16, 185, 129, 0.16) 0%, rgba(15, 23, 42, 0.45) 52%, rgba(2, 6, 23, 0.85) 100%)',
      }}
    >
      {/* Subtle dark blurred stadium bowl silhouette */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse at 50% 85%, rgba(34, 197, 94, 0.25) 0%, transparent 65%)',
        }}
      />
    </div>
  );
};
