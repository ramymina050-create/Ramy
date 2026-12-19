import { useCallback, useEffect, useRef, useState } from 'react';
import { CreatePlayerScreen } from './components/CreatePlayerScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenuScreen } from './components/MainMenuScreen';
import { MatchHUD } from './components/MatchHUD';
import { OnlineLobbyScreen, OnlineMatchFoundPayload } from './components/OnlineLobbyScreen';
import { PreMatchVSScreen } from './components/PreMatchVSScreen';
import { matchAudio } from './game/audio';
import {
  CLUB_REAL_ROSTERS,
  computeClubRating,
  CWC_CLUB_ROSTERS,
  DEFAULT_YOUTH_ROSTER,
  EGYPT_NATIONAL_SQUAD,
  EUROPE_CLUBS_SEED,
  finalizeCreatedPlayer,
  getCoachMatchDecision,
  getSeasonalWeather,
  getUserOvr,
  isBigTifoMatch,
  getImportantMatchStatus,
  isImportantScoutMatch,
  loadCareerState,
  recordCareerMatchResult,
  saveCareerState,
  SECOND_DIV_CLUBS_SEED,
  STORE_BOOTS,
  STORE_BOOTS_10,
  STORE_KITS,
  STORE_KITS_10,
} from './game/careerStore';
import { CareerState, FameTier, PostMatchMode } from './game/careerTypes';
import { FootballEngine } from './game/footballEngine';
import { menuMusic } from './game/menuMusic';
import { uiAudio } from './game/uiAudio';
import { CameraMode, MatchLaunchConfig, MatchStats } from './game/types';

type AppScreen = 'loading' | 'create_player' | 'menu' | 'online_lobby' | 'prematch_vs' | 'sponsor_ad' | 'match';

interface MatchContextState {
  opponentClubId: string;
  mode: PostMatchMode;
  opponentNameOverride?: string;
  opponentOvrOverride?: number;
}

const INITIAL_STATS: MatchStats = {
  redScore: 0,
  blueScore: 0,
  matchSeconds: 0,
  half: 1,
  yellowCards: 0,
  redCards: 0,
  fouls: 0,
  offsides: 0,
  phase: 'prematch',
  isUserPaused: false,
  isExtraTime: false,
  addedTimeMinutes: 1,
  controlledPlayerId: 'red_9',
  controlledPlayerName: 'نجم الفريق',
  controlledPlayerNumber: 10,
  controlledPlayerStamina: 1,
  controlledPlayerInjured: false,
  controlledScreenPos: null,
  playerHudLabels: [],
  userHasPossession: true,
  userSetPiecePrompt: null,
  crowdMood: 'normal',
  crowdChant: '',
  lastEventTitle: 'انطلاق المباراة',
  lastEventDetail: 'الدوري المصري العالمي — جاهزون لضربة البداية',
  lastEventType: 'kickoff',
  eventTimestamp: 0,
  passCharge: 0,
  shootCharge: 0,
  throughCharge: 0,
  isChargingPass: false,
  isChargingShoot: false,
  isChargingThrough: false,
  ballCarrierNameAr: 'نجم الفريق',
  ballCarrierTeam: 'red',
  cameraMode: 'fifa',
  activeCameraLabel: 'كاميرا البث الواسعة',
  redSubsUsed: 0,
  redMaxSubs: 5,
  redPhasesUsed: 0,
  redMaxPhases: 3,
  blueSubsUsed: 0,
  bluePhasesUsed: 0,
  redTeamName: 'النادي الأهلي',
  blueTeamName: 'نادي الزمالك',
  redClubId: 'club_ahly',
  blueClubId: 'club_zamalek',
  redClubOvr: 81,
  blueClubOvr: 80,
  redRoster: [],
  miniMapEntities: [],
  weather: 'sunny',
  halftimeDrinkShown: false,
  scoutActive: false,
  scoutClubName: '',
  scoutCoachName: '',
  activeCoachTacticCard: null,
  activeSubCard: null,
  activeInjuryCard: null,
  askSubUsed: false,
  askSubFeedback: null,
  tifoActive: false,
  jumbotronGoalOverlay: null,
  ballState: 'loose',
  onWing: false,
  oppJustPassed: false,
  cornerAimLabel: null,
  coachSubSuggestion: null,
  activeSubBanner: null,
};

function fameTierToNumeric(tier: FameTier): number {
  if (tier === 'superstar') return 3;
  if (tier === 'national') return 2;
  if (tier === 'local') return 1;
  return 0;
}

export default function App() {
  const [career, setCareer] = useState<CareerState>(() => loadCareerState());
  const [screen, setScreen] = useState<AppScreen>('loading');
  const [matchContext, setMatchContext] = useState<MatchContextState>({
    opponentClubId: 'club_ahly',
    mode: 'league',
  });
  const [stats, setStats] = useState<MatchStats>(INITIAL_STATS);
  const [muted, setMuted] = useState<boolean>(() => career.muted);
  const [adSecondsLeft, setAdSecondsLeft] = useState(0);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joyInputRef = useRef<{ x: number; y: number; joySprint: boolean }>({
    x: 0,
    y: 0,
    joySprint: false,
  });
  const sprintButtonHeldRef = useRef(false);
  const matchRecordedRef = useRef(false);
  const careerRef = useRef(career);
  careerRef.current = career;
  const matchContextRef = useRef(matchContext);
  matchContextRef.current = matchContext;

  useEffect(() => {
    matchAudio.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    menuMusic.setMusicEnabled(career.musicEnabled);
    menuMusic.setVolumeLevel(career.musicVolume ?? 'medium');
    if (career.selectedSongId) {
      menuMusic.selectSong(career.selectedSongId);
    }
    uiAudio.setSoundEnabled(career.buttonSoundEnabled ?? true);
    uiAudio.setVolume(career.buttonSoundVolume ?? 'medium');
  }, [
    career.musicEnabled,
    career.musicVolume,
    career.selectedSongId,
    career.buttonSoundEnabled,
    career.buttonSoundVolume,
  ]);

  const activeImportant = getImportantMatchStatus(career);
  useEffect(() => {
    menuMusic.setImportantMatchMode(Boolean(activeImportant && screen === 'menu'));
  }, [activeImportant, screen]);

  useEffect(() => {
    if (screen === 'menu') {
      if (career.musicEnabled) {
        menuMusic.start();
      }
    } else {
      menuMusic.stop();
    }
  }, [screen, career.musicEnabled]);

  const updateCareer = useCallback((updater: (prev: CareerState) => CareerState) => {
    setCareer((prev) => {
      const next = updater(prev);
      saveCareerState(next);
      return next;
    });
  }, []);

  const handleLoadingFinish = useCallback(() => {
    setScreen(careerRef.current.hasCreatedPlayer ? 'menu' : 'create_player');
  }, []);

  const handleLaunchMatch = useCallback(
    (
      opponentClubId: string,
      mode: PostMatchMode = 'league',
      opponentNameOverride?: string,
      opponentOvrOverride?: number
    ) => {
      matchAudio.unlock();
      matchRecordedRef.current = false;
      setMatchContext({ opponentClubId, mode, opponentNameOverride, opponentOvrOverride });
      setScreen('prematch_vs');
    },
    []
  );

  const handleConfirmStartMatch = useCallback(() => {
    matchAudio.unlock();
    if (careerRef.current.activeSponsor?.showPreMatchAd5s) {
      setAdSecondsLeft(5);
      setScreen('sponsor_ad');
    } else {
      setScreen('match');
    }
  }, []);

  useEffect(() => {
    if (screen !== 'sponsor_ad') return;
    if (adSecondsLeft <= 0) {
      setScreen('match');
      return;
    }
    const id = window.setTimeout(() => setAdSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [screen, adSecondsLeft]);

  useEffect(() => {
    if (screen !== 'match') return;
    const container = mountRef.current;
    if (!container) return;

    const currentCareer = careerRef.current;
    const ctx = matchContextRef.current;

    const myClub =
      currentCareer.clubs.find((c) => c.id === currentCareer.currentClubId) ??
      EUROPE_CLUBS_SEED.find((c) => c.id === currentCareer.currentClubId) ??
      currentCareer.clubs[0];

    const div2Match = SECOND_DIV_CLUBS_SEED.find((d) => d.id === ctx.opponentClubId);
    const euMatch = EUROPE_CLUBS_SEED.find((e) => e.id === ctx.opponentClubId);
    const cafMatch = currentCareer.cafChampions?.groupTeams.find((g) => g.id === ctx.opponentClubId);
    const cwcMatch = currentCareer.clubWorldCup?.groupTeams.find((g) => g.id === ctx.opponentClubId);
    const cityFallback =
      ctx.opponentClubId === 'cwc_city'
        ? {
            id: 'cwc_city',
            nameAr: 'مانشستر سيتي',
            shortAr: 'سيتي',
            ovr: 95,
            kit: { primaryHex: '#38bdf8', trimHex: '#ffffff', shortsHex: '#ffffff', socksHex: '#38bdf8', clubTag: 'MCFC' },
          }
        : null;

    const oppClub =
      currentCareer.clubs.find((c) => c.id === ctx.opponentClubId) ??
      euMatch ??
      cityFallback ??
      (cafMatch ? { ...cafMatch, shortAr: cafMatch.nameAr } : null) ??
      (cwcMatch ? { ...cwcMatch, shortAr: cwcMatch.nameAr } : null) ??
      (div2Match
        ? {
            id: div2Match.id,
            nameAr: div2Match.nameAr,
            shortAr: div2Match.nameAr,
            ovr: div2Match.ovr,
            kit: div2Match.kit,
          }
        : currentCareer.clubs.find((c) => c.id !== myClub.id) ?? currentCareer.clubs[1]);

    const isNational = ctx.mode === 'national';
    const kit10 = STORE_KITS_10.find((k) => k.id === currentCareer.equippedKitId);
    const equippedKit = isNational
      ? {
          primaryHex: '#c8102e',
          trimHex: '#ffffff',
          shortsHex: '#f8fafc',
          socksHex: '#111827',
          clubTag: 'مصر',
        }
      : kit10?.kit ?? STORE_KITS.find((k) => k.id === currentCareer.equippedKitId)?.kit ?? myClub.kit;

    const boot10 = STORE_BOOTS_10.find((b) => b.id === currentCareer.equippedBootId);
    const legacyBoot = STORE_BOOTS.find((b) => b.id === currentCareer.equippedBootId) ?? STORE_BOOTS[0];
    const bootColor = boot10?.bootColor ?? legacyBoot.bootColor;

    const baseOppKit = isNational
      ? {
          primaryHex: '#15803d',
          trimHex: '#ffffff',
          shortsHex: '#166534',
          socksHex: '#15803d',
          clubTag: 'المنتخب',
        }
      : oppClub.kit;

    const oppKit =
      baseOppKit.primaryHex.toLowerCase() === equippedKit.primaryHex.toLowerCase()
        ? {
            primaryHex: '#1d4ed8',
            trimHex: '#ffffff',
            shortsHex: '#1e3a8a',
            socksHex: '#1d4ed8',
            clubTag: ctx.opponentNameOverride ?? oppClub.shortAr,
          }
        : baseOppKit;

    const campBoost = (currentCareer.storeBuffs?.camp3dMatchesLeft ?? 0) > 0 ? 3 : 0;
    const speedBoost =
      currentCareer.skillLevels.speed * 2 +
      (currentCareer.trainingStats?.speed ?? 0) +
      (boot10 ? boot10.pacBoost : legacyBoot.boostStat === 'PAC' ? legacyBoot.boostValue : 0) +
      (currentCareer.storeBuffs?.coachPacBought ? 5 : 0) +
      campBoost;
    const shotBoost =
      currentCareer.skillLevels.shot * 2 +
      (currentCareer.trainingStats?.shot ?? 0) +
      (boot10 ? boot10.shoBoost : legacyBoot.boostStat === 'SHO' ? legacyBoot.boostValue : 0) +
      (currentCareer.storeBuffs?.coachShoBought ? 5 : 0) +
      campBoost;
    const dribbleBoost =
      currentCareer.skillLevels.dribble * 2 +
      (currentCareer.trainingStats?.dribble ?? 0) +
      (boot10 ? boot10.driBoost : legacyBoot.boostStat === 'DRI' ? legacyBoot.boostValue : 0) +
      (currentCareer.storeBuffs?.coachDriBought ? 5 : 0) +
      campBoost;

    const scoutWatching = isImportantScoutMatch(currentCareer, ctx.opponentClubId, ctx.mode);
    const isNightMatch =
      Boolean(currentCareer.clubInfra?.floodlightsOwned) ||
      (ctx.mode === 'cup' && currentCareer.egyptCup.round === 'FINAL') ||
      ctx.mode === 'caf' ||
      ctx.mode === 'cwc' ||
      ctx.opponentClubId === 'club_ahly' ||
      ctx.opponentClubId === 'club_zamalek' ||
      ctx.opponentClubId.startsWith('eu_');

    const redClubRating = computeClubRating(currentCareer, myClub.id);
    const blueClubRating = ctx.opponentOvrOverride ?? computeClubRating(currentCareer, oppClub.id);

    const coachDecision =
      ctx.mode === 'online'
        ? { decision: 'starter' as const, startMinute: 1, messageAr: 'مباراة أونلاين — أنت في التشكيل الأساسي!' }
        : getCoachMatchDecision(currentCareer);

    const launchConfig: MatchLaunchConfig = {
      redTeamName: isNational ? 'منتخب مصر' : myClub.nameAr,
      blueTeamName: ctx.opponentNameOverride ?? oppClub.nameAr,
      redClubId: isNational ? 'egypt_nt' : myClub.id,
      blueClubId: ctx.opponentClubId,
      redClubOvr: redClubRating,
      blueClubOvr: blueClubRating,
      roundNumber: currentCareer.currentRound,
      matchLeagueTitle:
        ctx.mode === 'online'
          ? 'مباراة أونلاين 1v1'
          : ctx.mode === 'cup'
          ? 'كأس مصر'
          : ctx.mode === 'national'
          ? 'منتخب مصر'
          : ctx.mode === 'caf'
          ? 'دوري أبطال أفريقيا'
          : ctx.mode === 'cwc'
          ? 'كأس العالم للأندية'
          : 'الدوري المصري الممتاز',
      redKit: { ...equippedKit, clubTag: isNational ? 'مصر' : myClub.shortAr },
      blueKit: oppKit,
      userPlayer: {
        nameAr: currentCareer.player.name || 'نجم مصر',
        number: isNational ? 10 : currentCareer.player.jerseyNumber,
        heightCm: currentCareer.player.heightCm,
        skinTone: currentCareer.player.skinTone,
        hairStyle: currentCareer.player.hairStyle,
        hairColor: currentCareer.player.hairColor,
        bootColor,
        isEgyptNational: isNational,
      },
      formation: currentCareer.formation,
      opponentOvr: ctx.opponentOvrOverride ?? oppClub.ovr,
      speedBoost,
      shotBoost,
      dribbleBoost,
      initialCameraMode: currentCareer.cameraMode,
      matchMode: ctx.mode,
      weather: getSeasonalWeather(currentCareer.currentRound),
      isBigMatchTifo: isBigTifoMatch(currentCareer, ctx.opponentClubId, ctx.mode),
      fameTier: fameTierToNumeric(currentCareer.fameTier),
      celebrationId: currentCareer.celebrationId,
      scoutInfo: scoutWatching ? { coachNameAr: 'كارلو أنشيلوتي', clubNameAr: 'ريال مدريد' } : null,
      refStrictMode: currentCareer.refereeStrictNextMatch,
      userTiredPenalty: currentCareer.isTired,
      userFitnessPct: currentCareer.fitnessPct ?? 85,
      userInjuredOut: coachDecision.decision === 'injured_out',
      coachStartDecision: coachDecision.decision,
      coachDecisionMessage: coachDecision.messageAr,
      userOvr: getUserOvr(currentCareer),
      isNightMatch,
      progressionLevel: currentCareer.progressionLevel ?? 1,
      energyDrinkUnlimited: Boolean(currentCareer.storeBuffs?.energyDrinkActive),
      noRainSlip: Boolean(kit10?.noRainSlip),
      slowColdDrain: Boolean(kit10?.slowColdDrain),
      captainPassPriority: Boolean(kit10?.isCaptainArmband),
      sponsorBoardLabel: currentCareer.activeSponsor?.showStadiumBoards
        ? currentCareer.activeSponsor.brandCode
        : undefined,
      brightFloodlights: Boolean(currentCareer.clubInfra?.floodlightsOwned),
      newPitchTurf: Boolean(currentCareer.clubInfra?.newTurfOwned),
      dressingRoomHalftimeBoost: Boolean(currentCareer.clubInfra?.dressingRoomOwned),
      jumbotronGoalShow: Boolean(currentCareer.clubInfra?.jumbotronOwned),
      customRedTeammates: isNational
        ? EGYPT_NATIONAL_SQUAD
        : (CLUB_REAL_ROSTERS[currentCareer.currentClubId] ?? DEFAULT_YOUTH_ROSTER),
      customBlueTeammates: ctx.mode === 'cwc' || ctx.opponentClubId.startsWith('eu_')
        ? (CWC_CLUB_ROSTERS[ctx.opponentClubId] ?? CLUB_REAL_ROSTERS[ctx.opponentClubId] ?? DEFAULT_YOUTH_ROSTER)
        : (CLUB_REAL_ROSTERS[ctx.opponentClubId] ?? DEFAULT_YOUTH_ROSTER),
      onMatchFinish: (result) => {
        if (matchRecordedRef.current) return;
        matchRecordedRef.current = true;
        setCareer((prev) =>
          recordCareerMatchResult(
            prev,
            ctx.opponentClubId,
            result.redScore,
            result.blueScore,
            result.userGoals,
            {
              ...result,
              matchMode: ctx.mode,
              opponentNameOverride: ctx.opponentNameOverride,
            }
          )
        );
      },
    };

    const engine = new FootballEngine(
      container,
      (nextStats) => {
        setStats(nextStats);
      },
      launchConfig
    );
    engineRef.current = engine;

    const lockLandscape = () => {
      matchAudio.unlock();
      const orientation = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    };

    const handleOrientationResize = () => {
      engine.forceResize();
      window.setTimeout(() => engine.forceResize(), 120);
    };

    lockLandscape();
    window.addEventListener('pointerdown', lockLandscape, { once: true });
    window.addEventListener('orientationchange', handleOrientationResize);
    window.addEventListener('resize', handleOrientationResize);

    const syncKeyboardMovement = () => {
      const keys = keysRef.current;
      let mx = 0;
      let my = 0;
      if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;

      const kbActive = mx !== 0 || my !== 0;
      const finalX = kbActive ? mx : joyInputRef.current.x;
      const finalY = kbActive ? my : joyInputRef.current.y;
      const sprint =
        keys.has('ShiftLeft') ||
        keys.has('ShiftRight') ||
        sprintButtonHeldRef.current ||
        joyInputRef.current.joySprint;
      engine.setMovementInput(finalX, finalY, sprint);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      matchAudio.unlock();
      keysRef.current.add(e.code);
      syncKeyboardMovement();
      if (e.code === 'Space' || e.code === 'KeyJ') {
        e.preventDefault();
        engine.startPassCharge();
      } else if (e.code === 'Enter' || e.code === 'KeyK') {
        e.preventDefault();
        engine.startShootCharge();
      } else if (e.code === 'KeyU' || e.code === 'KeyL') {
        e.preventDefault();
        engine.startThroughCharge();
      } else if (e.code === 'KeyI' || e.code === 'KeyC') {
        engine.triggerSkillDribble();
      } else if (e.code === 'KeyQ') {
        engine.triggerSwitchPlayer();
      } else if (e.code === 'KeyE') {
        engine.triggerCleanTackle();
      } else if (e.code === 'KeyR') {
        engine.triggerSlideTackleAction();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncKeyboardMovement();
      if (e.code === 'Space' || e.code === 'KeyJ') {
        engine.releasePass();
      } else if (e.code === 'Enter' || e.code === 'KeyK') {
        engine.releaseShoot();
      } else if (e.code === 'KeyU' || e.code === 'KeyL') {
        engine.releaseThrough();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('pointerdown', lockLandscape);
      window.removeEventListener('orientationchange', handleOrientationResize);
      window.removeEventListener('resize', handleOrientationResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current.clear();
      sprintButtonHeldRef.current = false;
      joyInputRef.current = { x: 0, y: 0, joySprint: false };
      engine.dispose();
      engineRef.current = null;
    };
  }, [screen, matchContext]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      matchAudio.setMuted(next);
      updateCareer((c) => ({ ...c, muted: next }));
      return next;
    });
  }, [updateCareer]);

  const pushCombinedMovement = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const keys = keysRef.current;
    let mx = 0;
    let my = 0;
    if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;

    const kbActive = mx !== 0 || my !== 0;
    const finalX = kbActive ? mx : joyInputRef.current.x;
    const finalY = kbActive ? my : joyInputRef.current.y;
    const sprint =
      keys.has('ShiftLeft') ||
      keys.has('ShiftRight') ||
      sprintButtonHeldRef.current ||
      joyInputRef.current.joySprint;
    engine.setMovementInput(finalX, finalY, sprint);
  }, []);

  const handleMoveInput = useCallback(
    (x: number, y: number, joySprint: boolean) => {
      joyInputRef.current = { x, y, joySprint };
      pushCombinedMovement();
    },
    [pushCombinedMovement]
  );

  const handleSprintChange = useCallback(
    (active: boolean) => {
      sprintButtonHeldRef.current = active;
      pushCombinedMovement();
    },
    [pushCombinedMovement]
  );

  const handlePassStart = useCallback(() => engineRef.current?.startPassCharge(), []);
  const handlePassRelease = useCallback(() => engineRef.current?.releasePass(), []);
  const handleThroughStart = useCallback(() => engineRef.current?.startThroughCharge(), []);
  const handleThroughRelease = useCallback(() => engineRef.current?.releaseThrough(), []);
  const handleShootStart = useCallback(() => engineRef.current?.startShootCharge(), []);
  const handleShootRelease = useCallback(() => engineRef.current?.releaseShoot(), []);
  const handleSkillDribble = useCallback(() => engineRef.current?.triggerSkillDribble(), []);
  const handleCleanTackle = useCallback(() => engineRef.current?.triggerCleanTackle(), []);
  const handleTeamPressChange = useCallback((active: boolean) => {
    engineRef.current?.setTeamPress(active);
  }, []);
  const handleSwitchPlayer = useCallback(() => engineRef.current?.triggerSwitchPlayer(), []);
  const handleSlideTackle = useCallback(() => engineRef.current?.triggerSlideTackleAction(), []);
  const handleCrossBall = useCallback(() => engineRef.current?.triggerCrossBall(), []);
  const handleClearBall = useCallback(() => engineRef.current?.triggerClearBall(), []);
  const handleRespondCoachSub = useCallback((accept: boolean) => {
    engineRef.current?.respondToCoachSubSuggestion(accept);
  }, []);
  const handleCameraMode = useCallback(
    (mode: CameraMode) => {
      engineRef.current?.setCameraMode(mode);
      updateCareer((c) => ({ ...c, cameraMode: mode }));
    },
    [updateCareer]
  );
  const handleTogglePause = useCallback((paused: boolean) => {
    engineRef.current?.setUserPaused(paused);
  }, []);
  const handleConfirmSubs = useCallback((pairs: Array<{ outId: string; inId: string }>) => {
    return (
      engineRef.current?.confirmSubstitutions('red', pairs) ?? {
        ok: false,
        error: 'تعذر تنفيذ التبديل حالياً',
      }
    );
  }, []);
  const handleAskSub = useCallback(() => {
    return (
      engineRef.current?.askCoachForSub() ?? {
        approved: false,
        feedback: 'الطلب متاح أثناء اللعب فقط',
      }
    );
  }, []);
  const handleFinishMatchNow = useCallback(() => {
    const engine = engineRef.current;
    if (engine && !matchRecordedRef.current) {
      matchRecordedRef.current = true;
      const summary = engine.getMatchFinishSummary();
      const ctx = matchContextRef.current;
      setCareer((prev) =>
        recordCareerMatchResult(
          prev,
          ctx.opponentClubId,
          summary.redScore,
          summary.blueScore,
          summary.userGoals,
          {
            ...summary,
            matchMode: ctx.mode,
            opponentNameOverride: ctx.opponentNameOverride,
          }
        )
      );
    }
    setScreen('menu');
  }, []);
  const handleForfeitMatch = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      engine.forfeitMatch();
    } else if (!matchRecordedRef.current) {
      matchRecordedRef.current = true;
      const ctx = matchContextRef.current;
      setCareer((prev) =>
        recordCareerMatchResult(prev, ctx.opponentClubId, 0, 3, 0, {
          matchMode: ctx.mode,
          opponentNameOverride: ctx.opponentNameOverride,
        })
      );
    }
    setScreen('menu');
  }, []);
  const handleSkipBenchWatch = useCallback(() => {
    engineRef.current?.skipBenchWatch();
  }, []);
  const handleOnlineMatchReady = useCallback((payload: OnlineMatchFoundPayload) => {
    matchRecordedRef.current = false;
    setMatchContext({
      opponentClubId: payload.opponentClubId,
      mode: 'online',
      opponentNameOverride: `${payload.opponentName} (${payload.opponentClubName})`,
      opponentOvrOverride: payload.opponentOvr,
    });
    setScreen('match');
  }, []);
  const handleRestartMatch = useCallback(() => {
    matchRecordedRef.current = false;
    engineRef.current?.restartMatch();
  }, []);
  const handleResumeStart = useCallback(() => engineRef.current?.resumeHalftimeOrStart(), []);
  const handleExitToMenu = useCallback(() => {
    setScreen('menu');
  }, []);

  return (
    <main id="landscape-stage" className="bg-neutral-950">
      {screen === 'loading' && (
        <LoadingScreen language={career.language} onFinish={handleLoadingFinish} />
      )}

      {screen === 'create_player' && (
        <CreatePlayerScreen
          initialPlayer={career.player}
          language={career.language}
          onChangeLanguage={(lang) => updateCareer((c) => ({ ...c, language: lang }))}
          onComplete={(created, startingClubId) => {
            setCareer((prev) => finalizeCreatedPlayer(prev, created, startingClubId));
            setScreen('menu');
          }}
        />
      )}

      {screen === 'menu' && (
        <MainMenuScreen
          career={career}
          onUpdateCareer={updateCareer}
          onLaunchMatch={handleLaunchMatch}
          onOpenOnline={() => setScreen('online_lobby')}
          onEditPlayer={() => setScreen('create_player')}
        />
      )}

      {screen === 'online_lobby' && (
        <OnlineLobbyScreen
          career={career}
          onCancel={() => setScreen('menu')}
          onMatchReady={handleOnlineMatchReady}
        />
      )}

      {screen === 'prematch_vs' && (
        <PreMatchVSScreen
          career={career}
          opponentClubId={matchContext.opponentClubId}
          matchMode={matchContext.mode}
          opponentNameOverride={matchContext.opponentNameOverride}
          opponentOvrOverride={matchContext.opponentOvrOverride}
          onStartMatch={handleConfirmStartMatch}
          onCancel={() => setScreen('menu')}
        />
      )}

      {screen === 'sponsor_ad' && career.activeSponsor && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-neutral-950 via-amber-950/35 to-neutral-950 p-6 text-center text-white"
        >
          <div className="max-w-md rounded-2xl border-2 border-amber-400/70 bg-neutral-900/95 p-6 shadow-2xl">
            <div className="text-xs font-black tracking-wider text-amber-300">الراعي الرسمي للمباراة</div>
            <div className="mt-2 font-display text-3xl font-black text-white">
              {career.activeSponsor.nameAr}
            </div>
            <div className="mt-2 text-xs font-bold text-emerald-300">
              +{career.activeSponsor.coinsPerMatch.toLocaleString()} عملة مكافأة رعاية مضمونة بعد اللقاء!
            </div>
            <div className="mt-4 flex items-center justify-center gap-3">
              <span className="font-mono-num rounded-xl bg-amber-400 px-3.5 py-1.5 text-sm font-black text-neutral-950">
                انطلاق خلال {adSecondsLeft}s
              </span>
              {adSecondsLeft <= 3 && (
                <button
                  type="button"
                  onClick={() => setScreen('match')}
                  className="rounded-xl border border-white/20 bg-neutral-800 px-4 py-1.5 text-xs font-black text-white hover:bg-neutral-700"
                >
                  دخول الملعب الآن
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {screen === 'match' && (
        <>
          <div ref={mountRef} className="absolute inset-0 h-full w-full" />
          <MatchHUD
            stats={stats}
            muted={muted}
            controlLayout={career.controlLayout}
            onToggleMute={handleToggleMute}
            onMoveInput={handleMoveInput}
            onSprintChange={handleSprintChange}
            onPassStart={handlePassStart}
            onPassRelease={handlePassRelease}
            onThroughStart={handleThroughStart}
            onThroughRelease={handleThroughRelease}
            onShootStart={handleShootStart}
            onShootRelease={handleShootRelease}
            onSkillDribble={handleSkillDribble}
            onCleanTackle={handleCleanTackle}
            onTeamPressChange={handleTeamPressChange}
            onSwitchPlayer={handleSwitchPlayer}
            onSlideTackle={handleSlideTackle}
            onCrossBall={handleCrossBall}
            onClearBall={handleClearBall}
            onRespondCoachSub={handleRespondCoachSub}
            onCameraMode={handleCameraMode}
            onTogglePause={handleTogglePause}
            onConfirmSubs={handleConfirmSubs}
            onAskSub={handleAskSub}
            onFinishMatchNow={handleFinishMatchNow}
            onForfeitMatch={handleForfeitMatch}
            onSkipBenchWatch={handleSkipBenchWatch}
            onRestartMatch={handleRestartMatch}
            onResumeStart={handleResumeStart}
            onExitToMenu={handleExitToMenu}
          />
        </>
      )}
    </main>
  );
}
