export type TeamId = 'red' | 'blue';

export type PlayerRole =
  | 'GK'
  | 'LB'
  | 'LCB'
  | 'RCB'
  | 'RB'
  | 'CDM'
  | 'LCM'
  | 'RCM'
  | 'LM'
  | 'RM'
  | 'LW'
  | 'ST'
  | 'RW';

export type HairStyle = 'curly' | 'short' | 'long' | 'bald' | 'mohawk';

export type BootColor = 'black' | 'white' | 'red' | 'blue';

export type SkinTone =
  | '#f1c7a6'
  | '#e0ad87'
  | '#c68b59'
  | '#9c663b'
  | '#6e4324'
  | '#4b2c17';

export type FacialExpression = 'calm' | 'focused' | 'happy' | 'angry' | 'tired';

export type CameraMode = 'hybrid' | 'fifa' | 'pes' | 'pitch';

export type WeatherType = 'sunny' | 'rain' | 'fog';

export type GoalCelebrationId = 'siuuu' | 'knee_slide' | 'heart' | 'sujood' | 'dance' | 'camera' | 'shirt_off';

export type MatchPhase =
  | 'entrance'
  | 'prematch'
  | 'playing'
  | 'paused_foul'
  | 'paused_offside'
  | 'paused_penalty'
  | 'paused_throw'
  | 'paused_corner'
  | 'paused_goalkick'
  | 'paused_sub'
  | 'paused_goal'
  | 'kickoff_walk'
  | 'paused_halftime'
  | 'secondhalf_walk'
  | 'paused_replay'
  | 'paused_fulltime';

export type RefereeActionType =
  | 'idle'
  | 'kickoff'
  | 'foul'
  | 'yellow'
  | 'red'
  | 'penalty'
  | 'offside'
  | 'goal'
  | 'halftime'
  | 'advantage'
  | 'sub';

export interface KitColors {
  primaryHex: string;
  trimHex: string;
  shortsHex: string;
  socksHex: string;
  clubTag?: string;
}

export interface PlayerProfile {
  id: string;
  team: TeamId;
  number: number;
  nameAr: string;
  role: PlayerRole;
  heightCm: number; // 160 - 200
  shoulderScale: number;
  skinTone: SkinTone;
  hairStyle: HairStyle;
  hairColor: string;
  hasBeard: boolean;
  beardColor?: string;
  bootColor: BootColor;
  kitColors?: KitColors;
  isCaptain?: boolean;
  isSub?: boolean;
  isEgyptNational?: boolean;
  homePos: { x: number; z: number };
}

export type PlayerSpecialPose =
  | 'none'
  | 'throw_hold'
  | 'throw_release'
  | 'fallen'
  | 'fallen_pain'
  | 'limp'
  | 'knee_slide'
  | 'arms_wide'
  | 'finger_sky'
  | 'hand_up'
  | 'call_ball'
  | 'wall_cover'
  | 'hand_shake'
  | 'gk_ready'
  | 'gk_big'
  | 'gk_catch_fall'
  | 'gk_catch_high'
  | 'gk_dive_left'
  | 'gk_dive_right'
  | 'gk_dive_low'
  | 'gk_punch'
  | 'gk_throw'
  | 'gk_getup'
  | 'gk_angry'
  | 'bench_sit'
  | 'celeb_camera'
  | 'celeb_siuuu'
  | 'celeb_knee_slide'
  | 'celeb_heart'
  | 'celeb_sujood'
  | 'celeb_shirt_off'
  | 'celeb_dance'
  | 'ask_sub'
  | 'sideline_warmup'
  | 'rain_slip'
  | 'sad_head_down'
  | 'sad_waist'
  | 'sad_head_shake'
  | 'sad_sit'
  | 'win_celebrate';

export interface PlayerRuntimeState {
  profile: PlayerProfile;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  facingAngle: number; // radians, 0 = +X
  targetFacingAngle: number;
  speed: number; // m/s (max ~8.89 m/s = 32 km/h)
  stridePhase: number;
  stamina: number; // 0-1
  expression: FacialExpression;
  yellowCards: number;
  redCarded: boolean;
  activeOnPitch: boolean;
  subbedOut: boolean;
  injured: boolean;
  playedWellScore: number;
  benchSlotIndex: number;
  hasBall: boolean;
  kickTimer: number;
  kickPower: number; // 0-1
  kickType: 'pass' | 'shoot' | 'header' | 'tackle';
  tackleTimer: number;
  slideCooldown: number;
  limpTimer: number;
  openCallTimer: number;
  walkingOffRed: boolean;
  gkHoldTimer: number;
  jumpY: number;
  jumpVy: number;
  trapTimer: number;
  idleTimer: number;
  lastTouchTime: number;
  dribbleFoot: 1 | -1;
  skillTimer: number;
  runTriggerTimer: number;
  specialPose: PlayerSpecialPose;
  specialPoseTimer: number;
  isWarmingUp?: boolean;
  mudFactor?: number;
}

export type CrowdMood = 'normal' | 'home_attack' | 'home_goal' | 'away_goal' | 'miss' | 'foul';

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  ownerId: string | null;
  lastTeamTouch: TeamId | null;
  lastPlayerTouchId: string | null;
  radius: number;
}

export interface MatchPlayerSummary {
  id: string;
  team: TeamId;
  nameAr: string;
  number: number;
  role: PlayerRole;
  stamina: number;
  activeOnPitch: boolean;
  subbedOut: boolean;
  injured: boolean;
  yellowCards: number;
  redCarded: boolean;
}

export interface MiniMapDot {
  x: number;
  z: number;
  team: 'red' | 'blue' | 'ball';
}

export interface SubSlideNotification {
  outName: string;
  outNumber: number;
  inName: string;
  inNumber: number;
  team: TeamId;
}

export interface PlayerHudLabel {
  id: string;
  sx: number;
  sy: number;
  nameAr: string;
  stamina: number;
  team: TeamId;
}

export interface MatchStats {
  redScore: number;
  blueScore: number;
  matchSeconds: number; // 0 to 5400 (90 min scaled, or 7200 ET)
  half: 1 | 2 | 3 | 4;
  yellowCards: number;
  redCards: number;
  fouls: number;
  offsides: number;
  phase: MatchPhase;
  isUserPaused: boolean;
  isExtraTime: boolean;
  addedTimeMinutes: number;
  controlledPlayerId: string;
  controlledPlayerName: string;
  controlledPlayerNumber: number;
  controlledPlayerStamina: number;
  controlledPlayerInjured: boolean;
  controlledScreenPos: { x: number; y: number } | null;
  playerHudLabels: PlayerHudLabel[];
  userHasPossession: boolean;
  userSetPiecePrompt: string | null;
  crowdMood: CrowdMood;
  crowdChant: string;
  lastEventTitle: string;
  lastEventDetail: string;
  lastEventType: RefereeActionType | 'none';
  eventTimestamp: number;
  passCharge: number; // 0-1
  shootCharge: number; // 0-1
  throughCharge: number; // 0-1
  isChargingPass: boolean;
  isChargingShoot: boolean;
  isChargingThrough: boolean;
  ballCarrierNameAr: string;
  ballCarrierNumber?: number;
  ballCarrierStamina?: number;
  ballCarrierTeam: TeamId | null;
  cameraMode: CameraMode;
  activeCameraLabel: string;
  redSubsUsed: number;
  redMaxSubs: number;
  redPhasesUsed: number;
  redMaxPhases: number;
  blueSubsUsed: number;
  bluePhasesUsed: number;
  redTeamName: string;
  blueTeamName: string;
  redRoster: MatchPlayerSummary[];
  miniMapEntities: MiniMapDot[];
  weather: WeatherType;
  halftimeDrinkShown: boolean;
  scoutActive: boolean;
  scoutClubName: string;
  scoutCoachName: string;
  activeCoachTacticCard: string | null;
  activeSubCard: SubSlideNotification | null;
  activeInjuryCard: { playerName: string; playerNumber: number } | null;
  askSubUsed: boolean;
  askSubFeedback: string | null;
  tifoActive: boolean;
  jumbotronGoalOverlay?: { scorerName: string; teamName: string; scoreText: string } | null;
  ballState: 'attack' | 'defense' | 'loose';
  onWing: boolean;
  oppJustPassed: boolean;
  cornerAimLabel: string | null;
  coachSubSuggestion: { outId: string; outName: string; outNumber: number; outStamina: number } | null;
  activeSubBanner: { outName: string; inName: string } | null;
  redClubId?: string;
  blueClubId?: string;
  redClubOvr?: number;
  blueClubOvr?: number;
  blueRoster?: MatchPlayerSummary[];
  entranceLineupVisible?: boolean;
  entranceLineupClosing?: boolean;
  roundNumber?: number;
  matchLeagueTitle?: string;
  celebrationBanner?: {
    scorerName: string;
    teamName: string;
    minute: number;
    scoreText: string;
    isSiu: boolean;
  } | null;
  replayState?: {
    active: boolean;
    kind: 'goal' | 'post' | 'save' | 'wide';
    fadeBlack: boolean;
    angle: 1 | 2;
    cupTransition: boolean;
    scorerName: string;
    minute: number;
    scoreText: string;
  } | null;
  matchMode?: 'league' | 'cup' | 'national' | 'online' | 'caf' | 'cwc' | 'friendly';
  isBenchWatch?: boolean;
  coachStartMinute?: number;
  coachDecisionMessage?: string | null;
  userInjuryAlert?: string | null;
  subOnBanner?: string | null;
  fulltimeStage?: 'losing' | 'winning' | 'motm' | 'summary' | null;
  motmOverlay?: {
    nameAr: string;
    clubNameAr: string;
    rating: number;
    goals: number;
    assists: number;
    isUser: boolean;
  } | null;
}

export interface MatchFinishSummary {
  redScore: number;
  blueScore: number;
  userGoals: number;
  userAssists: number;
  userRating: number;
  askedSub: boolean;
  coachSubbedUser: boolean;
  yellowCardsUser: number;
  redCardsUser: number;
  isCleanSheet: boolean;
  motmNameAr?: string;
  motmClubNameAr?: string;
  motmIsUser?: boolean;
  motmTeam?: TeamId;
  motmPlayerNumber?: number;
  motmGoals?: number;
  motmAssists?: number;
  motmRating?: number;
  motmPoints?: number;
  userSaves?: number;
  userTacklesWon?: number;
  userDribblesWon?: number;
  userPassAccuracy?: number;
}

export interface MatchLaunchConfig {
  redTeamName: string;
  blueTeamName: string;
  redKit: KitColors;
  blueKit: KitColors;
  userPlayer?: Partial<PlayerProfile>;
  formation?: '4-3-3' | '4-4-2' | '3-5-2';
  opponentOvr?: number;
  speedBoost?: number; // extra PAC
  shotBoost?: number;  // extra SHO
  dribbleBoost?: number; // extra DRI
  initialCameraMode?: CameraMode;
  matchMode?: 'league' | 'cup' | 'national' | 'online' | 'caf' | 'cwc';
  weather?: WeatherType;
  isBigMatchTifo?: boolean;
  fameTier?: number; // 0..3
  celebrationId?: GoalCelebrationId;
  scoutInfo?: { coachNameAr: string; clubNameAr: string } | null;
  refStrictMode?: boolean;
  userTiredPenalty?: boolean;
  userOvr?: number;
  isNightMatch?: boolean;
  progressionLevel?: 1 | 2 | 3 | 4 | 5;
  energyDrinkUnlimited?: boolean;
  noRainSlip?: boolean;
  slowColdDrain?: boolean;
  captainPassPriority?: boolean;
  sponsorBoardLabel?: string;
  brightFloodlights?: boolean;
  newPitchTurf?: boolean;
  dressingRoomHalftimeBoost?: boolean;
  jumbotronGoalShow?: boolean;
  customRedTeammates?: Array<{ nameAr: string; number: number; role: PlayerRole }>;
  customBlueTeammates?: Array<{ nameAr: string; number: number; role: PlayerRole }>;
  redClubId?: string;
  blueClubId?: string;
  redClubOvr?: number;
  blueClubOvr?: number;
  roundNumber?: number;
  matchLeagueTitle?: string;
  userFitnessPct?: number;
  userInjuredOut?: boolean;
  coachStartDecision?: 'starter' | 'bench_60' | 'bench_70' | 'bench_80' | 'injured_out';
  coachDecisionMessage?: string;
  onMatchFinish?: (result: MatchFinishSummary) => void;
}

export interface ControlInput {
  moveX: number; // -1 to 1
  moveY: number; // -1 to 1
  sprint: boolean;
  teamPress: boolean;
}
