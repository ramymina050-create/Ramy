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
    const p = Math.max(0, Math.min(1, 2.2 - state.specialPoseTimer));
    if (p < 0.65) {
      // Airborne 180-degree spin
      const air = Math.sin((p / 0.65) * Math.PI);
      rig.hipsPivot.position.y = (0.96 + air * 0.92) * scaleH;
      rig.hipsPivot.rotation.y = (p / 0.65) * Math.PI;
      rig.torsoPivot.rotation.z = -0.15;
      rig.leftShoulder.rotation.z = 2.4;
      rig.rightShoulder.rotation.z = 2.4;
      rig.leftHip.rotation.z = -0.2;
      rig.rightHip.rotation.z = -0.2;
    } else {
      // Power landing stance!
      rig.hipsPivot.position.y = 0.88 * scaleH;
      rig.hipsPivot.rotation.y = Math.PI;
      rig.torsoPivot.rotation.z = 0.14;
      rig.leftShoulder.rotation.z = -0.85;
      rig.rightShoulder.rotation.z = -0.85;
      rig.leftShoulder.rotation.x = -0.65;
      rig.rightShoulder.rotation.x = 0.65;
      rig.leftHip.rotation.x = -0.4;
      rig.rightHip.rotation.x = 0.4;
      rig.leftKnee.rotation.z = -0.35;
      rig.rightKnee.rotation.z = -0.35;
    }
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
    const legSwingAmp = (0.28 + speedRatio * 0.72) * limpFactor;
    const armSwingAmp = 0.26 + speedRatio * 0.68;
    const s = Math.sin(state.stridePhase);
    const c = Math.cos(state.stridePhase);

    const strideDrop = Math.abs(s) * (state.specialPose === 'limp' ? 0.085 : 0.055 * (0.4 + speedRatio * 0.6));
    rig.hipsPivot.position.y = baseHipY - strideDrop;

    const forwardLean = -0.11 - speedRatio * 0.30;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, forwardLean, 10, dt);
    rig.hairGroup.position.y = Math.abs(c) * 0.014 * speedRatio + Math.abs(state.jumpVy) * 0.005;

    rig.leftHip.rotation.z = s * legSwingAmp;
    rig.rightHip.rotation.z = -s * legSwingAmp;
    rig.leftKnee.rotation.z = Math.min(0, -Math.max(0, -c) * 0.92 * (0.4 + speedRatio * 0.6));
    rig.rightKnee.rotation.z = Math.min(0, -Math.max(0, c) * 0.92 * (0.4 + speedRatio * 0.6));

    rig.leftShoulder.rotation.z = -s * armSwingAmp;
    rig.rightShoulder.rotation.z =
      state.specialPose === 'hand_up' || state.specialPose === 'call_ball' ? 2.65 : s * armSwingAmp;
    rig.leftElbow.rotation.z = 0.45 + speedRatio * 0.65;
    rig.rightElbow.rotation.z =
      state.specialPose === 'hand_up' || state.specialPose === 'call_ball' ? 0.1 : 0.45 + speedRatio * 0.65;
  } else if (state.profile.role === 'GK' && state.specialPose === 'gk_ready') {
    const bounce = Math.sin(elapsed * 4.5) * 0.015;
    rig.hipsPivot.position.y = 0.84 * scaleH + bounce;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, -0.22, 10, dt);
    rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, 0.25, 10, dt);
    rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, 0.25, 10, dt);
    rig.leftKnee.rotation.z = THREE.MathUtils.damp(rig.leftKnee.rotation.z, -0.52, 10, dt);
    rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, -0.52, 10, dt);
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, 1.25, 10, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, 1.25, 10, dt);
    rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, 0.9, 10, dt);
    rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, 0.9, 10, dt);
  } else {
    // Natural alive idle: slight stance, breathing chest, periodic head look around
    const breath = Math.sin(elapsed * 2.3 + state.profile.number);
    const shift = Math.sin(elapsed * 0.9 + state.profile.number * 0.5);
    const headScan = Math.sin(elapsed * 0.75 + state.profile.number) * 0.24;
    rig.hipsPivot.position.y = baseHipY + breath * 0.008;
    rig.torsoPivot.rotation.z = THREE.MathUtils.damp(rig.torsoPivot.rotation.z, breath * 0.025, 8, dt);
    rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, headScan, 5, dt);
    rig.hairGroup.position.y = THREE.MathUtils.damp(rig.hairGroup.position.y, 0, 10, dt);

    rig.leftHip.rotation.z = THREE.MathUtils.damp(rig.leftHip.rotation.z, 0.06 + shift * 0.04, 8, dt);
    rig.rightHip.rotation.z = THREE.MathUtils.damp(rig.rightHip.rotation.z, -0.06 - shift * 0.04, 8, dt);
    rig.leftKnee.rotation.z = THREE.MathUtils.damp(rig.leftKnee.rotation.z, -0.06, 8, dt);
    rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, -0.06, 8, dt);

    const raiseRight = state.specialPose === 'hand_up' || state.specialPose === 'call_ball';
    const handsOnHips = !raiseRight && (state.idleTimer > 2.8 || state.stamina < 0.35);
    const armOut = handsOnHips ? 0.36 : 0.08;
    const elbowBend = handsOnHips ? 1.15 : 0.22;
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, armOut, 6, dt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, raiseRight ? 2.65 : -armOut * 0.5, 10, dt);
    rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, elbowBend, 6, dt);
    rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, raiseRight ? 0.1 : elbowBend, 10, dt);
  }

  if (state.kickTimer > 0) {
    const p = state.kickTimer / 0.34;
    if (state.kickType === 'header') {
      rig.neckPivot.rotation.z = -0.55 * Math.sin(p * Math.PI);
      rig.torsoPivot.rotation.z = -0.3 * Math.sin(p * Math.PI);
    } else if (state.kickType === 'shoot') {
      const swing = Math.sin((1 - p) * Math.PI * 1.1 - 0.35);
      rig.torsoPivot.rotation.z = 0.24 * state.kickPower;
      rig.rightHip.rotation.z = swing * (0.95 + state.kickPower * 0.65);
      rig.rightKnee.rotation.z = p > 0.55 ? -0.95 : -0.15;
      rig.leftShoulder.rotation.z = 0.85;
    } else if (state.kickType === 'tackle') {
      rig.rightHip.rotation.z = 0.92 * Math.sin(p * Math.PI);
      rig.rightKnee.rotation.z = -0.1;
    } else {
      rig.rightHip.rotation.z = 0.65 * Math.sin(p * Math.PI);
      rig.rightHip.rotation.x = 0.35 * Math.sin(p * Math.PI);
      rig.rightKnee.rotation.z = -0.3;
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
