import * as THREE from 'three';
import { HumanoidRig } from './humanoidMesh';
import { PlayerRuntimeState, RefereeActionType } from './types';

/**
 * Animates a player's articulated rig using real physical velocity, stride phase,
 * kick backswing, header jump, slide tackle, idle breathing/scan, celebrations, and weather reactions.
 */
export function animatePlayerRig(
  rig: HumanoidRig,
  state: PlayerRuntimeState,
  elapsed: number,
  dt: number,
  isControlled: boolean
) {
  const scaleH = state.profile.heightCm / 180;
  const speed = state.speed;
  const speedRatio = THREE.MathUtils.clamp(speed / 8.89, 0, 1);

  rig.root.position.set(state.x, state.jumpY, state.z);
  rig.root.rotation.y = -state.facingAngle;

  // Sync sideline warmup jacket & mud factor
  rig.setWarmupJacket?.(Boolean(state.isWarmingUp));
  rig.setDirtyRatio?.(state.mudFactor ?? 0);

  rig.selectionRing.visible = isControlled && state.activeOnPitch;
  if (rig.selectionRing.visible) {
    rig.selectionRing.position.y = 0.018 - state.jumpY;
  }
  rig.contactShadow.position.y = 0.014 - state.jumpY;
  const shadowScale = THREE.MathUtils.clamp(1 - state.jumpY * 0.25, 0.5, 1);
  rig.contactShadow.scale.setScalar(shadowScale);

  // Facial expressions
  if (state.expression === 'angry') {
    rig.leftBrow.rotation.x = 0.35;
    rig.rightBrow.rotation.x = -0.35;
    rig.mouthMesh.scale.set(1, 0.7, 0.8);
  } else if (state.expression === 'happy' || state.specialPose.startsWith('celeb_')) {
    rig.leftBrow.rotation.x = -0.15;
    rig.rightBrow.rotation.x = 0.15;
    rig.mouthMesh.scale.set(1, 1.6, 1.3);
  } else if (state.expression === 'tired' || state.stamina < 0.25) {
    rig.leftBrow.rotation.x = -0.12;
    rig.rightBrow.rotation.x = 0.12;
    rig.mouthMesh.scale.set(1, 1.8, 0.75);
  } else {
    rig.leftBrow.rotation.x = 0;
    rig.rightBrow.rotation.x = 0;
    rig.mouthMesh.scale.set(1, 1, 1);
  }

  rig.hipsPivot.rotation.x = THREE.MathUtils.damp(rig.hipsPivot.rotation.x, 0, 12, dt);
  rig.hipsPivot.rotation.y = THREE.MathUtils.damp(rig.hipsPivot.rotation.y, 0, 12, dt);
  rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, 0, 8, dt);

  if (state.specialPose === 'throw_hold' || state.specialPose === 'throw_release') {
    rig.hipsPivot.position.y = 0.92 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    const backArc = state.specialPose === 'throw_hold' ? 0.22 : -0.32;
    const armRaise = state.specialPose === 'throw_hold' ? 2.75 : 1.55;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, backArc, 14, dt);
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, armRaise, 16, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, armRaise, 16, dt);
    rig.leftElbow.rotation.z = state.specialPose === 'throw_hold' ? 1.1 : 0.15;
    rig.rightElbow.rotation.z = state.specialPose === 'throw_hold' ? 1.1 : 0.15;
    rig.leftHip.rotation.z = 0.15;
    rig.rightHip.rotation.z = -0.15;
    rig.leftKnee.rotation.z = -0.1;
    rig.rightKnee.rotation.z = -0.1;
    return;
  }

  if (state.specialPose === 'fallen' || state.specialPose === 'fallen_pain') {
    rig.hipsPivot.position.y = 0.18 * scaleH;
    const roll = state.specialPose === 'fallen_pain' ? Math.sin(elapsed * 5.2) * 0.45 : 0;
    rig.hipsPivot.rotation.z = 1.4;
    rig.hipsPivot.rotation.x = roll;
    rig.torsoPivot.rotation.z = 0.28;
    rig.leftHip.rotation.z = 0.72;
    rig.rightHip.rotation.z = -0.15;
    rig.leftKnee.rotation.z = -0.85;
    rig.rightKnee.rotation.z = -0.45;
    rig.leftShoulder.rotation.z = state.specialPose === 'fallen_pain' ? 1.15 : -0.5;
    rig.rightShoulder.rotation.z = state.specialPose === 'fallen_pain' ? 1.15 : 0.6;
    rig.leftElbow.rotation.z = 0.6;
    rig.rightElbow.rotation.z = 0.6;
    return;
  }

  if (state.specialPose === 'rain_slip') {
    rig.hipsPivot.position.y = 0.72 * scaleH;
    rig.hipsPivot.rotation.z = 0.35;
    rig.torsoPivot.rotation.z = 0.45;
    rig.leftShoulder.rotation.z = 1.4 + Math.sin(elapsed * 18) * 0.6;
    rig.rightShoulder.rotation.z = -0.9 + Math.cos(elapsed * 18) * 0.6;
    rig.leftHip.rotation.z = 0.6;
    rig.rightHip.rotation.z = -0.4;
    rig.leftKnee.rotation.z = -0.35;
    rig.rightKnee.rotation.z = -0.6;
    return;
  }

  if (state.specialPose === 'bench_sit') {
    rig.hipsPivot.position.y = 0.48 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.hipsPivot.rotation.x = 0;
    rig.torsoPivot.rotation.z = 0.08;
    rig.leftHip.rotation.z = 1.48;
    rig.rightHip.rotation.z = 1.48;
    rig.leftKnee.rotation.z = -1.52;
    rig.rightKnee.rotation.z = -1.52;
    const cheer = Math.sin(elapsed * 4.2 + state.profile.number) * 0.08;
    rig.leftShoulder.rotation.z = 0.45 + cheer;
    rig.rightShoulder.rotation.z = 0.45 - cheer;
    rig.leftElbow.rotation.z = 1.1;
    rig.rightElbow.rotation.z = 1.1;
    return;
  }

  if (state.specialPose === 'sideline_warmup') {
    const jog = Math.sin(elapsed * 9.5 + state.profile.number);
    rig.hipsPivot.position.y = 0.94 * scaleH + Math.abs(jog) * 0.05;
    rig.torsoPivot.rotation.z = -0.14;
    rig.leftHip.rotation.z = jog * 0.68;
    rig.rightHip.rotation.z = -jog * 0.68;
    rig.leftKnee.rotation.z = -Math.max(0, jog) * 1.1;
    rig.rightKnee.rotation.z = -Math.max(0, -jog) * 1.1;
    rig.leftShoulder.rotation.z = -jog * 0.55;
    rig.rightShoulder.rotation.z = jog * 0.55;
    rig.leftElbow.rotation.z = 1.25;
    rig.rightElbow.rotation.z = 1.25;
    return;
  }

  if (state.specialPose === 'ask_sub') {
    rig.hipsPivot.position.y = 0.92 * scaleH;
    rig.torsoPivot.rotation.z = -0.1;
    rig.rightShoulder.rotation.z = 2.65 + Math.sin(elapsed * 10) * 0.25;
    rig.rightElbow.rotation.z = 0.15;
    rig.leftShoulder.rotation.z = 0.35;
    rig.leftElbow.rotation.z = 0.9;
    rig.leftHip.rotation.z = 0.1;
    rig.rightHip.rotation.z = -0.1;
    rig.leftKnee.rotation.z = -0.12;
    rig.rightKnee.rotation.z = -0.12;
    return;
  }

  // 5 Unlockable Goal Celebrations
  if (state.specialPose === 'celeb_camera') {
    const run = Math.sin(elapsed * 11);
    rig.hipsPivot.position.y = 0.95 * scaleH + Math.abs(run) * 0.06;
    rig.torsoPivot.rotation.z = -0.15;
    rig.leftShoulder.rotation.z = 2.05;
    rig.rightShoulder.rotation.z = 2.05;
    rig.leftElbow.rotation.z = 0.25;
    rig.rightElbow.rotation.z = 0.25;
    rig.leftHip.rotation.z = run * 0.55;
    rig.rightHip.rotation.z = -run * 0.55;
    rig.leftKnee.rotation.z = -Math.max(0, -run) * 0.8;
    rig.rightKnee.rotation.z = -Math.max(0, run) * 0.8;
    return;
  }

  if (state.specialPose === 'celeb_siuuu') {
    // 5-Step Cristiano Ronaldo SIUUU Celebration! (driven by specialPoseTimer counting down from 5.0)
    const t = Math.max(0, 5.0 - state.specialPoseTimer);
    if (t < 1.5) {
      // Step 1: Sprint toward corner with arms wide
      const run = Math.sin(elapsed * 13);
      rig.hipsPivot.position.y = 0.96 * scaleH + Math.abs(run) * 0.06;
      rig.hipsPivot.rotation.y = 0;
      rig.torsoPivot.rotation.z = -0.18;
      rig.leftShoulder.rotation.z = 2.1;
      rig.rightShoulder.rotation.z = 2.1;
      rig.leftElbow.rotation.z = 0.2;
      rig.rightElbow.rotation.z = 0.2;
      rig.leftHip.rotation.z = run * 0.65;
      rig.rightHip.rotation.z = -run * 0.65;
      rig.leftKnee.rotation.z = -Math.max(0, -run) * 0.85;
      rig.rightKnee.rotation.z = -Math.max(0, run) * 0.85;
    } else if (t < 2.25) {
      // Step 2: High athletic jump (1 meter up!) spinning 180°
      const jp = (t - 1.5) / 0.75;
      const air = Math.sin(jp * Math.PI);
      rig.hipsPivot.position.y = (0.96 + air * 1.05) * scaleH;
      rig.hipsPivot.rotation.y = jp * Math.PI;
      rig.torsoPivot.rotation.z = -0.12;
      rig.leftShoulder.rotation.z = 2.45;
      rig.rightShoulder.rotation.z = 2.45;
      rig.leftHip.rotation.z = -0.35;
      rig.rightHip.rotation.z = -0.35;
      rig.leftKnee.rotation.z = -0.75;
      rig.rightKnee.rotation.z = -0.75;
    } else if (t < 3.6) {
      // Step 3 & 4: Wide power landing + SIUUUU arms slam down/out
      const lp = Math.min(1, (t - 2.25) / 0.35);
      rig.hipsPivot.position.y = 0.86 * scaleH;
      rig.hipsPivot.rotation.y = Math.PI;
      rig.torsoPivot.rotation.z = 0.16;
      rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(2.2, -0.95, lp);
      rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(2.2, -0.95, lp);
      rig.leftShoulder.rotation.x = -0.68;
      rig.rightShoulder.rotation.x = 0.68;
      rig.leftHip.rotation.x = -0.46;
      rig.rightHip.rotation.x = 0.46;
      rig.leftKnee.rotation.z = -0.36;
      rig.rightKnee.rotation.z = -0.36;
    } else {
      // Step 5: Stand turned 180° proud showing back NAME + NUMBER to camera!
      rig.hipsPivot.position.y = 0.96 * scaleH;
      rig.hipsPivot.rotation.y = Math.PI;
      rig.torsoPivot.rotation.z = 0.08;
      rig.leftShoulder.rotation.z = 0.25;
      rig.rightShoulder.rotation.z = 0.25;
      rig.leftElbow.rotation.z = 0.85;
      rig.rightElbow.rotation.z = 0.85;
      rig.leftHip.rotation.x = -0.1;
      rig.rightHip.rotation.x = 0.1;
      rig.leftKnee.rotation.z = -0.05;
      rig.rightKnee.rotation.z = -0.05;
    }
    return;
  }

  if (state.specialPose === 'celeb_knee_slide') {
    rig.hipsPivot.position.y = 0.44 * scaleH;
    rig.hipsPivot.rotation.z = 0.18;
    rig.torsoPivot.rotation.z = 0.26;
    rig.leftHip.rotation.z = 0.72;
    rig.rightHip.rotation.z = 0.72;
    rig.leftKnee.rotation.z = -1.68;
    rig.rightKnee.rotation.z = -1.68;
    rig.leftShoulder.rotation.z = 2.35;
    rig.rightShoulder.rotation.z = 2.35;
    rig.leftElbow.rotation.z = 0.25;
    rig.rightElbow.rotation.z = 0.25;
    return;
  }

  if (state.specialPose === 'celeb_heart') {
    const pulse = Math.sin(elapsed * 8) * 0.04;
    rig.hipsPivot.position.y = 0.95 * scaleH + Math.abs(pulse) * 0.4;
    rig.torsoPivot.rotation.z = -0.05;
    rig.leftShoulder.rotation.z = 1.65;
    rig.rightShoulder.rotation.z = 1.65;
    rig.leftShoulder.rotation.x = -0.35;
    rig.rightShoulder.rotation.x = 0.35;
    rig.leftElbow.rotation.z = 1.4 + pulse;
    rig.rightElbow.rotation.z = 1.4 + pulse;
    rig.leftHip.rotation.z = 0.08;
    rig.rightHip.rotation.z = -0.08;
    return;
  }

  if (state.specialPose === 'celeb_sujood') {
    rig.hipsPivot.position.y = 0.27 * scaleH;
    rig.hipsPivot.rotation.z = -0.35;
    rig.torsoPivot.rotation.z = -1.18;
    rig.neckPivot.rotation.z = -0.35;
    rig.leftHip.rotation.z = 1.25;
    rig.rightHip.rotation.z = 1.25;
    rig.leftKnee.rotation.z = -2.15;
    rig.rightKnee.rotation.z = -2.15;
    rig.leftShoulder.rotation.z = 2.1;
    rig.rightShoulder.rotation.z = 2.1;
    rig.leftElbow.rotation.z = 0.3;
    rig.rightElbow.rotation.z = 0.3;
    return;
  }

  if (state.specialPose === 'celeb_shirt_off') {
    const wave = Math.sin(elapsed * 9);
    rig.hipsPivot.position.y = 0.96 * scaleH + Math.abs(wave) * 0.05;
    rig.torsoPivot.rotation.z = 0.16;
    rig.leftShoulder.rotation.z = 2.75;
    rig.rightShoulder.rotation.z = 2.75 + wave * 0.25;
    rig.leftElbow.rotation.z = 0.65;
    rig.rightElbow.rotation.z = 0.35;
    rig.leftHip.rotation.z = wave * 0.2;
    rig.rightHip.rotation.z = -wave * 0.2;
    return;
  }

  if (state.specialPose === 'celeb_dance') {
    const beat = Math.sin(elapsed * 10);
    const beat2 = Math.cos(elapsed * 5);
    rig.hipsPivot.position.y = 0.9 * scaleH + Math.abs(beat) * 0.06;
    rig.hipsPivot.rotation.x = beat2 * 0.14;
    rig.torsoPivot.rotation.z = -beat2 * 0.12;
    rig.leftShoulder.rotation.z = 1.35 + beat * 0.7;
    rig.rightShoulder.rotation.z = 1.35 - beat * 0.7;
    rig.leftElbow.rotation.z = 1.1;
    rig.rightElbow.rotation.z = 1.1;
    rig.leftHip.rotation.z = beat * 0.28;
    rig.rightHip.rotation.z = -beat * 0.28;
    rig.leftKnee.rotation.z = -0.35;
    rig.rightKnee.rotation.z = -0.35;
    return;
  }

  if (state.specialPose === 'gk_catch_fall') {
    rig.hipsPivot.position.y = 0.28 * scaleH;
    rig.hipsPivot.rotation.z = -1.25;
    rig.torsoPivot.rotation.z = -0.2;
    rig.leftShoulder.rotation.z = 1.6;
    rig.rightShoulder.rotation.z = 1.6;
    rig.leftElbow.rotation.z = 0.85;
    rig.rightElbow.rotation.z = 0.85;
    rig.leftHip.rotation.z = 0.25;
    rig.rightHip.rotation.z = -0.15;
    return;
  }

  if (state.specialPose === 'gk_catch_high') {
    rig.hipsPivot.position.y = 0.96 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = 0.08;
    rig.leftShoulder.rotation.z = 2.88;
    rig.rightShoulder.rotation.z = 2.88;
    rig.leftElbow.rotation.z = 0.12;
    rig.rightElbow.rotation.z = 0.12;
    rig.leftHip.rotation.z = 0.14;
    rig.rightHip.rotation.z = -0.14;
    rig.leftKnee.rotation.z = -0.22;
    rig.rightKnee.rotation.z = -0.22;
    return;
  }

  if (state.specialPose === 'gk_throw') {
    const p = THREE.MathUtils.clamp(1 - state.specialPoseTimer / 0.55, 0, 1);
    const whip = -1.1 + p * 3.1;
    rig.hipsPivot.position.y = 0.9 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = -0.15 - p * 0.22;
    rig.rightShoulder.rotation.z = whip;
    rig.rightElbow.rotation.z = 0.25;
    rig.leftShoulder.rotation.z = 0.75;
    rig.leftElbow.rotation.z = 0.6;
    rig.leftHip.rotation.z = 0.35;
    rig.rightHip.rotation.z = -0.35;
    rig.leftKnee.rotation.z = -0.28;
    rig.rightKnee.rotation.z = -0.15;
    return;
  }

  if (state.specialPose === 'gk_getup') {
    const p = THREE.MathUtils.clamp(1 - state.specialPoseTimer / 0.52, 0, 1);
    rig.hipsPivot.position.y = THREE.MathUtils.lerp(0.32, 0.9, p) * scaleH;
    rig.hipsPivot.rotation.z = THREE.MathUtils.lerp(-0.9, 0, p);
    rig.torsoPivot.rotation.z = THREE.MathUtils.lerp(-0.35, -0.1, p);
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(1.1, 0.45, p);
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(1.1, 0.45, p);
    rig.leftElbow.rotation.z = THREE.MathUtils.lerp(0.3, 0.65, p);
    rig.rightElbow.rotation.z = THREE.MathUtils.lerp(0.3, 0.65, p);
    rig.leftHip.rotation.z = THREE.MathUtils.lerp(0.65, 0.15, p);
    rig.rightHip.rotation.z = THREE.MathUtils.lerp(0.45, -0.1, p);
    rig.leftKnee.rotation.z = THREE.MathUtils.lerp(-1.1, -0.35, p);
    rig.rightKnee.rotation.z = THREE.MathUtils.lerp(-0.85, -0.35, p);
    return;
  }

  if (state.specialPose === 'gk_dive_left' || state.specialPose === 'gk_dive_right' || state.specialPose === 'gk_dive_low') {
    const dir = state.specialPose === 'gk_dive_left' ? -1 : 1;
    rig.hipsPivot.position.y = state.specialPose === 'gk_dive_low' ? 0.24 * scaleH : 0.66 * scaleH;
    rig.hipsPivot.rotation.x = dir * 1.42;
    rig.hipsPivot.rotation.z = 0.14;
    rig.torsoPivot.rotation.z = -0.14;
    rig.leftShoulder.rotation.z = 2.92;
    rig.rightShoulder.rotation.z = 2.92;
    rig.leftElbow.rotation.z = 0.08;
    rig.rightElbow.rotation.z = 0.08;
    rig.leftHip.rotation.z = -0.18;
    rig.rightHip.rotation.z = 0.18;
    rig.leftKnee.rotation.z = -0.15;
    rig.rightKnee.rotation.z = -0.25;
    return;
  }

  if (state.specialPose === 'gk_punch') {
    rig.hipsPivot.position.y = 0.96 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = -0.12;
    rig.rightShoulder.rotation.z = 2.9;
    rig.leftShoulder.rotation.z = 1.8;
    rig.rightElbow.rotation.z = 0.05;
    rig.leftHip.rotation.z = 0.25;
    rig.rightHip.rotation.z = -0.25;
    return;
  }

  if (state.specialPose === 'gk_big') {
    rig.hipsPivot.position.y = 0.85 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = -0.15;
    rig.leftShoulder.rotation.z = 1.45;
    rig.rightShoulder.rotation.z = 1.45;
    rig.leftShoulder.rotation.x = -0.85;
    rig.rightShoulder.rotation.x = 0.85;
    rig.leftHip.rotation.x = -0.35;
    rig.rightHip.rotation.x = 0.35;
    rig.leftKnee.rotation.z = -0.28;
    rig.rightKnee.rotation.z = -0.28;
    return;
  }

  if (state.specialPose === 'gk_angry') {
    rig.hipsPivot.position.y = 0.5 * scaleH;
    rig.hipsPivot.rotation.z = 0.15;
    rig.torsoPivot.rotation.z = -0.25;
    rig.leftShoulder.rotation.z = 2.2;
    rig.rightShoulder.rotation.z = 2.2;
    rig.leftElbow.rotation.z = 1.6;
    rig.rightElbow.rotation.z = 1.6;
    rig.leftHip.rotation.z = 0.65;
    rig.rightHip.rotation.z = 0.65;
    rig.leftKnee.rotation.z = -1.5;
    rig.rightKnee.rotation.z = -1.5;
    return;
  }

  if (state.specialPose === 'wall_cover') {
    rig.hipsPivot.position.y = 0.92 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = -0.08;
    rig.leftShoulder.rotation.z = 0.72;
    rig.rightShoulder.rotation.z = 0.72;
    rig.leftElbow.rotation.z = 1.3;
    rig.rightElbow.rotation.z = 1.3;
    rig.leftHip.rotation.z = 0.05;
    rig.rightHip.rotation.z = -0.05;
    return;
  }

  if (state.specialPose === 'hand_shake') {
    rig.hipsPivot.position.y = 0.92 * scaleH;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = -0.06;
    rig.rightShoulder.rotation.z = 1.25;
    rig.rightElbow.rotation.z = 0.35;
    rig.leftShoulder.rotation.z = 0.08;
    return;
  }

  if (state.specialPose === 'knee_slide') {
    rig.hipsPivot.position.y = 0.44 * scaleH;
    rig.hipsPivot.rotation.z = 0.18;
    rig.torsoPivot.rotation.z = 0.26;
    rig.leftHip.rotation.z = 0.7;
    rig.rightHip.rotation.z = 0.7;
    rig.leftKnee.rotation.z = -1.65;
    rig.rightKnee.rotation.z = -1.65;
    rig.leftShoulder.rotation.z = 2.35;
    rig.rightShoulder.rotation.z = 2.35;
    rig.leftElbow.rotation.z = 0.25;
    rig.rightElbow.rotation.z = 0.25;
    return;
  }

  if (state.specialPose === 'arms_wide' || state.specialPose === 'finger_sky') {
    rig.hipsPivot.position.y = 0.92 * scaleH + Math.abs(Math.sin(elapsed * 8)) * 0.08;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = -0.05;
    rig.leftShoulder.rotation.z = state.specialPose === 'finger_sky' ? 0.6 : 2.2;
    rig.rightShoulder.rotation.z = 2.75;
    rig.leftElbow.rotation.z = 0.2;
    rig.rightElbow.rotation.z = 0.1;
    rig.leftHip.rotation.z = Math.sin(elapsed * 9) * 0.25;
    rig.rightHip.rotation.z = -Math.sin(elapsed * 9) * 0.25;
    rig.leftKnee.rotation.z = -0.15;
    rig.rightKnee.rotation.z = -0.15;
    return;
  }

  if (state.specialPose === 'sad_head_down' || state.specialPose === 'sad_head_shake') {
    const breath = Math.sin(elapsed * 2.2 + state.profile.number) * 0.015;
    rig.hipsPivot.position.y = 0.94 * scaleH + breath;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, -0.22, 8, dt);
    rig.headPivot.rotation.z = THREE.MathUtils.damp(rig.headPivot.rotation.z, -0.45, 8, dt);
    rig.headPivot.rotation.y =
      state.specialPose === 'sad_head_shake' ? Math.sin(elapsed * 5.2 + state.profile.number) * 0.42 : 0;
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 0.14, 7, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 0.14, 7, dt);
    rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, 0.2, 7, dt);
    rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, 0.2, 7, dt);
    rig.leftHip.rotation.z = 0.04;
    rig.rightHip.rotation.z = -0.04;
    rig.leftKnee.rotation.z = -0.05;
    rig.rightKnee.rotation.z = -0.05;
    return;
  }

  if (state.specialPose === 'sad_waist') {
    rig.hipsPivot.position.y = 0.94 * scaleH + Math.sin(elapsed * 2.0) * 0.012;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, -0.18, 8, dt);
    rig.headPivot.rotation.z = THREE.MathUtils.damp(rig.headPivot.rotation.z, -0.34, 8, dt);
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 0.56, 8, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 0.56, 8, dt);
    rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, 1.48, 8, dt);
    rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, 1.48, 8, dt);
    rig.leftHip.rotation.z = 0.08;
    rig.rightHip.rotation.z = -0.08;
    rig.leftKnee.rotation.z = -0.08;
    rig.rightKnee.rotation.z = -0.08;
    return;
  }

  if (state.specialPose === 'sad_sit') {
    rig.hipsPivot.position.y = 0.2 * scaleH;
    rig.hipsPivot.rotation.z = 0.14;
    rig.torsoPivot.rotation.z = -0.36;
    rig.headPivot.rotation.z = -0.42;
    rig.leftHip.rotation.z = 1.15;
    rig.rightHip.rotation.z = 1.05;
    rig.leftKnee.rotation.z = -1.25;
    rig.rightKnee.rotation.z = -1.15;
    rig.leftShoulder.rotation.z = 0.95;
    rig.rightShoulder.rotation.z = 0.95;
    rig.leftElbow.rotation.z = 0.85;
    rig.rightElbow.rotation.z = 0.85;
    return;
  }

  if (state.specialPose === 'win_celebrate') {
    const hop = Math.abs(Math.sin(elapsed * 8.2 + state.profile.number * 0.7)) * 0.26;
    rig.hipsPivot.position.y = 0.96 * scaleH + hop;
    rig.hipsPivot.rotation.z = 0;
    rig.torsoPivot.rotation.z = 0.06;
    rig.headPivot.rotation.z = 0.18;
    rig.leftShoulder.rotation.z = 2.65 + Math.sin(elapsed * 10) * 0.14;
    rig.rightShoulder.rotation.z = 2.65 - Math.sin(elapsed * 10) * 0.14;
    rig.leftElbow.rotation.z = 0.18;
    rig.rightElbow.rotation.z = 0.18;
    rig.leftHip.rotation.z = Math.sin(elapsed * 8.2 + state.profile.number) * 0.28;
    rig.rightHip.rotation.z = -Math.sin(elapsed * 8.2 + state.profile.number) * 0.28;
    rig.leftKnee.rotation.z = -0.22;
    rig.rightKnee.rotation.z = -0.22;
    return;
  }

  if (state.tackleTimer > 0) {
    rig.hipsPivot.position.y = 0.28 * scaleH;
    rig.hipsPivot.rotation.z = 1.05;
    rig.torsoPivot.rotation.z = 0.25;
    rig.leftHip.rotation.z = 0.6;
    rig.leftKnee.rotation.z = -0.2;
    rig.rightHip.rotation.z = -0.5;
    rig.rightKnee.rotation.z = -1.1;
    rig.leftShoulder.rotation.z = -0.7;
    rig.rightShoulder.rotation.z = 0.5;
    return;
  }

  rig.hipsPivot.rotation.z = THREE.MathUtils.damp(rig.hipsPivot.rotation.z, 0, 12, dt);
  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, -0.14, 10, dt);
  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, 0.14, 10, dt);
  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, 0, 10, dt);
  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, 0, 10, dt);

  const baseHipY = 0.96 * scaleH;
  if (speed > 0.25) {
    const limpFactor = state.specialPose === 'limp' ? 0.45 : 1.0;
    const isSprinting = speedRatio > 0.62;
    // Scissors legs: longer stride when sprinting, compact short stride when jogging
    const legSwingAmp = (isSprinting ? 0.48 + speedRatio * 0.56 : 0.28 + speedRatio * 0.32) * limpFactor;
    const armSwingAmp = isSprinting ? 0.44 + speedRatio * 0.54 : 0.24 + speedRatio * 0.32;
    const s = Math.sin(state.stridePhase);
    const c = Math.cos(state.stridePhase);

    // Subtle vertical bounce on push-off (natural flight phase vs forefoot landing drop)
    const strideBounce = Math.abs(c) * (isSprinting ? 0.048 : 0.02);
    const strideDrop = Math.abs(s) * (state.specialPose === 'limp' ? 0.085 : 0.04 * (0.4 + speedRatio * 0.6));
    rig.hipsPivot.position.y = baseHipY - strideDrop + strideBounce;

    // Sprint leans ~15 deg forward (-0.26 rad); head lifted looking forward; subtle torso twist & shirt sway
    const targetLean = isSprinting ? -0.26 : -0.07 - speedRatio * 0.07;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, targetLean, 9, dt);
    rig.torsoPivot.rotation.y = THREE.MathUtils.damp(
      rig.torsoPivot.rotation.y,
      -s * (isSprinting ? 0.16 : 0.08),
      10,
      dt
    );
    rig.headPivot.rotation.z = THREE.MathUtils.damp(rig.headPivot.rotation.z, -targetLean * 0.85, 10, dt);
    rig.hairGroup.position.y = Math.abs(c) * 0.014 * speedRatio + Math.abs(state.jumpVy) * 0.004;

    // Opposite scissors legs with peak ~90° knee bend (-1.57 rad) sprinting & forefoot clearance
    rig.leftHip.rotation.z = s * legSwingAmp;
    rig.rightHip.rotation.z = -s * legSwingAmp;
    const kneeFlexMax = isSprinting ? 1.57 : 0.92;
    rig.leftKnee.rotation.z = Math.min(0, -Math.max(0.08, -c) * kneeFlexMax * (0.5 + speedRatio * 0.5));
    rig.rightKnee.rotation.z = Math.min(0, -Math.max(0.08, c) * kneeFlexMax * (0.5 + speedRatio * 0.5));

    // Opposite arms with elbows bent ~90 degrees (1.57 rad sprint, 1.24 rad jog)
    rig.leftShoulder.rotation.z = -s * armSwingAmp;
    rig.rightShoulder.rotation.z =
      state.specialPose === 'hand_up' || state.specialPose === 'call_ball' ? 2.65 : s * armSwingAmp;
    rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, isSprinting ? 1.57 : 1.24, 11, dt);
    rig.rightElbow.rotation.z = THREE.MathUtils.damp(
      rig.rightElbow.rotation.z,
      state.specialPose === 'hand_up' || state.specialPose === 'call_ball' ? 0.1 : isSprinting ? 1.57 : 1.24,
      11,
      dt
    );
  } else if (state.profile.role === 'GK') {
    // Goalkeeper lively ready idle: hops on toes, claps gloves, scans left/right!
    const hop = Math.abs(Math.sin(elapsed * 5.2 + state.profile.number)) * 0.06;
    const clap = Math.sin(elapsed * 7.5 + state.profile.number) * 0.18;
    const scan = Math.sin(elapsed * 1.1) * 0.3;
    rig.hipsPivot.position.y = 0.85 * scaleH + hop;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, -0.2, 10, dt);
    rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, scan, 6, dt);
    rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, 0.25, 10, dt);
    rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, 0.25, 10, dt);
    rig.leftKnee.rotation.z = THREE.MathUtils.damp(rig.leftKnee.rotation.z, -0.5, 10, dt);
    rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, -0.5, 10, dt);
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 1.2 + clap, 10, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 1.2 + clap, 10, dt);
    rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, 0.95, 10, dt);
    rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, 0.95, 10, dt);
  } else {
    // Position-specific FIFA lively idle (ALL 22 players never stand frozen > 3s!)
    const role = state.profile.role;
    const phase = (elapsed + state.profile.number * 0.9) % 6.0;
    const breath = Math.sin(elapsed * 2.5 + state.profile.number);
    const headScan = Math.sin(elapsed * 1.15 + state.profile.number) * 0.28;
    const raiseRight = state.specialPose === 'hand_up' || state.specialPose === 'call_ball';

    rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, headScan, 5, dt);
    rig.headPivot.rotation.z = THREE.MathUtils.damp(rig.headPivot.rotation.z, 0, 8, dt);
    rig.hairGroup.position.y = THREE.MathUtils.damp(rig.hairGroup.position.y, 0, 10, dt);

    if (raiseRight) {
      rig.hipsPivot.position.y = baseHipY + breath * 0.01;
      rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 2.65, 10, dt);
      rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, 0.1, 10, dt);
      rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 0.28, 8, dt);
    } else if (role === 'ST') {
      // Striker: bounce/jump in place, stretch arms, tap chest ready to score!
      const hop = phase > 4.2 ? Math.abs(Math.sin(elapsed * 10)) * 0.14 : Math.abs(breath) * 0.02;
      rig.hipsPivot.position.y = baseHipY + hop;
      rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, phase < 2.2 ? 2.45 : 0.48, 8, dt);
      rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, phase < 2.2 ? 2.45 : 0.48, 8, dt);
      rig.leftElbow.rotation.z = THREE.MathUtils.lerp(rig.leftElbow.rotation.z, phase < 2.2 ? 0.2 : 1.05, 0.18);
      rig.rightElbow.rotation.z = THREE.MathUtils.lerp(rig.rightElbow.rotation.z, phase < 2.2 ? 0.2 : 1.05, 0.18);
      rig.leftHip.rotation.z = 0.12;
      rig.rightHip.rotation.z = -0.12;
    } else if (role === 'LW' || role === 'RW') {
      // Wingers: bend leg back stretch warmup + shoulder roll
      const stretch = phase > 2.5 && phase < 5.0;
      rig.hipsPivot.position.y = baseHipY + breath * 0.01;
      rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, stretch ? -0.35 : -0.06, 8, dt);
      rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, stretch ? -1.45 : -0.08, 8, dt);
      rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, stretch ? 0.65 : 0.35, 8, dt);
      rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, stretch ? -0.25 : 0.35, 8, dt);
      rig.leftElbow.rotation.z = 0.4;
      rig.rightElbow.rotation.z = 0.4;
    } else if (role === 'CDM' || role === 'LCM' || role === 'RCM' || role === 'LM' || role === 'RM') {
      // Midfielders: clap hands twice & point to organize teammates!
      const clapping = phase < 2.4;
      const clapWave = Math.abs(Math.sin(elapsed * 9));
      rig.hipsPivot.position.y = baseHipY + (clapping ? clapWave * 0.025 : breath * 0.008);
      rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, clapping ? 1.15 - clapWave * 0.3 : 0.36, 9, dt);
      rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, clapping ? 1.15 - clapWave * 0.3 : 1.75, 9, dt);
      rig.leftElbow.rotation.z = clapping ? 0.85 : 0.9;
      rig.rightElbow.rotation.z = clapping ? 0.85 : 0.15;
    } else {
      // Defenders: hands on waist, calm weight shift side to side scanning field
      const shift = Math.sin(elapsed * 1.3 + state.profile.number * 0.5);
      rig.hipsPivot.position.y = baseHipY + breath * 0.01;
      rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, breath * 0.03, 8, dt);
      rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, 0.1 + shift * 0.08, 8, dt);
      rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, -0.1 - shift * 0.08, 8, dt);
      rig.leftKnee.rotation.z = THREE.MathUtils.damp(rig.leftKnee.rotation.z, -0.06, 8, dt);
      rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, -0.06, 8, dt);
      rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 0.42, 7, dt);
      rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 0.42, 7, dt);
      rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, 1.18, 7, dt);
      rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, 1.18, 7, dt);
    }
  }

  if (state.kickTimer > 0) {
    const p = 1 - Math.max(0, Math.min(1, state.kickTimer / 0.34)); // 0 -> 1 over kick
    if (state.kickType === 'header') {
      rig.neckPivot.rotation.z = -0.55 * Math.sin(p * Math.PI);
      rig.torsoPivot.rotation.z = -0.3 * Math.sin(p * Math.PI);
    } else if (state.kickType === 'shoot') {
      // FIFA shooting animation: 0-0.25 wind-up, 0.25-0.60 strike, 0.60-1.0 return to ground
      // Follow-through strictly capped around knee/waist height (<= 1.0 rad, NO 180 deg karate kick!)
      rig.leftHip.rotation.z = 0.08; // plant foot grounded firmly next to ball
      rig.leftKnee.rotation.z = -0.12;
      rig.leftShoulder.rotation.z = 0.72; // opposite arm forward for balance
      rig.leftElbow.rotation.z = 0.95;
      rig.rightShoulder.rotation.z = -0.35;
      if (p < 0.25) {
        const w = p / 0.25;
        rig.torsoPivot.rotation.z = -0.17 * w; // ~10 deg forward lean
        rig.rightHip.rotation.z = -0.52 * w; // modest ~40cm backswing
        rig.rightKnee.rotation.z = -0.82 * w;
      } else if (p < 0.60) {
        const s = (p - 0.25) / 0.35;
        const clampedPower = Math.min(1, Math.max(0.5, state.kickPower));
        rig.torsoPivot.rotation.z = -0.17 + s * 0.24; // slight upright torque
        rig.rightHip.rotation.z = -0.52 + s * (1.28 * clampedPower + 0.16); // peaks ~0.92 rad (<= waist)
        rig.rightKnee.rotation.z = -0.82 + s * 0.66;
      } else {
        const r = (p - 0.60) / 0.40;
        rig.torsoPivot.rotation.z = (1 - r) * 0.07;
        rig.rightHip.rotation.z = (1 - r) * 0.88;
        rig.rightKnee.rotation.z = -0.16 * (1 - r);
      }
    } else if (state.kickType === 'tackle') {
      rig.rightHip.rotation.z = 0.85 * Math.sin(p * Math.PI);
      rig.rightKnee.rotation.z = -0.1;
    } else {
      rig.rightHip.rotation.z = 0.58 * Math.sin(p * Math.PI);
      rig.rightHip.rotation.x = 0.25 * Math.sin(p * Math.PI);
      rig.rightKnee.rotation.z = -0.28;
    }
  } else {
    rig.neckPivot.rotation.z = THREE.MathUtils.damp(rig.neckPivot.rotation.z, 0, 12, dt);
  }

  if (state.trapTimer > 0) {
    rig.torsoPivot.rotation.z = 0.28 * (state.trapTimer / 0.25);
  }
}

export function animateOfficialRig(
  rig: HumanoidRig,
  x: number,
  z: number,
  facingAngle: number,
  speed: number,
  stridePhase: number,
  action: RefereeActionType,
  cardKind: 'yellow' | 'red' | null,
  flagSignal: 'down' | 'offside' | 'side' | 'corner',
  showBoard: boolean,
  dt: number
) {
  rig.root.position.set(x, 0, z);
  rig.root.rotation.y = -facingAngle;

  const speedRatio = THREE.MathUtils.clamp(speed / 7.5, 0, 1);
  if (speed > 0.2) {
    const s = Math.sin(stridePhase);
    rig.leftHip.rotation.z = s * (0.25 + speedRatio * 0.5);
    rig.rightHip.rotation.z = -s * (0.25 + speedRatio * 0.5);
    rig.leftKnee.rotation.z = -Math.abs(s) * 0.45;
    rig.rightKnee.rotation.z = -Math.abs(s) * 0.45;
    rig.leftShoulder.rotation.z = -s * 0.4;
    rig.rightShoulder.rotation.z = s * 0.4;
    rig.torsoPivot.rotation.z = -0.1 * speedRatio;
  } else {
    rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, 0, 10, dt);
    rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, 0, 10, dt);
    rig.leftKnee.rotation.z = THREE.MathUtils.damp(rig.leftKnee.rotation.z, 0, 10, dt);
    rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, 0, 10, dt);
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 0.05, 10, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, -0.05, 10, dt);
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, 0, 10, dt);
  }

  if (rig.cardMesh) {
    const raiseCard = (action === 'yellow' || action === 'red') && cardKind !== null;
    rig.cardMesh.visible = raiseCard;
    if (raiseCard) {
      (rig.cardMesh.material as THREE.MeshStandardMaterial).color.setHex(
        cardKind === 'red' ? 0xef4444 : 0xfacc15
      );
      rig.rightShoulder.rotation.z = 2.65;
      rig.rightElbow.rotation.z = 0.05;
    } else if (action === 'advantage') {
      rig.leftShoulder.rotation.z = 1.45;
      rig.rightShoulder.rotation.z = 1.45;
    } else if (action === 'foul' || action === 'penalty' || action === 'goal' || action === 'kickoff') {
      rig.rightShoulder.rotation.z = 1.55;
      rig.rightElbow.rotation.z = 0.05;
    } else if (action === 'halftime') {
      rig.rightShoulder.rotation.z = 2.4;
      rig.leftShoulder.rotation.z = 2.4;
    }
  }

  if (rig.flagGroup) {
    if (flagSignal === 'offside') {
      rig.rightShoulder.rotation.z = 2.85;
      rig.rightElbow.rotation.z = 0.0;
    } else if (flagSignal === 'side') {
      rig.rightShoulder.rotation.z = 1.55;
      rig.rightElbow.rotation.z = 0.0;
    } else if (flagSignal === 'corner') {
      rig.rightShoulder.rotation.z = 1.1;
      rig.rightElbow.rotation.z = 0.1;
    }
  }

  if (rig.boardMesh) {
    const targetY = showBoard ? 0.56 : 0.22;
    rig.boardMesh.position.y = THREE.MathUtils.damp(rig.boardMesh.position.y, targetY, 8, dt);
  }
}
