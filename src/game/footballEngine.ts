import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { matchAudio } from './audio';
import { buildHumanoidRig, drawFourthOfficialBoard, HumanoidRig } from './humanoidMesh';
import { buildFifaPitch, HALF_L, HALF_W, PitchAssets, setupStadiumLighting } from './pitchBuilder';
import { animateOfficialRig, animatePlayerRig } from './playerAnimator';
import { BLUE_ROSTER, RED_ROSTER } from './roster';
import {
  BallState,
  CameraMode,
  ControlInput,
  CrowdMood,
  KitColors,
  MatchFinishSummary,
  MatchLaunchConfig,
  MatchPhase,
  MatchStats,
  MiniMapDot,
  PlayerHudLabel,
  PlayerProfile,
  PlayerRuntimeState,
  PlayerSpecialPose,
  RefereeActionType,
  SubSlideNotification,
  TeamId,
  WeatherType,
} from './types';
import { PROGRESSION_TIERS } from './careerStore';

const PLAYER_SPEED_SCALE = 0.80;
const BALL_SPEED_SCALE = 0.92;

// Pre-allocated math helpers (Zero GC in 60 FPS render loop)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _projVec = new THREE.Vector3();

interface OfficialRuntime {
  id: string;
  roleKind: 'ref_main' | 'ref_linesman' | 'ref_fourth';
  x: number;
  z: number;
  vx: number;
  vz: number;
  facingAngle: number;
  stridePhase: number;
  rig: HumanoidRig;
}

interface EscortKidRuntime {
  pairPlayerId: string;
  team: TeamId;
  x: number;
  z: number;
  facingAngle: number;
  stridePhase: number;
  rig: HumanoidRig;
}

export class FootballEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private pitchAssets: PitchAssets;
  private players: PlayerRuntimeState[] = [];
  private playerRigs = new Map<string, HumanoidRig>();
  private officials: OfficialRuntime[] = [];
  private escortKids: EscortKidRuntime[] = [];
  private escortKidsGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();

  private ball: BallState = {
    x: 0,
    y: 0.135,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spinX: 0,
    spinY: 0,
    spinZ: 0,
    ownerId: null,
    lastTeamTouch: null,
    lastPlayerTouchId: null,
    radius: 0.135,
  };

  private input: ControlInput = { moveX: 0, moveY: 0, sprint: false, teamPress: false };
  private controlledId = 'red_9';
  private cameraMode: CameraMode = 'fifa';
  private activeCameraLabel = 'كاميرا البث الواسعة';

  private launchConfig?: MatchLaunchConfig;
  private redTeamName = 'نادي الناشئين';
  private blueTeamName = 'نادي الزمالك';
  private redKitOverride?: KitColors;
  private blueKitOverride?: KitColors;
  private userGoalsScored = 0;
  private userAssists = 0;
  private yellowCardsUser = 0;
  private redCardsUser = 0;
  private redMidfieldPasses = 0;
  private blueMidfieldPasses = 0;

  private weather: WeatherType = 'sunny';
  private tifoTimer = 0;
  private halftimeDrinkShown = false;
  private coachSubbedUser = false;
  private pendingUserCoachSub = false;
  private coachSubWarned = false;
  private askSubUsed = false;
  private askSubFeedback: string | null = null;
  private askSubFeedbackTimer = 0;
  private isBenchWatch = false;
  private coachStartMinute = 1;
  private coachDecisionMessage: string | null = null;
  private subOnBanner: string | null = null;
  private subOnBannerTimer = 0;
  private userInjuryAlert: string | null = null;
  private userSubbedOnApplied = false;
  private sprintBurstSeconds = 0;
  private activeSubCard: SubSlideNotification | null = null;
  private activeSubCardTimer = 0;
  private activeSubBanner: { outName: string; inName: string } | null = null;
  private activeSubBannerTimer = 0;
  private coachSubSuggestion: { outId: string; outName: string; outNumber: number; outStamina: number } | null = null;
  private coachSubDismissedIds = new Set<string>();
  private sprintExhaustedRestTimer = 0;
  private oppJustPassedTimer = 0;
  private lastBlueCarrierId: string | null = null;
  private cornerAimLabel: string | null = null;
  private redClubOvr = 55;
  private blueClubOvr = 75;
  private activeCoachTacticCard: string | null = null;
  private activeCoachTacticTimer = 0;
  private lastCoachTacticKey = '';
  private dynamicRedTactic: '4-3-3' | '3-4-3' | '5-4-1' = '4-3-3';
  private activeInjuryCard: { playerName: string; playerNumber: number } | null = null;
  private activeInjuryCardTimer = 0;
  private lastAssistCandidateId: string | null = null;
  private matchFinishEmitted = false;
  private cornerForceTimer = 0;
  private fulltimeSeqTimer = 0;
  private fulltimeStage: 'losing' | 'winning' | 'motm' | 'summary' | null = null;
  private motmPlayerId: string | null = null;
  private motmOverlayCache: {
    nameAr: string;
    clubNameAr: string;
    rating: number;
    goals: number;
    assists: number;
    isUser: boolean;
  } | null = null;
  private miniMapScratch: MiniMapDot[] = [];
  private hudLabelsScratch: PlayerHudLabel[] = [];
  private jumbotronGoalTimer = 0;
  private jumbotronGoalOverlay: { scorerName: string; teamName: string; scoreText: string } | null = null;
  private highlightReplayTimer = 0;
  private highlightReplayKind: 'post' | 'save' | 'wide' = 'post';
  private highlightReplayCooldown = 0;
  private highlightReplayReturnPhase: MatchPhase = 'playing';
  private highlightReplaySnapOwnerId: string | null = null;
  private highlightReplaySnapBall = { x: 0, y: 0.135, z: 0, vx: 0, vy: 0, vz: 0 };
  private userSavesCount = 0;
  private userTacklesCount = 0;
  private userDribblesCount = 0;
  private blueGoalsByPlayer = new Map<string, number>();
  private redGoalsByPlayer = new Map<string, number>();
  private goalMinuteSnap = 1;
  private goalScorerNameSnap = '';

  private phase: MatchPhase = 'prematch';
  private isUserPaused = false;
  private isExtraTime = false;
  private entranceTimer = 0;
  private entranceSubPhase: 'tunnel_walk' | 'team_photo' | 'handshake' | 'take_positions' = 'tunnel_walk';
  private redScore = 0;
  private blueScore = 0;
  private matchSeconds = 0;
  private half: 1 | 2 | 3 | 4 = 1;
  private yellowCards = 0;
  private redCards = 0;
  private fouls = 0;
  private offsides = 0;

  // 5-sub system (3 stoppage phases + free halftime + ET bonus)
  private redSubsUsed = 0;
  private redPhasesUsed = 0;
  private blueSubsUsed = 0;
  private bluePhasesUsed = 0;
  private aiSubCheckTimer = 0;
  private activeSubSeq: {
    team: TeamId;
    timer: number;
    pairs: Array<{ outId: string; inId: string }>;
    handshakePlayed: boolean;
  } | null = null;

  private crowdMood: CrowdMood = 'normal';
  private crowdMoodTimer = 0;
  private crowdChant = '';
  private attackRunPulseTimer = 0;

  // Active Pass Target tracking (leading pass + auto-switch on clean trap)
  private activePassTargetId: string | null = null;
  private activePassTimer = 0;

  // Automatic FIFA Offside & Gegenpress & Shot-save trackers
  private offsideCheckTimer = 0;
  private offsideReturnSet = new Set<string>();
  private lastKickOffside: {
    team: TeamId;
    offsidePlayerIds: string[];
    spotX: number;
    spotZ: number;
    expiresAt: number;
  } | null = null;
  private offsideFreeKickPending: { team: TeamId; x: number; z: number } | null = null;
  private gegenpressTimer = 0;
  private gegenpressTeam: TeamId | null = null;
  private shotSaveCooldown = 0;
  private handballCooldown = 0;

  private refAction: RefereeActionType = 'kickoff';
  private refActionTimer = 1.6;
  private refCardKind: 'yellow' | 'red' | null = null;
  private line1Signal: 'down' | 'offside' | 'side' | 'corner' = 'down';
  private line2Signal: 'down' | 'offside' | 'side' | 'corner' = 'down';
  private fourthBoardTimer = 0;

  private pauseResumeTimer = 1.4;
  private netRippleTimer = 0;
  private netRippleSide: -1 | 1 = 1;
  private netImpactY = 1.2;
  private netImpactZ = 0;
  private netImpactForce = 0.6;
  private postShakeTimer = 0;
  private postShakeSide: -1 | 1 = 1;
  private goalScoredThisPlay = false;

  // Set-piece coordinator (Throw-in, Midfield Foul, Dangerous FK, Penalty, Corner, Goal Kick)
  private activeSetPiece: {
    kind: 'throwin' | 'midfield_foul' | 'dangerous_fk' | 'penalty' | 'corner' | 'goalkick';
    team: TeamId;
    x: number;
    z: number;
    takerId: string;
    fouledId?: string;
    timer: number;
    phase: 'setup' | 'ready' | 'executed';
    postKickTimer: number;
    receiverIds: string[];
    markerIds: string[];
    wallIds: string[];
    boxIds: string[];
    reboundId?: string;
    gkId?: string;
    screenIds: string[];
  } | null = null;
  private userSetPiecePrompt: string | null = null;

  // Goal Celebration & Zero-GC Replay Ring Buffer
  private replayPool: Array<{
    ball: { x: number; y: number; z: number };
    players: Record<string, { x: number; y: number; z: number; facing: number; stride: number }>;
  }> = [];
  private replayHead = 0;
  private replayCount = 0;
  private goalScorerId: string | null = null;
  private goalScoringTeam: TeamId = 'red';
  private goalConcedingTeam: TeamId = 'blue';
  private goalPhaseTimer = 0;
  private replayPlaybackIdx = 0;
  private lastEmittedOwnerId: string | null = null;

  // Charge bars for pass, through ball & shoot
  private isChargingPass = false;
  private passCharge = 0;
  private isChargingShoot = false;
  private shootCharge = 0;
  private isChargingThrough = false;
  private throughCharge = 0;
  private lastAimAngle = 0;
  private autoCamBlend = 0;
  private queuedAction: { kind: 'pass' | 'shoot' | 'through'; expiresAt: number; power: number } | null = null;

  // 3D FIFA Indicators (Overhead Ball-Carrier Arrow + Ground Carrier Ring + User Aim Direction Arrow)
  private carrierArrowMesh!: THREE.Mesh;
  private carrierArrowMat!: THREE.MeshBasicMaterial;
  private carrierRingMesh!: THREE.Mesh;
  private carrierRingMat!: THREE.MeshBasicMaterial;
  private userAimArrowGroup!: THREE.Group;

  // Pitch-only camera test patrol
  private pitchScanTime = 0;

  private lastEventTitle = 'انطلاق المباراة';
  private lastEventDetail = 'الدوري المصري العالمي — جاهزون لضربة البداية';
  private lastEventType: RefereeActionType | 'none' = 'kickoff';
  private eventTimestamp = Date.now();

  private onStatsUpdate: (stats: MatchStats) => void;
  private lastUiSync = 0;
  private envMapTex: THREE.Texture | null = null;

  constructor(
    container: HTMLElement,
    onStatsUpdate: (stats: MatchStats) => void,
    launchConfig?: MatchLaunchConfig
  ) {
    this.container = container;
    this.onStatsUpdate = onStatsUpdate;
    this.launchConfig = launchConfig;
    if (launchConfig) {
      this.redTeamName = launchConfig.redTeamName;
      this.blueTeamName = launchConfig.blueTeamName;
      this.redKitOverride = launchConfig.redKit;
      this.blueKitOverride = launchConfig.blueKit;
      this.redClubOvr = launchConfig.redClubOvr ?? launchConfig.userOvr ?? 58;
      this.blueClubOvr = launchConfig.blueClubOvr ?? launchConfig.opponentOvr ?? 75;
      if (launchConfig.initialCameraMode) {
        this.cameraMode = launchConfig.initialCameraMode;
      }
      const coachDecision = launchConfig.coachStartDecision ?? 'starter';
      this.coachDecisionMessage = launchConfig.coachDecisionMessage ?? null;
      if (coachDecision === 'injured_out') {
        this.isBenchWatch = true;
        this.coachStartMinute = 999;
        this.userInjuryAlert = launchConfig.coachDecisionMessage ?? 'أنت مصاب اليوم — شاهد المباراة من الدكة';
      } else if (coachDecision === 'bench_80') {
        this.isBenchWatch = true;
        this.coachStartMinute = 80;
      } else if (coachDecision === 'bench_70') {
        this.isBenchWatch = true;
        this.coachStartMinute = 70;
      } else if (coachDecision === 'bench_60') {
        this.isBenchWatch = true;
        this.coachStartMinute = 60;
      }
      this.lastEventDetail = `${launchConfig.redTeamName} ضد ${launchConfig.blueTeamName} — جاهزون لضربة البداية`;
    }

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.weather = launchConfig?.weather ?? 'sunny';
    const isNight = Boolean(launchConfig?.isNightMatch) || this.weather === 'fog';
    const bgHex =
      this.weather === 'rain' ? 0x5f7285 : this.weather === 'fog' ? 0x8da0b2 : isNight ? 0x101c30 : 0x63b3ed;
    const fogDensity = this.weather === 'fog' ? 0.0095 : this.weather === 'rain' ? 0.0022 : 0.00085;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, fogDensity);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMapTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMapTex;
    pmrem.dispose();

    // Closer FIFA Broadcast TV Camera (~32m distance, ~45deg angle, bigger crisp players & clear ball!)
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 420);
    _camPos.set(0, 23, 29);
    _camTarget.set(0, 0, -1);
    this.camera.position.copy(_camPos);
    this.camera.lookAt(_camTarget);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.pitchAssets = buildFifaPitch(this.scene, maxAniso);
    if (launchConfig?.newPitchTurf) {
      this.pitchAssets.setNewTurf(true);
    }
    if (launchConfig?.sponsorBoardLabel) {
      this.pitchAssets.stadium.setSponsorBoard(launchConfig.sponsorBoardLabel);
    }
    setupStadiumLighting(this.scene);

    const lights = this.scene.userData.lighting as
      | { hemi: THREE.HemisphereLight; ambient: THREE.AmbientLight; keyLight: THREE.DirectionalLight; fillLight: THREE.DirectionalLight }
      | undefined;
    if (lights) {
      if (this.weather === 'rain') {
        lights.keyLight.intensity = 1.15;
        lights.hemi.intensity = 0.85;
        lights.ambient.intensity = 0.3;
      } else if (this.weather === 'fog') {
        lights.keyLight.intensity = 1.05;
        lights.hemi.intensity = 0.9;
      } else if (isNight) {
        lights.keyLight.intensity = 1.45;
        lights.hemi.intensity = 0.75;
        lights.ambient.intensity = 0.22;
      }
      if (launchConfig?.brightFloodlights) {
        lights.keyLight.intensity += 0.38;
        lights.hemi.intensity += 0.22;
        lights.fillLight.intensity += 0.28;
      }
    }

    // Pre-allocate Zero-GC replay ring pool (120 slots)
    for (let i = 0; i < 120; i++) {
      this.replayPool.push({ ball: { x: 0, y: 0.135, z: 0 }, players: {} });
    }
    this.replayHead = 0;
    this.replayCount = 0;

    this.actorsGroup.add(this.escortKidsGroup);
    this.scene.add(this.actorsGroup);
    this.createFieldIndicators();
    this.initRosterAndOfficials();
    this.startDirectMatchKickoff();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.emitStats(true);
    this.tick();
  }

  private createFieldIndicators() {
    // 1. Fixed bright blue inverted triangle (▼) 30cm above whichever player currently holds the ball
    const coneGeo = new THREE.ConeGeometry(0.26, 0.44, 3);
    coneGeo.rotateX(Math.PI); // Point tip straight downward!
    this.carrierArrowMat = new THREE.MeshBasicMaterial({ color: 0x00bfff });
    this.carrierArrowMesh = new THREE.Mesh(coneGeo, this.carrierArrowMat);
    this.carrierArrowMesh.visible = false;
    this.actorsGroup.add(this.carrierArrowMesh);

    // Ground circle below ball carrier
    const ringGeo = new THREE.RingGeometry(0.56, 0.72, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.carrierRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.carrierRingMesh = new THREE.Mesh(ringGeo, this.carrierRingMat);
    this.carrierRingMesh.position.y = 0.022;
    this.carrierRingMesh.visible = false;
    this.actorsGroup.add(this.carrierRingMesh);

    // 2. Crisp 3D ground direction arrow for User Controlled Player ONLY
    this.userAimArrowGroup = new THREE.Group();
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0.85, 0.09);
    arrowShape.lineTo(1.38, 0.09);
    arrowShape.lineTo(1.38, 0.28);
    arrowShape.lineTo(1.88, 0);
    arrowShape.lineTo(1.38, -0.28);
    arrowShape.lineTo(1.38, -0.09);
    arrowShape.lineTo(0.85, -0.09);
    arrowShape.closePath();

    const arrowGeo = new THREE.ShapeGeometry(arrowShape);
    arrowGeo.rotateX(-Math.PI / 2); // Lie flat on XZ pitch facing +X
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
    arrowMesh.position.y = 0.03;
    this.userAimArrowGroup.add(arrowMesh);
    this.actorsGroup.add(this.userAimArrowGroup);
  }

  private initRosterAndOfficials() {
    let redBenchSlot = 0;
    let blueBenchSlot = 0;
    const createRuntime = (p: PlayerProfile, active: boolean): PlayerRuntimeState => {
      const slot = !active ? (p.team === 'red' ? redBenchSlot++ : blueBenchSlot++) : -1;
      const benchPos = this.getBenchSeatPos(p.team, Math.max(0, slot));
      return {
        profile: p,
        x: active ? p.homePos.x : benchPos.x,
        y: 0,
        z: active ? p.homePos.z : benchPos.z,
        vx: 0,
        vz: 0,
        facingAngle: active ? (p.team === 'red' ? 0 : Math.PI) : Math.PI / 2,
        targetFacingAngle: active ? (p.team === 'red' ? 0 : Math.PI) : Math.PI / 2,
        speed: 0,
        stridePhase: Math.random() * Math.PI * 2,
        stamina: 1,
        expression: 'focused',
        yellowCards: 0,
        redCarded: false,
        activeOnPitch: active,
        subbedOut: false,
        injured: false,
        playedWellScore: 0,
        benchSlotIndex: slot,
        hasBall: false,
        kickTimer: 0,
        kickPower: 0,
        kickType: 'pass',
        tackleTimer: 0,
        slideCooldown: 0,
        limpTimer: 0,
        openCallTimer: 0,
        walkingOffRed: false,
        gkHoldTimer: 0,
        jumpY: 0,
        jumpVy: 0,
        trapTimer: 0,
        idleTimer: 0,
        lastTouchTime: 0,
        dribbleFoot: 1,
        skillTimer: 0,
        runTriggerTimer: 0,
        specialPose: active ? 'none' : 'bench_sit',
        specialPoseTimer: 0,
      };
    };

    const userOverride = this.launchConfig?.userPlayer;
    const isNtMatch = this.launchConfig?.matchMode === 'national';
    const customRedMates = this.launchConfig?.customRedTeammates ?? [];
    let mateCursor = 0;

    for (const baseP of RED_ROSTER) {
      const p: PlayerProfile = { ...baseP };
      if (this.redKitOverride) {
        p.kitColors = this.redKitOverride;
      }
      if (isNtMatch) {
        p.isEgyptNational = true;
      }
      if (p.id === 'red_9' && userOverride) {
        if (userOverride.nameAr) p.nameAr = userOverride.nameAr;
        if (userOverride.number) p.number = userOverride.number;
        if (userOverride.heightCm) p.heightCm = userOverride.heightCm;
        if (userOverride.skinTone) p.skinTone = userOverride.skinTone;
        if (userOverride.hairStyle) p.hairStyle = userOverride.hairStyle;
        if (userOverride.hairColor) p.hairColor = userOverride.hairColor;
        if (userOverride.bootColor) p.bootColor = userOverride.bootColor;
      } else if (!p.isSub && customRedMates.length > 0 && mateCursor < customRedMates.length) {
        const cm = customRedMates[mateCursor++];
        if (cm) {
          p.nameAr = cm.nameAr;
          p.number = cm.number;
        }
      }
      const active = !p.isSub;
      const state = createRuntime(p, active);
      if (p.id === 'red_9' && this.launchConfig?.userTiredPenalty) {
        state.stamina = 0.68;
      }
      this.players.push(state);
      const rig = buildHumanoidRig({ profile: p, roleKind: 'player', castShadow: active });
      const rigScale = p.role === 'GK' ? 1.28 : 1.22;
      rig.root.scale.setScalar(rigScale);
      rig.root.visible = true;
      this.actorsGroup.add(rig.root);
      this.playerRigs.set(p.id, rig);
    }

    const customBlueMates = this.launchConfig?.customBlueTeammates ?? [];
    let blueCursor = 0;

    for (const baseP of BLUE_ROSTER) {
      const p: PlayerProfile = { ...baseP };
      if (this.blueKitOverride) {
        p.kitColors = this.blueKitOverride;
      }
      if (!p.isSub && customBlueMates.length > 0 && blueCursor < customBlueMates.length) {
        const cm = customBlueMates[blueCursor++];
        if (cm) {
          p.nameAr = cm.nameAr;
          p.number = cm.number;
        }
      }
      const active = !p.isSub;
      const state = createRuntime(p, active);
      this.players.push(state);
      const rig = buildHumanoidRig({ profile: p, roleKind: 'player', castShadow: active });
      const rigScale = p.role === 'GK' ? 1.28 : 1.22;
      rig.root.scale.setScalar(rigScale);
      rig.root.visible = true;
      this.actorsGroup.add(rig.root);
      this.playerRigs.set(p.id, rig);
    }

    // 4 Referees (Main Ref, Linesman 1, Linesman 2, Fourth Official)
    const refProfiles: Array<{
      id: string;
      roleKind: OfficialRuntime['roleKind'];
      x: number;
      z: number;
      facing: number;
      heightCm: number;
      hairStyle: PlayerProfile['hairStyle'];
    }> = [
      { id: 'ref_main', roleKind: 'ref_main', x: -8, z: -6, facing: 0, heightCm: 180, hairStyle: 'short' },
      { id: 'ref_line_1', roleKind: 'ref_linesman', x: 25, z: HALF_W + 0.9, facing: -Math.PI / 2, heightCm: 179, hairStyle: 'short' },
      { id: 'ref_line_2', roleKind: 'ref_linesman', x: -25, z: -HALF_W - 0.9, facing: Math.PI / 2, heightCm: 181, hairStyle: 'bald' },
      { id: 'ref_fourth', roleKind: 'ref_fourth', x: 0, z: HALF_W + 2.1, facing: -Math.PI / 2, heightCm: 178, hairStyle: 'short' },
    ];

    for (const rp of refProfiles) {
      const dummyProfile: PlayerProfile = {
        id: rp.id,
        team: 'red',
        number: 0,
        nameAr: 'حكم',
        role: 'CDM',
        heightCm: rp.heightCm,
        shoulderScale: 1.0,
        skinTone: '#e0ad87',
        hairStyle: rp.hairStyle,
        hairColor: '#1a1614',
        hasBeard: rp.id === 'ref_main',
        bootColor: 'black',
        homePos: { x: rp.x, z: rp.z },
      };
      const rig = buildHumanoidRig({
        profile: dummyProfile,
        roleKind: rp.roleKind,
        castShadow: rp.roleKind === 'ref_main',
      });
      this.actorsGroup.add(rig.root);
      this.officials.push({
        id: rp.id,
        roleKind: rp.roleKind,
        x: rp.x,
        z: rp.z,
        vx: 0,
        vz: 0,
        facingAngle: rp.facing,
        stridePhase: 0,
        rig,
      });
    }
  }

  private getActiveRedStrikerId(): string {
    const nine = this.players.find(
      (p) => p.profile.team === 'red' && p.activeOnPitch && !p.walkingOffRed && p.profile.number === 9
    );
    if (nine) return nine.profile.id;
    const anySt = this.players.find(
      (p) => p.profile.team === 'red' && p.activeOnPitch && !p.walkingOffRed && p.profile.role === 'ST'
    );
    if (anySt) return anySt.profile.id;
    const anyFwd = this.players.find(
      (p) =>
        p.profile.team === 'red' &&
        p.activeOnPitch &&
        !p.walkingOffRed &&
        (p.profile.role === 'LW' || p.profile.role === 'RW')
    );
    if (anyFwd) return anyFwd.profile.id;
    const anyOutfield = this.players.find(
      (p) => p.profile.team === 'red' && p.activeOnPitch && !p.walkingOffRed && p.profile.role !== 'GK'
    );
    return anyOutfield?.profile.id ?? 'red_9';
  }

  private getControlledStriker(): PlayerRuntimeState | undefined {
    this.controlledId = this.getActiveRedStrikerId();
    return this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
  }

  private startDirectMatchKickoff() {
    this.escortKidsGroup.visible = false;
    this.pitchAssets.stadium.setTunnelDoorOpen(false);
    this.pitchAssets.stadium.setPhotographerMode('match', 0, 0);
    this.controlledId = this.getActiveRedStrikerId();
    this.resetKickoff('red');
    const isTifo = Boolean(this.launchConfig?.isBigMatchTifo);
    const ctrl = this.players.find((p) => p.profile.id === this.controlledId);
    if (isTifo && ctrl) {
      this.tifoTimer = 5.0;
      this.pitchAssets.stadium.setTifo(
        ctrl.profile.nameAr,
        ctrl.profile.number,
        this.launchConfig?.fameTier ?? 1,
        true
      );
      this.phase = 'prematch';
      this.pauseResumeTimer = 2.6;
    } else {
      this.tifoTimer = 0;
      this.phase = 'prematch';
      this.pauseResumeTimer = 0.75;
    }
    this.setEvent(
      'انطلاق المباراة',
      `${this.redTeamName} × ${this.blueTeamName} — جاهزون لضربة البداية`,
      'kickoff'
    );
    this.emitStats(true);
  }

  private getBenchSeatPos(team: TeamId, slotIdx: number): { x: number; z: number } {
    const baseX = team === 'red' ? -19.2 : 12.8;
    return {
      x: baseX + slotIdx * 0.95,
      z: -HALF_W - 2.9,
    };
  }

  private getTeamAttackDir(team: TeamId): 1 | -1 {
    if (this.half === 1 || this.half === 3) return team === 'red' ? 1 : -1;
    return team === 'red' ? -1 : 1; // Switch sides cleanly in 2nd half & 2nd ET half!
  }

  private getFormationPos(p: PlayerProfile): { x: number; z: number } {
    const flip = this.half === 2 || this.half === 4 ? -1 : 1;
    let hx = p.homePos.x;
    let hz = p.homePos.z;
    if (p.team === 'red' && this.dynamicRedTactic === '3-4-3') {
      if (p.role === 'RB' || p.role === 'LB') hx = -6;
      else if (p.role === 'LCM' || p.role === 'RCM') hx = 6;
    } else if (p.team === 'red' && this.dynamicRedTactic === '5-4-1') {
      if (p.role === 'CDM' || p.role === 'LCM') hx = -26;
      else if (p.role === 'LW' || p.role === 'RW') hx = -8;
    } else if (p.team === 'red' && this.launchConfig?.formation === '4-4-2') {
      if (p.role === 'RW') {
        hx = -10.5;
        hz = 21;
      } else if (p.role === 'LW') {
        hx = -2.5;
        hz = -6;
      } else if (p.role === 'ST') {
        hx = -2.5;
        hz = 6;
      }
    } else if (p.team === 'red' && this.launchConfig?.formation === '3-5-2') {
      if (p.role === 'RB') {
        hx = -11;
        hz = 22;
      } else if (p.role === 'LB') {
        hx = -11;
        hz = -22;
      } else if (p.role === 'RW') {
        hx = -2.5;
        hz = 7;
      } else if (p.role === 'ST') {
        hx = -2.5;
        hz = -6;
      }
    }
    return { x: hx * flip, z: hz * flip };
  }

  private resetKickoff(kickoffTeam: TeamId) {
    this.ball.x = 0;
    this.ball.y = this.ball.radius;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spinY = 0;
    this.ball.ownerId = null;
    this.activeSetPiece = null;
    this.controlledId = this.getActiveRedStrikerId();

    const kickDir = this.getTeamAttackDir(kickoffTeam);
    this.lastAimAngle = kickDir === 1 ? 0 : Math.PI;

    for (const p of this.players) {
      p.hasBall = false;
      p.vx = 0;
      p.vz = 0;
      p.speed = 0;
      p.jumpY = 0;
      p.jumpVy = 0;
      p.tackleTimer = 0;
      p.specialPose = 'none';
      p.specialPoseTimer = 0;
      if (!p.activeOnPitch) continue;

      const f = this.getFormationPos(p.profile);
      const teamDir = this.getTeamAttackDir(p.profile.team);
      // Ensure every player strictly stands inside their own half before kickoff
      let hx = f.x;
      if (teamDir === 1 && hx > -0.8) hx = -1.8;
      if (teamDir === -1 && hx < 0.8) hx = 1.8;
      p.x = hx;
      p.z = f.z;
      p.facingAngle = teamDir === 1 ? 0 : Math.PI;
      p.targetFacingAngle = p.facingAngle;
    }

    // 2 players at center circle: Red Striker #9 takes Red kickoff
    const taker =
      kickoffTeam === 'red'
        ? this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch) ||
          this.players.find((p) => p.profile.team === 'red' && p.activeOnPitch && p.profile.role !== 'GK')
        : this.players.find((p) => p.profile.id === 'blue_9' && p.activeOnPitch) ||
          this.players.find((p) => p.profile.team === 'blue' && p.activeOnPitch && p.profile.role !== 'GK');

    const support = this.players.find(
      (p) =>
        p.profile.team === kickoffTeam &&
        p.activeOnPitch &&
        p.profile.role !== 'GK' &&
        p.profile.id !== taker?.profile.id
    );

    if (taker) {
      taker.x = -kickDir * 0.48;
      taker.z = 0;
      taker.facingAngle = kickDir === 1 ? 0 : Math.PI;
      taker.targetFacingAngle = taker.facingAngle;
      this.ball.ownerId = taker.profile.id;
      taker.hasBall = true;
    }
    if (support) {
      support.x = -kickDir * 2.5;
      support.z = 0.25;
      support.facingAngle = kickDir === 1 ? 0 : Math.PI;
      support.targetFacingAngle = support.facingAngle;
    }

    // Referee stands at center, ~5m from ball, whistle ready
    const mainRef = this.officials.find((o) => o.roleKind === 'ref_main');
    if (mainRef) {
      mainRef.x = -kickDir * 4.2;
      mainRef.z = -3.4;
      mainRef.facingAngle = Math.atan2(3.4, kickDir * 4.2);
    }
  }

  // ---- Public Input & Controls ----

  public setMovementInput(moveX: number, moveY: number, sprint: boolean, teamPress = this.input.teamPress) {
    this.input.moveX = THREE.MathUtils.clamp(moveX, -1, 1);
    this.input.moveY = THREE.MathUtils.clamp(moveY, -1, 1);
    this.input.sprint = sprint;
    this.input.teamPress = teamPress;
    if (Math.hypot(this.input.moveX, this.input.moveY) > 0.05) {
      this.lastAimAngle = Math.atan2(this.input.moveY, this.input.moveX);
    }
  }

  public setTeamPress(active: boolean) {
    this.input.teamPress = active;
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    const labels: Record<CameraMode, string> = {
      hybrid: 'تلقائي (واسعة + هجوم)',
      fifa: 'كاميرا البث الواسعة',
      pes: 'كاميرا الهجوم القريبة',
      pitch: 'معاينة الملعب فقط',
    };
    this.activeCameraLabel = labels[mode];

    const showActors = mode !== 'pitch';
    this.actorsGroup.visible = showActors;
    this.pitchAssets.ballMesh.visible = showActors;
    this.emitStats(true);
  }

  private isPlayerOffside(p: PlayerRuntimeState, margin = 0): boolean {
    if (!p.activeOnPitch || p.walkingOffRed || p.profile.role === 'GK') return false;
    const attackDir = this.getTeamAttackDir(p.profile.team);
    const offsideLineX = this.getOffsideLineX(p.profile.team);
    const inOppHalf = p.x * attackDir > 0.05;
    const aheadOfBall = (p.x - this.ball.x) * attackDir > 0.15;
    const pastLastDef = (p.x - offsideLineX) * attackDir > -margin;
    return inOppHalf && aheadOfBall && pastLastDef;
  }

  private getSafeOnsideX(team: TeamId, extraMargin = 2.2): number {
    const attackDir = this.getTeamAttackDir(team);
    const offsideLineX = this.getOffsideLineX(team);
    const defSafeAbs = offsideLineX * attackDir - extraMargin;
    const ballSafeAbs = this.ball.x * attackDir - 0.8;
    const ownHalfSafe = 0;
    const safeAbs = Math.max(ownHalfSafe, Math.min(defSafeAbs, Math.max(ownHalfSafe, ballSafeAbs)));
    return THREE.MathUtils.clamp(safeAbs * attackDir, -HALF_L + 3, HALF_L - 3);
  }

  private kickPassToTeammate(
    passer: PlayerRuntimeState,
    target: PlayerRuntimeState,
    options: { lofted?: boolean; leadMeters?: number; speed?: number; playSound?: number } = {}
  ): boolean {
    if (this.isPlayerOffside(target, 0.05)) return false;

    const attackDir = this.getTeamAttackDir(passer.profile.team);
    const offsideLineX = this.getOffsideLineX(passer.profile.team);

    const isMidfieldLateral = Math.abs(passer.x) < 22 && target.x * attackDir < 18;
    if (passer.profile.team === 'red') {
      this.redMidfieldPasses = isMidfieldLateral ? this.redMidfieldPasses + 1 : 0;
    } else {
      this.blueMidfieldPasses = isMidfieldLateral ? this.blueMidfieldPasses + 1 : 0;
    }

    let aimX = target.x;
    let aimZ = target.z;
    const leadMeters = options.leadMeters ?? 0;
    if (leadMeters > 0) {
      const mateSpd = Math.hypot(target.vx, target.vz);
      if (mateSpd > 0.8) {
        aimX += (target.vx / mateSpd) * leadMeters;
        aimZ += (target.vz / mateSpd) * leadMeters;
      } else {
        aimX += attackDir * Math.min(leadMeters, 1.2);
      }
      if (aimX * attackDir > 0.1 && (aimX - this.ball.x) * attackDir > 0.1) {
        const maxSafeAbs = Math.max(0, offsideLineX * attackDir - 1.2);
        if (aimX * attackDir > maxSafeAbs) {
          aimX = maxSafeAbs * attackDir;
        }
      }
    }

    aimX = THREE.MathUtils.clamp(aimX, -HALF_L + 2.8, HALF_L - 2.8);
    aimZ = THREE.MathUtils.clamp(aimZ, -HALF_W + 2.4, HALF_W - 2.4);

    const dx = aimX - this.ball.x;
    const dz = aimZ - this.ball.z;
    const d = Math.hypot(dx, dz) || 1;
    const passSpd = (options.speed ?? THREE.MathUtils.clamp(15.0 + d * 0.28, 15.5, 24.5)) * BALL_SPEED_SCALE;
    const flightTime = d / passSpd;
    const lofted = options.lofted ?? d > 25;

    this.recordPassOffsideSnapshot(passer);
    this.releaseBallFromOwner(passer);
    this.ball.vx = (dx / d) * passSpd;
    this.ball.vz = (dz / d) * passSpd;
    this.ball.vy = lofted ? THREE.MathUtils.clamp(0.5 * 9.81 * flightTime * 0.72, 2.8, 7.6) : 0.1;
    this.ball.spinY = 0;
    this.ball.spinX = 0;

    passer.kickTimer = 0.3;
    passer.kickType = lofted && d > 24 ? 'shoot' : 'pass';
    passer.facingAngle = Math.atan2(dz, dx);
    passer.runTriggerTimer = 2.4;
    this.lastAssistCandidateId = passer.profile.id === this.controlledId ? target.profile.id : null;
    this.activePassTargetId = target.profile.id;
    this.activePassTimer = Math.min(2.4, flightTime + 0.45);
    matchAudio.playPass(lofted || d > 22 || (options.playSound ?? 0) >= 0.65);
    return true;
  }

  private triggerAITeammatePassToStriker(passer: PlayerRuntimeState, striker: PlayerRuntimeState): boolean {
    if (this.isPlayerOffside(striker, 0.05)) {
      const alt = this.findOpenTeammateForAI(passer, this.getTeamAttackDir(passer.profile.team));
      if (alt) {
        return this.kickPassToTeammate(passer, alt, { leadMeters: 1.0, playSound: 0.45 });
      }
      this.setEvent('تحرك من التسلل!', 'المهاجم متسلل — عد ٢ متر خلف الدفاع لاستلام الكرة', 'idle');
      return false;
    }
    return this.kickPassToTeammate(passer, striker, { leadMeters: 1.2, playSound: 0.45 });
  }

  public startPassCharge() {
    matchAudio.unlock();
    if (this.isUserPaused) return;
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.isChargingPass = true;
      this.passCharge = 0.22;
      this.emitStats(true);
      return;
    }
    if (this.phase !== 'playing') return;

    // Call-for-Pass immediately if AI teammate currently has ball
    const striker = this.getControlledStriker();
    const owner = this.ball.ownerId ? this.players.find((o) => o.profile.id === this.ball.ownerId) : null;
    if (striker && owner && owner.profile.team === 'red' && owner.profile.id !== striker.profile.id) {
      if (this.isPlayerOffside(striker, 0.05)) {
        this.offsideReturnSet.add(striker.profile.id);
        this.setEvent('تحرك من التسلل!', 'المهاجم في موقف تسلل — عد للخلف لاستلام التمريرة', 'idle');
        return;
      }
      striker.openCallTimer = 1.6;
      striker.specialPose = 'call_ball';
      striker.specialPoseTimer = 1.2;
      this.triggerAITeammatePassToStriker(owner, striker);
      return;
    }

    this.isChargingPass = true;
    this.passCharge = 0.16;
    this.emitStats(true);
  }

  public releasePass() {
    if (!this.isChargingPass) return;
    const power = THREE.MathUtils.clamp(this.passCharge, 0.16, 1);
    this.isChargingPass = false;
    this.passCharge = 0;
    this.emitStats(true);
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.executeSetPieceKick('pass', power);
      return;
    }
    if (this.phase !== 'playing') return;
    const executed = this.executeUserPass(power);
    if (!executed) {
      this.queuedAction = { kind: 'pass', expiresAt: this.clock.elapsedTime + 0.28, power };
    }
  }

  public startThroughCharge() {
    matchAudio.unlock();
    if (this.isUserPaused) return;
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.isChargingThrough = true;
      this.throughCharge = 0.25;
      this.emitStats(true);
      return;
    }
    if (this.phase !== 'playing') return;

    const user = this.getControlledStriker();
    const owner = this.ball.ownerId ? this.players.find((o) => o.profile.id === this.ball.ownerId) : null;
    if (user && owner && owner.profile.team === 'red' && owner.profile.id !== user.profile.id) {
      if (this.isPlayerOffside(user, 0.05)) {
        this.offsideReturnSet.add(user.profile.id);
        this.setEvent('تحرك من التسلل!', 'المهاجم في موقف تسلل — عد للخلف لاستلام الكرة البينية', 'idle');
        return;
      }
      user.openCallTimer = 1.6;
      user.specialPose = 'call_ball';
      user.specialPoseTimer = 1.2;
      this.triggerAITeammatePassToStriker(owner, user);
      return;
    }

    this.isChargingThrough = true;
    this.throughCharge = 0.18;
    this.emitStats(true);
  }

  public releaseThrough() {
    if (!this.isChargingThrough) return;
    const power = THREE.MathUtils.clamp(this.throughCharge, 0.18, 1);
    this.isChargingThrough = false;
    this.throughCharge = 0;
    this.emitStats(true);
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.executeSetPieceKick('pass', Math.max(0.65, power));
      return;
    }
    if (this.phase !== 'playing') return;
    this.executeThroughBall(power);
  }

  public executeThroughBall(power = 0.65) {
    matchAudio.unlock();
    if (this.isUserPaused) return;
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.executeSetPieceKick('pass', Math.max(0.65, power));
      return;
    }
    if (this.phase !== 'playing') return;
    const user = this.getControlledStriker();
    if (!user) return;
    const owner = this.ball.ownerId ? this.players.find((o) => o.profile.id === this.ball.ownerId) : null;
    if (owner && owner.profile.team === 'red' && owner.profile.id !== user.profile.id) {
      if (this.isPlayerOffside(user, 0.05)) {
        this.offsideReturnSet.add(user.profile.id);
        this.setEvent('تحرك من التسلل!', 'المهاجم في موقف تسلل — عد للخلف لاستلام الكرة البينية', 'idle');
        return;
      }
      user.openCallTimer = 1.6;
      user.specialPose = 'call_ball';
      user.specialPoseTimer = 1.2;
      this.triggerAITeammatePassToStriker(owner, user);
      return;
    }
    const dist = Math.hypot(user.x - this.ball.x, user.z - this.ball.z);
    if (dist > 3.4 && !user.hasBall) {
      this.queuedAction = { kind: 'through', expiresAt: this.clock.elapsedTime + 0.28, power };
      return;
    }

    const aimAngle = this.getUserAimAngle(user);
    const nx = Math.cos(aimAngle);
    const nz = Math.sin(aimAngle);

    let bestTarget: PlayerRuntimeState | null = null;
    let bestScore = -Infinity;
    for (const mate of this.players) {
      if (mate.profile.team !== user.profile.team || !mate.activeOnPitch || mate.walkingOffRed || mate.profile.id === user.profile.id) continue;
      if (mate.profile.role === 'GK') continue;
      if (this.isPlayerOffside(mate, 0.05)) continue;
      const dx = mate.x - user.x;
      const dz = mate.z - user.z;
      const d = Math.hypot(dx, dz);
      if (d < 3 || d > 48) continue;
      const align = (dx / d) * nx + (dz / d) * nz;
      const score = align * 5.0 - d * 0.03;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    if (!bestTarget) {
      this.setEvent('انتظر التمركز!', 'لا يوجد زميل في موقف سليم للتمرير البيني', 'idle');
      return;
    }

    bestTarget.runTriggerTimer = 3.2;
    const distMate = Math.hypot(bestTarget.x - user.x, bestTarget.z - user.z);
    const isLong = power > 0.65 || distMate > 22;
    this.kickPassToTeammate(user, bestTarget, {
      leadMeters: 2.2 + power * 2.5,
      speed: 15.5 + power * 6.8,
      lofted: isLong,
      playSound: isLong ? 0.72 : 0.4,
    });
    user.kickPower = power;
    user.playedWellScore += 0.5;
  }

  public startShootCharge() {
    matchAudio.unlock();
    if (this.isUserPaused) return;
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.isChargingShoot = true;
      this.shootCharge = 0.22;
      this.emitStats(true);
      return;
    }
    if (this.phase !== 'playing') return;
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (user) {
      const distBall = Math.hypot(user.x - this.ball.x, user.z - this.ball.z);
      if (!user.hasBall && this.ball.y > 0.75 && distBall < 8.0 && user.jumpY <= 0.05) {
        user.jumpVy = 4.0;
        user.kickType = 'header';
      } else {
        user.kickType = 'shoot';
      }
      user.kickTimer = 0.28;
      user.kickPower = 0.5;
    }
    this.isChargingShoot = true;
    this.shootCharge = 0.18;
    this.emitStats(true);
  }

  public releaseShoot() {
    if (!this.isChargingShoot) return;
    const power = THREE.MathUtils.clamp(this.shootCharge, 0.18, 1);
    this.isChargingShoot = false;
    this.shootCharge = 0;
    this.emitStats(true);
    if (this.activeSetPiece?.phase === 'ready' && this.activeSetPiece.team === 'red') {
      this.executeSetPieceKick('shoot', power);
      return;
    }
    const ok = this.executeUserShoot(power);
    if (!ok) {
      this.queuedAction = { kind: 'shoot', expiresAt: this.clock.elapsedTime + 0.42, power };
    }
  }

  public triggerSkillDribble() {
    matchAudio.unlock();
    if (this.phase !== 'playing') return;
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (!user) return;
    user.skillTimer = 0.42;
    const angle = user.facingAngle + (Math.random() > 0.5 ? 0.35 : -0.35);
    user.vx = Math.cos(angle) * 8.6;
    user.vz = Math.sin(angle) * 8.6;
    user.facingAngle = angle;
    matchAudio.playControl();
  }

  public triggerCleanTackle() {
    matchAudio.unlock();
    if (this.phase !== 'playing') return;
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (!user) return;
    const dx = this.ball.x - user.x;
    const dz = this.ball.z - user.z;
    const d = Math.hypot(dx, dz) || 1;
    user.facingAngle = Math.atan2(dz, dx);
    user.kickTimer = 0.25;
    user.kickType = 'pass';
    user.vx = (dx / d) * 7.5;
    user.vz = (dz / d) * 7.5;

    if (d < 2.6) {
      const prev = this.players.find((p) => p.profile.id === this.ball.ownerId);
      if (prev && prev.profile.role === 'GK' && prev.hasBall) {
        this.fouls += 1;
        user.yellowCards += 1;
        this.yellowCards += 1;
        this.yellowCardsUser += 1;
        this.refAction = 'yellow';
        this.refCardKind = 'yellow';
        this.refActionTimer = 2.6;
        this.setEvent('بطاقة صفراء!', 'خطأ وبطاقة صفراء على التدخل ضد حارس المرمى وهو ممسك بالكرة', 'yellow');
        this.beginSetPiece('midfield_foul', prev.profile.team, prev.x, prev.z);
        return;
      }
      if (prev && prev.profile.team !== user.profile.team) {
        const oppFwdX = Math.cos(prev.facingAngle);
        const oppFwdZ = Math.sin(prev.facingAngle);
        const fromBehindDot = oppFwdX * (dx / d) + oppFwdZ * (dz / d);
        if (fromBehindDot > 0.42 || d > 2.25) {
          // Tackling from behind or late timing -> foul + yellow card!
          this.fouls += 1;
          user.yellowCards += 1;
          this.yellowCards += 1;
          this.yellowCardsUser += 1;
          this.refAction = 'yellow';
          this.refCardKind = 'yellow';
          this.refActionTimer = 2.4;
          prev.limpTimer = 1.6;
          this.setEvent('بطاقة صفراء!', 'تدخل متأخر من الخلف — خطأ وصفارة حكم', 'yellow');
          this.beginSetPiece('midfield_foul', prev.profile.team, prev.x, prev.z, prev.profile.id);
          return;
        }
        prev.hasBall = false;
        prev.expression = 'angry';
        this.userTacklesCount += 1;
        // Clean foot tackle: nudge ball cleanly to nearest teammate if nearby, else control it
        const nearbyMate = this.players.find(
          (m) =>
            m.profile.team === user.profile.team &&
            m.activeOnPitch &&
            !m.walkingOffRed &&
            m.profile.id !== user.profile.id &&
            m.profile.role !== 'GK' &&
            Math.hypot(m.x - user.x, m.z - user.z) < 14
        );
        if (nearbyMate && Math.random() < 0.45) {
          this.ball.ownerId = user.profile.id;
          user.hasBall = true;
          this.kickPassToTeammate(user, nearbyMate, { leadMeters: 0.7, speed: 14.5, playSound: 0.55 });
          return;
        }
      }
      this.ball.ownerId = user.profile.id;
      user.hasBall = true;
      user.lastTouchTime = this.clock.elapsedTime;
      this.ball.lastTeamTouch = user.profile.team;
      this.ball.lastPlayerTouchId = user.profile.id;
      matchAudio.playControl();
    }
  }

  public triggerSlideTackleAction() {
    matchAudio.unlock();
    if (this.phase !== 'playing') return;
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (user) {
      this.performSlideTackle(user);
    }
  }

  public askCoachForSub(): { approved: boolean; feedback: string } {
    if (this.askSubUsed) {
      return { approved: false, feedback: this.askSubFeedback ?? 'تم استخدام طلب التبديل بالفعل' };
    }
    this.askSubUsed = true;
    const ctrl = this.players.find((p) => p.profile.id === this.controlledId);
    if (ctrl) {
      ctrl.specialPose = 'ask_sub';
      ctrl.specialPoseTimer = 1.6;
    }
    const needSub = Boolean(ctrl && (ctrl.injured || ctrl.stamina < 0.35 || ctrl.playedWellScore < -0.5));
    if (needSub) {
      this.pendingUserCoachSub = true;
      this.askSubFeedback = 'المدرب وافق: استعد، سيتم تبديلك في التوقف القادم';
      this.askSubFeedbackTimer = 3.5;
      const benchSub = this.players.find(
        (p) => p.profile.team === 'red' && !p.activeOnPitch && !p.subbedOut && p.profile.role !== 'GK'
      );
      if (benchSub) {
        benchSub.isWarmingUp = true;
        benchSub.specialPose = 'sideline_warmup';
      }
    } else {
      this.askSubFeedback = 'المدرب: كمل يا بطل، انت كويس في الملعب!';
      this.askSubFeedbackTimer = 3.5;
    }
    this.emitStats(true);
    return { approved: needSub, feedback: this.askSubFeedback };
  }

  public getMatchFinishSummary(): MatchFinishSummary {
    const ctrl = this.players.find((p) => p.profile.id === this.controlledId) ?? this.players.find((p) => p.profile.id === 'red_9');
    const goalContrib = this.userGoalsScored * 1.4 + this.userAssists * 0.9;
    const winBonus = this.redScore > this.blueScore ? 1.1 : this.redScore === this.blueScore ? 0.3 : -0.3;
    const cardPenalty = this.yellowCardsUser * 0.35 + this.redCardsUser * 1.8;
    const rawRating = 6.2 + goalContrib + winBonus + Math.max(0, (ctrl?.playedWellScore ?? 0) * 0.25) - cardPenalty;
    const userRating = Math.round(THREE.MathUtils.clamp(rawRating, 4.5, 10.0) * 10) / 10;

    // Fair stats-based Man of the Match calculation
    const passAcc = this.redMidfieldPasses >= 4 ? 92 : 82;
    let bestPlayer = ctrl ?? this.players[0];
    let bestPts = -999;
    let bestGoals = 0;
    let bestAssists = 0;
    for (const p of this.players) {
      if (!p.activeOnPitch && !p.subbedOut) continue;
      const isUser = p.profile.id === this.controlledId;
      const goals = isUser
        ? this.userGoalsScored
        : p.profile.team === 'red'
        ? (this.redGoalsByPlayer.get(p.profile.id) ?? 0)
        : (this.blueGoalsByPlayer.get(p.profile.id) ?? 0);
      const assists = isUser ? this.userAssists : 0;
      const cleanSheet =
        (p.profile.role === 'GK' || p.profile.role === 'LCB' || p.profile.role === 'RCB' || p.profile.role === 'LB' || p.profile.role === 'RB') &&
        ((p.profile.team === 'red' && this.blueScore === 0) || (p.profile.team === 'blue' && this.redScore === 0))
          ? 8
          : 0;
      const saves = p.profile.role === 'GK' && p.profile.team === 'red' ? this.userSavesCount * 2 : 0;
      const tackles = isUser ? this.userTacklesCount : Math.max(0, Math.round(p.playedWellScore * 0.5));
      const dribbles = isUser ? this.userDribblesCount : 0;
      const passBonus = p.profile.team === 'red' && passAcc > 90 && p.profile.role !== 'GK' ? 5 : 0;
      const redPen = p.redCarded ? -10 : 0;
      const pts = goals * 10 + assists * 7 + cleanSheet + saves + tackles + dribbles + passBonus + redPen;
      if (pts > bestPts) {
        bestPts = pts;
        bestPlayer = p;
        bestGoals = goals;
        bestAssists = assists;
      }
    }

    const motmIsUser = bestPlayer?.profile.id === this.controlledId;
    const motmRating = Math.round(THREE.MathUtils.clamp(6.8 + Math.max(0, bestPts) * 0.12, 6.5, 9.9) * 10) / 10;

    return {
      redScore: this.redScore,
      blueScore: this.blueScore,
      userGoals: this.userGoalsScored,
      userAssists: this.userAssists,
      userRating,
      askedSub: this.askSubUsed,
      coachSubbedUser: this.coachSubbedUser,
      yellowCardsUser: this.yellowCardsUser,
      redCardsUser: this.redCardsUser,
      isCleanSheet: this.blueScore === 0,
      motmNameAr: bestPlayer?.profile.nameAr ?? (ctrl?.profile.nameAr ?? 'نجم الفريق'),
      motmClubNameAr: bestPlayer?.profile.team === 'blue' ? this.blueTeamName : this.redTeamName,
      motmIsUser,
      motmTeam: bestPlayer?.profile.team ?? 'red',
      motmPlayerNumber: bestPlayer?.profile.number ?? 10,
      motmGoals: bestGoals,
      motmAssists: bestAssists,
      motmRating: motmIsUser ? Math.max(motmRating, userRating) : motmRating,
      motmPoints: Math.max(0, bestPts),
      userSaves: this.userSavesCount,
      userTacklesWon: this.userTacklesCount,
      userDribblesWon: this.userDribblesCount,
      userPassAccuracy: passAcc,
    };
  }

  public respondToCoachSubSuggestion(accept: boolean) {
    const sug = this.coachSubSuggestion;
    if (!sug) return;
    this.coachSubSuggestion = null;
    if (!accept) {
      this.coachSubDismissedIds.add(sug.outId);
      this.emitStats(true);
      return;
    }
    const bench = this.players.find(
      (p) => p.profile.team === 'red' && !p.activeOnPitch && !p.subbedOut && p.profile.role !== 'GK'
    );
    if (bench) {
      this.confirmSubstitutions('red', [{ outId: sug.outId, inId: bench.profile.id }]);
    } else {
      this.emitStats(true);
    }
  }

  public triggerCrossBall() {
    matchAudio.unlock();
    if (this.phase !== 'playing') return;
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (!user) return;
    const dist = Math.hypot(user.x - this.ball.x, user.z - this.ball.z);
    if (!user.hasBall && dist > 3.8) return;
    const attackDir = this.getTeamAttackDir(user.profile.team);
    const targetX = attackDir * (HALF_L - 10.5);
    const targetZ = THREE.MathUtils.clamp((Math.random() - 0.5) * 6.5, -5.5, 5.5);
    const dx = targetX - this.ball.x;
    const dz = targetZ - this.ball.z;
    const d = Math.hypot(dx, dz) || 1;
    const clubPow = 0.88 + (this.redClubOvr / 100) * 0.25;
    const spd = 21.5 * clubPow * BALL_SPEED_SCALE;
    this.ball.ownerId = null;
    user.hasBall = false;
    this.ball.vx = (dx / d) * spd;
    this.ball.vz = (dz / d) * spd;
    this.ball.vy = 6.2;
    this.ball.spinY = Math.sign(this.ball.z || 1) * attackDir * 1.1;
    this.ball.lastTeamTouch = user.profile.team;
    this.ball.lastPlayerTouchId = user.profile.id;
    user.kickTimer = 0.34;
    user.kickType = 'shoot';
    user.kickPower = 0.82;
    matchAudio.playPass(true);
    this.setEvent('عرضية متقنة!', `${user.profile.nameAr} يرفع كرة عرضية داخل منطقة الجزاء`, 'idle');
  }

  public triggerClearBall() {
    matchAudio.unlock();
    if (this.phase !== 'playing') return;
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (!user) return;
    const dist = Math.hypot(user.x - this.ball.x, user.z - this.ball.z);
    if (!user.hasBall && dist > 4.2) return;
    const attackDir = this.getTeamAttackDir(user.profile.team);
    this.ball.ownerId = null;
    user.hasBall = false;
    this.ball.vx = attackDir * 27.5 * BALL_SPEED_SCALE;
    this.ball.vz = (this.input.moveY || (Math.random() - 0.5) * 0.4) * 10.5;
    this.ball.vy = 7.4;
    this.ball.lastTeamTouch = user.profile.team;
    this.ball.lastPlayerTouchId = user.profile.id;
    user.kickTimer = 0.34;
    user.kickType = 'shoot';
    matchAudio.playShoot(0.85);
    this.setEvent('تشتيت الكرة!', `${user.profile.nameAr} يبعد الخطر خارج المنطقة`, 'idle');
  }

  public triggerSwitchPlayer() {
    // Allow tactical switch to closest red outfield player to the ball when defending
    const closest = this.players
      .filter((p) => p.profile.team === 'red' && p.activeOnPitch && !p.walkingOffRed && p.profile.role !== 'GK')
      .sort(
        (a, b) =>
          Math.hypot(a.x - this.ball.x, a.z - this.ball.z) -
          Math.hypot(b.x - this.ball.x, b.z - this.ball.z)
      )[0];
    this.controlledId = closest ? closest.profile.id : this.getActiveRedStrikerId();
    this.emitStats(true);
  }

  public triggerSwitchOrTackle() {
    this.triggerCleanTackle();
  }

  public setUserPaused(paused: boolean) {
    this.isUserPaused = paused;
    this.isChargingPass = false;
    this.passCharge = 0;
    this.isChargingThrough = false;
    this.throughCharge = 0;
    this.isChargingShoot = false;
    this.shootCharge = 0;
    this.emitStats(true);
  }

  public resumeHalftimeOrStart() {
    matchAudio.unlock();
    matchAudio.playWhistle('short');
    this.isUserPaused = false;
    if (this.phase === 'entrance') {
      this.escortKidsGroup.visible = false;
      this.pitchAssets.stadium.setTunnelDoorOpen(false);
      this.pitchAssets.stadium.setPhotographerMode('match', 0, 0);
      this.resetKickoff('red');
      this.phase = 'playing';
      this.refAction = 'kickoff';
      this.refActionTimer = 1.6;
      this.setEvent('صافرة البداية', 'انطلاق المباراة بقيادة محمد صلاح', 'kickoff');
    } else if (this.phase === 'paused_halftime') {
      this.startSecondHalfWalk();
    } else if (this.phase === 'paused_fulltime') {
      this.restartMatch();
      return;
    } else {
      this.phase = 'playing';
    }
    this.emitStats(true);
  }

  public restartMatch() {
    matchAudio.unlock();
    this.isUserPaused = false;
    this.isExtraTime = false;
    this.redScore = 0;
    this.blueScore = 0;
    this.matchSeconds = 0;
    this.half = 1;
    this.yellowCards = 0;
    this.redCards = 0;
    this.fouls = 0;
    this.offsides = 0;
    this.redSubsUsed = 0;
    this.redPhasesUsed = 0;
    this.blueSubsUsed = 0;
    this.bluePhasesUsed = 0;
    this.activeSubSeq = null;
    this.activeSetPiece = null;
    this.userSetPiecePrompt = null;
    this.goalScoredThisPlay = false;

    this.userGoalsScored = 0;
    this.redMidfieldPasses = 0;
    this.blueMidfieldPasses = 0;

    let rBench = 0;
    let bBench = 0;
    for (const p of this.players) {
      const active = !p.profile.isSub;
      p.activeOnPitch = active;
      p.subbedOut = false;
      p.injured = false;
      p.yellowCards = 0;
      p.redCarded = false;
      p.walkingOffRed = false;
      p.stamina = 1;
      p.playedWellScore = 0;
      p.limpTimer = 0;
      p.hasBall = false;
      p.specialPose = active ? 'none' : 'bench_sit';
      p.specialPoseTimer = 0;
      if (!active) {
        p.benchSlotIndex = p.profile.team === 'red' ? rBench++ : bBench++;
        const bp = this.getBenchSeatPos(p.profile.team, p.benchSlotIndex);
        p.x = bp.x;
        p.z = bp.z;
        p.facingAngle = Math.PI / 2;
      }
    }
    this.controlledId = this.getActiveRedStrikerId();
    this.pitchAssets.stadium.setPhotographerMode('match', 0, 0);
    this.resetKickoff('red');
    this.phase = 'prematch';
    this.pauseResumeTimer = 0.85;
    this.setEvent('بداية مباراة جديدة', `${this.redTeamName} ضد ${this.blueTeamName} — جاهزون لضربة البداية`, 'kickoff');
    this.emitStats(true);
  }

  public forfeitMatch() {
    this.isUserPaused = false;
    this.isBenchWatch = false;
    this.redScore = 0;
    this.blueScore = 3;
    this.matchSeconds = 90 * 60;
    this.half = 2;
    this.phase = 'paused_fulltime';
    this.setEvent('انسحاب من المباراة', 'تم احتساب النتيجة 3-0 لصالح الخصم', 'none');
    this.emitStats(true);
    this.launchConfig?.onMatchFinish?.(this.getMatchFinishSummary());
  }

  public skipBenchWatch() {
    if (!this.isBenchWatch) return;
    this.isBenchWatch = false;
    // Simulate remaining match score fairly based on club ratings
    const minsLeft = Math.max(0, 90 - Math.floor(this.matchSeconds / 60));
    const chunks = Math.ceil(minsLeft / 18);
    const diff = (this.redClubOvr - this.blueClubOvr) / 100;
    for (let i = 0; i < chunks; i++) {
      if (Math.random() < 0.28 + diff * 0.35) this.redScore += 1;
      if (Math.random() < 0.28 - diff * 0.35) this.blueScore += 1;
    }
    this.matchSeconds = 90 * 60;
    this.half = 2;
    this.phase = 'paused_fulltime';
    this.setEvent('نهاية المباراة', `انتهت المباراة بنتيجة ${this.redScore}-${this.blueScore}`, 'none');
    this.emitStats(true);
    this.launchConfig?.onMatchFinish?.(this.getMatchFinishSummary());
  }

  public confirmSubstitutions(
    team: TeamId,
    pairs: Array<{ outId: string; inId: string }>
  ): { ok: boolean; error?: string } {
    if (pairs.length === 0) return { ok: false, error: 'اختر لاعباً للخروج ولاعباً للدخول' };
    const maxSubs = this.isExtraTime ? 6 : 5;
    const maxPhases = this.isExtraTime ? 4 : 3;
    const subsUsed = team === 'red' ? this.redSubsUsed : this.blueSubsUsed;
    const phasesUsed = team === 'red' ? this.redPhasesUsed : this.bluePhasesUsed;
    const isFreeHalftime = this.phase === 'paused_halftime' || this.phase === 'secondhalf_walk';

    if (subsUsed + pairs.length > maxSubs) {
      return { ok: false, error: `الحد الأقصى ${maxSubs} تبديلات فقط` };
    }
    if (!isFreeHalftime && phasesUsed + 1 > maxPhases) {
      return { ok: false, error: `انتهت فرص التوقف (${maxPhases} فرص)` };
    }

    const usedOut = new Set<string>();
    const usedIn = new Set<string>();
    for (const pair of pairs) {
      if (usedOut.has(pair.outId) || usedIn.has(pair.inId)) {
        return { ok: false, error: 'لا يمكن تبديل نفس اللاعب مرتين' };
      }
      const outP = this.players.find((p) => p.profile.id === pair.outId);
      const inP = this.players.find((p) => p.profile.id === pair.inId);
      if (!outP || !inP || outP.profile.team !== team || inP.profile.team !== team) {
        return { ok: false, error: 'تبديل غير صالح' };
      }
      if (!outP.activeOnPitch || outP.redCarded || outP.subbedOut) {
        return { ok: false, error: 'اللاعب المختار غير متاح للخروج' };
      }
      if (inP.activeOnPitch || inP.subbedOut) {
        return { ok: false, error: 'لا يمكن إعادة لاعب تم تبديله سابقاً' };
      }
      usedOut.add(pair.outId);
      usedIn.add(pair.inId);
    }

    if (team === 'red') {
      this.redSubsUsed += pairs.length;
      if (!isFreeHalftime) this.redPhasesUsed += 1;
    } else {
      this.blueSubsUsed += pairs.length;
      if (!isFreeHalftime) this.bluePhasesUsed += 1;
    }

    this.isUserPaused = false;

    if (isFreeHalftime) {
      // Halftime sub: instant swap without consuming a match stoppage phase!
      for (const pair of pairs) {
        const outP = this.players.find((p) => p.profile.id === pair.outId)!;
        const inP = this.players.find((p) => p.profile.id === pair.inId)!;
        const outSlot = outP.benchSlotIndex >= 0 ? outP.benchSlotIndex : Math.max(0, inP.benchSlotIndex);
        outP.activeOnPitch = false;
        outP.subbedOut = true;
        outP.hasBall = false;
        outP.benchSlotIndex = inP.benchSlotIndex >= 0 ? inP.benchSlotIndex : outSlot;
        const bp = this.getBenchSeatPos(team, Math.max(0, outP.benchSlotIndex));
        outP.x = bp.x;
        outP.z = bp.z;
        outP.facingAngle = Math.PI / 2;
        outP.specialPose = 'bench_sit';

        inP.activeOnPitch = true;
        inP.isWarmingUp = false;
        inP.stamina = 1.0;
        inP.injured = false;
        inP.limpTimer = 0;
        inP.specialPose = 'none';
        const f = this.getFormationPos(outP.profile);
        inP.x = f.x;
        inP.z = f.z;
        if (team === 'red' && outP.profile.id === this.controlledId) {
          this.coachSubbedUser = true;
          this.pendingUserCoachSub = false;
        }
      }
      this.controlledId = this.getActiveRedStrikerId();
      this.setEvent('تبديلات بين الشوطين', `تم إجراء ${pairs.length} تبديل مجاني بدون استهلاك فرصة توقف`, 'sub');
      this.emitStats(true);
      return { ok: true };
    }

    // Active 5-second 3D substitution animation sequence!
    this.ball.ownerId = null;
    this.ball.vx = 0;
    this.ball.vz = 0;
    this.ball.vy = 0;
    for (const p of this.players) p.hasBall = false;

    const firstOut = this.players.find((p) => p.profile.id === pairs[0].outId)!;
    const firstIn = this.players.find((p) => p.profile.id === pairs[0].inId)!;
    firstIn.isWarmingUp = false;
    if (team === 'red' && firstOut.profile.id === this.controlledId) {
      this.coachSubbedUser = true;
      this.pendingUserCoachSub = false;
    }
    this.activeSubCard = {
      outName: firstOut.profile.nameAr,
      outNumber: firstOut.profile.number,
      inName: firstIn.profile.nameAr,
      inNumber: firstIn.profile.number,
      team,
    };
    this.activeSubCardTimer = 3.0;
    this.activeSubBanner = {
      outName: firstOut.profile.nameAr,
      inName: firstIn.profile.nameAr,
    };
    this.activeSubBannerTimer = 3.0;

    // Live Arabic Commentary announcement via Web Speech API
    matchAudio.speakArabicAnnouncement(`تبديل! خروج اللاعب ${firstOut.profile.nameAr} ودخول اللاعب ${firstIn.profile.nameAr}`);

    const fourth = this.officials.find((o) => o.roleKind === 'ref_fourth');
    if (fourth?.rig.boardCtx && fourth.rig.boardTexture) {
      const addedMin = this.half === 1 ? 2 : 4;
      drawFourthOfficialBoard(fourth.rig.boardCtx, firstOut.profile.number, firstIn.profile.number, addedMin);
      fourth.rig.boardTexture.needsUpdate = true;
    }
    this.fourthBoardTimer = 5.0;
    this.refAction = 'sub';
    this.refActionTimer = 4.5;
    matchAudio.playWhistle('short');

    if (firstOut.playedWellScore > 0.5 && team === 'red') {
      matchAudio.playCrowdRoar(0.55, 2.6);
      this.crowdChant = `تحية الجماهير للنجم ${firstOut.profile.nameAr}!`;
    }

    this.activeSubSeq = {
      team,
      timer: 5.0,
      pairs,
      handshakePlayed: false,
    };
    this.phase = 'paused_sub';
    this.setEvent(
      `تبديل! ${team === 'red' ? this.redTeamName : this.blueTeamName}`,
      `خروج ${firstOut.profile.nameAr} ودخول ${firstIn.profile.nameAr}`,
      'sub'
    );
    this.emitStats(true);
    return { ok: true };
  }

  private endHalfOrFulltime() {
    matchAudio.playWhistle('double');
    this.ball.ownerId = null;
    this.ball.vx = 0;
    this.ball.vz = 0;
    this.ball.vy = 0;
    for (const p of this.players) {
      p.hasBall = false;
      p.specialPose = p.activeOnPitch ? 'none' : p.isWarmingUp ? 'sideline_warmup' : 'bench_sit';
    }

    if (this.half === 1) {
      this.phase = 'paused_halftime';
      this.halftimeDrinkShown = this.weather === 'sunny';
      this.pauseResumeTimer = this.weather === 'sunny' ? 5.0 : 3.2;
      this.refAction = 'halftime';
      this.refActionTimer = 3.2;
      this.setEvent(
        `نهاية الشوط الأول - ${this.redTeamName} ${this.redScore} - ${this.blueScore} ${this.blueTeamName}`,
        this.weather === 'sunny' ? 'استراحة شرب المياه 💧 والعودة لغرفة الملابس' : 'اللاعبون يتجهون إلى غرفة الملابس',
        'halftime'
      );
    } else if (this.half === 2 && this.redScore === this.blueScore && !this.isExtraTime) {
      this.isExtraTime = true;
      this.half = 3;
      this.resetKickoff('red');
      this.phase = 'prematch';
      this.pauseResumeTimer = 2.0;
      this.refAction = 'kickoff';
      this.refActionTimer = 2.4;
      this.setEvent(
        'الأشواط الإضافية!',
        'التعادل يحسم اللجوء لوقت إضافي — تبديل إضافي وفرصة توقف رابعة متاحة',
        'kickoff'
      );
    } else if (this.half === 3) {
      this.half = 4;
      this.resetKickoff('blue');
      this.phase = 'prematch';
      this.pauseResumeTimer = 1.6;
      this.setEvent(
        'الشوط الإضافي الثاني',
        `١٥ دقيقة أخيرة حاسمة بين ${this.redTeamName} و${this.blueTeamName}`,
        'kickoff'
      );
    } else {
      this.phase = 'paused_fulltime';
      this.pauseResumeTimer = 0;
      this.fulltimeSeqTimer = 0;
      this.fulltimeStage = 'losing';
      const summary = this.getMatchFinishSummary();
      this.motmOverlayCache = {
        nameAr: summary.motmNameAr ?? 'نجم المباراة',
        clubNameAr: summary.motmClubNameAr ?? this.redTeamName,
        rating: summary.motmRating ?? summary.userRating,
        goals: summary.motmGoals ?? 0,
        assists: summary.motmAssists ?? 0,
        isUser: Boolean(summary.motmIsUser),
      };
      const motmCandidate = this.players.find(
        (p) => p.activeOnPitch && p.profile.nameAr === summary.motmNameAr
      ) ?? this.players.find((p) => p.profile.id === this.controlledId) ?? this.players[0];
      this.motmPlayerId = motmCandidate?.profile.id ?? null;

      const losingTeam: TeamId =
        this.redScore === this.blueScore ? 'blue' : this.redScore > this.blueScore ? 'blue' : 'red';
      const sadPoses: PlayerSpecialPose[] = ['sad_head_down', 'sad_waist', 'sad_head_shake', 'sad_sit'];
      let sadIdx = 0;
      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        p.vx = 0;
        p.vz = 0;
        p.speed = 0;
        if (p.profile.team === losingTeam) {
          p.specialPose = sadPoses[sadIdx % sadPoses.length];
          sadIdx += 1;
        } else {
          p.specialPose = 'win_celebrate';
        }
      }

      this.pitchAssets.stadium.setPhotographerMode('fulltime', 0, 0);
      this.refAction = 'halftime';
      this.refActionTimer = 3.5;
      this.setEvent(
        'نهاية المباراة',
        `النتيجة النهائية: ${this.redTeamName} ${this.redScore} - ${this.blueScore} ${this.blueTeamName}`,
        'halftime'
      );
      this.launchConfig?.onMatchFinish?.(summary);
      this.matchFinishEmitted = true;
    }
    this.emitStats(true);
  }

  private setEvent(title: string, detail: string, type: RefereeActionType | 'none') {
    this.lastEventTitle = title;
    this.lastEventDetail = detail;
    this.lastEventType = type;
    this.eventTimestamp = Date.now();
  }

  private findNearestOpponentToBall(): PlayerRuntimeState | null {
    let best: PlayerRuntimeState | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.profile.team !== 'blue' || !p.activeOnPitch || p.profile.role === 'GK') continue;
      const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  // ---- Pass / Shoot / Tackle Mechanics ----

  private getUserAimAngle(user: PlayerRuntimeState): number {
    if (Math.hypot(this.input.moveX, this.input.moveY) > 0.12) {
      return Math.atan2(this.input.moveY, this.input.moveX);
    }
    return this.lastAimAngle ?? user.facingAngle;
  }

  private executeUserPass(power: number): boolean {
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (!user) return false;
    const dist = Math.hypot(user.x - this.ball.x, user.z - this.ball.z);
    const isAirBall = this.ball.y > 0.75;
    if (dist > (isAirBall ? 4.0 : 3.4) && !user.hasBall) return false;
    if (isAirBall && this.ball.y > 3.15) return false;

    const aimAngle = this.getUserAimAngle(user);
    const nx = Math.cos(aimAngle);
    const nz = Math.sin(aimAngle);

    let bestTarget: PlayerRuntimeState | null = null;
    let bestScore = -Infinity;
    for (const mate of this.players) {
      if (mate.profile.team !== user.profile.team || !mate.activeOnPitch || mate.walkingOffRed || mate.profile.id === user.profile.id) continue;
      // Never pass to an offside teammate!
      if (this.isPlayerOffside(mate, 0.05)) continue;
      const dx = mate.x - user.x;
      const dz = mate.z - user.z;
      const d = Math.hypot(dx, dz);
      if (d < 2 || d > 52) continue;
      const align = (dx / d) * nx + (dz / d) * nz;
      const gkPenalty = mate.profile.role === 'GK' ? -2.4 : 0;
      const score = align * 5.2 - d * 0.032 + gkPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    if (!bestTarget) {
      this.setEvent('لا تمرير للتسلل!', 'انتظر عودة الزملاء من التسلل قبل التمرير', 'idle');
      return false;
    }

    const distTarget = Math.hypot(bestTarget.x - user.x, bestTarget.z - user.z);
    const isLongPass = power > 0.72 || distTarget > 24;
    const passSpeed = 14.5 + power * 7.8;
    const wasHeader = isAirBall;
    this.kickPassToTeammate(user, bestTarget, {
      leadMeters: 0.9 + power * 0.7,
      speed: passSpeed,
      lofted: isLongPass,
      playSound: isLongPass ? 0.8 : 0.45,
    });
    user.kickPower = power;
    user.kickType = wasHeader ? 'header' : 'pass';
    user.playedWellScore += 0.4;
    if (user.kickType === 'header') {
      if (user.jumpY < 0.25) user.jumpVy = 3.6;
      matchAudio.playHeader();
    }
    return true;
  }

  private executeUserShoot(power: number): boolean {
    const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
    if (!user) return false;
    const dist = Math.hypot(user.x - this.ball.x, user.z - this.ball.z);
    const isAirBall = this.ball.y > 0.75;
    if (dist > (isAirBall ? 4.2 : 3.4) && !user.hasBall) return false;
    if (isAirBall && this.ball.y > 3.15) return false;

    const attackDir = this.getTeamAttackDir(user.profile.team);
    const goalX = attackDir * HALF_L;
    const aimAngle = this.getUserAimAngle(user);
    const aimZ = THREE.MathUtils.clamp(Math.sin(aimAngle) * 3.32, -3.32, 3.32);
    const dx = goalX - this.ball.x;
    const dz = aimZ - this.ball.z;
    const d = Math.hypot(dx, dz) || 1;

    const normPow = THREE.MathUtils.clamp((power - 0.18) / 0.82, 0, 1);
    const shotBoost = this.launchConfig?.shotBoost ?? 0;
    const speedMs = (19.5 + normPow * 14.5 + shotBoost * 0.55) * BALL_SPEED_SCALE;
    const loft = isAirBall
      ? THREE.MathUtils.clamp(0.45 + normPow * 1.1, 0.35, 1.7)
      : THREE.MathUtils.clamp(0.75 + normPow * 2.95, 0.7, 3.9);

    this.lastKickOffside = null;
    this.activePassTargetId = null;
    this.shotSaveCooldown = 0;
    this.releaseBallFromOwner(user);
    this.ball.vx = (dx / d) * speedMs;
    this.ball.vz = (dz / d) * speedMs;
    this.ball.vy = loft;
    this.ball.spinY = 0;
    this.ball.spinX = d > 22 ? 1.55 : 0.45;

    user.kickTimer = 0.36;
    user.kickPower = power;
    user.kickType = isAirBall ? 'header' : 'shoot';
    user.playedWellScore += 0.6;
    if (user.kickType === 'header') {
      if (user.jumpY < 0.25) user.jumpVy = 3.8;
      matchAudio.playHeader();
    } else {
      matchAudio.playShoot(normPow);
    }
    user.facingAngle = Math.atan2(dz, dx);

    let crashers = 0;
    for (const mate of this.players) {
      if (mate.profile.team === user.profile.team && mate.activeOnPitch && mate.profile.id !== user.profile.id && mate.profile.role !== 'GK') {
        if (mate.profile.role === 'ST' || mate.profile.role === 'LW' || mate.profile.role === 'RW') {
          mate.runTriggerTimer = 2.6;
          crashers++;
          if (crashers >= 2) break;
        }
      }
    }

    return true;
  }

  private sendPlayerOffRed(target: PlayerRuntimeState, detail: string) {
    target.redCarded = true;
    target.walkingOffRed = true;
    target.hasBall = false;
    target.expression = 'angry';
    if (target.profile.id === this.controlledId) {
      this.redCardsUser += 1;
    }
    if (this.ball.ownerId === target.profile.id) {
      this.ball.ownerId = null;
    }
    this.redCards += 1;
    this.refAction = 'red';
    this.refCardKind = 'red';
    this.setEvent('بطاقة حمراء!', detail, 'red');
  }

  private performSlideTackle(player: PlayerRuntimeState) {
    if (player.slideCooldown > 0 || player.stamina < 0.02 || player.walkingOffRed) return;
    player.slideCooldown = 0.9;
    player.stamina = Math.max(0, player.stamina - 0.025);
    player.tackleTimer = 0.48;
    const dx = this.ball.x - player.x;
    const dz = this.ball.z - player.z;
    const d = Math.hypot(dx, dz) || 1;
    player.vx = (dx / d) * 9.2;
    player.vz = (dz / d) * 9.2;
    player.facingAngle = Math.atan2(dz, dx);

    if (this.weather === 'rain') {
      this.pitchAssets.spawnSlideTrail(player.x, player.z, player.facingAngle);
      player.mudFactor = Math.min(1, (player.mudFactor ?? 0) + 0.35);
    }

    const prevOwner = this.players.find((p) => p.profile.id === this.ball.ownerId);
    if (d < 2.8 && prevOwner && prevOwner.profile.role === 'GK' && prevOwner.hasBall) {
      this.fouls += 1;
      player.yellowCards += 1;
      this.yellowCards += 1;
      if (player.profile.id === this.controlledId) this.yellowCardsUser += 1;
      this.refAction = 'yellow';
      this.refCardKind = 'yellow';
      this.refActionTimer = 2.6;
      this.setEvent('بطاقة صفراء!', 'خطأ على التدخل ضد حارس المرمى أثناء إمساكه بالكرة', 'yellow');
      this.beginSetPiece('midfield_foul', prevOwner.profile.team, prevOwner.x, prevOwner.z);
      return;
    }

    if (d < 2.6 && prevOwner && prevOwner.profile.team !== player.profile.team) {
      if (Math.random() < 0.2 && prevOwner.jumpY <= 0.05) {
        prevOwner.jumpVy = 3.6;
        matchAudio.playCrowdOoh();
        return;
      }

      const prevFwdX = Math.cos(prevOwner.facingAngle);
      const prevFwdZ = Math.sin(prevOwner.facingAngle);
      const tackleDirX = dx / d;
      const tackleDirZ = dz / d;
      const dot = prevFwdX * tackleDirX + prevFwdZ * tackleDirZ;
      const foulDotThreshold = this.launchConfig?.refStrictMode ? 0.22 : 0.32;

      if (dot > foulDotThreshold) {
        this.fouls += 1;
        this.crowdMood = 'foul';
        this.crowdMoodTimer = 2.8;
        this.crowdChant = 'اوه! تدخل عنيف وصفارة حكم';
        matchAudio.playCrowdOoh();

        const isStraightRed = dot > 0.65 && Math.random() < (this.launchConfig?.refStrictMode ? 0.38 : 0.28);
        if (isStraightRed) {
          this.sendPlayerOffRed(player, `تدخل خطير بالقدمين من ${player.profile.nameAr} — بطاقة حمراء`);
        } else {
          player.yellowCards += 1;
          this.yellowCards += 1;
          if (player.profile.id === this.controlledId) this.yellowCardsUser += 1;
          if (player.yellowCards >= 2) {
            this.sendPlayerOffRed(player, `البطاقة الصفراء الثانية وطرد ${player.profile.nameAr}`);
          } else {
            this.refAction = 'yellow';
            this.refCardKind = 'yellow';
            this.setEvent('بطاقة صفراء', `تدخل متأخر من ${player.profile.nameAr} (${player.profile.number})`, 'yellow');
          }
        }
        this.refActionTimer = 2.6;

        // Hard foul can injure victim (player holds leg in pain 3s -> forced sub!)
        if (dot > 0.45 && prevOwner.profile.role !== 'GK' && Math.random() < 0.38) {
          prevOwner.injured = true;
          prevOwner.limpTimer = 999;
          this.activeInjuryCard = {
            playerName: prevOwner.profile.nameAr,
            playerNumber: prevOwner.profile.number,
          };
          this.activeInjuryCardTimer = 3.2;
          if (prevOwner.profile.id === this.controlledId) {
            this.pendingUserCoachSub = true;
          }
          if (prevOwner.profile.team === 'red') {
            const benchSub = this.players.find(
              (b) => b.profile.team === 'red' && !b.activeOnPitch && !b.subbedOut && b.profile.role !== 'GK'
            );
            if (benchSub) {
              benchSub.isWarmingUp = true;
              benchSub.specialPose = 'sideline_warmup';
            }
          }
        } else {
          prevOwner.limpTimer = 2.8;
        }

        const awardTeam = prevOwner.profile.team;
        const oppGoalX = this.getTeamAttackDir(awardTeam) * HALF_L;
        const insideOppBox = Math.abs(oppGoalX - prevOwner.x) < 16.5 && Math.abs(prevOwner.z) < 20.16;
        const dGoal = Math.hypot(oppGoalX - prevOwner.x, prevOwner.z);

        if (insideOppBox) {
          this.beginSetPiece('penalty', awardTeam, oppGoalX - this.getTeamAttackDir(awardTeam) * 11, 0, prevOwner.profile.id);
        } else if (dGoal >= 17 && dGoal <= 32) {
          this.beginSetPiece('dangerous_fk', awardTeam, prevOwner.x, prevOwner.z, prevOwner.profile.id);
        } else {
          this.beginSetPiece('midfield_foul', awardTeam, prevOwner.x, prevOwner.z, prevOwner.profile.id);
        }
        return;
      }

      prevOwner.hasBall = false;
      prevOwner.expression = 'angry';
      this.ball.ownerId = null;
      this.ball.vx = tackleDirX * 9.5;
      this.ball.vz = tackleDirZ * 9.5;
      this.ball.vy = 0.35;
      this.ball.lastTeamTouch = player.profile.team;
      this.ball.lastPlayerTouchId = player.profile.id;
      player.lastTouchTime = this.clock.elapsedTime;
      player.playedWellScore += 0.5;
      player.specialPose = 'fallen';
      player.specialPoseTimer = 0.85;
      matchAudio.playControl();
      matchAudio.playCrowdOoh();
    } else if (d < 2.2 && !prevOwner) {
      this.ball.vx = (dx / d) * 10.5;
      this.ball.vz = (dz / d) * 10.5;
      this.ball.vy = 0.4;
      this.ball.lastTeamTouch = player.profile.team;
      this.ball.lastPlayerTouchId = player.profile.id;
      player.specialPose = 'fallen';
      player.specialPoseTimer = 0.85;
      matchAudio.playControl();
    }
  }

  private recordPassOffsideSnapshot(passer: PlayerRuntimeState) {
    const attackDir = this.getTeamAttackDir(passer.profile.team);
    const offsideLineX = this.getOffsideLineX(passer.profile.team);
    const offsideIds: string[] = [];
    for (const mate of this.players) {
      if (mate.profile.team !== passer.profile.team || !mate.activeOnPitch || mate.walkingOffRed) continue;
      if (mate.profile.id === passer.profile.id || mate.profile.role === 'GK') continue;
      const inOppHalf = mate.x * attackDir > 0.1;
      const aheadOfBall = (mate.x - this.ball.x) * attackDir > 0.25;
      const pastSecondLastDef = (mate.x - offsideLineX) * attackDir > 0.35;
      if (inOppHalf && aheadOfBall && pastSecondLastDef) {
        offsideIds.push(mate.profile.id);
      }
    }
    if (offsideIds.length > 0) {
      this.lastKickOffside = {
        team: passer.profile.team,
        offsidePlayerIds: offsideIds,
        spotX: this.ball.x,
        spotZ: this.ball.z,
        expiresAt: this.clock.elapsedTime + 4.2,
      };
    } else {
      this.lastKickOffside = null;
    }
  }

  private triggerAutomaticOffside(offender: PlayerRuntimeState, customTitle?: string) {
    const oppTeam: TeamId = offender.profile.team === 'red' ? 'blue' : 'red';
    matchAudio.playWhistle('short');
    this.offsides += 1;
    this.phase = 'paused_offside';
    this.pauseResumeTimer = 2.0;
    this.refAction = 'offside';
    this.refActionTimer = 2.4;
    this.line1Signal = 'offside';
    this.line2Signal = 'offside';
    this.ball.ownerId = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.lastKickOffside = null;

    const spotX = THREE.MathUtils.clamp(offender.x, -HALF_L + 4, HALF_L - 4);
    const spotZ = THREE.MathUtils.clamp(offender.z, -HALF_W + 3, HALF_W - 3);
    this.offsideFreeKickPending = { team: oppTeam, x: spotX, z: spotZ };

    let defHands = 0;
    for (const p of this.players) {
      p.hasBall = false;
      if (p.profile.id === offender.profile.id) {
        p.specialPose = 'hand_up';
        p.specialPoseTimer = 1.8;
      } else if (p.profile.team === oppTeam && p.profile.role !== 'GK' && defHands < 2) {
        p.specialPose = 'hand_up';
        p.specialPoseTimer = 1.8;
        defHands++;
      }
    }
    this.setEvent(
      customTitle ?? 'تسلل!',
      `حكم الراية يرفع الراية — ركلة حرة غير مباشرة لصالح ${oppTeam === 'red' ? this.redTeamName : this.blueTeamName}`,
      'offside'
    );
    this.emitStats(true);
  }

  private releaseBallFromOwner(player: PlayerRuntimeState) {
    player.hasBall = false;
    player.lastTouchTime = this.clock.elapsedTime;
    this.ball.ownerId = null;
    this.ball.lastTeamTouch = player.profile.team;
    this.ball.lastPlayerTouchId = player.profile.id;
  }

  // ---- Set-Piece Setup & Automation (Throw-in, Midfield Foul, Dangerous FK, Penalty, Corner) ----

  private beginSetPiece(
    kind: 'throwin' | 'midfield_foul' | 'dangerous_fk' | 'penalty' | 'corner' | 'goalkick',
    team: TeamId,
    spotX: number,
    spotZ: number,
    fouledId?: string
  ) {
    this.ball.ownerId = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spinY = 0;
    this.ball.spinX = 0;
    this.ball.x = spotX;
    this.ball.y = this.ball.radius;
    this.ball.z = spotZ;
    this.lastKickOffside = null;
    this.isChargingPass = false;
    this.isChargingShoot = false;
    this.queuedAction = null;

    for (const p of this.players) {
      p.hasBall = false;
      p.tackleTimer = 0;
      p.specialPose = p.profile.id === fouledId ? 'fallen_pain' : 'none';
      p.specialPoseTimer = p.profile.id === fouledId ? 3.2 : 0;
    }

    this.controlledId = this.getActiveRedStrikerId();
    const oppTeam: TeamId = team === 'red' ? 'blue' : 'red';
    const teammates = this.players
      .filter((p) => p.profile.team === team && p.activeOnPitch && !p.walkingOffRed && p.profile.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - spotX, a.z - spotZ) - Math.hypot(b.x - spotX, b.z - spotZ));
    const opponents = this.players
      .filter((p) => p.profile.team === oppTeam && p.activeOnPitch && !p.walkingOffRed && p.profile.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - spotX, a.z - spotZ) - Math.hypot(b.x - spotX, b.z - spotZ));
    const ownGk = this.players.find((p) => p.profile.team === team && p.activeOnPitch && p.profile.role === 'GK');
    const oppGk = this.players.find((p) => p.profile.team === oppTeam && p.activeOnPitch && p.profile.role === 'GK');

    // Pick taker: nearest teammate, GK for goal kick, or top winger for penalty/dangerous FK.
    // For Corner kick, ALWAYS pick an AI outfield player (NEVER the user's controlled striker!) so AI lifts the ball.
    let taker = kind === 'goalkick' ? ownGk : teammates[0];
    if (kind === 'corner') {
      const preferredWing = teammates.find(
        (p) => p.profile.id !== this.controlledId && (p.profile.role === 'RW' || p.profile.role === 'LW' || p.profile.role === 'RM' || p.profile.role === 'LM')
      );
      const aiOutfieldMate =
        preferredWing ||
        teammates.find((p) => p.profile.id !== this.controlledId && p.profile.role !== 'GK');
      if (aiOutfieldMate) taker = aiOutfieldMate;
    }
    if (team === 'red' && (kind === 'penalty' || kind === 'dangerous_fk')) {
      const salah = teammates.find((p) => p.profile.id === 'red_11' && p.profile.id !== fouledId);
      if (salah) taker = salah;
    }
    const others = teammates.filter((p) => p.profile.id !== taker?.profile.id);

    if (kind === 'throwin') {
      this.phase = 'paused_throw';
      this.refAction = 'idle';
      this.line1Signal = spotZ > 0 ? 'side' : 'down';
      this.line2Signal = spotZ < 0 ? 'side' : 'down';
      this.refActionTimer = 2.2;
      matchAudio.playWhistle('short');
      this.setEvent(
        'رمية تماس',
        `رمية تماس لصالح ${team === 'red' ? this.redTeamName : this.blueTeamName} — اللاعبون يتحركون للاستلام والرقابة`,
        'idle'
      );
      this.activeSetPiece = {
        kind,
        team,
        x: spotX,
        z: spotZ,
        takerId: taker?.profile.id ?? '',
        timer: 2.1,
        phase: 'setup',
        postKickTimer: 0,
        receiverIds: others.slice(0, 3).map((p) => p.profile.id),
        markerIds: opponents.slice(0, 3).map((p) => p.profile.id),
        wallIds: [],
        boxIds: [],
        screenIds: [],
        gkId: oppGk?.profile.id,
      };
    } else if (kind === 'goalkick') {
      const dir = this.getTeamAttackDir(team);
      const ownGoalX = -dir * HALF_L;
      const gkSpotX = ownGoalX + dir * 5.5;
      const gkSpotZ = THREE.MathUtils.clamp(spotZ, -5.0, 5.0);
      this.ball.x = gkSpotX;
      this.ball.y = this.ball.radius;
      this.ball.z = gkSpotZ;

      const gkDefs = others
        .filter((p) => p.profile.role === 'LB' || p.profile.role === 'LCB' || p.profile.role === 'RCB' || p.profile.role === 'RB')
        .slice(0, 2);
      const longMid =
        others.find((p) => p.profile.role === 'ST') ||
        others.find((p) => p.profile.role === 'RCM' || p.profile.role === 'LCM') ||
        others[2];
      const gkReceivers = [...gkDefs.map((d) => d.profile.id)];
      if (longMid && !gkReceivers.includes(longMid.profile.id)) {
        gkReceivers.push(longMid.profile.id);
      }

      if (ownGk) {
        ownGk.x = gkSpotX - dir * 0.55;
        ownGk.z = gkSpotZ;
        ownGk.vx = 0;
        ownGk.vz = 0;
        ownGk.speed = 0;
        ownGk.facingAngle = dir === 1 ? 0 : Math.PI;
        ownGk.specialPose = 'gk_ready';
      }

      this.phase = 'paused_goalkick';
      this.refAction = 'idle';
      this.refActionTimer = 1.6;
      matchAudio.playWhistle('short');
      this.setEvent(
        'ضربة مرمى',
        `الحارس يستعد لتنفيذ ضربة المرمى لصالح ${team === 'red' ? this.redTeamName : this.blueTeamName} — الخصوم خارج منطقة الجزاء`,
        'idle'
      );
      this.activeSetPiece = {
        kind,
        team,
        x: gkSpotX,
        z: gkSpotZ,
        takerId: ownGk?.profile.id ?? '',
        timer: 2.0,
        phase: 'setup',
        postKickTimer: 0,
        receiverIds: gkReceivers,
        markerIds: [],
        wallIds: [],
        boxIds: [],
        screenIds: [],
        gkId: ownGk?.profile.id,
      };
    } else if (kind === 'midfield_foul') {
      this.phase = 'paused_foul';
      this.refAction = 'foul';
      this.refActionTimer = 2.4;
      this.crowdMood = 'foul';
      this.crowdMoodTimer = 2.2;
      this.crowdChant = 'صافرة الجمهور احتجاجاً على الخطأ';
      matchAudio.playWhistle('long');
      this.setEvent(
        'خطأ في وسط الملعب',
        `ركلة حرة لصالح ${team === 'red' ? this.redTeamName : this.blueTeamName} — تراجع الدفاع ٩.١٥ متر`,
        'foul'
      );
      this.activeSetPiece = {
        kind,
        team,
        x: spotX,
        z: spotZ,
        takerId: taker?.profile.id ?? '',
        fouledId,
        timer: fouledId ? 3.2 : 1.7,
        phase: 'setup',
        postKickTimer: 0,
        receiverIds: others.slice(0, 3).map((p) => p.profile.id),
        markerIds: opponents.slice(0, 4).map((p) => p.profile.id),
        wallIds: [],
        boxIds: [],
        screenIds: [],
        gkId: oppGk?.profile.id,
      };
    } else if (kind === 'dangerous_fk') {
      this.phase = 'paused_foul';
      this.refAction = 'foul';
      this.refActionTimer = 2.8;
      this.crowdMood = 'home_attack';
      this.crowdMoodTimer = 2.8;
      this.crowdChant = 'ركلة حرة خطيرة على حدود منطقة الجزاء!';
      matchAudio.playWhistle('long');
      this.setEvent(
        'ركلة حرة خطيرة!',
        `حائط من ٤ لاعبين — ${taker?.profile.nameAr ?? ''} يستعد للتسديد اللولبي`,
        'foul'
      );
      this.activeSetPiece = {
        kind,
        team,
        x: spotX,
        z: spotZ,
        takerId: taker?.profile.id ?? '',
        fouledId,
        timer: fouledId ? 3.2 : 2.3,
        phase: 'setup',
        postKickTimer: 0,
        receiverIds: [],
        markerIds: [],
        wallIds: opponents.slice(0, 4).map((p) => p.profile.id),
        screenIds: others.slice(0, 2).map((p) => p.profile.id),
        boxIds: others.slice(2, 4).map((p) => p.profile.id),
        reboundId: others[4]?.profile.id,
        gkId: oppGk?.profile.id,
      };
    } else if (kind === 'penalty') {
      this.phase = 'paused_penalty';
      this.refAction = 'penalty';
      this.refActionTimer = 3.0;
      this.crowdMood = 'home_attack';
      this.crowdMoodTimer = 3.2;
      this.crowdChant = 'ضربة جزاء! ترقب كبير في المدرجات';
      matchAudio.playWhistle('long');
      this.setEvent(
        'ضربة جزاء!',
        `الحكم يشير لنقطة الـ١١ متر — ${taker?.profile.nameAr ?? ''} أمام الحارس`,
        'penalty'
      );
      this.activeSetPiece = {
        kind,
        team,
        x: spotX,
        z: 0,
        takerId: taker?.profile.id ?? '',
        fouledId,
        timer: fouledId ? 3.2 : 2.2,
        phase: 'setup',
        postKickTimer: 0,
        receiverIds: [],
        markerIds: [],
        wallIds: [],
        boxIds: [],
        screenIds: [],
        gkId: oppGk?.profile.id,
      };
    } else {
      // FIFA Corner kick! Exact inside-arc placement, 5 attackers in box, 6 defenders + 2 posts + 1 edge, GK middle!
      this.phase = 'paused_corner';
      this.refAction = 'idle';
      this.line1Signal = 'corner';
      this.line2Signal = 'corner';
      this.refActionTimer = 2.6;
      this.crowdMood = 'home_attack';
      this.crowdMoodTimer = 3.0;
      this.crowdChant = team === 'red' ? `ركنية خطيرة لـ ${this.redTeamName}!` : `ركنية خطيرة لـ ${this.blueTeamName}!`;
      this.pitchAssets.stadium.setPhotographerMode('corner', spotX, spotZ);
      matchAudio.playWhistle('short');

      // Ensure ball sits strictly INSIDE the white corner arc
      const sideSign = Math.sign(spotX || 1);
      const zSign = Math.sign(spotZ || 1);
      const safeCornerX = sideSign * (HALF_L - 0.15);
      const safeCornerZ = zSign * (HALF_W - 0.15);
      this.ball.x = safeCornerX;
      this.ball.z = safeCornerZ;
      this.ball.y = this.ball.radius;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.vz = 0;

      // Pick taker (for red team, let the user's controlled player or winger take the corner!)
      const cornerTaker =
        team === 'red'
          ? (this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch) ?? taker)
          : taker;
      const boxTeammates = this.players.filter(
        (p) => p.profile.team === team && p.activeOnPitch && !p.walkingOffRed && p.profile.role !== 'GK' && p.profile.id !== cornerTaker?.profile.id
      );
      const cornerBoxIds = boxTeammates.slice(0, 5).map((p) => p.profile.id);
      const cornerReboundId = boxTeammates[5]?.profile.id;
      const oppOutfield = opponents.filter((p) => p.profile.role !== 'GK');

      if (team === 'red') {
        this.cornerAimLabel = 'نقطة الجزاء';
        this.userSetPiecePrompt = 'وجّه بالاتجاه (يمين=القائم البعيد، يسار=القريب، فوق=المنتصف، تحت=قصيرة) واضغط «تمرير»';
        this.setEvent(
          `ضربة ركنية لـ ${this.redTeamName}`,
          'وجّه الركنية داخل الصندوق واضغط «تمرير» لتنفيذها',
          'idle'
        );
      } else {
        this.cornerAimLabel = null;
        this.userSetPiecePrompt = `ركنية لـ ${this.blueTeamName} — دافع داخل منطقة الجزاء`;
        this.setEvent(
          `ضربة ركنية لـ ${this.blueTeamName}`,
          'حارس المرمى والدفاع متمركزون في منطقة الجزاء',
          'idle'
        );
      }

      this.activeSetPiece = {
        kind,
        team,
        x: safeCornerX,
        z: safeCornerZ,
        takerId: cornerTaker?.profile.id ?? '',
        timer: team === 'red' ? 0.9 : 1.6,
        phase: 'setup',
        postKickTimer: 0,
        receiverIds: cornerReboundId ? [cornerReboundId] : [],
        markerIds: oppOutfield.slice(0, 9).map((p) => p.profile.id), // 6 markers + 2 posts + 1 outside box
        wallIds: [],
        boxIds: cornerBoxIds, // 5 attackers inside box
        reboundId: cornerReboundId,
        screenIds: [],
        gkId: oppGk?.profile.id,
      };
      this.cornerForceTimer = team === 'red' ? 12.0 : 2.6;
    }
    this.emitStats(true);
  }

  private stepSetPiece(dt: number, elapsed: number) {
    const sp = this.activeSetPiece;
    if (!sp) return;

    const attackDir = this.getTeamAttackDir(sp.team);
    const oppGoalX = attackDir * HALF_L;
    const taker = this.players.find((p) => p.profile.id === sp.takerId);

    if (sp.phase === 'setup') {
      sp.timer -= dt;
      if (sp.kind === 'corner') {
        this.cornerForceTimer -= dt;
        // Hard safety fallback: corner ALWAYS kicks cleanly and never freezes!
        if (this.cornerForceTimer <= 0) {
          this.executeSetPieceKick('auto', 0.88);
          return;
        }
      }
    }

    for (const p of this.players) {
      if (!p.activeOnPitch) continue;
      this.tickPlayerTimers(p, dt);
      if (p.specialPose === 'fallen_pain' && p.specialPoseTimer <= 0) {
        p.specialPose = p.injured ? 'limp' : 'limp';
        p.specialPoseTimer = p.injured ? 999 : 1.6;
      } else if (p.specialPose === 'fallen' && p.specialPoseTimer <= 0) {
        p.specialPose = 'none';
      }
      if (p.specialPose === 'fallen_pain' || p.specialPose === 'fallen') {
        p.vx = 0;
        p.vz = 0;
        p.speed = 0;
        continue;
      }

      // CRITICAL FIFA GOALKEEPER RULE FOR ALL SET PIECES:
      // Neither goalkeeper EVER leaves his own goal/box or wanders across the pitch!
      if (p.profile.role === 'GK') {
        const gkDir = this.getTeamAttackDir(p.profile.team);
        const gkOwnGoalX = -gkDir * HALF_L;

        if (sp.kind === 'goalkick' && p.profile.id === sp.takerId) {
          this.ball.x = sp.x;
          this.ball.y = this.ball.radius;
          this.ball.z = sp.z;
          const standX = sp.x - attackDir * 0.55;
          const dSpot = Math.hypot(p.x - standX, p.z - sp.z);
          if (dSpot > 0.45) {
            this.steerPlayerToward(p, standX, sp.z, 6.0, dt, elapsed);
          } else {
            p.x = standX;
            p.z = sp.z;
            p.vx = 0;
            p.vz = 0;
            p.speed = 0;
            p.specialPose = 'gk_ready';
          }
          p.facingAngle = gkDir === 1 ? 0 : Math.PI;
          this.clampGoalkeeperToOwnBox(p, 7.5, 5.8);
        } else if (sp.kind === 'corner' && p.profile.id === sp.gkId) {
          // Defending GK stays strictly on his own goal line inside 6-yard box!
          const standZ = THREE.MathUtils.clamp(Math.sign(sp.z || 1) * 1.1, -2.5, 2.5);
          this.steerPlayerToward(p, gkOwnGoalX + gkDir * 1.1, standZ, 6.0, dt, elapsed);
          p.facingAngle = Math.atan2(sp.z - p.z, sp.x - p.x);
          p.specialPose = 'gk_ready';
          this.clampGoalkeeperToOwnBox(p, 4.5, 4.0);
        } else if (sp.kind === 'dangerous_fk' && p.profile.id === sp.gkId) {
          const coverSide = sp.z >= 0 ? -1.8 : 1.8;
          this.steerPlayerToward(p, gkOwnGoalX + gkDir * 0.8, coverSide, 5.5, dt, elapsed);
          p.facingAngle = gkDir === 1 ? 0 : Math.PI;
          p.specialPose = 'gk_ready';
          this.clampGoalkeeperToOwnBox(p, 4.5, 4.0);
        } else if (sp.kind === 'penalty' && p.profile.id === sp.gkId) {
          const swayZ = Math.sin(elapsed * 4.5) * 2.1;
          this.steerPlayerToward(p, gkOwnGoalX + gkDir * 0.25, swayZ, 5.5, dt, elapsed);
          p.facingAngle = gkDir === 1 ? 0 : Math.PI;
          p.specialPose = 'gk_ready';
          this.clampGoalkeeperToOwnBox(p, 2.0, 3.6);
        } else {
          // Any non-involved GK (e.g. attacking GK on corner/FK/penalty, both GKs on throw-in/foul):
          // stays strictly in middle of HIS OWN goal!
          this.steerPlayerToward(p, gkOwnGoalX + gkDir * 1.0, 0, 5.5, dt, elapsed);
          p.facingAngle = gkDir === 1 ? 0 : Math.PI;
          p.specialPose = 'gk_ready';
          this.clampGoalkeeperToOwnBox(p, 4.5, 4.0);
        }
        continue;
      }

      if (sp.kind === 'goalkick') {
        const ownGoalX = -attackDir * HALF_L;
        // Keep ball strictly on 6-yard goal-kick spot until kicked
        this.ball.x = sp.x;
        this.ball.y = this.ball.radius;
        this.ball.z = sp.z;

        if (sp.receiverIds.slice(0, 2).includes(p.profile.id)) {
          // 2 defenders stand at edge of penalty box, left and right, to receive short goal kick
          const rIdx = sp.receiverIds.indexOf(p.profile.id);
          const defX = ownGoalX + attackDir * 16.5;
          const defZ = rIdx === 0 ? -12.0 : 12.0;
          this.steerPlayerToward(p, defX, defZ, 6.5, dt, elapsed);
          if (Math.hypot(p.x - defX, p.z - defZ) < 0.8) {
            p.facingAngle = Math.atan2(sp.z - p.z, sp.x - p.x);
          }
        } else if (p.profile.team !== sp.team) {
          // ALL opponents MUST stay OUTSIDE penalty box (16.5m depth, 20.16m half-width) until kicked!
          const f = this.getFormationPos(p.profile);
          const inBoxZone = Math.abs(f.x - ownGoalX) < 19.0 && Math.abs(f.z) < 22.0;
          const tx = inBoxZone ? ownGoalX + attackDir * 20.5 : f.x;
          const tz = f.z;
          this.steerPlayerToward(p, tx, tz, 7.2, dt, elapsed);
        } else if (p.profile.id === this.controlledId && Math.hypot(this.input.moveX, this.input.moveY) > 0.1) {
          this.updateUserPlayer(p, dt, elapsed);
        } else {
          // Midfielders and forwards wait in midfield positions
          const f = this.getFormationPos(p.profile);
          const minMidX = Math.abs(f.x - ownGoalX) < 26 ? ownGoalX + attackDir * 26 : f.x;
          this.steerPlayerToward(p, minMidX, f.z, 5.5, dt, elapsed);
        }
      } else if (sp.kind === 'throwin') {
        const zSign = Math.sign(sp.z || 1);
        const insideZ = sp.z - zSign * 0.45;
        if (p.profile.id === sp.takerId) {
          const targetZ = zSign * (HALF_W + 0.25);
          this.steerPlayerToward(p, sp.x, targetZ, 7.6, dt, elapsed);
          if (Math.hypot(p.x - sp.x, p.z - targetZ) < 1.1) {
            p.specialPose = 'throw_hold';
            if (sp.phase === 'ready' && Math.hypot(this.input.moveX, this.input.moveY) > 0.14) {
              p.facingAngle = Math.atan2(this.input.moveY, this.input.moveX);
            } else {
              p.facingAngle = zSign > 0 ? -Math.PI / 2 : Math.PI / 2;
            }
            this.ball.x = p.x;
            this.ball.z = p.z;
            this.ball.y = 2.02;
          }
        } else if (sp.receiverIds.includes(p.profile.id)) {
          const rIdx = sp.receiverIds.indexOf(p.profile.id);
          const sway = Math.sin(elapsed * 2.6 + rIdx * 2) * 1.9;
          let tx = sp.x;
          let tz = insideZ - zSign * 6.5;
          if (rIdx === 0) {
            tx = sp.x + attackDir * 5.8 + sway;
            tz = insideZ - zSign * 5.8;
          } else if (rIdx === 1) {
            tx = sp.x - attackDir * 5.0 - sway;
            tz = insideZ - zSign * 7.8;
          } else {
            tx = sp.x + attackDir * 14.5;
            tz = insideZ - zSign * 3.8 + sway * 0.7;
          }
          this.steerPlayerToward(p, THREE.MathUtils.clamp(tx, -HALF_L + 4, HALF_L - 4), THREE.MathUtils.clamp(tz, -HALF_W + 2, HALF_W - 2), 6.2, dt, elapsed);
        } else if (sp.markerIds.includes(p.profile.id)) {
          const mIdx = sp.markerIds.indexOf(p.profile.id);
          if (mIdx < 2 && sp.receiverIds[mIdx]) {
            const rec = this.players.find((r) => r.profile.id === sp.receiverIds[mIdx]);
            if (rec) {
              this.steerPlayerToward(p, rec.x - attackDir * 1.4, rec.z - zSign * 1.3, 6.4, dt, elapsed);
            }
          } else {
            this.steerPlayerToward(p, sp.x, insideZ - zSign * 2.35, 5.8, dt, elapsed);
          }
        } else {
          const f = this.getFormationPos(p.profile);
          const shiftX = THREE.MathUtils.clamp(f.x * 0.4 + sp.x * 0.45, -HALF_L + 6, HALF_L - 6);
          const shiftZ = THREE.MathUtils.clamp(f.z * 0.5 + sp.z * 0.35, -HALF_W + 4, HALF_W - 4);
          this.steerPlayerToward(p, shiftX, shiftZ, 4.4, dt, elapsed);
        }
      } else if (sp.kind === 'midfield_foul') {
        if (p.profile.id === sp.takerId) {
          this.steerPlayerToward(p, sp.x - attackDir * 1.0, sp.z, 6.8, dt, elapsed);
          if (sp.phase === 'ready' && Math.hypot(this.input.moveX, this.input.moveY) > 0.14) {
            p.facingAngle = Math.atan2(this.input.moveY, this.input.moveX);
          } else {
            p.facingAngle = attackDir === 1 ? 0 : Math.PI;
          }
        } else if (p.profile.team !== sp.team) {
          const dx = p.x - sp.x;
          const dz = p.z - sp.z;
          const d = Math.hypot(dx, dz) || 1;
          if (d < 9.5) {
            this.steerPlayerToward(p, sp.x + (dx / d) * 10.5, sp.z + (dz / d) * 10.5, 7.2, dt, elapsed);
          } else {
            const f = this.getFormationPos(p.profile);
            this.steerPlayerToward(p, f.x, f.z, 4.2, dt, elapsed);
          }
        } else if (sp.receiverIds.includes(p.profile.id)) {
          const idx = sp.receiverIds.indexOf(p.profile.id);
          const sway = Math.sin(elapsed * 2 + idx) * 1.5;
          const tx = idx === 2 ? sp.x + attackDir * 22 : sp.x + attackDir * (9 + idx * 4);
          const tz = (idx === 0 ? sp.z - 8 : idx === 1 ? sp.z + 8 : sp.z * 0.4) + sway;
          this.steerPlayerToward(p, THREE.MathUtils.clamp(tx, -HALF_L + 5, HALF_L - 5), THREE.MathUtils.clamp(tz, -HALF_W + 3, HALF_W - 3), 6.2, dt, elapsed);
        } else {
          const f = this.getFormationPos(p.profile);
          this.steerPlayerToward(p, f.x, f.z, 4.0, dt, elapsed);
        }
      } else if (sp.kind === 'dangerous_fk') {
        const gdx = oppGoalX - sp.x;
        const gdz = 0 - sp.z;
        const gd = Math.hypot(gdx, gdz) || 1;
        const gnx = gdx / gd;
        const gnz = gdz / gd;
        const perpX = -gnz;
        const perpZ = gnx;

        if (p.profile.id === sp.takerId) {
          const distBack = sp.timer < 0.55 ? 0.55 : 2.3;
          this.steerPlayerToward(p, sp.x - gnx * distBack, sp.z - gnz * distBack, 6.8, dt, elapsed);
          p.facingAngle = Math.atan2(gnz + this.input.moveY * 0.18, gnx);
        } else if (sp.wallIds.includes(p.profile.id)) {
          const wIdx = sp.wallIds.indexOf(p.profile.id);
          const offset = (wIdx - 1.5) * 0.56;
          const wx = sp.x + gnx * 9.15 + perpX * offset;
          const wz = sp.z + gnz * 9.15 + perpZ * offset;
          this.steerPlayerToward(p, wx, wz, 7.2, dt, elapsed);
          p.facingAngle = Math.atan2(-gnz, -gnx);
          if (Math.hypot(p.x - wx, p.z - wz) < 0.9) {
            p.specialPose = 'wall_cover';
          }
        } else if (sp.screenIds.includes(p.profile.id)) {
          const sIdx = sp.screenIds.indexOf(p.profile.id);
          const sx = sp.x + gnx * 8.6 + perpX * (sIdx === 0 ? -2.1 : 2.1);
          const sz = sp.z + gnz * 8.6 + perpZ * (sIdx === 0 ? -2.1 : 2.1);
          this.steerPlayerToward(p, sx, sz, 6.5, dt, elapsed);
        } else if (sp.boxIds.includes(p.profile.id)) {
          const bIdx = sp.boxIds.indexOf(p.profile.id);
          this.steerPlayerToward(p, oppGoalX - attackDir * 10, bIdx === 0 ? -3.5 : 3.5, 6.8, dt, elapsed);
        } else if (p.profile.id === sp.reboundId) {
          this.steerPlayerToward(p, oppGoalX - attackDir * 17.5, 0, 6.0, dt, elapsed);
        } else if (p.profile.team !== sp.team) {
          this.steerPlayerToward(p, oppGoalX - attackDir * 11, (p.profile.number % 5) - 2, 6.0, dt, elapsed);
        } else {
          const f = this.getFormationPos(p.profile);
          this.steerPlayerToward(p, f.x, f.z, 4.2, dt, elapsed);
        }
      } else if (sp.kind === 'penalty') {
        const spotX = sp.x;
        if (p.profile.id === sp.takerId) {
          const distBack = sp.timer < 0.6 ? 0.55 : 3.0;
          this.steerPlayerToward(p, spotX - attackDir * distBack, 0, 6.8, dt, elapsed);
          p.facingAngle = attackDir === 1 ? 0 : Math.PI;
        } else {
          const edgeX = oppGoalX - attackDir * 18.2;
          const slotZ = ((p.profile.number % 7) - 3) * 3.8;
          const clampZ = Math.abs(slotZ) < 8.5 ? Math.sign(slotZ || 1) * 9.5 : slotZ;
          this.steerPlayerToward(p, edgeX - (p.profile.team === sp.team ? attackDir * 2.2 : 0), clampZ, 7.2, dt, elapsed);
        }
      } else if (sp.kind === 'corner') {
        const zSign = Math.sign(sp.z || 1);
        // Live aim indicator label updated from user joystick
        if (sp.team === 'red') {
          const mx = this.input.moveX;
          const my = this.input.moveY;
          if (my > 0.45) this.cornerAimLabel = 'ركنية قصيرة (داخل الملعب)';
          else if (mx < -0.35) this.cornerAimLabel = 'القائم القريب';
          else if (mx > 0.35) this.cornerAimLabel = 'القائم البعيد';
          else this.cornerAimLabel = 'نقطة الجزاء';
        }
        if (p.profile.id === sp.takerId) {
          // Corner taker stands ~2m behind the ball outside pitch facing the penalty box!
          const standX = sp.x + attackDir * 1.45;
          const standZ = sp.z + zSign * 1.45;
          this.steerPlayerToward(p, standX, standZ, 8.2, dt, elapsed);
          p.facingAngle = Math.atan2(-sp.z, oppGoalX - attackDir * 10 - sp.x);
        } else if (sp.boxIds.includes(p.profile.id)) {
          // 5 Attackers spread ~2m apart inside opponent box: near post, far post, penalty spot, edge!
          const bIdx = sp.boxIds.indexOf(p.profile.id);
          const sway = Math.sin(elapsed * 2.2 + bIdx * 1.4) * 0.45;
          const slots = [
            { x: oppGoalX - attackDir * 6.2, z: zSign * 5.2 },  // near post
            { x: oppGoalX - attackDir * 9.2, z: zSign * 2.6 },  // near-center
            { x: oppGoalX - attackDir * 9.8, z: 0.0 },          // penalty spot
            { x: oppGoalX - attackDir * 6.6, z: -zSign * 4.8 }, // far post
            { x: oppGoalX - attackDir * 14.5, z: -zSign * 2.0 },// edge of box
          ];
          const sl = slots[bIdx % slots.length];
          this.steerPlayerToward(p, sl.x, sl.z + sway, 6.8, dt, elapsed);
          p.facingAngle = Math.atan2(sp.z - p.z, sp.x - p.x);
        } else if (p.profile.id === sp.reboundId) {
          // Short-corner / rebound receiver strictly inside pitch ~6m from corner
          this.steerPlayerToward(p, sp.x - attackDir * 6.2, sp.z - zSign * 4.2, 6.5, dt, elapsed);
        } else if (p.profile.id === sp.gkId) {
          // Opponent GK firmly on goal line in the middle of the goal
          this.steerPlayerToward(p, oppGoalX - attackDir * 0.65, 0, 7.0, dt, elapsed);
          p.facingAngle = Math.atan2(sp.z, sp.x - oppGoalX);
        } else if (sp.markerIds.includes(p.profile.id)) {
          // 6 defenders marking inside box + 1 near post + 1 far post + 1 edge of box
          const mIdx = sp.markerIds.indexOf(p.profile.id);
          if (mIdx < 5 && sp.boxIds[mIdx]) {
            const targetAtt = this.players.find((a) => a.profile.id === sp.boxIds[mIdx]);
            if (targetAtt) {
              this.steerPlayerToward(p, targetAtt.x + attackDir * 0.9, targetAtt.z - zSign * 0.45, 7.0, dt, elapsed);
            }
          } else if (mIdx === 5) {
            this.steerPlayerToward(p, oppGoalX - attackDir * 10.5, zSign * 1.4, 6.8, dt, elapsed);
          } else if (mIdx === 6) {
            // Near post defender
            this.steerPlayerToward(p, oppGoalX - attackDir * 0.85, zSign * 3.3, 6.8, dt, elapsed);
          } else if (mIdx === 7) {
            // Far post defender
            this.steerPlayerToward(p, oppGoalX - attackDir * 0.85, -zSign * 3.3, 6.8, dt, elapsed);
          } else {
            // Outside box defender
            this.steerPlayerToward(p, oppGoalX - attackDir * 18.2, 0, 6.6, dt, elapsed);
          }
        } else {
          // Remaining players strictly inside pitch near halfway
          this.steerPlayerToward(p, attackDir * 2, THREE.MathUtils.clamp(((p.profile.number % 5) - 2) * 7, -HALF_W + 4, HALF_W - 4), 5.8, dt, elapsed);
        }
      }
    }

    if (sp.phase === 'setup' && sp.timer <= 0 && taker) {
      if (sp.kind === 'goalkick') {
        // AI ALWAYS decides Goal Kick after 2s — user NEVER controls GK on Goal Kick!
        this.executeSetPieceKick('auto', 0.85);
        return;
      }
      if (sp.team === 'red') {
        sp.phase = 'ready';
        if (sp.kind === 'corner') {
          this.userSetPiecePrompt = 'وجّه بالاتجاه (يمين=بعيد، يسار=قريب، فوق=منتصف، تحت=قصيرة) واضغط «تمرير»';
        } else {
          this.controlledId = this.getActiveRedStrikerId();
          const prompts: Partial<Record<typeof sp.kind, string>> = {
            throwin: 'وجّه بالاتجاه واضغط «تمرير» لرمي التماس',
            midfield_foul: 'وجّه واضغط «تمرير» أو «تسديد» لتنفيذ الركلة الحرة',
            dangerous_fk: 'وجّه للزاوية واضغط «تسديد» للتسديد أو «تمرير»',
            penalty: 'وجّه للزاوية واضغط «تسديد» لتسديد ركلة الجزاء',
          };
          this.userSetPiecePrompt = prompts[sp.kind] ?? '';
        }
        this.emitStats(true);
      } else {
        this.executeSetPieceKick('auto', 0.85);
      }
    }
  }

  private executeSetPieceKick(mode: 'auto' | 'pass' | 'shoot', power: number) {
    const sp = this.activeSetPiece;
    if (!sp) return;
    const taker = this.players.find((p) => p.profile.id === sp.takerId);
    const attackDir = this.getTeamAttackDir(sp.team);
    const oppGoalX = attackDir * HALF_L;
    const ownGoalX = -attackDir * HALF_L;

    if (taker) {
      taker.lastTouchTime = this.clock.elapsedTime;
      taker.playedWellScore += 0.3;
    }
    this.ball.ownerId = null;
    this.ball.spinY = 0;
    this.ball.spinX = 0;
    this.ball.lastTeamTouch = sp.team;
    this.ball.lastPlayerTouchId = taker?.profile.id ?? null;
    this.userSetPiecePrompt = null;

    if (sp.kind === 'goalkick') {
      // Autonomous AI Goalkeeper Decision after 2 seconds:
      // STEP 1: Find closest active outfield teammate.
      // STEP 2: If close (<= 26m) AND UNMARKED (no opponent within 5.5m & unblocked lane), short ground pass.
      // STEP 3: Else lift a long high ball into midfield!
      const mates = this.players.filter(
        (m) =>
          m.profile.team === sp.team &&
          m.activeOnPitch &&
          !m.walkingOffRed &&
          m.profile.role !== 'GK' &&
          !this.isPlayerOffside(m, 0.05)
      );
      const opponents = this.players.filter(
        (o) => o.profile.team !== sp.team && o.activeOnPitch && !o.walkingOffRed
      );

      let closestMate: PlayerRuntimeState | null = null;
      let closestDist = Infinity;
      for (const m of mates) {
        const d = Math.hypot(m.x - this.ball.x, m.z - this.ball.z);
        if (d < closestDist) {
          closestDist = d;
          closestMate = m;
        }
      }

      let closestIsFree = false;
      if (closestMate && closestDist <= 26.5) {
        const markedNear = opponents.some(
          (o) => Math.hypot(o.x - closestMate!.x, o.z - closestMate!.z) < 5.5
        );
        const ux = (closestMate.x - this.ball.x) / Math.max(0.1, closestDist);
        const uz = (closestMate.z - this.ball.z) / Math.max(0.1, closestDist);
        const laneBlocked = opponents.some((o) => {
          const ox = o.x - this.ball.x;
          const oz = o.z - this.ball.z;
          const proj = ox * ux + oz * uz;
          if (proj <= 1.0 || proj >= closestDist - 0.8) return false;
          const perp = Math.abs(ox * -uz + oz * ux);
          return perp < 1.8;
        });
        closestIsFree = !markedNear && !laneBlocked;
      }

      if (closestMate && closestIsFree) {
        const tx = THREE.MathUtils.clamp(closestMate.x, -HALF_L + 3, HALF_L - 3);
        const tz = THREE.MathUtils.clamp(closestMate.z, -HALF_W + 2.5, HALF_W - 2.5);
        const dx = tx - this.ball.x;
        const dz = tz - this.ball.z;
        const d = Math.hypot(dx, dz) || 1;
        const spd = 16.5 * BALL_SPEED_SCALE;
        this.ball.vx = (dx / d) * spd;
        this.ball.vz = (dz / d) * spd;
        this.ball.vy = 0.14;
        this.ball.spinY = 0;
        this.ball.spinX = 0;
        this.activePassTargetId = closestMate.profile.id;
        this.activePassTimer = Math.min(2.0, d / spd + 0.4);
        matchAudio.playPass(false);
        this.setEvent('ضربة مرمى قصيرة', `${taker?.profile.nameAr ?? 'الحارس'} يمرر لـ ${closestMate.profile.nameAr} الخالي من الرقابة`, 'idle');
      } else {
        // Long lofted kick into midfield / open target
        let longTarget: PlayerRuntimeState | undefined = mates
          .filter((m) => Math.hypot(m.x - this.ball.x, m.z - this.ball.z) >= 26)
          .sort((a, b) => {
            const aOppDist = opponents.reduce((minD, o) => Math.min(minD, Math.hypot(o.x - a.x, o.z - a.z)), 99);
            const bOppDist = opponents.reduce((minD, o) => Math.min(minD, Math.hypot(o.x - b.x, o.z - b.z)), 99);
            return bOppDist - aOppDist;
          })[0];
        if (!longTarget) longTarget = mates[0];

        const tx = longTarget
          ? THREE.MathUtils.clamp(longTarget.x, -HALF_L + 4, HALF_L - 4)
          : 0;
        const tz = longTarget
          ? THREE.MathUtils.clamp(longTarget.z, -HALF_W + 3, HALF_W - 3)
          : (Math.random() - 0.5) * 14;
        const dx = tx - this.ball.x;
        const dz = tz - this.ball.z;
        const d = Math.hypot(dx, dz) || 1;
        const spd = THREE.MathUtils.clamp(d * 0.48, 21.5, 25.5) * BALL_SPEED_SCALE;
        const flightTime = d / spd;
        this.ball.vx = (dx / d) * spd;
        this.ball.vz = (dz / d) * spd;
        this.ball.vy = THREE.MathUtils.clamp(0.5 * 9.81 * flightTime * 0.72, 4.8, 7.6);
        this.ball.spinY = 0;
        this.ball.spinX = 0;
        if (longTarget) {
          this.activePassTargetId = longTarget.profile.id;
          this.activePassTimer = Math.min(2.6, flightTime + 0.45);
        }
        matchAudio.playPass(true);
        this.setEvent('ضربة مرمى طويلة', `${taker?.profile.nameAr ?? 'الحارس'} يرفع كرة عالية نحو وسط الملعب`, 'idle');
      }

      // Immediately return GK to middle of goal line ready to defend — NEVER leave goal empty!
      if (taker) {
        taker.kickTimer = 0.35;
        taker.kickType = closestIsFree ? 'pass' : 'shoot';
        taker.specialPose = 'gk_ready';
        taker.vx = -attackDir * 4.5;
        taker.vz = -taker.z * 1.4;
        if (Math.abs(taker.x - ownGoalX) > 7) {
          taker.x = ownGoalX + attackDir * 2.2;
          taker.z = 0;
        }
      }
    } else if (sp.kind === 'throwin') {
      const validReceivers = sp.receiverIds
        .map((rid) => this.players.find((p) => p.profile.id === rid))
        .filter((p): p is PlayerRuntimeState => Boolean(p && p.activeOnPitch && !p.walkingOffRed));
      let rec: PlayerRuntimeState | undefined = validReceivers[0];
      if (sp.team === 'red' && Math.hypot(this.input.moveX, this.input.moveY) > 0.14 && validReceivers.length > 0) {
        const aimLen = Math.hypot(this.input.moveX, this.input.moveY) || 1;
        const ax = this.input.moveX / aimLen;
        const az = this.input.moveY / aimLen;
        let bestDot = -Infinity;
        for (const cand of validReceivers) {
          const cd = Math.hypot(cand.x - this.ball.x, cand.z - this.ball.z) || 1;
          const dot = ((cand.x - this.ball.x) / cd) * ax + ((cand.z - this.ball.z) / cd) * az;
          if (dot > bestDot) {
            bestDot = dot;
            rec = cand;
          }
        }
      }
      if (!rec) {
        rec = this.players.find(
          (p) => p.profile.team === sp.team && p.activeOnPitch && p.profile.id !== sp.takerId && p.profile.role !== 'GK'
        );
      }
      if (taker) {
        taker.specialPose = 'throw_release';
        taker.specialPoseTimer = 0.4;
      }
      if (rec) {
        const tx = THREE.MathUtils.clamp(rec.x, -HALF_L + 3, HALF_L - 3);
        const tz = THREE.MathUtils.clamp(rec.z, -HALF_W + 2.5, HALF_W - 2.5);
        const dx = tx - this.ball.x;
        const dz = tz - this.ball.z;
        const d = Math.hypot(dx, dz) || 1;
        const spd = THREE.MathUtils.clamp(d * 0.9, 11.5, 16.0) * BALL_SPEED_SCALE;
        const flightTime = d / spd;
        this.ball.y = 1.95;
        this.ball.vx = (dx / d) * spd;
        this.ball.vz = (dz / d) * spd;
        this.ball.vy = Math.max(1.2, 0.5 * 9.81 * flightTime * 0.55);
        this.ball.spinY = 0;
        this.ball.spinX = 0;
        this.activePassTargetId = rec.profile.id;
        this.activePassTimer = Math.min(2.0, flightTime + 0.4);
      }
      matchAudio.playPass(false);
    } else if (sp.kind === 'midfield_foul') {
      const longTarget = this.players.find((p) => p.profile.id === sp.receiverIds[2] && !this.isPlayerOffside(p, 0.05));
      const shortTarget = this.players.find((p) => p.profile.id === sp.receiverIds[0] && !this.isPlayerOffside(p, 0.05));
      const fallbackOnside = this.players.find(
        (p) =>
          p.profile.team === sp.team &&
          p.activeOnPitch &&
          p.profile.id !== sp.takerId &&
          p.profile.role !== 'GK' &&
          !this.isPlayerOffside(p, 0.05)
      );
      const target =
        mode === 'shoot' && longTarget
          ? longTarget
          : shortTarget ?? longTarget ?? fallbackOnside;
      let fkLong = false;
      if (target) {
        const tx = THREE.MathUtils.clamp(target.x, -HALF_L + 3.5, HALF_L - 3.5);
        const tz = THREE.MathUtils.clamp(target.z, -HALF_W + 2.5, HALF_W - 2.5);
        const dx = tx - this.ball.x;
        const dz = tz - this.ball.z;
        const d = Math.hypot(dx, dz) || 1;
        fkLong = d > 18 || (mode === 'shoot' && target === longTarget);
        const spd = (fkLong ? 19.0 : 15.8) * BALL_SPEED_SCALE;
        const flightTime = d / spd;
        this.ball.vx = (dx / d) * spd;
        this.ball.vz = (dz / d) * spd;
        this.ball.vy = fkLong ? THREE.MathUtils.clamp(0.5 * 9.81 * flightTime * 0.68, 2.5, 5.4) : 0.14;
        this.ball.spinY = 0;
        this.ball.spinX = 0;
        this.activePassTargetId = target.profile.id;
        this.activePassTimer = Math.min(2.2, flightTime + 0.45);
      }
      if (taker) {
        taker.kickTimer = 0.32;
        taker.kickType = 'pass';
      }
      matchAudio.playWhistle('short');
      matchAudio.playPass(fkLong);
    } else if (sp.kind === 'dangerous_fk') {
      if (mode === 'pass') {
        const nearMate =
          this.players.find((p) => p.profile.id === sp.boxIds[0] && !this.isPlayerOffside(p, 0.05)) ||
          this.players.find((p) => p.profile.id === sp.reboundId && !this.isPlayerOffside(p, 0.05));
        if (nearMate) {
          const dx = nearMate.x - this.ball.x;
          const dz = nearMate.z - this.ball.z;
          const d = Math.hypot(dx, dz) || 1;
          const spd = 16.5 * BALL_SPEED_SCALE;
          this.ball.vx = (dx / d) * spd;
          this.ball.vz = (dz / d) * spd;
          this.ball.vy = 0.15;
          this.ball.spinY = 0;
          this.ball.spinX = 0;
          this.activePassTargetId = nearMate.profile.id;
          this.activePassTimer = Math.min(1.8, d / spd + 0.35);
        }
        if (taker) {
          taker.kickTimer = 0.3;
          taker.kickType = 'pass';
        }
        matchAudio.playWhistle('short');
        matchAudio.playPass(false);
      } else {
        for (const wid of sp.wallIds) {
          const w = this.players.find((p) => p.profile.id === wid);
          if (w) {
            w.specialPose = 'wall_cover';
            w.specialPoseTimer = 0.65;
            w.jumpVy = 4.3;
          }
        }
        const cornerZ =
          sp.team === 'red' && Math.abs(this.input.moveY) > 0.12
            ? THREE.MathUtils.clamp(this.input.moveY * 3.1, -3.1, 3.1)
            : sp.z >= 0
            ? 2.55
            : -2.55;
        const dx = oppGoalX - this.ball.x;
        const dz = cornerZ - this.ball.z;
        const d = Math.hypot(dx, dz) || 1;
        const spd = (25.5 + power * 4.5) * BALL_SPEED_SCALE;
        this.ball.vx = (dx / d) * spd;
        this.ball.vz = (dz / d) * spd;
        this.ball.vy = 4.45;
        this.ball.spinY = (sp.z >= 0 ? -1 : 1) * 1.45;
        this.ball.spinX = 1.4;
        if (taker) {
          taker.kickTimer = 0.36;
          taker.kickType = 'shoot';
          taker.kickPower = 0.92;
        }
        matchAudio.playWhistle('short');
        matchAudio.playShoot(Math.max(0.75, power));
      }
    } else if (sp.kind === 'penalty') {
      const encroached = this.players.some(
        (p) =>
          p.activeOnPitch &&
          !p.walkingOffRed &&
          p.profile.id !== sp.takerId &&
          p.profile.id !== sp.gkId &&
          Math.hypot(p.x - sp.x, p.z - sp.z) < 8.85
      );
      if (encroached) {
        matchAudio.playWhistle('double');
        this.setEvent('إعادة ضربة الجزاء!', 'دخول لاعب إلى منطقة الجزاء قبل التنفيذ', 'penalty');
        this.beginSetPiece('penalty', sp.team, sp.x, sp.z);
        return;
      }

      const aimCornerZ =
        sp.team === 'red'
          ? Math.abs(this.input.moveY) > 0.12
            ? THREE.MathUtils.clamp(this.input.moveY * 3.05, -3.15, 3.15)
            : 2.6
          : Math.random() > 0.5
          ? 2.75
          : -2.75;
      const dx = oppGoalX - this.ball.x;
      const dz = aimCornerZ - this.ball.z;
      const d = Math.hypot(dx, dz) || 1;
      const spd = (27.5 + power * 4.5) * BALL_SPEED_SCALE;
      this.ball.vx = (dx / d) * spd;
      this.ball.vz = (dz / d) * spd;
      this.ball.vy = 1.2 + power * 1.3;
      this.ball.spinY = 0;
      if (taker) {
        taker.kickTimer = 0.36;
        taker.kickType = 'shoot';
        taker.kickPower = 0.96;
      }
      const gk = this.players.find((p) => p.profile.id === sp.gkId);
      if (gk) {
        const diveSide = Math.random() > 0.5 ? 1 : -1;
        gk.vz = diveSide * 6.6;
        gk.jumpVy = 3.0;
        gk.specialPose = diveSide > 0 ? 'gk_dive_right' : 'gk_dive_left';
        gk.specialPoseTimer = 0.9;
      }
      matchAudio.playWhistle('short');
      matchAudio.playShoot(Math.max(0.85, power));
    } else {
      // High & deep FIFA Corner kick! Target penalty spot (8.5–10m from goal line) with ~1.5s airtime!
      const zSign = Math.sign(sp.z || 1);
      const isShort = sp.team === 'red' && (mode === 'pass' || this.input.moveY > 0.45);
      let targetX = oppGoalX - attackDir * 9.4;
      let targetZ = 0;
      let label = 'نقطة الجزاء';

      if (sp.team === 'red') {
        if (isShort) {
          targetX = sp.x - attackDir * 6.2;
          targetZ = sp.z - zSign * 4.6;
          label = 'ركنية قصيرة';
        } else if (this.input.moveX < -0.35) {
          targetX = oppGoalX - attackDir * 8.5;
          targetZ = zSign * 3.8;
          label = 'القائم القريب';
        } else if (this.input.moveX > 0.35) {
          targetX = oppGoalX - attackDir * 9.2;
          targetZ = -zSign * 4.0;
          label = 'القائم البعيد';
        }
      } else {
        // Opponent corner chooses deep penalty spot / far post / near post
        const pick = Math.random();
        if (pick < 0.3) {
          targetX = oppGoalX - attackDir * 8.6;
          targetZ = zSign * 3.6;
        } else if (pick > 0.65) {
          targetX = oppGoalX - attackDir * 9.5;
          targetZ = -zSign * 3.8;
        }
      }

      // Strictly clamp target INSIDE the pitch!
      targetX = THREE.MathUtils.clamp(targetX, -HALF_L + 4.5, HALF_L - 4.5);
      targetZ = THREE.MathUtils.clamp(targetZ, -HALF_W + 3.5, HALF_W - 3.5);

      const dx = targetX - this.ball.x;
      const dz = targetZ - this.ball.z;
      const d = Math.hypot(dx, dz) || 1;
      const powNorm = THREE.MathUtils.clamp(power, 0.35, 1);

      if (isShort) {
        const spd = 14.8 * BALL_SPEED_SCALE;
        this.ball.vx = (dx / d) * spd;
        this.ball.vz = (dz / d) * spd;
        this.ball.vy = 0.25;
        this.ball.spinY = 0;
        if (sp.reboundId) {
          this.activePassTargetId = sp.reboundId;
          this.activePassTimer = 1.6;
          this.controlledId = sp.reboundId;
        }
      } else {
        // True high lofted corner (~1.5s airtime) dropping right onto the penalty spot!
        const airtime = 1.48 + powNorm * 0.14;
        const horizSpeed = d / airtime;
        this.ball.vx = (dx / d) * horizSpeed;
        this.ball.vz = (dz / d) * horizSpeed;
        this.ball.vy = 0.5 * 9.81 * airtime;
        // Subtle inward curve toward the goal mouth — NEVER curves out behind goal line
        this.ball.spinY = zSign * -attackDir * 0.72;
        if (sp.team === 'red' && sp.boxIds[2]) {
          this.controlledId = sp.boxIds[2];
        }
      }
      if (taker) {
        taker.kickTimer = 0.36;
        taker.kickType = 'shoot';
        taker.kickPower = powNorm;
      }
      for (const bid of sp.boxIds) {
        const b = this.players.find((p) => p.profile.id === bid);
        if (b) {
          b.runTriggerTimer = 2.0;
          b.jumpVy = isShort ? 0 : 2.8 + Math.random() * 1.4;
        }
      }
      this.cornerAimLabel = null;
      this.pitchAssets.stadium.setPhotographerMode('match', 0, 0);
      matchAudio.playWhistle('short');
      matchAudio.playPass(!isShort);
      if (sp.team === 'red') {
        this.setEvent(`ركنية إلى ${label}!`, 'اضغط «تسديد» لضربة الرأس نحو المرمى', 'idle');
      }
    }

    this.activeSetPiece = null;
    this.phase = 'playing';
    this.emitStats(true);
  }

  private beginEntranceCeremony() {
    this.phase = 'entrance';
    this.entranceTimer = 0;
    this.entranceSubPhase = 'tunnel_walk';
    this.escortKidsGroup.visible = true;
    this.pitchAssets.stadium.setTunnelDoorOpen(true);
    this.pitchAssets.stadium.setPhotographerMode('entrance', 0, -25);
    matchAudio.playEntranceAnthem();

    this.ball.x = 0;
    this.ball.y = this.ball.radius;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.ownerId = null;

    const redStarters = this.players
      .filter((p) => p.profile.team === 'red' && p.activeOnPitch)
      .sort((a, b) => (b.profile.isCaptain ? 1 : 0) - (a.profile.isCaptain ? 1 : 0));
    const blueStarters = this.players
      .filter((p) => p.profile.team === 'blue' && p.activeOnPitch)
      .sort((a, b) => (b.profile.isCaptain ? 1 : 0) - (a.profile.isCaptain ? 1 : 0));

    redStarters.forEach((p, idx) => {
      p.x = -1.35;
      p.z = -HALF_W - 14 - idx * 2.0;
      p.facingAngle = Math.PI / 2;
      p.vx = 0;
      p.vz = 0;
      const kid = this.escortKids.find((k) => k.pairPlayerId === p.profile.id);
      if (kid) {
        kid.x = -0.68;
        kid.z = p.z;
        kid.facingAngle = Math.PI / 2;
      }
    });

    blueStarters.forEach((p, idx) => {
      p.x = 1.35;
      p.z = -HALF_W - 14 - idx * 2.0;
      p.facingAngle = Math.PI / 2;
      p.vx = 0;
      p.vz = 0;
      const kid = this.escortKids.find((k) => k.pairPlayerId === p.profile.id);
      if (kid) {
        kid.x = 0.68;
        kid.z = p.z;
        kid.facingAngle = Math.PI / 2;
      }
    });

    for (const off of this.officials) {
      if (off.roleKind !== 'ref_fourth') {
        off.x = off.roleKind === 'ref_main' ? 0 : off.id === 'ref_line_1' ? 0.9 : -0.9;
        off.z = -HALF_W - 11.5;
        off.facingAngle = Math.PI / 2;
      }
    }

    this.setEvent('مراسم دخول اللاعبين', `دخول ${this.redTeamName} و${this.blueTeamName} من النفق مع الأشبال والحكام`, 'kickoff');
    this.emitStats(true);
  }

  private kidAnimScratch: PlayerRuntimeState = {
    profile: RED_ROSTER[0],
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    facingAngle: Math.PI / 2,
    targetFacingAngle: Math.PI / 2,
    speed: 0,
    stridePhase: 0,
    stamina: 1,
    expression: 'happy',
    yellowCards: 0,
    redCarded: false,
    activeOnPitch: true,
    subbedOut: false,
    injured: false,
    playedWellScore: 0,
    benchSlotIndex: -1,
    hasBall: false,
    kickTimer: 0,
    kickPower: 0,
    kickType: 'pass',
    tackleTimer: 0,
    slideCooldown: 0,
    limpTimer: 0,
    openCallTimer: 0,
    walkingOffRed: false,
    gkHoldTimer: 0,
    jumpY: 0,
    jumpVy: 0,
    trapTimer: 0,
    idleTimer: 0,
    lastTouchTime: 0,
    dribbleFoot: 1,
    skillTimer: 0,
    runTriggerTimer: 0,
    specialPose: 'none',
    specialPoseTimer: 0,
  };

  private stepEntranceCeremony(dt: number, elapsed: number) {
    this.entranceTimer += dt;
    const redStarters = this.players
      .filter((p) => p.profile.team === 'red' && p.activeOnPitch)
      .sort((a, b) => (b.profile.isCaptain ? 1 : 0) - (a.profile.isCaptain ? 1 : 0));
    const blueStarters = this.players
      .filter((p) => p.profile.team === 'blue' && p.activeOnPitch)
      .sort((a, b) => (b.profile.isCaptain ? 1 : 0) - (a.profile.isCaptain ? 1 : 0));

    if (this.entranceTimer < 5.2) {
      this.entranceSubPhase = 'tunnel_walk';
      redStarters.forEach((p, idx) => {
        const tz = -16 + idx * 1.5;
        this.steerPlayerToward(p, -1.65, tz, 7.6, dt, elapsed);
        const kid = this.escortKids.find((k) => k.pairPlayerId === p.profile.id);
        if (kid) {
          kid.x = THREE.MathUtils.damp(kid.x, p.x + 0.68, 8, dt);
          kid.z = THREE.MathUtils.damp(kid.z, p.z, 8, dt);
          kid.facingAngle = p.facingAngle;
          kid.stridePhase = p.stridePhase;
        }
      });
      blueStarters.forEach((p, idx) => {
        const tz = -16 + idx * 1.5;
        this.steerPlayerToward(p, 1.65, tz, 7.6, dt, elapsed);
        const kid = this.escortKids.find((k) => k.pairPlayerId === p.profile.id);
        if (kid) {
          kid.x = THREE.MathUtils.damp(kid.x, p.x - 0.68, 8, dt);
          kid.z = THREE.MathUtils.damp(kid.z, p.z, 8, dt);
          kid.facingAngle = p.facingAngle;
          kid.stridePhase = p.stridePhase;
        }
      });
    } else if (this.entranceTimer < 7.6) {
      if (this.entranceSubPhase !== 'team_photo') {
        this.entranceSubPhase = 'team_photo';
        this.pitchAssets.stadium.setPhotographerMode('team_photo', 0, -4);
        this.setEvent('الصورة التذكارية', 'فلاشات المصورين تلتقط الصورة الرسمية للفريقين', 'kickoff');
        this.emitStats(true);
      }
      redStarters.forEach((p, idx) => {
        const tx = -12.5 + idx * 1.05;
        this.steerPlayerToward(p, tx, -6.5, 6.5, dt, elapsed);
        p.facingAngle = -Math.PI / 2;
        const kid = this.escortKids.find((k) => k.pairPlayerId === p.profile.id);
        if (kid) {
          kid.x = THREE.MathUtils.damp(kid.x, tx, 8, dt);
          kid.z = THREE.MathUtils.damp(kid.z, -7.45, 8, dt);
          kid.facingAngle = -Math.PI / 2;
        }
      });
      blueStarters.forEach((p, idx) => {
        const tx = 2.0 + idx * 1.05;
        this.steerPlayerToward(p, tx, -6.5, 6.5, dt, elapsed);
        p.facingAngle = -Math.PI / 2;
        const kid = this.escortKids.find((k) => k.pairPlayerId === p.profile.id);
        if (kid) {
          kid.x = THREE.MathUtils.damp(kid.x, tx, 8, dt);
          kid.z = THREE.MathUtils.damp(kid.z, -7.45, 8, dt);
          kid.facingAngle = -Math.PI / 2;
        }
      });
    } else if (this.entranceTimer < 9.8) {
      if (this.entranceSubPhase !== 'handshake') {
        this.entranceSubPhase = 'handshake';
        this.setEvent('مصافحة الفريقين', `تحية الروح الرياضية بين لاعبي ${this.redTeamName} و${this.blueTeamName} والحكام`, 'kickoff');
        this.emitStats(true);
      }
      redStarters.forEach((p, idx) => {
        this.steerPlayerToward(p, -9.5 + idx * 1.7, -1.2, 5.5, dt, elapsed);
        p.specialPose = 'hand_shake';
        p.facingAngle = Math.PI / 2;
      });
      blueStarters.forEach((p, idx) => {
        this.steerPlayerToward(p, -9.5 + idx * 1.7, 1.2, 5.5, dt, elapsed);
        p.specialPose = 'hand_shake';
        p.facingAngle = -Math.PI / 2;
      });
      for (const kid of this.escortKids) {
        kid.x = THREE.MathUtils.damp(kid.x, 0, 2.2, dt);
        kid.z = THREE.MathUtils.damp(kid.z, -HALF_W - 14, 2.2, dt);
        kid.facingAngle = -Math.PI / 2;
        kid.stridePhase += dt * 7;
      }
    } else if (this.entranceTimer < 11.8) {
      if (this.entranceSubPhase !== 'take_positions') {
        this.entranceSubPhase = 'take_positions';
        this.escortKidsGroup.visible = false;
        this.pitchAssets.stadium.setTunnelDoorOpen(false);
        this.pitchAssets.stadium.setPhotographerMode('match', 0, 0);
        this.setEvent('الاستعداد للانطلاق', 'اللاعبون يتجهون لمواقعهم على أرض الملعب', 'kickoff');
        this.emitStats(true);
      }
      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        p.specialPose = 'none';
        const f = this.getFormationPos(p.profile);
        const dir = this.getTeamAttackDir(p.profile.team);
        let tx = f.x;
        if (dir === 1 && tx > -0.8) tx = -1.8;
        if (dir === -1 && tx < 0.8) tx = 1.8;
        this.steerPlayerToward(p, tx, f.z, 8.2, dt, elapsed);
      }
    } else {
      this.resetKickoff('red');
      this.phase = 'prematch';
      this.pauseResumeTimer = 0.65;
      this.emitStats(true);
    }

    if (this.escortKidsGroup.visible) {
      const ks = this.kidAnimScratch;
      ks.speed = this.entranceSubPhase === 'tunnel_walk' || this.entranceSubPhase === 'handshake' ? 3.5 : 0;
      for (const kid of this.escortKids) {
        ks.x = kid.x;
        ks.z = kid.z;
        ks.facingAngle = kid.facingAngle;
        ks.stridePhase = kid.stridePhase;
        animatePlayerRig(kid.rig, ks, elapsed, dt, false);
      }
    }
  }

  private startSecondHalfWalk() {
    this.half = 2;
    this.halftimeDrinkShown = false;
    this.phase = 'secondhalf_walk';
    this.pauseResumeTimer = 2.4;
    this.ball.x = 0;
    this.ball.y = this.ball.radius;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spinY = 0;
    this.ball.ownerId = null;

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      p.hasBall = false;
      p.specialPose = 'none';
      if (!p.activeOnPitch || p.walkingOffRed || p.redCarded) continue;
      // Realistic Half-Time Partial Recovery: +15% (60% -> 75%), +20% if Dressing Room bought, NEVER reset to 100%!
      const htBoost = this.launchConfig?.dressingRoomHalftimeBoost && p.profile.team === 'red' ? 0.20 : 0.15;
      p.stamina = Math.min(0.85, p.stamina + htBoost);
      p.x = (p.profile.team === 'red' ? -1.8 : 1.8) + ((i % 4) - 1.5) * 0.9;
      p.z = -HALF_W + 2 + (i % 5) * 1.4;
    }
    this.setEvent(
      'بداية الشوط الثاني',
      `الفريقان يتبادلان الملاعب · ${this.blueTeamName} يستعد لركلة البداية`,
      'kickoff'
    );
    this.emitStats(true);
  }

  // ---- Main Simulation Tick ----

  private updateFieldIndicators(elapsed: number) {
    void elapsed;
    const owner = this.ball.ownerId
      ? this.players.find((p) => p.profile.id === this.ball.ownerId && p.activeOnPitch)
      : null;

    // Bright blue ▼ (#00BFFF) 30cm above the head of WHICHEVER player currently holds the ball ONLY (fixed, no spin!)
    // Hidden completely when ball is loose or in the air.
    if (owner && this.cameraMode !== 'pitch') {
      this.carrierArrowMat.color.setHex(0x00bfff);
      const headTopY = (owner.profile.heightCm / 100) + owner.jumpY;
      this.carrierArrowMesh.position.set(owner.x, headTopY + 0.52, owner.z);
      this.carrierArrowMesh.rotation.y = 0;
      this.carrierArrowMesh.visible = true;

      this.carrierRingMat.color.setHex(0x00bfff);
      this.carrierRingMesh.position.set(owner.x, 0.024, owner.z);
      this.carrierRingMesh.visible = true;
    } else {
      this.carrierArrowMesh.visible = false;
      this.carrierRingMesh.visible = false;
    }
    this.userAimArrowGroup.visible = false;
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    // Live FIFA power bar charging while holding Pass, Through Ball, or Shoot
    if (this.isChargingPass) {
      this.passCharge = Math.min(1, this.passCharge + dt * 0.85);
    }
    if (this.isChargingThrough) {
      this.throughCharge = Math.min(1, this.throughCharge + dt * 0.85);
    }
    if (this.isChargingShoot) {
      this.shootCharge = Math.min(1, this.shootCharge + dt * 0.82);
    }

    // Update continuous surround stadium audio & drums
    const ballNearGoal = Math.abs(this.ball.x) > 26;
    matchAudio.updateCrowdAmbience(dt, this.crowdMood, ballNearGoal);

    if (this.cameraMode === 'pitch') {
      this.pitchScanTime += dt;
      const sweepX = Math.sin(this.pitchScanTime * 0.25) * 26;
      const zoomBlend = (Math.sin(this.pitchScanTime * 0.4) + 1) * 0.5;
      _desiredCamPos.set(sweepX, THREE.MathUtils.lerp(33, 21, zoomBlend), THREE.MathUtils.lerp(56, 36, zoomBlend));
      _desiredLookAt.set(sweepX * 0.85, 0, 1);
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 3, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 3, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 3, dt);
      _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLookAt.x, 4, dt);
      _camTarget.y = 0;
      _camTarget.z = _desiredLookAt.z;
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
    } else if (!this.isUserPaused) {
      this.stepMatchSimulation(dt, elapsed);
      this.updateBroadcastCamera(dt);
    } else {
      // User Pause menu open: render idle breath / camera steady
      this.updateBroadcastCamera(dt);
    }

    this.updateFieldIndicators(elapsed);
    this.updateGoalNetRipple(dt);

    // Weather particles, pitch mud & Pre-Kickoff TIFO timers
    const isSecondHalfNow = this.half >= 2;
    this.pitchAssets.setWeatherVisuals(this.weather, isSecondHalfNow, dt);
    this.pitchAssets.stadium.setWeather(this.weather, elapsed, this.ball.x, this.ball.z, dt);
    if (this.tifoTimer > 0) {
      this.tifoTimer = Math.max(0, this.tifoTimer - dt);
      if (this.tifoTimer === 0) {
        this.pitchAssets.stadium.setTifo('', 0, 0, false);
      }
    }
    if (this.activeSubCardTimer > 0) {
      this.activeSubCardTimer = Math.max(0, this.activeSubCardTimer - dt);
      if (this.activeSubCardTimer === 0) this.activeSubCard = null;
    }
    if (this.activeSubBannerTimer > 0) {
      this.activeSubBannerTimer = Math.max(0, this.activeSubBannerTimer - dt);
      if (this.activeSubBannerTimer === 0) this.activeSubBanner = null;
    }
    if (this.oppJustPassedTimer > 0) {
      this.oppJustPassedTimer = Math.max(0, this.oppJustPassedTimer - dt);
    }
    const curOwner = this.ball.ownerId ? this.players.find((pl) => pl.profile.id === this.ball.ownerId) : null;
    if (curOwner?.profile.team === 'blue') {
      if (this.lastBlueCarrierId && this.lastBlueCarrierId !== curOwner.profile.id) {
        this.oppJustPassedTimer = 1.6;
      }
      this.lastBlueCarrierId = curOwner.profile.id;
    } else if (curOwner?.profile.team === 'red') {
      this.lastBlueCarrierId = null;
    }
    if (this.activeCoachTacticTimer > 0) {
      this.activeCoachTacticTimer = Math.max(0, this.activeCoachTacticTimer - dt);
      if (this.activeCoachTacticTimer === 0) this.activeCoachTacticCard = null;
    }
    if (this.activeInjuryCardTimer > 0) {
      this.activeInjuryCardTimer = Math.max(0, this.activeInjuryCardTimer - dt);
      if (this.activeInjuryCardTimer === 0) this.activeInjuryCard = null;
    }
    if (this.askSubFeedbackTimer > 0) {
      this.askSubFeedbackTimer = Math.max(0, this.askSubFeedbackTimer - dt);
      if (this.askSubFeedbackTimer === 0) this.askSubFeedback = null;
    }
    if (this.jumbotronGoalTimer > 0) {
      this.jumbotronGoalTimer = Math.max(0, this.jumbotronGoalTimer - dt);
      if (this.jumbotronGoalTimer === 0) this.jumbotronGoalOverlay = null;
    }
    if (this.subOnBannerTimer > 0) {
      this.subOnBannerTimer = Math.max(0, this.subOnBannerTimer - dt);
      if (this.subOnBannerTimer === 0) this.subOnBanner = null;
    }
    if (this.highlightReplayCooldown > 0) {
      this.highlightReplayCooldown = Math.max(0, this.highlightReplayCooldown - dt);
    }

    const isGoalReplayNow =
      (this.phase === 'paused_goal' && this.goalPhaseTimer >= 5.5 && this.goalPhaseTimer < 10.0) ||
      this.phase === 'paused_replay';
    this.pitchAssets.stadium.update(
      dt,
      elapsed,
      this.crowdMood,
      this.redScore,
      this.blueScore,
      isGoalReplayNow,
      this.ball.x,
      this.ball.z
    );

    this.renderer.render(this.scene, this.camera);

    const ownerChanged = this.ball.ownerId !== this.lastEmittedOwnerId;
    if (ownerChanged) {
      this.lastEmittedOwnerId = this.ball.ownerId;
      this.emitStats(true);
    }

    const now = performance.now();
    const uiInterval = this.isChargingPass || this.isChargingShoot || this.isChargingThrough ? 32 : 70;
    if (now - this.lastUiSync > uiInterval) {
      this.lastUiSync = now;
      this.emitStats(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepMatchSimulation(dt: number, elapsed: number) {
    if (this.shotSaveCooldown > 0) this.shotSaveCooldown = Math.max(0, this.shotSaveCooldown - dt);
    if (this.handballCooldown > 0) this.handballCooldown = Math.max(0, this.handballCooldown - dt);
    if (this.activePassTimer > 0) {
      this.activePassTimer = Math.max(0, this.activePassTimer - dt);
      if (this.activePassTimer === 0) this.activePassTargetId = null;
    }
    if (this.gegenpressTimer > 0) {
      this.gegenpressTimer = Math.max(0, this.gegenpressTimer - dt);
      if (this.gegenpressTimer === 0) this.gegenpressTeam = null;
    }
    if (this.lastKickOffside && elapsed > this.lastKickOffside.expiresAt) {
      this.lastKickOffside = null;
    }

    // Handle any red-carded players smoothly walking off to North tunnel
    for (const p of this.players) {
      if (p.walkingOffRed && p.activeOnPitch) {
        this.tickPlayerTimers(p, dt);
        this.steerPlayerToward(p, 0, -HALF_W - 4.5, 3.8, dt, elapsed);
        if (p.z <= -HALF_W - 3.2) {
          p.walkingOffRed = false;
          p.activeOnPitch = false;
        }
      }
    }

    // 0. FIFA Entrance Ceremony (Tunnel Walk -> Team Photo -> Handshake -> Kickoff)
    if (this.phase === 'entrance') {
      this.stepEntranceCeremony(dt, elapsed);
    } else if (this.phase === 'paused_sub' && this.activeSubSeq) {
      // 0B. FIFA 5-Second Live 3D Substitution Sequence (Board + Walk Off + Handshake + Bench Sit + Run On)
      const seq = this.activeSubSeq;
      seq.timer -= dt;
      const elapsedSeq = 5.0 - seq.timer;
      const sidelineZ = -HALF_W - 0.5;
      const meetX = seq.team === 'red' ? -6.0 : 6.0;

      for (let i = 0; i < seq.pairs.length; i++) {
        const pair = seq.pairs[i];
        const outP = this.players.find((p) => p.profile.id === pair.outId);
        const inP = this.players.find((p) => p.profile.id === pair.inId);
        if (!outP || !inP) continue;
        this.tickPlayerTimers(outP, dt);
        this.tickPlayerTimers(inP, dt);

        if (elapsedSeq < 2.2) {
          // Outgoing walks toward sideline, incoming stands up & jogs to meet point!
          outP.specialPose = outP.injured ? 'limp' : 'none';
          this.steerPlayerToward(outP, meetX + i * 1.1, sidelineZ + 0.8, 3.6, dt, elapsed);
          inP.specialPose = 'none';
          this.steerPlayerToward(inP, meetX + i * 1.1, sidelineZ - 0.6, 4.2, dt, elapsed);
        } else if (elapsedSeq < 3.2) {
          // Handshake at touchline!
          outP.vx = 0;
          outP.vz = 0;
          outP.speed = 0;
          inP.vx = 0;
          inP.vz = 0;
          inP.speed = 0;
          outP.facingAngle = -Math.PI / 2;
          inP.facingAngle = Math.PI / 2;
          outP.specialPose = 'hand_shake';
          inP.specialPose = 'hand_shake';
        } else {
          // Outgoing sits on dugout bench; incoming sprints onto pitch to role!
          const slot = outP.benchSlotIndex >= 0 ? outP.benchSlotIndex : Math.max(0, inP.benchSlotIndex);
          const bp = this.getBenchSeatPos(seq.team, slot);
          outP.activeOnPitch = false;
          outP.subbedOut = true;
          outP.benchSlotIndex = slot;
          if (Math.hypot(outP.x - bp.x, outP.z - bp.z) > 0.7) {
            outP.specialPose = 'none';
            this.steerPlayerToward(outP, bp.x, bp.z, 3.6, dt, elapsed);
          } else {
            outP.vx = 0;
            outP.vz = 0;
            outP.speed = 0;
            outP.facingAngle = Math.PI / 2;
            outP.specialPose = 'bench_sit';
          }

          inP.activeOnPitch = true;
          inP.stamina = 1.0;
          inP.injured = false;
          inP.limpTimer = 0;
          inP.specialPose = 'none';
          const f = this.getFormationPos(outP.profile);
          this.steerPlayerToward(inP, f.x, f.z, 7.2, dt, elapsed);
        }
      }

      if (seq.timer <= 0) {
        for (const pair of seq.pairs) {
          const outP = this.players.find((p) => p.profile.id === pair.outId);
          const inP = this.players.find((p) => p.profile.id === pair.inId);
          if (outP && inP) {
            const slot = outP.benchSlotIndex >= 0 ? outP.benchSlotIndex : Math.max(0, inP.benchSlotIndex);
            const bp = this.getBenchSeatPos(seq.team, slot);
            outP.activeOnPitch = false;
            outP.subbedOut = true;
            outP.benchSlotIndex = slot;
            outP.x = bp.x;
            outP.z = bp.z;
            outP.vx = 0;
            outP.vz = 0;
            outP.speed = 0;
            outP.facingAngle = Math.PI / 2;
            outP.specialPose = 'bench_sit';

            inP.activeOnPitch = true;
            inP.stamina = 1.0;
            inP.injured = false;
            inP.limpTimer = 0;
            inP.specialPose = 'none';
          }
        }
        this.controlledId = this.getActiveRedStrikerId();
        this.activeSubSeq = null;
        this.phase = 'playing';
        matchAudio.playWhistle('short');
        this.emitStats(true);
      }
    } else if (this.phase === 'prematch') {
      // 1. Pre-match Kickoff Wait (players hold formation, wait for whistle -> pass back!)
      this.pauseResumeTimer -= dt;
      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        p.vx = 0;
        p.vz = 0;
        p.speed = 0;
        p.idleTimer += dt;
      }
      if (this.pauseResumeTimer <= 0) {
        matchAudio.playWhistle('short');
        const owner = this.players.find((p) => p.profile.id === this.ball.ownerId);
        if (owner) {
          const kickDir = this.getTeamAttackDir(owner.profile.team);
          this.releaseBallFromOwner(owner);
          this.ball.vx = -kickDir * 11.5;
          this.ball.vz = 0.4;
          owner.kickTimer = 0.28;
          owner.kickType = 'pass';
          matchAudio.playPass(false);
        }
        this.phase = 'playing';
        this.setEvent('صافرة البداية!', `انطلاق المباراة — الكرة مع ${this.redTeamName}`, 'kickoff');
        this.emitStats(true);
      }
    } else if (this.phase === 'paused_goal') {
      // FIFA TV Goal Sequence (12.0s total):
      // 0.0-5.0s Celebration (SIU default!) -> 5.0-5.5s Black -> 5.5-10.0s 2-Angle Slow-Mo Replay -> 10.0-12.0s Cup Transition
      this.goalPhaseTimer += dt;
      const celebDt = this.goalPhaseTimer < 5.0 ? dt * 0.8 : dt;
      const oppGoalX = this.getTeamAttackDir(this.goalScoringTeam) * HALF_L;
      const cornerX = oppGoalX - this.getTeamAttackDir(this.goalScoringTeam) * 6.5;
      const cornerZ = 24.5;

      if (this.goalPhaseTimer < 5.0) {
        const scorer = this.players.find((p) => p.profile.id === this.goalScorerId);
        const celebrators = this.players
          .filter((p) => p.profile.team === this.goalScoringTeam && p.activeOnPitch && p.profile.id !== this.goalScorerId && p.profile.role !== 'GK')
          .slice(0, 3);
        const chosenCeleb = this.launchConfig?.celebrationId ?? 'siuuu';
        const celebPose: PlayerRuntimeState['specialPose'] =
          this.goalScoringTeam === 'red'
            ? (`celeb_${chosenCeleb}` as PlayerRuntimeState['specialPose'])
            : 'celeb_siuuu';

        for (const p of this.players) {
          if (!p.activeOnPitch) continue;
          this.tickPlayerTimers(p, celebDt);
          if (p.profile.id === scorer?.profile.id) {
            if (p.specialPose !== celebPose) {
              p.specialPose = celebPose;
              p.specialPoseTimer = 5.0;
            } else {
              p.specialPoseTimer = Math.max(0.05, 5.0 - this.goalPhaseTimer);
            }
            if (this.goalPhaseTimer < 1.5) {
              this.steerPlayerToward(p, cornerX, cornerZ, 7.6, celebDt, elapsed);
            } else {
              p.vx *= 0.82;
              p.vz *= 0.82;
              p.speed = 0;
              p.x += p.vx * celebDt;
              p.z += p.vz * celebDt;
            }
          } else if (celebrators.some((c) => c.profile.id === p.profile.id) && scorer) {
            const idx = celebrators.findIndex((c) => c.profile.id === p.profile.id);
            const ang = (idx / 3) * Math.PI * 2;
            this.steerPlayerToward(p, scorer.x + Math.cos(ang) * 1.8, scorer.z + Math.sin(ang) * 1.8, 7.2, celebDt, elapsed);
            if (Math.hypot(p.x - scorer.x, p.z - scorer.z) < 2.8) {
              p.specialPose = idx % 2 === 0 ? 'arms_wide' : 'finger_sky';
              p.speed = 0;
            }
          } else if (p.profile.team !== this.goalScoringTeam && p.profile.role !== 'GK') {
            // Conceding players walk back toward center slowly with heads down!
            this.steerPlayerToward(p, p.profile.homePos.x * 0.6, p.profile.homePos.z * 0.6, 2.2, celebDt, elapsed);
          } else {
            p.vx *= 0.85;
            p.vz *= 0.85;
            p.speed = 0;
            if (p.profile.role === 'GK') {
              this.clampGoalkeeperToOwnBox(p, 5.5, 4.2);
            }
          }
        }
        this.stepGoalNetBallPhysics(celebDt);
      } else if (this.goalPhaseTimer >= 5.5 && this.goalPhaseTimer < 10.0) {
        // 2-Angle Zero-GC Slow-Mo Replay Playback (0.5x speed!)
        if (this.replayCount > 0) {
          this.replayPlaybackIdx = Math.min(this.replayCount - 1, this.replayPlaybackIdx + 0.36);
          const oldestIdx = (this.replayHead - this.replayCount + this.replayPool.length) % this.replayPool.length;
          const slotIdx = (oldestIdx + Math.floor(this.replayPlaybackIdx)) % this.replayPool.length;
          const frame = this.replayPool[slotIdx];
          if (frame) {
            this.ball.x = frame.ball.x;
            this.ball.y = frame.ball.y;
            this.ball.z = frame.ball.z;
            for (const p of this.players) {
              const snap = frame.players[p.profile.id];
              if (snap) {
                p.x = snap.x;
                p.jumpY = snap.y;
                p.z = snap.z;
                p.facingAngle = snap.facing;
                p.stridePhase = snap.stride;
                p.specialPose = 'none';
              }
            }
          }
        }
      }

      if (this.goalPhaseTimer >= 12.0) {
        this.goalScoredThisPlay = false;
        for (const p of this.players) {
          if (!p.activeOnPitch) continue;
          p.specialPose = 'none';
          p.vx = 0;
          p.vz = 0;
        }
        this.ball.x = 0;
        this.ball.y = this.ball.radius;
        this.ball.z = 0;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.vz = 0;
        this.phase = 'kickoff_walk';
        this.pauseResumeTimer = 2.4;
        this.setEvent('العودة لمنتصف الملعب', 'اللاعبون يعودون لمواقعهم لركلة البداية', 'kickoff');
        this.emitStats(true);
      }
    } else if (this.phase === 'paused_replay') {
      // Non-goal highlight replay (Post/Bar hit, Diving GK save, Just-wide shot) — 5.0s, NO Cup transition!
      this.highlightReplayTimer += dt;
      if (this.highlightReplayTimer >= 0.5 && this.highlightReplayTimer < 4.5 && this.replayCount > 0) {
        this.replayPlaybackIdx = Math.min(this.replayCount - 1, this.replayPlaybackIdx + 0.36);
        const oldestIdx = (this.replayHead - this.replayCount + this.replayPool.length) % this.replayPool.length;
        const slotIdx = (oldestIdx + Math.floor(this.replayPlaybackIdx)) % this.replayPool.length;
        const frame = this.replayPool[slotIdx];
        if (frame) {
          this.ball.x = frame.ball.x;
          this.ball.y = frame.ball.y;
          this.ball.z = frame.ball.z;
          for (const p of this.players) {
            const snap = frame.players[p.profile.id];
            if (snap) {
              p.x = snap.x;
              p.jumpY = snap.y;
              p.z = snap.z;
              p.facingAngle = snap.facing;
              p.stridePhase = snap.stride;
              p.specialPose = 'none';
            }
          }
        }
      }
      if (this.highlightReplayTimer >= 5.0) {
        this.ball.x = this.highlightReplaySnapBall.x;
        this.ball.y = this.highlightReplaySnapBall.y;
        this.ball.z = this.highlightReplaySnapBall.z;
        this.ball.vx = this.highlightReplaySnapBall.vx;
        this.ball.vy = this.highlightReplaySnapBall.vy;
        this.ball.vz = this.highlightReplaySnapBall.vz;
        this.ball.ownerId = this.highlightReplaySnapOwnerId;
        this.phase = this.highlightReplayReturnPhase;
        this.emitStats(true);
      }
    } else if (this.phase === 'kickoff_walk' || this.phase === 'secondhalf_walk') {
      // 3. Smooth FIFA Walk-Back to Formation (NO teleport!)
      this.pauseResumeTimer -= dt;
      const kickTeam: TeamId = this.phase === 'secondhalf_walk' ? 'blue' : this.goalConcedingTeam;
      const kickDir = this.getTeamAttackDir(kickTeam);
      const taker = this.players.find(
        (p) => p.profile.team === kickTeam && p.activeOnPitch && p.profile.role !== 'GK'
      );
      const support = this.players.find(
        (p) => p.profile.team === kickTeam && p.activeOnPitch && p.profile.role !== 'GK' && p.profile.id !== taker?.profile.id
      );

      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        this.tickPlayerTimers(p, dt);
        p.specialPose = 'none';
        let tx = this.getFormationPos(p.profile).x;
        let tz = this.getFormationPos(p.profile).z;
        const teamDir = this.getTeamAttackDir(p.profile.team);
        if (teamDir === 1 && tx > -0.8) tx = -1.8;
        if (teamDir === -1 && tx < 0.8) tx = 1.8;

        if (p.profile.id === taker?.profile.id) {
          tx = -kickDir * 0.48;
          tz = 0;
        } else if (p.profile.id === support?.profile.id) {
          tx = -kickDir * 2.5;
          tz = 0.25;
        }
        this.steerPlayerToward(p, tx, tz, 6.2, dt, elapsed);
      }

      if (this.pauseResumeTimer <= 0) {
        this.resetKickoff(kickTeam);
        this.phase = 'prematch';
        this.pauseResumeTimer = 0.7;
      }
    } else if (this.phase === 'paused_halftime') {
      // 4. End of 1st Half: Players walk smoothly toward North Stand Tunnel!
      this.pauseResumeTimer -= dt;
      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        this.tickPlayerTimers(p, dt);
        this.steerPlayerToward(p, 0, -HALF_W - 2.0, 3.6, dt, elapsed);
      }
      if (this.pauseResumeTimer <= 0) {
        this.startSecondHalfWalk();
      }
    } else if (this.phase === 'paused_fulltime') {
      this.fulltimeSeqTimer += dt;
      const prevStage = this.fulltimeStage;
      if (this.fulltimeSeqTimer < 2.0) {
        this.fulltimeStage = 'losing';
      } else if (this.fulltimeSeqTimer < 5.0) {
        this.fulltimeStage = 'winning';
      } else if (this.fulltimeSeqTimer < 9.0) {
        this.fulltimeStage = 'motm';
        const motm = this.players.find((p) => p.profile.id === this.motmPlayerId);
        if (motm) {
          motm.x = THREE.MathUtils.damp(motm.x, 0, 5.0, dt);
          motm.z = THREE.MathUtils.damp(motm.z, 0, 5.0, dt);
          motm.facingAngle = Math.PI * 0.5;
          motm.specialPose = 'arms_wide';
          this.ball.x = THREE.MathUtils.damp(this.ball.x, 0.72, 6.0, dt);
          this.ball.z = THREE.MathUtils.damp(this.ball.z, 0.28, 6.0, dt);
          this.ball.y = this.ball.radius;
        }
      } else {
        this.fulltimeStage = 'summary';
      }
      if (prevStage !== this.fulltimeStage) {
        this.emitStats(true);
      }
      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        p.vx *= 0.85;
        p.vz *= 0.85;
        p.speed = Math.hypot(p.vx, p.vz);
      }
    } else if (this.activeSetPiece) {
      // 5. Active Set Piece — NEVER auto-substitute red team or user without permission!
      this.stepSetPiece(dt, elapsed);
    } else if (this.phase !== 'playing') {
      if (this.pauseResumeTimer > 0) {
        this.pauseResumeTimer -= dt;
        if (this.pauseResumeTimer <= 0) {
          if (this.phase === 'paused_offside' && this.offsideFreeKickPending) {
            const fk = this.offsideFreeKickPending;
            this.offsideFreeKickPending = null;
            this.beginSetPiece('midfield_foul', fk.team, fk.x, fk.z);
          } else {
            this.phase = 'playing';
            matchAudio.playWhistle('short');
          }
        }
      }
    } else {
      // 6. Active Match Play!
      this.matchSeconds += dt * 12;
      const curMin = Math.floor(this.matchSeconds / 60);
      if (
        this.isBenchWatch &&
        !this.userSubbedOnApplied &&
        this.coachStartMinute <= 90 &&
        curMin >= this.coachStartMinute
      ) {
        this.userSubbedOnApplied = true;
        this.isBenchWatch = false;
        this.subOnBanner = `🔄 تغيير: أنت تنزل الملعب الآن (الدقيقة ${this.coachStartMinute})!`;
        this.subOnBannerTimer = 4.5;
        matchAudio.playWhistle('short');
        this.emitStats(true);
      }
      if (this.half === 1 && this.matchSeconds >= 45 * 60) {
        this.endHalfOrFulltime();
      } else if (this.half === 2 && this.matchSeconds >= 90 * 60) {
        this.endHalfOrFulltime();
      } else if (this.half === 3 && this.matchSeconds >= 105 * 60) {
        this.endHalfOrFulltime();
      } else if (this.half === 4 && this.matchSeconds >= 120 * 60) {
        this.endHalfOrFulltime();
      }

      // AI Blue team subs & Red Coach suggestion check (user ALWAYS decides!)
      this.aiSubCheckTimer += dt;
      if (this.aiSubCheckTimer >= 3.2) {
        this.aiSubCheckTimer = 0;
        this.checkAiSubstitutions();
        this.checkRedCoachDecisions();
      }

      // Zero-GC replay ring recording (~2 seconds @ 60fps, zero object allocations)
      const slot = this.replayPool[this.replayHead];
      slot.ball.x = this.ball.x;
      slot.ball.y = this.ball.y;
      slot.ball.z = this.ball.z;
      for (const p of this.players) {
        if (!p.activeOnPitch) continue;
        let rec = slot.players[p.profile.id];
        if (!rec) {
          rec = { x: p.x, y: p.jumpY, z: p.z, facing: p.facingAngle, stride: p.stridePhase };
          slot.players[p.profile.id] = rec;
        } else {
          rec.x = p.x;
          rec.y = p.jumpY;
          rec.z = p.z;
          rec.facing = p.facingAngle;
          rec.stride = p.stridePhase;
        }
      }
      this.replayHead = (this.replayHead + 1) % this.replayPool.length;
      if (this.replayCount < this.replayPool.length) this.replayCount++;

      // Process any buffered instant one-touch action if player reached ball
      if (this.queuedAction) {
        if (elapsed > this.queuedAction.expiresAt) {
          this.queuedAction = null;
        } else {
          const user = this.players.find((p) => p.profile.id === this.controlledId && p.activeOnPitch);
          const triggerDist = this.ball.y > 0.75 ? 4.0 : 3.2;
          if (user && (user.hasBall || Math.hypot(user.x - this.ball.x, user.z - this.ball.z) <= triggerDist)) {
            const qa = this.queuedAction;
            this.queuedAction = null;
            if (qa.kind === 'pass') this.executeUserPass(qa.power);
            else if (qa.kind === 'shoot') this.executeUserShoot(qa.power);
            else this.executeThroughBall(qa.power);
          }
        }
      }

      // Every 3 seconds trigger a penetrating off-the-ball run behind defense
      this.attackRunPulseTimer += dt;
      if (this.attackRunPulseTimer >= 3.0) {
        this.attackRunPulseTimer = 0;
        for (const p of this.players) {
          if (p.activeOnPitch && (p.profile.role === 'ST' || p.profile.role === 'LW' || p.profile.role === 'RW')) {
            p.runTriggerTimer = 2.6;
          }
        }
      }

      // Check offside for ALL players on BOTH teams every 0.5 seconds -> anyone offside must sprint back 2m behind defender line!
      this.offsideCheckTimer += dt;
      if (this.offsideCheckTimer >= 0.5) {
        this.offsideCheckTimer = 0;
        for (const p of this.players) {
          if (!p.activeOnPitch || p.walkingOffRed || p.profile.role === 'GK') {
            this.offsideReturnSet.delete(p.profile.id);
            continue;
          }
          if (p.hasBall) {
            this.offsideReturnSet.delete(p.profile.id);
            continue;
          }
          const attackDir = this.getTeamAttackDir(p.profile.team);
          const offsideLineX = this.getOffsideLineX(p.profile.team);
          const inOffside = this.isPlayerOffside(p, 0.2);
          if (inOffside) {
            this.offsideReturnSet.add(p.profile.id);
          } else if (this.offsideReturnSet.has(p.profile.id)) {
            const safeNow =
              p.x * attackDir <= 0 ||
              (p.x - this.ball.x) * attackDir <= 0 ||
              (p.x - offsideLineX) * attackDir <= -2.0;
            if (safeNow) {
              this.offsideReturnSet.delete(p.profile.id);
            }
          }
        }
      }

      // Keep user control on Striker #9 (or replacement after coach sub)
      this.controlledId = this.getActiveRedStrikerId();
      const ballOwner = this.ball.ownerId ? this.players.find((o) => o.profile.id === this.ball.ownerId) : null;

      // Update live crowd mood based on ball possession & near-goal danger
      if (this.crowdMoodTimer > 0) {
        this.crowdMoodTimer -= dt;
      } else if (ballOwner?.profile.team === 'red') {
        this.crowdMood = 'home_attack';
        this.crowdChant = Math.abs(this.ball.x) > 26 ? `اوهههه! هجمة خطيرة لـ ${this.redTeamName}!` : `${this.redTeamName}!`;
      } else {
        this.crowdMood = 'normal';
        this.crowdChant = '';
      }

      for (const p of this.players) {
        if (!p.activeOnPitch || p.walkingOffRed) continue;
        if (p.profile.id === this.controlledId) {
          this.updateUserPlayer(p, dt, elapsed);
        } else {
          this.updateAIPlayer(p, dt, elapsed);
        }
      }
      this.enforceTeamSpacingAndAntiClustering(dt);
      this.resolvePlayerCollisions();
      this.updateBallPhysics(dt, elapsed);
    }

    if (this.refActionTimer > 0) {
      this.refActionTimer -= dt;
      if (this.refActionTimer <= 0) {
        this.refAction = 'idle';
        this.refCardKind = null;
        this.line1Signal = 'down';
        this.line2Signal = 'down';
      }
    }
    if (this.fourthBoardTimer > 0) {
      this.fourthBoardTimer -= dt;
    }

    // Sync Photographer Mode smoothly with live match moments
    if (this.phase === 'paused_goal') {
      this.pitchAssets.stadium.setPhotographerMode('goal', this.ball.x, this.ball.z);
    } else if (this.phase === 'playing') {
      this.pitchAssets.stadium.setPhotographerMode('match', this.ball.x, this.ball.z);
    }

    // Sync Player 3D Rigs (active pitch players + touchline warming-up subs + seated bench players!)
    for (const p of this.players) {
      const rig = this.playerRigs.get(p.profile.id);
      if (!rig) continue;
      if (!p.activeOnPitch && this.phase !== 'entrance' && this.phase !== 'paused_sub') {
        if (p.isWarmingUp) {
          p.specialPose = 'sideline_warmup';
          p.x = -12 + Math.sin(elapsed * 1.6 + p.profile.number) * 3.2;
          p.z = -HALF_W - 1.35;
          p.facingAngle = Math.cos(elapsed * 1.6 + p.profile.number) >= 0 ? 0 : Math.PI;
          p.stridePhase += dt * 7.2;
          p.speed = 3.2;
        } else if (p.specialPose !== 'bench_sit') {
          p.specialPose = 'bench_sit';
          const slot = p.benchSlotIndex >= 0 ? p.benchSlotIndex : 0;
          const bp = this.getBenchSeatPos(p.profile.team, slot);
          p.x = bp.x;
          p.z = bp.z;
          p.facingAngle = Math.PI / 2;
        }
      }
      rig.root.visible = this.phase === 'entrance' ? p.activeOnPitch : !p.redCarded || p.walkingOffRed;
      if (rig.root.visible) {
        animatePlayerRig(rig, p, elapsed, dt, p.profile.id === this.controlledId && p.activeOnPitch);
      }
    }

    // Update 4 Referees
    this.updateReferees(dt);
  }

  private checkRedCoachDecisions() {
    if (this.phase !== 'playing' || this.activeSubSeq) return;
    // 1. Dynamic Score-based Tactic switching after 55'
    if (this.half >= 2 && this.matchSeconds >= 55 * 60) {
      if (this.redScore < this.blueScore && this.lastCoachTacticKey !== 'attack') {
        this.dynamicRedTactic = '3-4-3';
        this.lastCoachTacticKey = 'attack';
        this.activeCoachTacticCard = 'المدرب يهاجم الآن! خطة 3-4-3 🔥';
        this.activeCoachTacticTimer = 2.6;
      } else if (this.redScore - this.blueScore >= 2 && this.lastCoachTacticKey !== 'defend') {
        this.dynamicRedTactic = '5-4-1';
        this.lastCoachTacticKey = 'defend';
        this.activeCoachTacticCard = 'المدرب يدافع! خطة 5-4-1 🛡️';
        this.activeCoachTacticTimer = 2.6;
      }
    }

    // 2. Ask USER permission before substituting ANY tired red player — coach NEVER auto-subs user!
    const maxSubs = this.isExtraTime ? 6 : 5;
    if (!this.coachSubSuggestion && this.redSubsUsed < maxSubs) {
      const tiredRed = this.players.find(
        (p) =>
          p.profile.team === 'red' &&
          p.activeOnPitch &&
          !p.walkingOffRed &&
          p.profile.role !== 'GK' &&
          !this.coachSubDismissedIds.has(p.profile.id) &&
          (p.injured || (this.half >= 2 && p.stamina < 0.30))
      );
      if (tiredRed) {
        this.coachSubSuggestion = {
          outId: tiredRed.profile.id,
          outName: tiredRed.profile.nameAr,
          outNumber: tiredRed.profile.number,
          outStamina: tiredRed.stamina,
        };
        const candidate = this.players.find(
          (b) => b.profile.team === 'red' && !b.activeOnPitch && !b.subbedOut && b.profile.role !== 'GK'
        );
        if (candidate) {
          candidate.isWarmingUp = true;
          candidate.specialPose = 'sideline_warmup';
        }
        this.emitStats(true);
      }
    }
  }

  private tryRedDeadBallAutoSub() {
    // Disabled intentionally: user ALWAYS controls red team substitutions!
  }

  private checkAiSubstitutions() {
    if (this.phase !== 'playing' || this.activeSubSeq || this.activeSetPiece) return;
    const maxSubs = this.isExtraTime ? 6 : 5;
    const maxPhases = this.isExtraTime ? 4 : 3;
    if (this.blueSubsUsed >= maxSubs || this.bluePhasesUsed >= maxPhases) return;

    const bench = this.players.filter(
      (p) => p.profile.team === 'blue' && !p.activeOnPitch && !p.subbedOut && p.profile.role !== 'GK'
    );
    if (bench.length === 0) return;

    const injuredOrTired = this.players
      .filter(
        (p) =>
          p.profile.team === 'blue' &&
          p.activeOnPitch &&
          !p.walkingOffRed &&
          p.profile.role !== 'GK' &&
          (p.injured || p.stamina < 0.28 || (this.matchSeconds > 60 * 60 && this.blueScore <= this.redScore && p.stamina < 0.52))
      )
      .sort((a, b) => (b.injured ? 1 : 0) - (a.injured ? 1 : 0) || a.stamina - b.stamina);

    if (injuredOrTired.length > 0) {
      const outP = injuredOrTired[0];
      const inP = bench[0];
      this.confirmSubstitutions('blue', [{ outId: outP.profile.id, inId: inP.profile.id }]);
    }
  }

  private updateUserPlayer(p: PlayerRuntimeState, dt: number, elapsed: number) {
    this.tickPlayerTimers(p, dt);

    if (p.tackleTimer > 0 || p.skillTimer > 0) {
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.vx *= 0.93;
      p.vz *= 0.93;
      p.speed = Math.hypot(p.vx, p.vz);
      p.stridePhase += p.speed * dt * 2.15;
      return;
    }

    const mag = Math.hypot(this.input.moveX, this.input.moveY);
    const speedBoost = this.launchConfig?.speedBoost ?? 0;
    const limpMult = p.limpTimer > 0 ? 0.62 : 1.0;

    // Position-based FIFA realistic speeds (-20%): Winger 26km/h (7.22), ST 24.5 (6.8), MF 24 (6.67), DF 22 (6.11), GK 16 (4.44)
    const roleTopMs =
      p.profile.role === 'LW' || p.profile.role === 'RW'
        ? 7.22
        : p.profile.role === 'ST'
        ? 6.80
        : p.profile.role === 'GK'
        ? 4.44
        : p.profile.role === 'RCB' || p.profile.role === 'LCB' || p.profile.role === 'RB' || p.profile.role === 'LB'
        ? 6.11
        : 6.67;
    const clubFactor = 0.92 + (this.redClubOvr / 100) * 0.14;
    const lowFitnessMult = (this.launchConfig?.userFitnessPct ?? 85) < 50 ? 0.84 : 1.0;

    // Exhausted rest lock: after 4s continuous sprint, force jog for 3 seconds
    if (this.sprintExhaustedRestTimer > 0) {
      this.sprintExhaustedRestTimer = Math.max(0, this.sprintExhaustedRestTimer - dt);
      if (this.sprintExhaustedRestTimer === 0) this.sprintBurstSeconds = 0;
    }
    const wantsSprint = this.input.sprint || mag > 0.85;
    const canSprint = wantsSprint && p.stamina > 0.08 && this.sprintExhaustedRestTimer === 0;

    // Realistic Walk (2 km/h = 0.56 m/s) / Jog (9 km/h = 2.5 m/s) / Sprint (role top)
    let desiredSpeed = 0;
    if (mag > 0.04) {
      if (mag <= 0.18) desiredSpeed = 0.85; // Walk feel
      else if (!canSprint) desiredSpeed = (2.5 + (mag - 0.18) * 1.15) * clubFactor * lowFitnessMult; // Jog ~9 km/h
      else desiredSpeed = (roleTopMs + speedBoost * 0.08) * clubFactor * lowFitnessMult; // Sprint ~24-26 km/h
      desiredSpeed *= limpMult;
    }

    if (mag > 0.04) {
      const nx = this.input.moveX / mag;
      const nz = this.input.moveY / mag;
      p.targetFacingAngle = Math.atan2(nz, nx);
      p.idleTimer = 0;

      const angleDiff = Math.atan2(
        Math.sin(p.targetFacingAngle - p.facingAngle),
        Math.cos(p.targetFacingAngle - p.facingAngle)
      );
      // Realistic curved turning: ~0.4s turn
      const turnSpeed = p.speed > 4.5 ? 4.0 : 5.8;
      p.facingAngle += THREE.MathUtils.clamp(angleDiff, -turnSpeed * dt, turnSpeed * dt);

      if (
        !this.launchConfig?.noRainSlip &&
        this.weather === 'rain' &&
        canSprint &&
        p.speed > 5.8 &&
        Math.abs(angleDiff) > 1.25 &&
        p.specialPose !== 'rain_slip' &&
        Math.random() < dt * 1.4
      ) {
        p.specialPose = 'rain_slip';
        p.specialPoseTimer = 0.45;
        p.vx *= 0.55;
        p.vz *= 0.55;
        p.mudFactor = Math.min(1, (p.mudFactor ?? 0) + 0.18);
      }

      const turnSlowdown = p.speed < 2.0 ? 1 : 1 - Math.min(0.28, Math.abs(angleDiff) / Math.PI);
      const targetSpeed = desiredSpeed * turnSlowdown;

      // Smooth acceleration (0 -> 24 km/h in ~1.8s) and realistic 2-step deceleration
      const curSpd = Math.hypot(p.vx, p.vz);
      const accelDamp = targetSpeed > curSpd ? 1.85 : 3.8;
      p.vx = THREE.MathUtils.damp(p.vx, Math.cos(p.facingAngle) * targetSpeed, accelDamp, dt);
      p.vz = THREE.MathUtils.damp(p.vz, Math.sin(p.facingAngle) * targetSpeed, accelDamp, dt);

      if (this.launchConfig?.energyDrinkUnlimited) {
        p.stamina = 1.0;
      } else if (canSprint) {
        const sunDrain = this.weather === 'sunny' ? 1.1 : 1.0;
        const coldMult = this.launchConfig?.slowColdDrain ? 0.8 : 1.0;
        const fitDrain = (this.launchConfig?.userFitnessPct ?? 85) < 50 ? 1.35 : 1.0;
        this.sprintBurstSeconds += dt * fitDrain;
        p.stamina = Math.max(0, p.stamina - dt * 0.045 * sunDrain * coldMult * fitDrain);
        if (this.sprintBurstSeconds >= 4.0 || p.stamina <= 0.02) {
          this.sprintExhaustedRestTimer = 3.0;
        }
      } else {
        this.sprintBurstSeconds = Math.max(0, this.sprintBurstSeconds - dt * 0.65);
        p.stamina = Math.min(1, p.stamina + dt * 0.025);
      }
      if (this.weather === 'rain' && this.half >= 2 && Math.abs(p.x) < 16 && Math.abs(p.z) < 14) {
        p.mudFactor = Math.min(1, (p.mudFactor ?? 0) + dt * 0.045);
      }
      this.integratePlayerPosition(p, dt, elapsed);
      return;
    }

    // Joystick released: STOP IMMEDIATELY! NO auto-return offside, NO loose-ball auto-chase, NO auto positioning!
    p.vx = 0;
    p.vz = 0;
    p.speed = 0;
    const lookAngle = Math.atan2(this.ball.z - p.z, this.ball.x - p.x);
    let dA = lookAngle - p.facingAngle;
    while (dA > Math.PI) dA -= Math.PI * 2;
    while (dA < -Math.PI) dA += Math.PI * 2;
    p.facingAngle += dA * Math.min(1, dt * 6);
    p.stamina = Math.min(1, p.stamina + dt * 0.07);
    p.idleTimer += dt;
    this.integratePlayerPosition(p, dt, elapsed);
  }

  private updateAIPlayer(p: PlayerRuntimeState, dt: number, elapsed: number) {
    this.tickPlayerTimers(p, dt);

    // Realistic AI Stamina Curve across halves: 100% -> ~60% (Half 1) -> ~75% (Halftime partial recovery) -> ~30% (Half 2)
    if (this.phase === 'playing' && p.profile.role !== 'GK') {
      const lvSpec = PROGRESSION_TIERS[this.launchConfig?.progressionLevel ?? 1] ?? PROGRESSION_TIERS[1];
      const coldMult = this.launchConfig?.slowColdDrain && p.profile.team === 'red' ? 0.82 : 1.0;
      const tierMult = p.profile.team === 'red' ? lvSpec.staminaDrainMult : 0.94;
      const drainRate = 0.00192 * Math.max(0.45, p.speed / 7.2) * coldMult * tierMult;
      p.stamina = Math.max(0.08, p.stamina - dt * drainRate);
    }

    if (p.tackleTimer > 0) {
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.vx *= 0.92;
      p.vz *= 0.92;
      return;
    }
    if (p.specialPose === 'fallen' || p.specialPose === 'fallen_pain') {
      p.vx *= 0.85;
      p.vz *= 0.85;
      p.speed = 0;
      return;
    }

    const attackDir = this.getTeamAttackDir(p.profile.team);
    const home = this.getFormationPos(p.profile);
    const owner = this.ball.ownerId ? this.players.find((o) => o.profile.id === this.ball.ownerId) : null;
    const teamHasBall = owner?.profile.team === p.profile.team;
    const oppGoalX = attackDir * HALF_L;
    const ownGoalX = -attackDir * HALF_L;
    const limpMult = p.limpTimer > 0 ? 0.65 : 1.0;

    const isRed = p.profile.team === 'red';
    const userIsWinning = this.redScore > this.blueScore;
    const blueUrgentAttack = !isRed && userIsWinning;

    // 1. AI WITH BALL — GK 1-Arm Throw / 50m Punt, Switch Play, Smart Through-Balls, 1v1 Skill & Shots
    if (p.hasBall) {
      if (p.profile.role === 'GK') {
        this.clampGoalkeeperToOwnBox(p, 15.5, 13.5);
        p.gkHoldTimer = p.gkHoldTimer > 0 ? p.gkHoldTimer - dt : 0;
        if (p.gkHoldTimer <= 0 && elapsed - p.lastTouchTime > 1.35) {
          const openMate =
            this.players.find(
              (m) =>
                m.profile.team === p.profile.team &&
                m.activeOnPitch &&
                !m.walkingOffRed &&
                m.profile.id !== p.profile.id &&
                !this.isPlayerOffside(m, 0.05) &&
                Math.hypot(m.x - p.x, m.z - p.z) > 10 &&
                Math.hypot(m.x - p.x, m.z - p.z) < 25
            ) || this.findOpenTeammateForAI(p, attackDir);

          if (openMate) {
            const d = Math.hypot(openMate.x - p.x, openMate.z - p.z);
            const isHandThrow = d <= 24;
            this.kickPassToTeammate(p, openMate, {
              lofted: !isHandThrow,
              leadMeters: 0.8,
              speed: isHandThrow ? 16.0 : 24.5,
              playSound: isHandThrow ? 0.35 : 0.85,
            });
            if (isHandThrow) {
              this.ball.y = 1.65;
              p.kickTimer = 0;
              p.specialPose = 'gk_throw';
              p.specialPoseTimer = 0.55;
            }
          }
        } else {
          p.vx *= 0.85;
          p.vz *= 0.85;
          p.facingAngle = attackDir === 1 ? 0 : Math.PI;
        }
        return;
      }

      const distGoal = Math.hypot(oppGoalX - p.x, 0 - p.z);
      const insideBox = Math.abs(oppGoalX - p.x) < 16.5 && Math.abs(p.z) < 20.16;
      const oppGk = this.players.find(
        (m) => m.profile.team !== p.profile.team && m.activeOnPitch && m.profile.role === 'GK'
      );
      const gkRushingOut = oppGk ? Math.abs(oppGk.x - oppGoalX) > 4.2 : false;

      // Shoot inside box or dangerous zone — NEVER pass backwards in front of goal!
      const isMidfielder =
        p.profile.role === 'LCM' ||
        p.profile.role === 'RCM' ||
        p.profile.role === 'CDM' ||
        p.profile.role === 'LM' ||
        p.profile.role === 'RM';
      const isWingerRole = p.profile.role === 'LW' || p.profile.role === 'RW';
      const shootRange = blueUrgentAttack ? 27 : isMidfielder ? 26 : 23;
      const shootChanceRate = blueUrgentAttack ? 11.0 : 6.4;

      if (insideBox || (distGoal < shootRange && Math.random() < dt * shootChanceRate)) {
        // Chip lob over rushing goalkeeper if GK came out far!
        if (gkRushingOut && distGoal < 24 && distGoal > 9 && Math.random() < 0.45) {
          const aimZ = THREE.MathUtils.clamp((oppGk && oppGk.z > 0 ? -1.8 : 1.8), -2.6, 2.6);
          const dx = oppGoalX - p.x;
          const dz = aimZ - p.z;
          const d = Math.hypot(dx, dz) || 1;
          this.lastKickOffside = null;
          this.shotSaveCooldown = 0;
          this.releaseBallFromOwner(p);
          const chipSpeed = THREE.MathUtils.clamp(16.2 + distGoal * 0.14, 16.2, 19.8) * BALL_SPEED_SCALE;
          this.ball.vx = (dx / d) * chipSpeed;
          this.ball.vz = (dz / d) * chipSpeed;
          this.ball.vy = 5.6 + Math.random() * 1.0;
          this.ball.spinY = 0;
          this.ball.spinX = -0.8;
          p.kickTimer = 0.36;
          p.kickPower = 0.68;
          p.kickType = 'shoot';
          p.facingAngle = Math.atan2(dz, dx);
          matchAudio.playPass(true);
          return;
        }

        // Clinical corner finish (low or top corner, away from GK Z)
        const cornerSign = oppGk && oppGk.z > 0 ? -1 : 1;
        const aimZ = cornerSign * (2.35 + Math.random() * 0.72);
        const dx = oppGoalX - p.x;
        const dz = aimZ - p.z;
        const d = Math.hypot(dx, dz) || 1;
        this.lastKickOffside = null;
        this.shotSaveCooldown = 0;
        this.releaseBallFromOwner(p);
        const power = insideBox ? 0.76 + Math.random() * 0.24 : 0.86 + Math.random() * 0.14;
        const shotSpeed = (d > 23 ? 31.0 : 23.5 + power * 10.5) * BALL_SPEED_SCALE;
        this.ball.vx = (dx / d) * shotSpeed;
        this.ball.vz = (dz / d) * shotSpeed;
        this.ball.vy = insideBox ? 0.95 + Math.random() * 2.15 : 2.1 + Math.random() * 2.1;
        this.ball.spinY = (Math.random() - 0.5) * 1.5;
        this.ball.spinX = d > 22 ? 1.8 : 0.55;
        p.kickTimer = 0.4;
        p.kickPower = power;
        p.kickType = this.ball.y > 0.85 ? 'header' : 'shoot';
        p.facingAngle = Math.atan2(dz, dx);
        if (p.kickType === 'header') {
          matchAudio.playHeader();
        } else {
          matchAudio.playShoot(power);
        }
        return;
      }

      // Winger early whip cross from wide final third toward Striker in the box!
      if (isWingerRole && Math.abs(p.x - oppGoalX) < 23 && Math.abs(p.z) > 15.5) {
        const boxTarget = this.players.find(
          (m) =>
            m.profile.team === p.profile.team &&
            m.activeOnPitch &&
            !m.walkingOffRed &&
            m.profile.id !== p.profile.id &&
            !this.isPlayerOffside(m, 0.05) &&
            (m.profile.role === 'ST' || m.profile.role === 'LW' || m.profile.role === 'RW')
        );
        if (boxTarget && Math.abs(boxTarget.x - oppGoalX) < 24) {
          boxTarget.runTriggerTimer = 2.6;
          this.kickPassToTeammate(p, boxTarget, {
            lofted: true,
            leadMeters: 1.6,
            speed: 19.2,
            playSound: 0.78,
          });
          return;
        }
      }

      // Check nearby defenders
      let nearbyOpps = 0;
      let repelZ = 0;
      for (const opp of this.players) {
        if (opp.profile.team === p.profile.team || !opp.activeOnPitch || opp.walkingOffRed) continue;
        const dx = p.x - opp.x;
        const dz = p.z - opp.z;
        const d = Math.hypot(dx, dz);
        if (d < 5.5 && d > 0.01) {
          nearbyOpps++;
          repelZ += dz / d;
        }
      }

      const possessionTime = elapsed - p.lastTouchTime;
      const midfieldPasses = isRed ? this.redMidfieldPasses : this.blueMidfieldPasses;
      const forceForwardAfterMidfield = midfieldPasses >= 5;
      const minHoldTime = forceForwardAfterMidfield
        ? 0.45
        : blueUrgentAttack
        ? 0.65
        : p.profile.role === 'ST'
        ? 0.72
        : 1.15;
      const underDirectPressure = nearbyOpps >= 1;

      if (blueUrgentAttack && nearbyOpps <= 1 && p.skillTimer <= 0 && p.x * attackDir > -10 && Math.random() < dt * 2.8) {
        p.skillTimer = 0.42;
        const angle = p.facingAngle + (repelZ >= 0 ? 0.36 : -0.36);
        p.vx = Math.cos(angle) * 9.0;
        p.vz = Math.sin(angle) * 9.0;
        p.facingAngle = angle;
        return;
      }

      // Tiki-taka quick 1-2s pass & move, forcing vertical progression after 5 midfield passes!
      if (possessionTime >= minHoldTime || (underDirectPressure && possessionTime >= 0.45)) {
        // A) Switch Play to wide open winger on opposite flank
        if ((nearbyOpps >= 2 || Math.abs(p.z) > 13) && Math.abs(p.z) > 10.0) {
          const oppWinger = this.players.find(
            (m) =>
              m.profile.team === p.profile.team &&
              m.activeOnPitch &&
              !m.walkingOffRed &&
              m.profile.id !== p.profile.id &&
              !this.isPlayerOffside(m, 0.05) &&
              Math.sign(m.z) === -Math.sign(p.z) &&
              Math.abs(m.z - p.z) > 22
          );
          if (oppWinger) {
            this.kickPassToTeammate(p, oppWinger, {
              lofted: true,
              leadMeters: 1.6,
              speed: 19.2,
              playSound: 0.7,
            });
            p.runTriggerTimer = 3.2;
            return;
          }
        }

        // B) Penetrating Through Ball to Striker/Winger running behind defense (strictly onside!)
        const runner = this.players.find((m) => {
          if (m.profile.team !== p.profile.team || !m.activeOnPitch || m.walkingOffRed || m.profile.id === p.profile.id) return false;
          if (m.profile.role !== 'ST' && m.profile.role !== 'LW' && m.profile.role !== 'RW') return false;
          if (this.isPlayerOffside(m, 0.05)) return false;
          const d = Math.hypot(m.x - p.x, m.z - p.z);
          if (d < 7 || d > 38) return false;
          const forward = (m.x - p.x) * attackDir > (forceForwardAfterMidfield ? 2 : 4);
          return forward && (forceForwardAfterMidfield || m.runTriggerTimer > 0.2 || Math.random() < 0.55);
        });
        if (runner) {
          const d = Math.hypot(runner.x - p.x, runner.z - p.z);
          runner.runTriggerTimer = 3.2;
          this.kickPassToTeammate(p, runner, {
            leadMeters: 2.2,
            speed: THREE.MathUtils.clamp(14.8 + d * 0.14, 14.2, 19.5),
            lofted: d > 22,
            playSound: 0.62,
          });
          p.runTriggerTimer = 3.2;
          return;
        }

        // C) Progressive Triangle Pass (Defender -> Midfielder -> Winger -> Striker)
        const openMate = this.findOpenTeammateForAI(p, attackDir, false);
        if (openMate && (!forceForwardAfterMidfield || (openMate.x - p.x) * attackDir > 0)) {
          const d = Math.hypot(openMate.x - p.x, openMate.z - p.z);
          this.kickPassToTeammate(p, openMate, {
            leadMeters: 1.1,
            speed: THREE.MathUtils.clamp(13.8 + d * 0.14, 13.5, 18.5),
            lofted: d > 24,
            playSound: 0.5,
          });
          p.runTriggerTimer = 3.2;
          return;
        }

        // D) Recycle only if NOT forced forward and NOT already in front of opponent goal!
        const inFrontOfGoal = Math.abs(oppGoalX - p.x) < 25;
        if (!inFrontOfGoal && !forceForwardAfterMidfield) {
          const recycleMate = this.findOpenTeammateForAI(p, attackDir, true);
          if (recycleMate) {
            const d = Math.hypot(recycleMate.x - p.x, recycleMate.z - p.z);
            this.kickPassToTeammate(p, recycleMate, {
              leadMeters: 0.8,
              speed: THREE.MathUtils.clamp(13.2 + d * 0.1, 12.8, 17.0),
              lofted: Math.abs(recycleMate.z - p.z) > 22,
              playSound: 0.45,
            });
            p.runTriggerTimer = 2.6;
            return;
          }
        }
      }

      // E) 1v1 Skill move when beating a defender in transition
      if (nearbyOpps === 1 && p.x * attackDir > -6 && p.skillTimer <= 0 && possessionTime < 0.7 && Math.random() < dt * 1.8) {
        p.skillTimer = 0.42;
        const angle = p.facingAngle + (Math.random() > 0.5 ? 0.38 : -0.38);
        p.vx = Math.cos(angle) * 8.6;
        p.vz = Math.sin(angle) * 8.6;
        p.facingAngle = angle;
        return;
      }

      // Dribble directly forward toward opponent goal!
      const moveTargetX = oppGoalX;
      const moveTargetZ = THREE.MathUtils.clamp(p.z * 0.84 + repelZ * 3.0, -HALF_W + 4, HALF_W - 4);
      const dribbleSpd = (blueUrgentAttack ? 9.0 : 8.1) * limpMult;
      this.steerPlayerToward(p, moveTargetX, moveTargetZ, dribbleSpd, dt, elapsed);
      return;
    }

    // 2. SMART FIFA GOALKEEPER AI (NEVER leaves own box; jumps to catch or punch corner crosses!)
    if (p.profile.role === 'GK') {
      const savePoseActive =
        p.specialPoseTimer > 0 &&
        (p.specialPose === 'gk_catch_fall' ||
          p.specialPose === 'gk_catch_high' ||
          p.specialPose === 'gk_dive_left' ||
          p.specialPose === 'gk_dive_right' ||
          p.specialPose === 'gk_dive_low' ||
          p.specialPose === 'gk_punch' ||
          p.specialPose === 'gk_throw' ||
          p.specialPose === 'gk_getup' ||
          p.specialPose === 'gk_angry');
      if (savePoseActive) {
        // Transition from ground dive/catch smoothly into push-up gk_getup!
        if (
          p.specialPoseTimer < 0.14 &&
          (p.specialPose === 'gk_dive_left' ||
            p.specialPose === 'gk_dive_right' ||
            p.specialPose === 'gk_dive_low' ||
            p.specialPose === 'gk_catch_fall')
        ) {
          p.specialPose = 'gk_getup';
          p.specialPoseTimer = 0.52;
        }
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.vx *= 0.88;
        p.vz *= 0.88;
        p.speed = Math.hypot(p.vx, p.vz);
        this.clampGoalkeeperToOwnBox(p, 15.5, 13.5);
        return;
      }

      const distBallToGoal = Math.abs(this.ball.x - ownGoalX);
      const is1v1Breakaway =
        owner &&
        owner.profile.team !== p.profile.team &&
        distBallToGoal < 16.5 &&
        Math.abs(this.ball.z) < 16 &&
        !this.players.some(
          (d) =>
            d.profile.team === p.profile.team &&
            d.activeOnPitch &&
            d.profile.role !== 'GK' &&
            (d.x - owner.x) * -attackDir > 0.5
        );

      // High cross / corner ball inside 6-8m box: Goalkeeper stays in box and jumps to catch or punch!
      if (!this.ball.ownerId && distBallToGoal < 8.5 && Math.abs(this.ball.z) < 8.5) {
        const claimX = THREE.MathUtils.clamp(this.ball.x, Math.min(ownGoalX, ownGoalX + attackDir * 7.5), Math.max(ownGoalX, ownGoalX + attackDir * 7.5));
        const claimZ = THREE.MathUtils.clamp(this.ball.z, -6.5, 6.5);
        p.specialPose = 'gk_big';
        this.steerPlayerToward(p, claimX, claimZ, 7.6, dt, elapsed);
        const dBall = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
        if (dBall < 2.1 && this.ball.y >= 1.55 && this.ball.y <= 3.05 && this.shotSaveCooldown <= 0) {
          this.shotSaveCooldown = 0.45;
          this.ball.lastTeamTouch = p.profile.team;
          this.ball.lastPlayerTouchId = p.profile.id;
          p.jumpVy = 4.1;
          if (Math.random() < 0.5) {
            this.ball.ownerId = p.profile.id;
            p.hasBall = true;
            p.gkHoldTimer = 1.65;
            p.lastTouchTime = elapsed;
            p.specialPose = 'gk_catch_high';
            p.specialPoseTimer = 0.85;
            this.ball.vx = 0;
            this.ball.vz = 0;
            this.ball.vy = 0;
            this.setEvent('التقاط رائع!', `${p.profile.nameAr} يقفز ويمسك الكرة من العرضية`, 'idle');
            matchAudio.playControl();
          } else {
            p.specialPose = 'gk_punch';
            p.specialPoseTimer = 0.72;
            this.ball.vx = attackDir * 14.5;
            this.ball.vz = (this.ball.z >= 0 ? 1 : -1) * 9.5;
            this.ball.vy = 4.2;
            this.setEvent('إبعاد بالقبضة!', `${p.profile.nameAr} يقفز ويبعد الكرة بقبضته`, 'idle');
            matchAudio.playPass(true);
            matchAudio.playCrowdOoh();
          }
          this.clampGoalkeeperToOwnBox(p, 8.5, 7.5);
          return;
        }
        if (dBall < 1.7 && this.ball.y < 1.55) {
          this.ball.ownerId = p.profile.id;
          p.hasBall = true;
          p.gkHoldTimer = 2.0;
          p.lastTouchTime = elapsed;
          p.specialPose = 'gk_catch_fall';
          p.specialPoseTimer = 0.95;
          this.ball.vx = 0;
          this.ball.vz = 0;
          this.ball.vy = 0;
          this.setEvent('إمساك بالكرة!', `${p.profile.nameAr} يمسك بالكرة بيديه بثبات`, 'idle');
          matchAudio.playControl();
          this.clampGoalkeeperToOwnBox(p, 8.5, 7.5);
          return;
        }
        this.clampGoalkeeperToOwnBox(p, 8.5, 7.5);
        return;
      }

      if (is1v1Breakaway && !teamHasBall) {
        p.specialPose = 'gk_big';
        this.steerPlayerToward(p, this.ball.x, this.ball.z, 7.8, dt, elapsed);
        if (Math.hypot(p.x - this.ball.x, p.z - this.ball.z) < 2.4 && this.shotSaveCooldown <= 0) {
          this.shotSaveCooldown = 0.8;
          p.specialPose = 'gk_catch_fall';
          p.specialPoseTimer = 1.0;
          if (owner) {
            owner.hasBall = false;
          }
          this.ball.ownerId = p.profile.id;
          p.hasBall = true;
          p.gkHoldTimer = 2.0;
          p.lastTouchTime = elapsed;
          this.ball.vx = 0;
          this.ball.vz = 0;
          this.ball.vy = 0;
          this.ball.lastTeamTouch = p.profile.team;
          this.ball.lastPlayerTouchId = p.profile.id;
          this.setEvent('إنقاذ انفرادي بطولي!', `${p.profile.nameAr} يرتمي ويمسك الكرة من أقدام المهاجم`, 'idle');
          matchAudio.playControl();
        }
        this.clampGoalkeeperToOwnBox(p, 15.5, 13.5);
      } else if (distBallToGoal < 24 && !teamHasBall) {
        const outX = ownGoalX + attackDir * 2.2;
        const trackZ = THREE.MathUtils.clamp(this.ball.z * 0.32, -3.1, 3.1);
        p.specialPose = 'gk_big';
        this.steerPlayerToward(p, outX, trackZ, 6.2, dt, elapsed);
        if (Math.hypot(p.x - outX, p.z - trackZ) < 0.7) {
          p.facingAngle = Math.atan2(this.ball.z - p.z, this.ball.x - p.x);
        }
        this.clampGoalkeeperToOwnBox(p, 6.0, 5.0);
      } else {
        // Ball far: stay strictly on goal line in the center of the box — NEVER leave goal!
        const lineX = ownGoalX + attackDir * 0.9;
        const trackZ = THREE.MathUtils.clamp(this.ball.z * 0.12, -2.2, 2.2);
        p.specialPose = 'gk_ready';
        this.steerPlayerToward(p, lineX, trackZ, 5.5, dt, elapsed);
        this.clampGoalkeeperToOwnBox(p, 4.5, 4.2);
        if (Math.hypot(p.x - lineX, p.z - trackZ) < 0.5) {
          p.facingAngle = Math.atan2(this.ball.z - p.z, this.ball.x - p.x);
        }
      }
      return;
    }

    // 2B. Active Leading Pass Receiver: run cleanly onto incoming pass trajectory!
    if (p.profile.id === this.activePassTargetId && this.activePassTimer > 0 && !this.ball.ownerId) {
      const leadX = THREE.MathUtils.clamp(this.ball.x + this.ball.vx * 0.18, -HALF_L + 2, HALF_L - 2);
      const leadZ = THREE.MathUtils.clamp(this.ball.z + this.ball.vz * 0.18, -HALF_W + 2, HALF_W - 2);
      this.steerPlayerToward(p, leadX, leadZ, 8.9 * limpMult, dt, elapsed);
      return;
    }

    // 2C. IMMEDIATE OFFSIDE RETURN — Any outfield player (striker, winger, midfielder, defender) who is offside sprints straight back 2m behind defender line!
    if (this.offsideReturnSet.has(p.profile.id) || this.isPlayerOffside(p, 0.2)) {
      this.offsideReturnSet.add(p.profile.id);
      const safeX = this.getSafeOnsideX(p.profile.team, 2.2);
      const safeZ = THREE.MathUtils.clamp(p.z, -HALF_W + 4, HALF_W - 4);
      this.steerPlayerToward(p, safeX, safeZ, 9.1 * limpMult, dt, elapsed);
      return;
    }

    // 2D. LOOSE / FREE BALL CONTEST (FIFA): max 2 nearest outfield players from each team press the loose ball!
    if (!this.ball.ownerId && (p.profile.role as string) !== 'GK') {
      const isChasingLooseBall = this.isAmongClosestPressers(p, 2);
      if (isChasingLooseBall) {
        const leadX = THREE.MathUtils.clamp(this.ball.x + this.ball.vx * 0.16, -HALF_L + 2, HALF_L - 2);
        const leadZ = THREE.MathUtils.clamp(this.ball.z + this.ball.vz * 0.16, -HALF_W + 2, HALF_W - 2);
        this.steerPlayerToward(p, leadX, leadZ, 8.9 * limpMult, dt, elapsed);
        return;
      }
    }

    // 3. OUTFIELD AI WITHOUT BALL
    const isDefender = p.profile.role === 'LB' || p.profile.role === 'LCB' || p.profile.role === 'RCB' || p.profile.role === 'RB';
    const isForward = p.profile.role === 'ST' || p.profile.role === 'LW' || p.profile.role === 'RW';
    const isWinger = p.profile.role === 'LW' || p.profile.role === 'RW';
    const isMidfielder =
      p.profile.role === 'LCM' ||
      p.profile.role === 'RCM' ||
      p.profile.role === 'CDM' ||
      p.profile.role === 'LM' ||
      p.profile.role === 'RM';

    // GK Holding Ball Dead-Ball Rule: opponents NEVER crowd/steal from GK holding ball; retreat >= 5.8m!
    if (owner && owner.profile.role === 'GK' && owner.profile.team !== p.profile.team && owner.hasBall) {
      const dxAway = p.x - owner.x;
      const dzAway = p.z - owner.z;
      const distGk = Math.hypot(dxAway, dzAway) || 0.01;
      if (distGk < 6.0) {
        const retX = THREE.MathUtils.clamp(owner.x + (dxAway / distGk) * 6.5, -HALF_L + 4, HALF_L - 4);
        const retZ = THREE.MathUtils.clamp(owner.z + (dzAway / distGk) * 6.5, -HALF_W + 3, HALF_W - 3);
        this.steerPlayerToward(p, retX, retZ, 6.8 * limpMult, dt, elapsed);
        return;
      }
    }

    // Smart Disciplined Defense: STRICTLY MAX 2 pressers! 1 presses carrier, 2nd cuts passing lane behind him.
    // The remaining 8 players hold formation / mark men — NO crowding!
    if (!teamHasBall && owner && owner.profile.role !== 'GK') {
      const isPrimaryPresser = this.isAmongClosestPressers(p, 1);
      const isSecondPresser = !isPrimaryPresser && this.isAmongClosestPressers(p, 2);
      if (isPrimaryPresser) {
        const pressSpd = (blueUrgentAttack ? 9.1 : 8.7) * limpMult;
        const distBall = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
        if (distBall < 1.35 && elapsed - owner.lastTouchTime > 0.35) {
          const oppFwdX = Math.cos(owner.facingAngle);
          const oppFwdZ = Math.sin(owner.facingAngle);
          const dx = this.ball.x - p.x;
          const dz = this.ball.z - p.z;
          const d = Math.hypot(dx, dz) || 1;
          const fromBehind = oppFwdX * (dx / d) + oppFwdZ * (dz / d) > 0.45;
          if (!fromBehind) {
            p.kickTimer = 0.25;
            p.kickType = 'tackle';
            owner.hasBall = false;
            owner.expression = 'angry';
            this.ball.ownerId = p.profile.id;
            p.hasBall = true;
            p.lastTouchTime = elapsed;
            this.ball.lastTeamTouch = p.profile.team;
            this.ball.lastPlayerTouchId = p.profile.id;
            matchAudio.playControl();
            return;
          }
        }
        this.steerPlayerToward(p, this.ball.x, this.ball.z, pressSpd, dt, elapsed);
        return;
      }
      if (isSecondPresser) {
        const laneX = THREE.MathUtils.clamp(this.ball.x - attackDir * 5.0, -HALF_L + 4, HALF_L - 4);
        const laneZ = THREE.MathUtils.clamp(this.ball.z * 0.62, -13, 13);
        this.steerPlayerToward(p, laneX, laneZ, 8.2 * limpMult, dt, elapsed);
        return;
      }
    }

    // TEAM MOVEMENT (Pro Progression & 4-in-line Defense):
    const anchorPriority = (role: string): number => {
      if (role === 'LCB') return 0;
      if (role === 'RCB') return 1;
      if (role === 'LB') return 2;
      if (role === 'RB') return 3;
      if (role === 'CDM') return 4;
      return 5;
    };
    const outfieldMates = this.players
      .filter((m) => m.profile.team === p.profile.team && m.activeOnPitch && !m.walkingOffRed && m.profile.role !== 'GK')
      .sort((a, b) => anchorPriority(a.profile.role) - anchorPriority(b.profile.role) || (a.x * attackDir) - (b.x * attackDir));
    const isAnchorDefender = outfieldMates[0]?.profile.id === p.profile.id || outfieldMates[1]?.profile.id === p.profile.id;

    let targetX = home.x;
    let targetZ = home.z;
    let desiredMaxSpeed = 7.6 * limpMult;

    if (teamHasBall) {
      if (isAnchorDefender) {
        // 2 Anchor Center-Backs hold deep behind halfway line to protect against counter-attacks
        targetX = -attackDir * 12.5;
        targetZ = home.z * 0.72;
        desiredMaxSpeed = 7.4 * limpMult;
      } else {
        // Full progression: Midfielders support triangle, Wingers sprint wide, Strikers stretch defense onside
        const sideSign = this.half === 2 || this.half === 4 ? -1 : 1;
        const passMoveBoost = p.runTriggerTimer > 0 ? attackDir * 7.5 : 0;
        const advX = oppGoalX - attackDir * (isForward ? 8.5 : isMidfielder ? 18.0 : 24.5) + passMoveBoost;
        targetX = THREE.MathUtils.clamp(advX, -HALF_L + 5.5, HALF_L - 5.5);
        if (isWinger) {
          targetZ = (p.profile.role === 'LW' ? -23.0 : 23.0) * sideSign;
        } else if (isForward) {
          targetZ = THREE.MathUtils.clamp(this.ball.z * 0.25 + home.z * 0.4, -10, 10);
        } else {
          targetZ = home.z * 0.92;
        }
        desiredMaxSpeed = (blueUrgentAttack || p.runTriggerTimer > 0 ? 9.1 : 8.4) * limpMult;
      }
    } else {
      // Disciplined 4-in-line defense + fast fullback recovery + compact midfield/attack tracking!
      const ballDistToOwnGoal = Math.abs(this.ball.x - ownGoalX);
      const flipZ = this.half === 2 || this.half === 4 ? -1 : 1;
      if (isDefender) {
        const defLineX = ownGoalX + attackDir * THREE.MathUtils.clamp(ballDistToOwnGoal * 0.46, 8.0, 17.0);
        targetX = defLineX;
        const defZ: Record<string, number> = { LB: -16.5, LCB: -5.2, RCB: 5.2, RB: 16.5 };
        targetZ = (defZ[p.profile.role] ?? home.z * 0.8) * flipZ;
        const isFullback = p.profile.role === 'LB' || p.profile.role === 'RB';
        desiredMaxSpeed = (isFullback ? 9.0 : 8.5) * limpMult;
      } else if (isMidfielder) {
        const midLineX = ownGoalX + attackDir * THREE.MathUtils.clamp(ballDistToOwnGoal * 0.62, 16.0, 27.0);
        targetX = THREE.MathUtils.clamp(midLineX, -HALF_L + 14, HALF_L - 14);
        const midZ: Record<string, number> = { LM: -15, LCM: -6, CDM: 0, RCM: 6, RM: 15 };
        targetZ = (midZ[p.profile.role] ?? home.z * 0.8) * flipZ;
        desiredMaxSpeed = 8.4 * limpMult;
      } else {
        const fwdLineX = ownGoalX + attackDir * THREE.MathUtils.clamp(ballDistToOwnGoal * 0.72, 24.0, 38.0);
        targetX = THREE.MathUtils.clamp(fwdLineX, -HALF_L + 18, HALF_L - 18);
        targetZ = home.z * 0.7;
        desiredMaxSpeed = 8.2 * limpMult;
      }
    }

    if (teamHasBall && !isAnchorDefender && p.idleTimer > 1.2) {
      targetX += attackDir * 4.5;
      targetZ += Math.sin(elapsed * 2.2 + p.profile.number) * 3.8;
    }

    targetX = THREE.MathUtils.clamp(targetX, -HALF_L + 3, HALF_L - 3);
    targetZ = THREE.MathUtils.clamp(targetZ, -HALF_W + 3, HALF_W - 3);

    // Extra enforcement: anchor defenders never cross halfway line during attack!
    if (teamHasBall && isAnchorDefender && targetX * attackDir > -5.5) {
      targetX = -attackDir * 5.5;
    }

    // Clamp attacking targets strictly ONSIDE (at least 2m behind last defender line)
    if (targetX * attackDir > 0.1 && (targetX - this.ball.x) * attackDir > 0.1) {
      const safeLimitX = this.getSafeOnsideX(p.profile.team, 2.0);
      if (targetX * attackDir > safeLimitX * attackDir) {
        targetX = safeLimitX;
      }
    }

    const distToTarget = Math.hypot(targetX - p.x, targetZ - p.z);
    const spd = distToTarget > 3.2 ? desiredMaxSpeed : distToTarget > 0.9 ? 5.6 * limpMult : 0;
    this.steerPlayerToward(p, targetX, targetZ, spd, dt, elapsed);
  }

  private getOffsideLineX(attackingTeam: TeamId): number {
    const defTeam: TeamId = attackingTeam === 'red' ? 'blue' : 'red';
    const xs = this.players
      .filter((p) => p.profile.team === defTeam && p.activeOnPitch && !p.walkingOffRed)
      .map((p) => p.x)
      .sort((a, b) => (attackingTeam === 'red' ? b - a : a - b));
    return xs[1] ?? (attackingTeam === 'red' ? 35 : -35);
  }

  private isAmongClosestPressers(player: PlayerRuntimeState, maxCount: number): boolean {
    const myDist = Math.hypot(player.x - this.ball.x, player.z - this.ball.z);
    let closerCount = 0;
    for (const other of this.players) {
      if (other.profile.team !== player.profile.team || !other.activeOnPitch || other.walkingOffRed || other.profile.role === 'GK') continue;
      if (other.profile.id === player.profile.id) continue;
      const d = Math.hypot(other.x - this.ball.x, other.z - this.ball.z);
      if (d < myDist) closerCount++;
      if (closerCount >= maxCount) return false;
    }
    return true;
  }

  private findOpenTeammateForAI(
    passer: PlayerRuntimeState,
    attackDir: number,
    preferRecycle = false
  ): PlayerRuntimeState | null {
    let best: PlayerRuntimeState | null = null;
    let bestScore = -Infinity;

    const passerRole = passer.profile.role;
    const isDefender = passerRole === 'LB' || passerRole === 'LCB' || passerRole === 'RCB' || passerRole === 'RB';
    const isMidfielder =
      passerRole === 'LCM' || passerRole === 'RCM' || passerRole === 'CDM' || passerRole === 'LM' || passerRole === 'RM';

    for (const mate of this.players) {
      if (
        mate.profile.team !== passer.profile.team ||
        !mate.activeOnPitch ||
        mate.walkingOffRed ||
        mate.profile.id === passer.profile.id
      )
        continue;
      if (mate.profile.role === 'GK') continue;
      // NEVER pass to an offside teammate!
      if (this.isPlayerOffside(mate, 0.05)) continue;

      const dx = mate.x - passer.x;
      const dz = mate.z - passer.z;
      const d = Math.hypot(dx, dz);
      if (d < 5 || d > 42) continue;

      const forwardGain = dx * attackDir;
      const mateRole = mate.profile.role;
      const mateIsDefender = mateRole === 'LB' || mateRole === 'LCB' || mateRole === 'RCB' || mateRole === 'RB';
      const mateIsMid =
        mateRole === 'LCM' || mateRole === 'RCM' || mateRole === 'CDM' || mateRole === 'LM' || mateRole === 'RM';
      const mateIsFwd = mateRole === 'ST' || mateRole === 'LW' || mateRole === 'RW';

      // Check if passing lane is blocked by opponent
      let laneBlocked = false;
      const ux = dx / d;
      const uz = dz / d;
      for (const opp of this.players) {
        if (opp.profile.team === passer.profile.team || !opp.activeOnPitch || opp.walkingOffRed) continue;
        const opx = opp.x - passer.x;
        const opz = opp.z - passer.z;
        const proj = opx * ux + opz * uz;
        if (proj > 2.0 && proj < d - 2.0) {
          const perpDist = Math.abs(opx * -uz + opz * ux);
          if (perpDist < 1.45) {
            laneBlocked = true;
            break;
          }
        }
      }

      if (laneBlocked && !preferRecycle) continue;

      // FIFA Hierarchy: Defender -> Midfielder -> Winger -> Striker
      let roleHierarchyBonus = 0;
      if (isDefender) {
        if (mateIsMid) roleHierarchyBonus = 8.0;
        else if (mateIsFwd) roleHierarchyBonus = 5.0;
      } else if (isMidfielder) {
        if (mateIsFwd) roleHierarchyBonus = 9.0;
        else if (mateIsMid) roleHierarchyBonus = 4.0;
      }

      // Recycling bonus if requested or if no clear forward option
      let recycleBonus = 0;
      if (preferRecycle) {
        if (forwardGain < 2.0) recycleBonus = 12.0;
        if (mateIsDefender || mateRole === 'CDM') recycleBonus += 6.0;
        if (Math.sign(mate.z) !== Math.sign(passer.z)) recycleBonus += 5.0; // switch play across pitch
      }

      const userBonus =
        mate.profile.id === this.controlledId
          ? this.launchConfig?.captainPassPriority
            ? 22.0
            : 12.0
          : 0;
      const callBonus = mate.openCallTimer > 0 ? 7.0 : 0;
      const triangleDistanceScore = 14.0 - Math.abs(d - 11.0); // peaks around 10-12m (triangle spacing)

      const score =
        (preferRecycle ? 0 : forwardGain * 0.7) +
        roleHierarchyBonus +
        recycleBonus +
        userBonus +
        callBonus +
        triangleDistanceScore * 0.5 -
        (laneBlocked ? 25.0 : 0);

      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  private steerPlayerToward(
    p: PlayerRuntimeState,
    tx: number,
    tz: number,
    maxSpeed: number,
    dt: number,
    elapsed: number
  ) {
    const dx = tx - p.x;
    const dz = tz - p.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.35 && maxSpeed > 0.2) {
      p.targetFacingAngle = Math.atan2(dz, dx);
      const angleDiff = Math.atan2(
        Math.sin(p.targetFacingAngle - p.facingAngle),
        Math.cos(p.targetFacingAngle - p.facingAngle)
      );
      p.facingAngle += THREE.MathUtils.clamp(angleDiff, -7.5 * dt, 7.5 * dt);
      const lvSpec = PROGRESSION_TIERS[this.launchConfig?.progressionLevel ?? 1] ?? PROGRESSION_TIERS[1];
      const clubPowMult = p.profile.team === 'blue' ? 0.84 + (this.blueClubOvr / 100) * 0.30 : 0.88 + (this.redClubOvr / 100) * 0.24;
      const oppTierMult = (p.profile.team === 'blue' ? lvSpec.oppSpeedMult : 1.0) * clubPowMult;
      const fatigueMult =
        p.profile.id !== this.controlledId && p.stamina < 0.3
          ? THREE.MathUtils.clamp(0.72 + (p.stamina / 0.3) * 0.28, 0.72, 1.0)
          : 1.0;
      const effectiveMax = maxSpeed * PLAYER_SPEED_SCALE * oppTierMult * fatigueMult;
      const spd = Math.min(effectiveMax, dist * 3.0);
      p.vx = THREE.MathUtils.damp(p.vx, Math.cos(p.facingAngle) * spd, 10, dt);
      p.vz = THREE.MathUtils.damp(p.vz, Math.sin(p.facingAngle) * spd, 10, dt);
      p.idleTimer = 0;
    } else {
      // Dynamic FIFA footwork when in position: players NEVER stand still watching the ball!
      p.targetFacingAngle = Math.atan2(this.ball.z - p.z, this.ball.x - p.x);
      const angleDiff = Math.atan2(
        Math.sin(p.targetFacingAngle - p.facingAngle),
        Math.cos(p.targetFacingAngle - p.facingAngle)
      );
      p.facingAngle += THREE.MathUtils.clamp(angleDiff, -6.5 * dt, 6.5 * dt);

      // Light active sway & foot readjustment
      const swayFreq = 3.5;
      const swayAmp = 0.55;
      const swayZ = Math.sin(elapsed * swayFreq + p.profile.number * 1.8) * swayAmp;
      const swayX = Math.cos(elapsed * swayFreq * 0.7 + p.profile.number) * (swayAmp * 0.4);
      p.vx = THREE.MathUtils.damp(p.vx, swayX, 6, dt);
      p.vz = THREE.MathUtils.damp(p.vz, swayZ, 6, dt);
      p.speed = Math.hypot(p.vx, p.vz);
      p.stridePhase += Math.max(0.6, p.speed) * dt * 2.5;
      p.idleTimer += dt;
    }

    this.integratePlayerPosition(p, dt, elapsed);
  }

  private tickPlayerTimers(p: PlayerRuntimeState, dt: number) {
    if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);
    if (p.tackleTimer > 0) p.tackleTimer = Math.max(0, p.tackleTimer - dt);
    if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    if (p.limpTimer > 0) {
      p.limpTimer = Math.max(0, p.limpTimer - dt);
      if (p.specialPose === 'none') p.specialPose = 'limp';
      if (p.limpTimer === 0 && p.specialPose === 'limp') p.specialPose = 'none';
    }
    if (p.openCallTimer > 0) p.openCallTimer = Math.max(0, p.openCallTimer - dt);
    if (p.trapTimer > 0) p.trapTimer = Math.max(0, p.trapTimer - dt);
    if (p.skillTimer > 0) p.skillTimer = Math.max(0, p.skillTimer - dt);
    if (p.runTriggerTimer > 0) p.runTriggerTimer = Math.max(0, p.runTriggerTimer - dt);
    if (p.specialPoseTimer > 0) {
      p.specialPoseTimer = Math.max(0, p.specialPoseTimer - dt);
      if (p.specialPoseTimer === 0 && p.specialPose !== 'knee_slide' && p.specialPose !== 'arms_wide') {
        p.specialPose = p.limpTimer > 0 ? 'limp' : 'none';
      }
    }

    if (p.jumpY > 0 || p.jumpVy > 0) {
      p.jumpY += p.jumpVy * dt;
      p.jumpVy -= 14 * dt;
      if (p.jumpY <= 0) {
        p.jumpY = 0;
        p.jumpVy = 0;
      }
    }
  }

  private clampGoalkeeperToOwnBox(p: PlayerRuntimeState, maxOutFromGoalLine = 16.0, maxZ = 14.0) {
    const gkDir = this.getTeamAttackDir(p.profile.team);
    const ownGoalX = -gkDir * HALF_L;
    const xA = ownGoalX - gkDir * 0.4;
    const xB = ownGoalX + gkDir * maxOutFromGoalLine;
    p.x = THREE.MathUtils.clamp(p.x, Math.min(xA, xB), Math.max(xA, xB));
    p.z = THREE.MathUtils.clamp(p.z, -maxZ, maxZ);
  }

  private integratePlayerPosition(p: PlayerRuntimeState, dt: number, _elapsed: number) {
    p.x = THREE.MathUtils.clamp(p.x + p.vx * dt, -HALF_L - 1.5, HALF_L + 1.5);
    p.z = THREE.MathUtils.clamp(p.z + p.vz * dt, -HALF_W - 1.5, HALF_W + 1.5);
    if (
      p.profile.role === 'GK' &&
      p.activeOnPitch &&
      !p.walkingOffRed &&
      this.phase !== 'entrance' &&
      this.phase !== 'paused_halftime'
    ) {
      this.clampGoalkeeperToOwnBox(p, 16.0, 14.0);
    }
    p.speed = Math.hypot(p.vx, p.vz);
    if (p.speed > 0.2) {
      p.stridePhase += p.speed * dt * 2.45;
    }
  }

  private enforceTeamSpacingAndAntiClustering(dt: number) {
    // FIFA SPACING RULE:
    // No 3 players in same 5 meters area.
    // If 3 players are close, 2 must move away immediately, run to open space!
    const teams: TeamId[] = ['red', 'blue'];
    for (const team of teams) {
      const teamPlayers = this.players.filter(
        (p) => p.profile.team === team && p.activeOnPitch && !p.walkingOffRed && p.profile.role !== 'GK'
      );

      for (let i = 0; i < teamPlayers.length; i++) {
        const p = teamPlayers[i];
        if (p.hasBall) continue; // Ball carrier keeps possession corridor

        // Detect teammates within 5.0m
        const closeTeammates: PlayerRuntimeState[] = [];
        for (let j = 0; j < teamPlayers.length; j++) {
          if (i === j) continue;
          const other = teamPlayers[j];
          const dist = Math.hypot(other.x - p.x, other.z - p.z);
          if (dist < 5.0) {
            closeTeammates.push(other);
          }
        }

        // 3 or more players in same 5m area -> disperse immediately away from cluster!
        if (closeTeammates.length >= 2) {
          let avgX = p.x;
          let avgZ = p.z;
          for (const m of closeTeammates) {
            avgX += m.x;
            avgZ += m.z;
          }
          avgX /= (closeTeammates.length + 1);
          avgZ /= (closeTeammates.length + 1);

          let pushX = p.x - avgX;
          let pushZ = p.z - avgZ;
          const pushLen = Math.hypot(pushX, pushZ) || 0.01;
          pushX /= pushLen;
          pushZ /= pushLen;

          if (Math.abs(pushZ) < 0.2) {
            pushZ = p.z < 0 ? -1 : 1;
          }

          const disperseSpeed = 8.5;
          p.x += pushX * disperseSpeed * dt;
          p.z += pushZ * disperseSpeed * dt;
          p.x = THREE.MathUtils.clamp(p.x, -HALF_L + 2.5, HALF_L - 2.5);
          p.z = THREE.MathUtils.clamp(p.z, -HALF_W + 2.5, HALF_W - 2.5);
        }
      }
    }
  }

  private resolvePlayerCollisions() {
    const minDist = 0.56; // >= 50cm separation so players never overlap
    const len = this.players.length;
    for (let i = 0; i < len; i++) {
      const a = this.players[i];
      if (!a.activeOnPitch) continue;
      for (let j = i + 1; j < len; j++) {
        const b = this.players[j];
        if (!b.activeOnPitch) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const overlap = (minDist - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;
        }
      }
    }
  }

  private updateBallPhysics(dt: number, elapsed: number) {
    const owner = this.ball.ownerId ? this.players.find((p) => p.profile.id === this.ball.ownerId && p.activeOnPitch) : null;

    if (owner) {
      // Dribbling: ball stays close to foot and gets pushed slightly every 2 running steps
      const dribbleDist = 0.36 + Math.max(0, Math.sin(owner.stridePhase)) * 0.24;
      const sideOffset = Math.sin(owner.stridePhase * 0.5) * 0.1;
      const fwdX = Math.cos(owner.facingAngle);
      const fwdZ = Math.sin(owner.facingAngle);
      const targetBX = owner.x + fwdX * dribbleDist - fwdZ * sideOffset;
      const targetBZ = owner.z + fwdZ * dribbleDist + fwdX * sideOffset;

      this.ball.x = THREE.MathUtils.damp(this.ball.x, targetBX, 24, dt);
      this.ball.z = THREE.MathUtils.damp(this.ball.z, targetBZ, 24, dt);
      this.ball.y = this.ball.radius;
      this.ball.vx = owner.vx;
      this.ball.vz = owner.vz;
      this.ball.vy = 0;

      // Check opponent interception (NEVER steal directly out of Goalkeeper hands!)
      if (owner.profile.role !== 'GK') {
        for (const opp of this.players) {
          if (!opp.activeOnPitch || opp.walkingOffRed || opp.profile.team === owner.profile.team) continue;
          if (elapsed - owner.lastTouchTime < 0.35) continue;
          const d = Math.hypot(opp.x - this.ball.x, opp.z - this.ball.z);
          if (d < 0.72) {
            this.gegenpressTeam = owner.profile.team;
            this.gegenpressTimer = 1.5;
            this.lastKickOffside = null;
            this.lastAssistCandidateId = null;
            owner.hasBall = false;
            owner.expression = 'angry';
            this.ball.ownerId = opp.profile.id;
            opp.hasBall = true;
            opp.lastTouchTime = elapsed;
            this.ball.lastTeamTouch = opp.profile.team;
            this.ball.lastPlayerTouchId = opp.profile.id;
            matchAudio.playControl();
            break;
          }
        }
      }
    } else {
      // Free-flight / rolling ball physics: passes NEVER curve in the air; shots keep Magnus spin!
      const isDirectedPass = this.activePassTimer > 0 && this.activePassTargetId !== null;
      if (isDirectedPass) {
        this.ball.spinY = 0;
        this.ball.spinX = 0;
      } else if (this.ball.y > this.ball.radius + 0.08 && Math.abs(this.ball.spinY) > 0.02) {
        this.ball.vx += -this.ball.vz * this.ball.spinY * dt * 0.42;
        this.ball.vz += this.ball.vx * this.ball.spinY * dt * 0.42;
        this.ball.spinY *= Math.pow(0.55, dt);
      }

      this.ball.x += this.ball.vx * dt;
      this.ball.z += this.ball.vz * dt;
      this.ball.y += this.ball.vy * dt;

      if (this.ball.y > this.ball.radius) {
        this.ball.vy -= (9.81 + (isDirectedPass ? 0 : this.ball.spinX * 2.4)) * dt;
      }
      if (this.ball.y <= this.ball.radius) {
        this.ball.y = this.ball.radius;
        if (this.ball.vy < -1.1) {
          matchAudio.playBounce(Math.min(1, Math.abs(this.ball.vy) / 9));
          this.ball.vy = -this.ball.vy * (isDirectedPass ? 0.35 : 0.56);
          if (this.weather === 'rain') {
            this.ball.vx *= 1.08;
            this.ball.vz *= 1.08;
          }
        } else {
          this.ball.vy = 0;
        }
        // Straight low-friction ground roll (even faster/slicker in Rain!)
        const isRain = this.weather === 'rain';
        const friction = this.activePassTimer > 0
          ? Math.pow(isRain ? 0.91 : 0.84, dt)
          : Math.pow(isRain ? 0.54 : 0.32, dt);
        this.ball.vx *= friction;
        this.ball.vz *= friction;
        this.ball.spinY *= Math.pow(0.3, dt);
        this.ball.spinX = 0;
      } else {
        const airDrag = isDirectedPass ? Math.pow(0.97, dt) : Math.pow(0.86, dt);
        this.ball.vx *= airDrag;
        this.ball.vz *= airDrag;
      }

      // Metallic goal post & crossbar collisions (7.32m wide x 2.44m high) + goal frame shake!
      if (Math.abs(this.ball.x) >= HALF_L - 0.18 && Math.abs(this.ball.x) <= HALF_L + 0.22) {
        const hitLeftPost = Math.abs(this.ball.z + 3.66) < 0.19 && this.ball.y <= 2.52;
        const hitRightPost = Math.abs(this.ball.z - 3.66) < 0.19 && this.ball.y <= 2.52;
        const hitCrossbar = Math.abs(this.ball.z) <= 3.74 && Math.abs(this.ball.y - 2.44) < 0.19;
        if (hitLeftPost || hitRightPost || hitCrossbar) {
          this.ball.vx = -this.ball.vx * 0.65;
          this.ball.vz = (this.ball.vz + (hitLeftPost ? -2.2 : hitRightPost ? 2.2 : 0)) * 0.72;
          if (hitCrossbar) this.ball.vy = Math.abs(this.ball.vy) * 0.65;
          this.ball.x = Math.sign(this.ball.x) * (HALF_L - 0.24);
          this.postShakeTimer = 0.65;
          this.postShakeSide = this.ball.x > 0 ? 1 : -1;
          matchAudio.playPostHit(hitCrossbar);
          // ONLY goals trigger replays — zero replay on post/crossbar hits!
        }
      }

      // FIFA Defender Shot-Block & Handball + Goalkeeper Shot-Saves!
      const ballSpd = Math.hypot(this.ball.vx, this.ball.vz);
      if (ballSpd > 11.5 && this.shotSaveCooldown <= 0) {
        const goalSide: -1 | 1 = this.ball.vx > 0 ? 1 : -1;
        const defendingTeam: TeamId = this.getTeamAttackDir('red') === goalSide ? 'blue' : 'red';
        const goalX = goalSide * HALF_L;

        // 1. Defender Shot-Block & Occasional Handball inside/near box
        if (Math.abs(this.ball.x - goalX) < 22 && this.ball.y < 1.85 && this.ball.lastTeamTouch !== defendingTeam) {
          for (const def of this.players) {
            if (!def.activeOnPitch || def.walkingOffRed || def.profile.team !== defendingTeam || def.profile.role === 'GK') continue;
            const dDef = Math.hypot(def.x - this.ball.x, def.z - this.ball.z);
            if (dDef < 0.85) {
              // Check realistic handball (arm hit at chest/shoulder height)
              if (this.handballCooldown <= 0 && this.ball.y >= 0.95 && this.ball.y <= 1.48 && Math.random() < 0.09) {
                this.handballCooldown = 14;
                this.fouls += 1;
                const awardTeam: TeamId = defendingTeam === 'red' ? 'blue' : 'red';
                const insideBox = Math.abs(goalX - def.x) < 16.5 && Math.abs(def.z) < 20.16;
                this.setEvent('لمسة يد!', `احتساب لمسة يد على ${def.profile.nameAr}`, insideBox ? 'penalty' : 'foul');
                if (insideBox) {
                  this.beginSetPiece('penalty', awardTeam, goalX - goalSide * 11, 0);
                } else {
                  this.beginSetPiece('dangerous_fk', awardTeam, def.x, def.z);
                }
                return;
              }
              // Clean body block deflection!
              this.ball.vx = -this.ball.vx * 0.42;
              this.ball.vz += (Math.random() - 0.5) * 6;
              this.ball.vy = Math.max(1.2, this.ball.vy * 0.5);
              this.ball.lastTeamTouch = defendingTeam;
              this.ball.lastPlayerTouchId = def.profile.id;
              this.shotSaveCooldown = 0.25;
              matchAudio.playPass(true);
              break;
            }
          }
        }

        // 2. Smart Goalkeeper Shot Save (Catch & fall / Dive corner / Punch high / Low dive)
        const gk = this.players.find((p) => p.profile.team === defendingTeam && p.profile.role === 'GK');
        if (
          gk &&
          Math.abs(this.ball.x - gk.x) < 1.8 &&
          Math.abs(this.ball.x - goalX) < 5.5 &&
          Math.abs(this.ball.z) <= 4.1 &&
          this.ball.y <= 2.85
        ) {
          const dz = this.ball.z - gk.z;
          const absDz = Math.abs(dz);
          // Extreme 120 km/h top/bottom corner rocket beats GK dive reach!
          const lvSpec = PROGRESSION_TIERS[this.launchConfig?.progressionLevel ?? 1] ?? PROGRESSION_TIERS[1];
          const superGkBonus = defendingTeam === 'blue' && lvSpec.superGk ? 0.36 : 0;
          const reachLimit = (ballSpd > 29.5 ? 1.95 : 2.55) + superGkBonus;
          if (absDz <= reachLimit) {
            this.shotSaveCooldown = 0.35;
            this.ball.lastTeamTouch = defendingTeam;
            this.ball.lastPlayerTouchId = gk.profile.id;
            if (ballSpd < 20.5 && absDz < 1.25 && this.ball.y < 1.75) {
              // Weak shot to center: Catch with both hands & fall
              this.ball.ownerId = gk.profile.id;
              gk.hasBall = true;
              gk.gkHoldTimer = 2.0;
              gk.lastTouchTime = elapsed;
              gk.specialPose = 'gk_catch_fall';
              gk.specialPoseTimer = 1.0;
              this.setEvent('تصدي رائع!', `${gk.profile.nameAr} يمسك بالكرة بثبات`, 'idle');
              matchAudio.playControl();
            } else if (this.ball.y >= 1.85 && absDz < 1.35) {
              // Overhead high catch!
              this.ball.ownerId = gk.profile.id;
              gk.hasBall = true;
              gk.gkHoldTimer = 2.0;
              gk.lastTouchTime = elapsed;
              gk.jumpVy = 3.8;
              gk.specialPose = 'gk_catch_high';
              gk.specialPoseTimer = 0.85;
              this.setEvent('قفزة عالية!', `${gk.profile.nameAr} يلتقط الكرة من الأعلى`, 'idle');
              matchAudio.playControl();
            } else if (this.ball.y >= 1.65) {
              // High wide shot: Jump & punch away!
              gk.jumpVy = 4.2;
              gk.specialPose = 'gk_punch';
              gk.specialPoseTimer = 0.7;
              this.ball.vx = -goalSide * 13.5;
              this.ball.vz = (this.ball.z >= 0 ? 1 : -1) * 9.0;
              this.ball.vy = 4.4;
              this.setEvent('إبعاد بالقبضة!', `${gk.profile.nameAr} يبعد تسديدة عالية`, 'idle');
              matchAudio.playPass(true);
              matchAudio.playCrowdOoh();
            } else if (this.ball.y < 0.75) {
              // Low ground shot: Low dive & push wide!
              gk.vz = Math.sign(dz || 1) * 6.0;
              gk.specialPose = 'gk_dive_low';
              gk.specialPoseTimer = 0.85;
              this.ball.vx = goalSide * 3.8;
              this.ball.vz = Math.sign(this.ball.z || 1) * 12.2;
              this.ball.vy = 1.4;
              this.setEvent('إنقاذ أرضي!', `${gk.profile.nameAr} يتصدى لتسديدة أرضية`, 'idle');
              matchAudio.playPass(true);
              matchAudio.playCrowdOoh();
            } else {
              // Strong corner shot: Full-stretch dive tipping out for corner!
              gk.vz = Math.sign(dz || 1) * 6.8;
              gk.jumpVy = 2.6;
              const diveRight = dz * (gk.facingAngle === 0 ? 1 : -1) >= 0;
              gk.specialPose = diveRight ? 'gk_dive_right' : 'gk_dive_left';
              gk.specialPoseTimer = 0.92;
              this.ball.vx = goalSide * 3.5;
              this.ball.vz = Math.sign(this.ball.z || 1) * 12.8;
              this.ball.vy = 2.4;
              this.setEvent('تألق الحارس!', `${gk.profile.nameAr} يطير ويبعد الكرة إلى ركنية`, 'idle');
              matchAudio.playPass(true);
              matchAudio.playCrowdOoh();
              if (gk.profile.team === 'red') this.userSavesCount += 1;
              // ONLY goals trigger replays — zero replay on GK saves!
            }
          }
        }
      }

      // Check ball pickup / chest control / corner header jump + Automatic Offside!
      if (this.ball.y < 2.35) {
        for (const p of this.players) {
          if (!p.activeOnPitch || p.walkingOffRed) continue;
          if (p.profile.id === this.ball.lastPlayerTouchId && elapsed - p.lastTouchTime < 0.25) continue;
          const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
          const pickupR = p.profile.role === 'GK' ? 1.15 : 0.85;
          if (d < pickupR) {
            // Check Automatic FIFA Offside on touch!
            if (
              this.lastKickOffside &&
              p.profile.team === this.lastKickOffside.team &&
              this.lastKickOffside.offsidePlayerIds.includes(p.profile.id)
            ) {
              this.triggerAutomaticOffside(p);
              return;
            }
            if (this.lastKickOffside && p.profile.team !== this.lastKickOffside.team) {
              this.lastKickOffside = null;
            }

            if (this.ball.y >= 1.35) {
              if (p.profile.id === this.controlledId) {
                if (this.queuedAction?.kind === 'shoot' || this.isChargingShoot) {
                  const pow = THREE.MathUtils.clamp(this.shootCharge || this.queuedAction?.power || 0.85, 0.55, 1);
                  this.queuedAction = null;
                  this.isChargingShoot = false;
                  this.shootCharge = 0;
                  this.executeUserShoot(pow);
                  break;
                }
                if (this.queuedAction?.kind === 'pass' || this.isChargingPass) {
                  const pow = THREE.MathUtils.clamp(this.passCharge || this.queuedAction?.power || 0.72, 0.45, 1);
                  this.queuedAction = null;
                  this.isChargingPass = false;
                  this.passCharge = 0;
                  this.executeUserPass(pow);
                  break;
                }
              }
              const dir = this.getTeamAttackDir(p.profile.team);
              p.jumpVy = 3.6;
              p.kickTimer = 0.3;
              p.kickType = 'header';
              p.lastTouchTime = elapsed;
              this.ball.lastTeamTouch = p.profile.team;
              this.ball.lastPlayerTouchId = p.profile.id;
              this.ball.vx = dir * (17.5 + Math.random() * 5);
              this.ball.vz = p.profile.id === this.controlledId ? Math.sin(this.getUserAimAngle(p)) * 3.0 : (Math.random() - 0.5) * 4.5;
              this.ball.vy = 1.35;
              matchAudio.playHeader();
              break;
            }
            if (this.ball.y > 0.72) {
              p.trapTimer = 0.28;
            }
            this.ball.ownerId = p.profile.id;
            p.hasBall = true;
            p.lastTouchTime = elapsed;
            if (p.profile.role === 'GK') p.gkHoldTimer = 1.45;
            this.ball.lastTeamTouch = p.profile.team;
            this.ball.lastPlayerTouchId = p.profile.id;
            this.activePassTargetId = null;
            this.activePassTimer = 0;
            // Clean trap: AI or Striker settles the ball cleanly without switching user off Striker #9!
            if (p.profile.team === 'red' && p.profile.role !== 'GK') {
              this.ball.vx = 0;
              this.ball.vz = 0;
            }
            matchAudio.playControl();
            break;
          }
        }
      }

      // Check Goal Scored (7.32m wide x 2.44m high) vs Out-of-Bounds Set Pieces
      if (Math.abs(this.ball.x) >= HALF_L && Math.abs(this.ball.z) <= 3.66 && this.ball.y <= 2.44) {
        const scorer = this.players.find((pl) => pl.profile.id === this.ball.lastPlayerTouchId);
        if (
          scorer &&
          this.lastKickOffside &&
          scorer.profile.team === this.lastKickOffside.team &&
          this.lastKickOffside.offsidePlayerIds.includes(scorer.profile.id)
        ) {
          this.triggerAutomaticOffside(scorer, 'هدف ملغي بداعي التسلل!');
          return;
        }
        if (scorer) scorer.playedWellScore += 1.5;
        const scoredOnSide: -1 | 1 = this.ball.x > 0 ? 1 : -1;
        this.handleGoalScored(scoredOnSide);
      } else if (Math.abs(this.ball.z) > HALF_W) {
        const throwTeam: TeamId = this.ball.lastTeamTouch === 'red' ? 'blue' : 'red';
        const clampX = THREE.MathUtils.clamp(this.ball.x, -HALF_L + 3, HALF_L - 3);
        const sideZ = Math.sign(this.ball.z) * HALF_W;
        this.beginSetPiece('throwin', throwTeam, clampX, sideZ);
      } else if (Math.abs(this.ball.x) > HALF_L) {
        const side: -1 | 1 = this.ball.x > 0 ? 1 : -1;
        const defendingTeam: TeamId = this.getTeamAttackDir('red') === side ? 'blue' : 'red';
        const attackingTeam: TeamId = defendingTeam === 'red' ? 'blue' : 'red';
        if (this.ball.lastTeamTouch === defendingTeam) {
          const zSign = Math.sign(this.ball.z || 1);
          this.beginSetPiece('corner', attackingTeam, side * (HALF_L - 0.35), zSign * (HALF_W - 0.35));
        } else {
          if (Math.abs(this.ball.z) < 12) {
            this.crowdMood = 'miss';
            this.crowdMoodTimer = 2.6;
            this.crowdChant = 'اوه! فرصة خطيرة ضائعة';
            matchAudio.playMissGroan();
          }
          const zCorner = this.ball.z >= 0 ? 4.2 : -4.2;
          this.beginSetPiece('goalkick', defendingTeam, side * (HALF_L - 5.5), zCorner);
        }
      }
    }

    this.syncBallMeshAndShadow(dt);
  }

  private syncBallMeshAndShadow(dt: number) {
    // Update Ball 3D Mesh + Exact Rolling Spin + Flush Ground Shadow (NEVER slices through ball!)
    this.pitchAssets.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);
    const ballSphere = this.pitchAssets.ballMesh.userData.ballSphere as THREE.Mesh;
    const ballShadow = this.pitchAssets.ballMesh.userData.ballShadow as THREE.Mesh;
    if (ballSphere) {
      const rollFactor = dt / this.ball.radius;
      ballSphere.rotation.z -= this.ball.vx * rollFactor;
      ballSphere.rotation.x += this.ball.vz * rollFactor;
      ballSphere.rotation.y += this.ball.spinY * dt * 2.5;
    }
    if (ballShadow) {
      const heightAboveTurf = Math.max(0, this.ball.y - this.ball.radius);
      ballShadow.position.y = 0.012 - this.ball.y;
      const s = THREE.MathUtils.clamp(1.0 - heightAboveTurf * 0.08, 0.38, 1.0);
      ballShadow.scale.setScalar(s);
      const smat = ballShadow.material as THREE.MeshBasicMaterial;
      if (smat) smat.opacity = THREE.MathUtils.clamp(0.85 - heightAboveTurf * 0.055, 0.22, 0.85);
    }
  }

  private stepGoalNetBallPhysics(dt: number) {
    const side = this.netRippleSide;
    this.ball.x += this.ball.vx * dt;
    this.ball.z += this.ball.vz * dt;
    this.ball.y += this.ball.vy * dt;
    if (this.ball.y > this.ball.radius) {
      this.ball.vy -= 9.81 * dt;
    } else {
      this.ball.y = this.ball.radius;
      this.ball.vy = Math.abs(this.ball.vy) > 1.0 ? -this.ball.vy * 0.42 : 0;
      this.ball.vx *= 0.86;
      this.ball.vz *= 0.86;
    }

    // Sloped FIFA net containment (1.0m top -> 2.05m bottom, never exits back or sides!)
    const hNorm = THREE.MathUtils.clamp(this.ball.y / 2.44, 0, 1);
    const maxDepth = THREE.MathUtils.lerp(2.05, 1.0, hNorm) - 0.14;
    const minAbsX = HALF_L + 0.16;
    const maxAbsX = HALF_L + maxDepth;
    if (Math.abs(this.ball.x) >= maxAbsX) {
      this.ball.x = side * maxAbsX;
      this.ball.vx = -side * Math.abs(this.ball.vx) * 0.22;
      this.ball.vy *= 0.35;
      this.ball.vz *= 0.45;
      this.netImpactY = this.ball.y;
      this.netImpactZ = this.ball.z;
      this.netImpactForce = Math.max(this.netImpactForce, 0.72);
      this.netRippleTimer = 1.05;
      matchAudio.playNetSwish();
    } else if (Math.abs(this.ball.x) < minAbsX) {
      this.ball.x = side * minAbsX;
    }
    if (Math.abs(this.ball.z) > 3.5) {
      this.ball.z = Math.sign(this.ball.z) * 3.5;
      this.ball.vz *= -0.35;
    }
    if (this.ball.y > 2.34) {
      this.ball.y = 2.34;
      this.ball.vy *= -0.35;
    }
    this.syncBallMeshAndShadow(dt);
  }

  private handleGoalScored(scoredInGoalSide: -1 | 1) {
    const scoringTeam: TeamId = this.getTeamAttackDir('red') === scoredInGoalSide ? 'red' : 'blue';
    const scorer = this.players.find((p) => p.profile.id === this.ball.lastPlayerTouchId);
    if (scoringTeam === 'red') {
      this.redScore += 1;
      if (this.ball.lastPlayerTouchId === this.controlledId) {
        this.userGoalsScored += 1;
      } else if (scorer && this.lastAssistCandidateId === scorer.profile.id) {
        this.userAssists += 1;
      }
      if (scorer) {
        this.redGoalsByPlayer.set(scorer.profile.id, (this.redGoalsByPlayer.get(scorer.profile.id) ?? 0) + 1);
      }
      if (this.launchConfig?.celebrationId === 'shirt_off' && scorer) {
        scorer.yellowCards += 1;
        this.yellowCards += 1;
        if (scorer.profile.id === this.controlledId) this.yellowCardsUser += 1;
        if (scorer.yellowCards >= 2) {
          this.sendPlayerOffRed(scorer, `البطاقة الصفراء الثانية لخلع القميص وطرد ${scorer.profile.nameAr}`);
        } else {
          this.refAction = 'yellow';
          this.refCardKind = 'yellow';
          this.refActionTimer = 3.2;
        }
      }
    } else {
      this.blueScore += 1;
      if (scorer) {
        this.blueGoalsByPlayer.set(scorer.profile.id, (this.blueGoalsByPlayer.get(scorer.profile.id) ?? 0) + 1);
      }
    }
    this.lastAssistCandidateId = null;

    this.goalScorerId = this.ball.lastPlayerTouchId;
    this.goalScorerNameSnap = scorer?.profile.nameAr ?? 'نجم الفريق';
    this.goalMinuteSnap = Math.max(1, Math.min(90 + 5, Math.floor(this.matchSeconds / 60) + 1));
    this.goalScoringTeam = scoringTeam;
    this.goalConcedingTeam = scoringTeam === 'red' ? 'blue' : 'red';
    this.goalPhaseTimer = 0;
    this.replayPlaybackIdx = 0;
    this.goalScoredThisPlay = true;

    this.phase = 'paused_goal';
    this.pauseResumeTimer = 12.0;
    if (this.refAction !== 'red' && this.refAction !== 'yellow') {
      this.refAction = 'goal';
      this.refActionTimer = 4.5;
    }
    this.netRippleTimer = 1.15;
    this.netRippleSide = scoredInGoalSide;
    this.netImpactY = THREE.MathUtils.clamp(this.ball.y, 0.25, 2.25);
    this.netImpactZ = THREE.MathUtils.clamp(this.ball.z, -3.4, 3.4);
    this.netImpactForce = THREE.MathUtils.clamp(Math.hypot(this.ball.vx, this.ball.vz) / 22, 0.45, 1.0);
    this.ball.vx *= 0.65;
    this.ball.vz *= 0.65;

    this.crowdMood = scoringTeam === 'red' ? 'home_goal' : 'away_goal';
    this.crowdMoodTimer = 5.2;
    this.crowdChant = scoringTeam === 'red' ? `جووول! ${this.redTeamName}!` : `هدف لـ ${this.blueTeamName}`;
    if (scoringTeam === 'red') {
      this.pitchAssets.stadium.triggerConfetti();
      if (this.launchConfig?.jumbotronGoalShow && scorer) {
        this.jumbotronGoalTimer = 4.5;
        this.jumbotronGoalOverlay = {
          scorerName: scorer.profile.nameAr,
          teamName: this.redTeamName,
          scoreText: `${this.redScore} - ${this.blueScore}`,
        };
      }
    }

    for (const p of this.players) {
      p.expression = p.profile.team === scoringTeam ? 'happy' : 'angry';
      if (p.profile.role === 'GK' && p.profile.team !== scoringTeam) {
        p.specialPose = 'gk_angry';
        p.specialPoseTimer = 2.4;
      }
    }

    matchAudio.playNetSwish();
    matchAudio.playWhistle('long');
    matchAudio.playCrowdRoar(1.0, 4.8);

    const scorerText = scorer ? `بتوقيع ${scorer.profile.nameAr} (${scorer.profile.number})` : '';
    const shirtWarn =
      scoringTeam === 'red' && this.launchConfig?.celebrationId === 'shirt_off' ? ' · بطاقة صفراء لخلع القميص!' : '';
    this.setEvent(
      scoringTeam === 'red' ? `هدف لـ ${this.redTeamName}!` : `هدف لـ ${this.blueTeamName}!`,
      `هدف رائع ${scorerText} · النتيجة ${this.redScore} - ${this.blueScore}${shirtWarn}`,
      'goal'
    );
    this.emitStats(true);
  }

  private updateGoalNetRipple(dt: number) {
    // Post & Crossbar frame vibration shake
    if (this.postShakeTimer > 0) {
      this.postShakeTimer = Math.max(0, this.postShakeTimer - dt);
      const grp = this.postShakeSide === 1 ? this.pitchAssets.rightGoalGroup : this.pitchAssets.leftGoalGroup;
      if (this.postShakeTimer === 0) {
        grp.rotation.z = 0;
        grp.position.x = this.postShakeSide * HALF_L;
      } else {
        const s = Math.sin(this.clock.elapsedTime * 55) * this.postShakeTimer * 0.04;
        grp.rotation.z = s * 0.35;
        grp.position.x = this.postShakeSide * HALF_L + s;
      }
    }

    if (this.netRippleTimer <= 0) return;
    this.netRippleTimer = Math.max(0, this.netRippleTimer - dt);
    const net = this.netRippleSide === 1 ? this.pitchAssets.rightNetMesh : this.pitchAssets.leftNetMesh;
    const base = this.netRippleSide === 1 ? this.pitchAssets.rightNetBasePos : this.pitchAssets.leftNetBasePos;
    const pos = net.geometry.attributes.position.array as Float32Array;
    if (this.netRippleTimer === 0) {
      pos.set(base);
      net.geometry.attributes.position.needsUpdate = true;
      return;
    }

    // Localized 3D bulge outward + 1s damped vibration wave!
    const tElapsed = 1.15 - this.netRippleTimer;
    const damp = Math.exp(-tElapsed * 3.4);
    const wave = Math.cos(tElapsed * 22);
    const bulgeDir = -1; // local -Z on backNet points outward away from pitch
    const localImpactZ = this.netImpactZ * (this.netRippleSide === -1 ? 1 : -1);
    const localImpactY = this.netImpactY - 1.22;

    for (let i = 0; i < pos.length; i += 3) {
      const vx = base[i];
      const vy = base[i + 1];
      const distSq = (vx - localImpactZ) * (vx - localImpactZ) + (vy - localImpactY) * (vy - localImpactY);
      const localMask = Math.exp(-distSq / 3.8);
      const bulge = bulgeDir * (0.42 * localMask * damp + 0.14 * wave * damp) * this.netImpactForce;
      pos[i + 2] = base[i + 2] + bulge;
    }
    net.geometry.attributes.position.needsUpdate = true;
  }

  private updateReferees(dt: number) {
    const lastBlueDefX = this.getOffsideLineX('red');
    const lastRedDefX = this.getOffsideLineX('blue');

    for (const off of this.officials) {
      let tx = off.x;
      let tz = off.z;
      let maxSpd = 0;

      if (this.phase === 'entrance') {
        if (off.roleKind === 'ref_main') {
          tx = 0;
          tz = this.entranceSubPhase === 'tunnel_walk' ? -HALF_W + 22 : -4;
          maxSpd = 6.8;
        } else if (off.roleKind === 'ref_linesman') {
          tx = off.id === 'ref_line_1' ? 1.5 : -1.5;
          tz = this.entranceSubPhase === 'tunnel_walk' ? -HALF_W + 20 : -5;
          maxSpd = 6.8;
        }
      } else if (this.phase === 'paused_offside' && off.roleKind === 'ref_linesman') {
        // Linesman stops still & raises flag straight up!
        tx = off.x;
        tz = off.z;
        maxSpd = 0;
      } else if (off.roleKind === 'ref_main') {
        // Always stay ~10m near play, never block the ball
        tx = THREE.MathUtils.clamp(this.ball.x - 7.5, -HALF_L + 4, HALF_L - 4);
        tz = THREE.MathUtils.clamp(this.ball.z + (this.ball.z > 0 ? -7.5 : 7.5), -HALF_W + 3, HALF_W - 3);
        maxSpd = 6.8;
      } else if (off.roleKind === 'ref_linesman') {
        // Side-step along touchline aligned with last defender to watch offside
        const isRightSideline = off.id === 'ref_line_1';
        tx = isRightSideline
          ? THREE.MathUtils.clamp(Math.max(0, lastBlueDefX), 0, HALF_L - 1)
          : THREE.MathUtils.clamp(Math.min(0, lastRedDefX), -HALF_L + 1, 0);
        tz = isRightSideline ? HALF_W + 0.9 : -HALF_W - 0.9;
        maxSpd = 6.2;
      } else {
        // Fourth official stays outside halfway line
        tx = 0;
        tz = HALF_W + 2.2;
        maxSpd = 0;
      }

      const dx = tx - off.x;
      const dz = tz - off.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.2 && maxSpd > 0) {
        const spd = Math.min(maxSpd, d * 3);
        off.vx = THREE.MathUtils.damp(off.vx, (dx / d) * spd, 8, dt);
        off.vz = THREE.MathUtils.damp(off.vz, (dz / d) * spd, 8, dt);
        off.x += off.vx * dt;
        off.z += off.vz * dt;
      } else {
        off.vx *= 0.8;
        off.vz *= 0.8;
      }

      const spdNow = Math.hypot(off.vx, off.vz);
      if (spdNow > 0.2) off.stridePhase += spdNow * dt * 2.1;

      if (this.phase === 'entrance') {
        off.facingAngle = Math.PI / 2;
      } else if (off.roleKind === 'ref_main') {
        off.facingAngle = Math.atan2(this.ball.z - off.z, this.ball.x - off.x);
      } else if (off.roleKind === 'ref_linesman') {
        off.facingAngle = off.id === 'ref_line_1' ? -Math.PI / 2 : Math.PI / 2;
      } else {
        off.facingAngle = -Math.PI / 2;
      }

      const flagSig =
        off.id === 'ref_line_1' ? this.line1Signal : off.id === 'ref_line_2' ? this.line2Signal : 'down';

      animateOfficialRig(
        off.rig,
        off.x,
        off.z,
        off.facingAngle,
        spdNow,
        off.stridePhase,
        this.refAction,
        this.refCardKind,
        flagSig,
        this.fourthBoardTimer > 0,
        dt
      );
    }
  }

  private startHighlightReplay(kind: 'post' | 'save' | 'wide') {
    this.highlightReplayKind = kind;
    this.highlightReplayTimer = 0;
    this.highlightReplayCooldown = 14;
    this.highlightReplayReturnPhase = this.phase;
    this.highlightReplaySnapOwnerId = this.ball.ownerId;
    this.highlightReplaySnapBall = {
      x: this.ball.x,
      y: this.ball.y,
      z: this.ball.z,
      vx: this.ball.vx,
      vy: this.ball.vy,
      vz: this.ball.vz,
    };
    this.replayPlaybackIdx = 0;
    this.phase = 'paused_replay';
    this.emitStats(true);
  }

  private updateBroadcastCamera(dt: number) {
    // 0. Stadium Entrance Sweeping Shot (Outside -> Tunnel -> Pitch)
    if (this.phase === 'entrance' && this.entranceTimer < 3.0) {
      const p = this.entranceTimer / 3.0;
      _desiredCamPos.set(THREE.MathUtils.lerp(-42, -16, p), THREE.MathUtils.lerp(24, 10, p), THREE.MathUtils.lerp(56, 26, p));
      _desiredLookAt.set(0, 1.5, -14);
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 3.0, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 3.0, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 3.0, dt);
      _camTarget.copy(_desiredLookAt);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
      return;
    }

    // 1. Goal scorer celebration (0..5.0s) -> 2-Angle Slow-Mo Replay (5.5..10.0s)
    if (this.phase === 'paused_goal') {
      if (this.goalPhaseTimer < 5.0) {
        const scorer = this.players.find((p) => p.profile.id === this.goalScorerId);
        const sx = scorer ? scorer.x : this.ball.x;
        const sz = scorer ? scorer.z : this.ball.z;
        const zoomClose = this.goalPhaseTimer >= 1.5 ? 8.5 : 13.5;
        _desiredCamPos.set(THREE.MathUtils.clamp(sx + 1.5, -45, 45), 4.2, THREE.MathUtils.clamp(sz + zoomClose, 6, 40));
        _desiredLookAt.set(sx, 1.15, sz);
      } else {
        const goalSide = this.netRippleSide;
        if (this.goalPhaseTimer < 7.75) {
          // Angle 1: Behind scorer low TV shot
          _desiredCamPos.set(this.ball.x - goalSide * 9.5, 4.4, THREE.MathUtils.clamp(this.ball.z + 9.5, -24, 28));
        } else {
          // Angle 2: Side angle showing net ripple & cheering crowd
          _desiredCamPos.set(goalSide * (HALF_L + 4.5), 3.6, THREE.MathUtils.clamp(this.ball.z + 11.5, -18, 22));
        }
        _desiredLookAt.set(this.ball.x, Math.max(0.6, this.ball.y), this.ball.z);
      }
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 4.5, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 4.5, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 4.5, dt);
      _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLookAt.x, 5.2, dt);
      _camTarget.y = _desiredLookAt.y;
      _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredLookAt.z, 5.2, dt);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
      return;
    }

    // 1B. Non-goal highlight replay camera (2 angles)
    if (this.phase === 'paused_replay') {
      const goalSide = this.ball.x >= 0 ? 1 : -1;
      if (this.highlightReplayTimer < 2.5) {
        _desiredCamPos.set(this.ball.x - goalSide * 9.0, 4.6, THREE.MathUtils.clamp(this.ball.z + 10.0, -24, 28));
      } else {
        _desiredCamPos.set(goalSide * (HALF_L + 5.0), 3.8, THREE.MathUtils.clamp(this.ball.z + 11.0, -18, 22));
      }
      _desiredLookAt.set(this.ball.x, Math.max(0.6, this.ball.y), this.ball.z);
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 4.8, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 4.8, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 4.8, dt);
      _camTarget.copy(_desiredLookAt);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
      return;
    }

    // Corner kick camera: BEHIND the corner taker looking right into the pitch/box/teammates (FIFA style)!
    if (this.phase === 'paused_corner' && this.activeSetPiece?.kind === 'corner') {
      const sp = this.activeSetPiece;
      const attackDir = this.getTeamAttackDir(sp.team);
      const zSign = Math.sign(sp.z || 1);
      const oppGoalX = attackDir * HALF_L;
      _desiredCamPos.set(
        sp.x + attackDir * 5.8,
        5.4,
        sp.z + zSign * 6.4
      );
      _desiredLookAt.set(
        oppGoalX - attackDir * 10.5,
        1.4,
        0
      );
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 4.2, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 4.2, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 4.2, dt);
      _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLookAt.x, 4.8, dt);
      _camTarget.y = THREE.MathUtils.damp(_camTarget.y, _desiredLookAt.y, 4.8, dt);
      _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredLookAt.z, 4.8, dt);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
      return;
    }

    // Foul / Penalty close zoom onto the spot
    if (this.phase === 'paused_foul' || this.phase === 'paused_penalty') {
      _desiredCamPos.set(THREE.MathUtils.clamp(this.ball.x, -42, 42), 15.5, THREE.MathUtils.clamp(this.ball.z + 32, 16, 62));
      _desiredLookAt.set(this.ball.x, 0.4, this.ball.z);
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 3.2, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 3.2, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 3.2, dt);
      _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLookAt.x, 3.8, dt);
      _camTarget.y = _desiredLookAt.y;
      _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredLookAt.z, 3.8, dt);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
      return;
    }

    // Full-time exact FIFA cinematic sequence: 0-2s losing team -> 2-5s winning team -> 5-9s MOTM -> 9s+ summary wide shot
    if (this.phase === 'paused_fulltime') {
      const losingTeam: TeamId =
        this.redScore === this.blueScore ? 'blue' : this.redScore > this.blueScore ? 'blue' : 'red';
      const winningTeam: TeamId = losingTeam === 'red' ? 'blue' : 'red';
      if (this.fulltimeSeqTimer < 2.0) {
        const loser = this.players.find((p) => p.activeOnPitch && p.profile.team === losingTeam && p.profile.role !== 'GK');
        const lx = loser?.x ?? 0;
        const lz = loser?.z ?? 0;
        _desiredCamPos.set(THREE.MathUtils.clamp(lx + 4.0, -40, 40), 3.6, THREE.MathUtils.clamp(lz + 7.5, -24, 30));
        _desiredLookAt.set(lx, 1.0, lz);
      } else if (this.fulltimeSeqTimer < 5.0) {
        const winner = this.players.find((p) => p.activeOnPitch && p.profile.team === winningTeam && p.profile.role !== 'GK');
        const wx = winner?.x ?? 0;
        const wz = winner?.z ?? 0;
        _desiredCamPos.set(THREE.MathUtils.clamp(wx - 4.0, -40, 40), 4.0, THREE.MathUtils.clamp(wz + 9.2, -24, 32));
        _desiredLookAt.set(wx, 1.2, wz);
      } else if (this.fulltimeSeqTimer < 9.0) {
        const motm = this.players.find((p) => p.profile.id === this.motmPlayerId);
        const mx = motm?.x ?? 0;
        const mz = motm?.z ?? 0;
        _desiredCamPos.set(mx + 2.2, 2.8, mz + 6.4);
        _desiredLookAt.set(mx, 1.15, mz);
      } else {
        _desiredCamPos.set(0, 26, 36);
        _desiredLookAt.set(0, 0, 0);
      }
      _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, 3.8, dt);
      _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, 3.8, dt);
      _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, 3.8, dt);
      _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLookAt.x, 4.4, dt);
      _camTarget.y = THREE.MathUtils.damp(_camTarget.y, _desiredLookAt.y, 4.4, dt);
      _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredLookAt.z, 4.4, dt);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_camTarget);
      return;
    }

    // TV Broadcast Side Camera: ~32m distance, ~45° angle, showing ~60% pitch & crisp 8-10 players!
    const nearBox = Math.abs(this.ball.x) > 22;
    this.autoCamBlend = THREE.MathUtils.damp(this.autoCamBlend, nearBox ? 1 : 0, 2.8, dt);

    const pesBlend = this.cameraMode === 'pes' ? 1 : this.cameraMode === 'hybrid' ? this.autoCamBlend : this.autoCamBlend * 0.65;

    const widePanX = THREE.MathUtils.clamp(this.ball.x * 0.78, -32.0, 32.0);
    const attackPanX = THREE.MathUtils.clamp(this.ball.x * 0.88, -38.0, 38.0);
    const panX = THREE.MathUtils.lerp(widePanX, attackPanX, pesBlend);

    const bottomFactor = THREE.MathUtils.clamp((this.ball.z - 2.0) / 26.0, 0, 1);

    const wideY = 23.0 + bottomFactor * 3.0;
    const boxY = (this.cameraMode === 'pes' ? 16.5 : 18.5) + bottomFactor * 2.5;
    const camY = THREE.MathUtils.lerp(wideY, boxY, pesBlend);

    const wideOffsetZ = 28.0 + bottomFactor * 4.0;
    const boxOffsetZ = (this.cameraMode === 'pes' ? 20.5 : 23.0) + bottomFactor * 3.5;
    const camZOffset = THREE.MathUtils.lerp(wideOffsetZ, boxOffsetZ, pesBlend);

    const lookZ = THREE.MathUtils.clamp(this.ball.z * 0.82, -20.0, 26.0);
    const followSpeed = THREE.MathUtils.lerp(3.2, 4.2, pesBlend);

    _desiredCamPos.set(
      THREE.MathUtils.clamp(panX, -40, 40),
      THREE.MathUtils.clamp(camY, 15.0, 28.0),
      THREE.MathUtils.clamp(lookZ + camZOffset, 12.0, 56.0)
    );
    _desiredLookAt.set(panX, 0, lookZ);

    _camPos.x = THREE.MathUtils.damp(_camPos.x, _desiredCamPos.x, followSpeed, dt);
    _camPos.y = THREE.MathUtils.damp(_camPos.y, _desiredCamPos.y, followSpeed, dt);
    _camPos.z = THREE.MathUtils.damp(_camPos.z, _desiredCamPos.z, followSpeed, dt);

    _camTarget.x = THREE.MathUtils.damp(_camTarget.x, _desiredLookAt.x, followSpeed + 0.5, dt);
    _camTarget.y = 0;
    _camTarget.z = THREE.MathUtils.damp(_camTarget.z, _desiredLookAt.z, followSpeed + 0.5, dt);

    this.camera.position.copy(_camPos);
    this.camera.lookAt(_camTarget);
  }

  private emitStats(force: boolean) {
    void force;
    const ctrl = this.players.find((p) => p.profile.id === this.controlledId);
    const owner = this.ball.ownerId ? this.players.find((p) => p.profile.id === this.ball.ownerId) : null;
    const spTaker = this.activeSetPiece
      ? this.players.find((p) => p.profile.id === this.activeSetPiece?.takerId)
      : null;
    const carrier = owner ?? spTaker ?? null;
    const setPieceRed = this.activeSetPiece?.team === 'red';
    const redAttackingCross = Boolean(
      ctrl &&
        !owner &&
        this.ball.lastTeamTouch === 'red' &&
        this.ball.y > 0.7 &&
        Math.hypot(ctrl.x - this.ball.x, ctrl.z - this.ball.z) < 28
    );
    const strikerClose = Boolean(
      ctrl &&
        (ctrl.hasBall || (!owner && Math.hypot(ctrl.x - this.ball.x, ctrl.z - this.ball.z) < 5.5))
    );
    const userHasPossession = Boolean(
      setPieceRed || owner?.profile.team === 'red' || strikerClose || redAttackingCross
    );

    // Project controlled player's overhead point to viewport percentages for floating stamina bar
    let controlledScreenPos: { x: number; y: number } | null = null;
    if (ctrl && ctrl.activeOnPitch && this.cameraMode !== 'pitch') {
      const headH = (ctrl.profile.heightCm / 180) * 1.75 + ctrl.jumpY + 0.62;
      _projVec.set(ctrl.x, headH, ctrl.z).project(this.camera);
      if (_projVec.z < 1) {
        controlledScreenPos = {
          x: THREE.MathUtils.clamp((_projVec.x * 0.5 + 0.5) * 100, 4, 96),
          y: THREE.MathUtils.clamp((-_projVec.y * 0.5 + 0.5) * 100, 4, 92),
        };
      }
    }

    // NO floating names or bars on AI pitch players per FIFA requirements
    this.hudLabelsScratch.length = 0;

    // Zero-GC reuse mini-map entity array (11 red + 11 blue + 1 ball)
    let mIdx = 0;
    for (const p of this.players) {
      if (!p.activeOnPitch) continue;
      const dot = this.miniMapScratch[mIdx];
      if (dot) {
        dot.x = p.x;
        dot.z = p.z;
        dot.team = p.profile.team;
      } else {
        this.miniMapScratch.push({ x: p.x, z: p.z, team: p.profile.team });
      }
      mIdx++;
    }
    const bDot = this.miniMapScratch[mIdx];
    if (bDot) {
      bDot.x = this.ball.x;
      bDot.z = this.ball.z;
      bDot.team = 'ball';
    } else {
      this.miniMapScratch.push({ x: this.ball.x, z: this.ball.z, team: 'ball' });
    }
    mIdx++;
    this.miniMapScratch.length = mIdx;

    const maxSubs = this.isExtraTime ? 6 : 5;
    const maxPhases = this.isExtraTime ? 4 : 3;

    this.onStatsUpdate({
      redScore: this.redScore,
      blueScore: this.blueScore,
      matchSeconds: this.matchSeconds,
      half: this.half,
      yellowCards: this.yellowCards,
      redCards: this.redCards,
      fouls: this.fouls,
      offsides: this.offsides,
      phase: this.phase,
      isUserPaused: this.isUserPaused,
      isExtraTime: this.isExtraTime,
      addedTimeMinutes: this.half === 1 ? 2 : 3,
      controlledPlayerId: this.controlledId,
      controlledPlayerName: ctrl?.profile.nameAr ?? 'مصطفى محمد',
      controlledPlayerNumber: ctrl?.profile.number ?? 9,
      controlledPlayerStamina: ctrl?.stamina ?? 1,
      controlledPlayerInjured: Boolean(ctrl?.injured),
      controlledScreenPos,
      userHasPossession,
      userSetPiecePrompt: this.userSetPiecePrompt,
      crowdMood: this.crowdMood,
      crowdChant: this.crowdChant,
      lastEventTitle: this.lastEventTitle,
      lastEventDetail: this.lastEventDetail,
      lastEventType: this.lastEventType,
      eventTimestamp: this.eventTimestamp,
      passCharge: this.passCharge,
      shootCharge: this.shootCharge,
      throughCharge: this.throughCharge,
      isChargingPass: this.isChargingPass,
      isChargingShoot: this.isChargingShoot,
      isChargingThrough: this.isChargingThrough,
      ballCarrierNameAr: carrier?.profile.nameAr ?? 'كرة حرة',
      ballCarrierNumber: carrier?.profile.number ?? ctrl?.profile.number ?? 9,
      ballCarrierStamina: carrier?.stamina ?? ctrl?.stamina ?? 1,
      ballCarrierTeam: carrier?.profile.team ?? null,
      matchMode: this.launchConfig?.matchMode,
      isBenchWatch: this.isBenchWatch,
      coachStartMinute: this.coachStartMinute,
      coachDecisionMessage: this.coachDecisionMessage,
      userInjuryAlert: this.userInjuryAlert,
      subOnBanner: this.subOnBanner,
      fulltimeStage: this.phase === 'paused_fulltime' ? this.fulltimeStage : null,
      motmOverlay: this.phase === 'paused_fulltime' ? this.motmOverlayCache : null,
      cameraMode: this.cameraMode,
      activeCameraLabel: this.activeCameraLabel,
      redSubsUsed: this.redSubsUsed,
      redMaxSubs: maxSubs,
      redPhasesUsed: this.redPhasesUsed,
      redMaxPhases: maxPhases,
      blueSubsUsed: this.blueSubsUsed,
      bluePhasesUsed: this.bluePhasesUsed,
      redTeamName: this.redTeamName,
      blueTeamName: this.blueTeamName,
      redRoster: this.players
        .filter((p) => p.profile.team === 'red')
        .map((p) => ({
          id: p.profile.id,
          team: p.profile.team,
          nameAr: p.profile.nameAr,
          number: p.profile.number,
          role: p.profile.role,
          stamina: p.stamina,
          activeOnPitch: p.activeOnPitch,
          subbedOut: p.subbedOut,
          injured: p.injured,
          yellowCards: p.yellowCards,
          redCarded: p.redCarded,
        })),
      miniMapEntities: this.miniMapScratch,
      playerHudLabels: this.hudLabelsScratch,
      jumbotronGoalOverlay: this.jumbotronGoalOverlay,
      weather: this.weather,
      halftimeDrinkShown: this.halftimeDrinkShown,
      scoutActive: Boolean(this.launchConfig?.scoutInfo),
      scoutClubName: this.launchConfig?.scoutInfo?.clubNameAr ?? '',
      scoutCoachName: this.launchConfig?.scoutInfo?.coachNameAr ?? '',
      activeCoachTacticCard: this.activeCoachTacticCard,
      activeSubCard: this.activeSubCard,
      activeInjuryCard: this.activeInjuryCard,
      askSubUsed: this.askSubUsed,
      askSubFeedback: this.askSubFeedback,
      tifoActive: this.tifoTimer > 0,
      ballState:
        setPieceRed || owner?.profile.team === 'red'
          ? 'attack'
          : owner?.profile.team === 'blue' || (this.activeSetPiece?.team === 'blue')
          ? 'defense'
          : 'loose',
      onWing: Math.abs(ctrl?.z ?? this.ball.z) > 16.5,
      oppJustPassed: this.oppJustPassedTimer > 0,
      cornerAimLabel: this.phase === 'paused_corner' ? this.cornerAimLabel : null,
      coachSubSuggestion: this.coachSubSuggestion,
      activeSubBanner: this.activeSubBanner,
      redClubId: this.launchConfig?.redClubId,
      blueClubId: this.launchConfig?.blueClubId,
      redClubOvr: this.redClubOvr,
      blueClubOvr: this.blueClubOvr,
      blueRoster: this.players
        .filter((p) => p.profile.team === 'blue')
        .map((p) => ({
          id: p.profile.id,
          team: p.profile.team,
          nameAr: p.profile.nameAr,
          number: p.profile.number,
          role: p.profile.role,
          stamina: p.stamina,
          activeOnPitch: p.activeOnPitch,
          subbedOut: p.subbedOut,
          injured: p.injured,
          yellowCards: p.yellowCards,
          redCarded: p.redCarded,
        })),
      entranceLineupVisible: this.phase === 'entrance' && this.entranceTimer >= 1.6 && this.entranceTimer < 7.4,
      entranceLineupClosing: this.phase === 'entrance' && this.entranceTimer >= 6.8 && this.entranceTimer < 7.4,
      roundNumber: this.launchConfig?.roundNumber ?? 1,
      matchLeagueTitle: this.launchConfig?.matchLeagueTitle ?? 'الدوري المصري الممتاز',
      celebrationBanner:
        this.phase === 'paused_goal' && this.goalPhaseTimer < 5.0
          ? {
              scorerName: this.goalScorerNameSnap,
              teamName: this.goalScoringTeam === 'red' ? this.redTeamName : this.blueTeamName,
              minute: this.goalMinuteSnap,
              scoreText: `${this.redTeamName} ${this.redScore}-${this.blueScore} ${this.blueTeamName}`,
              isSiu: (this.launchConfig?.celebrationId ?? 'siuuu') === 'siuuu' || this.goalScoringTeam === 'blue',
            }
          : null,
      replayState:
        this.phase === 'paused_goal' && this.goalPhaseTimer >= 5.0
          ? {
              active: true,
              kind: 'goal',
              fadeBlack: this.goalPhaseTimer < 5.5,
              angle: this.goalPhaseTimer < 7.75 ? 1 : 2,
              cupTransition: this.goalPhaseTimer >= 10.0,
              scorerName: this.goalScorerNameSnap,
              minute: this.goalMinuteSnap,
              scoreText: `${this.redTeamName} ${this.redScore}-${this.blueScore} ${this.blueTeamName}`,
            }
          : this.phase === 'paused_replay'
          ? {
              active: true,
              kind: this.highlightReplayKind,
              fadeBlack: this.highlightReplayTimer < 0.5 || this.highlightReplayTimer >= 4.5,
              angle: this.highlightReplayTimer < 2.5 ? 1 : 2,
              cupTransition: false,
              scorerName: '',
              minute: Math.max(1, Math.floor(this.matchSeconds / 60) + 1),
              scoreText: `${this.redTeamName} ${this.redScore}-${this.blueScore} ${this.blueTeamName}`,
            }
          : null,
    });
  }

  public forceResize() {
    this.handleResize();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    for (const d of this.pitchAssets.disposables) d.dispose();
    for (const rig of this.playerRigs.values()) {
      for (const d of rig.disposables) d.dispose();
    }
    for (const off of this.officials) {
      for (const d of off.rig.disposables) d.dispose();
    }
    for (const kid of this.escortKids) {
      for (const d of kid.rig.disposables) d.dispose();
    }
    if (this.envMapTex) this.envMapTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
