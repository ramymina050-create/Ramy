import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  CloudFog,
  CloudRain,
  Home,
  Play,
  RotateCcw,
  Settings,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { matchAudio } from '../game/audio';
import { CameraMode, MatchPlayerSummary, MatchStats } from '../game/types';
import { uiAudio } from '../game/uiAudio';
import { ClubBadge, PremierLeagueBadge } from '../game/clubBadges';
import { getClubCoachInfo } from '../game/careerStore';

interface MatchHUDProps {
  stats: MatchStats;
  muted: boolean;
  controlLayout?: 'joystick' | 'dpad';
  onToggleMute: () => void;
  onMoveInput: (x: number, y: number, sprint: boolean) => void;
  onSprintChange: (active: boolean) => void;
  onPassStart: () => void;
  onPassRelease: () => void;
  onThroughStart: () => void;
  onThroughRelease: () => void;
  onShootStart: () => void;
  onShootRelease: () => void;
  onSkillDribble: () => void;
  onCleanTackle: () => void;
  onTeamPressChange: (active: boolean) => void;
  onSwitchPlayer: () => void;
  onSlideTackle: () => void;
  onCrossBall?: () => void;
  onClearBall?: () => void;
  onRespondCoachSub?: (accept: boolean) => void;
  onCameraMode: (mode: CameraMode) => void;
  onTogglePause: (paused: boolean) => void;
  onConfirmSubs: (pairs: Array<{ outId: string; inId: string }>) => { ok: boolean; error?: string };
  onAskSub?: () => { approved: boolean; feedback: string };
  onFinishMatchNow?: () => void;
  onForfeitMatch?: () => void;
  onSkipBenchWatch?: () => void;
  onRestartMatch: () => void;
  onResumeStart: () => void;
  onExitToMenu: () => void;
}

function formatMatchClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getHalfShort(half: MatchStats['half']): string {
  if (half === 1) return 'ش١';
  if (half === 2) return 'ش٢';
  if (half === 3) return 'إ١';
  return 'إ٢';
}

function getStaminaColor(stamina: number): string {
  if (stamina < 0.3) return 'bg-red-500';
  if (stamina < 0.55) return 'bg-amber-400';
  return 'bg-emerald-400';
}

export const MatchHUD: React.FC<MatchHUDProps> = ({
  stats,
  muted,
  controlLayout = 'joystick',
  onToggleMute,
  onMoveInput,
  onSprintChange,
  onPassStart,
  onPassRelease,
  onThroughStart,
  onThroughRelease,
  onShootStart,
  onShootRelease,
  onSkillDribble,
  onCleanTackle,
  onTeamPressChange,
  onSwitchPlayer,
  onSlideTackle,
  onCrossBall,
  onClearBall,
  onRespondCoachSub,
  onCameraMode,
  onTogglePause,
  onConfirmSubs,
  onAskSub,
  onFinishMatchNow,
  onForfeitMatch,
  onSkipBenchWatch,
  onRestartMatch,
  onResumeStart,
  onExitToMenu,
}) => {
  const [pressHeld, setPressHeld] = useState(false);
  const [sprintHeld, setSprintHeld] = useState(false);
  const [joySprintActive, setJoySprintActive] = useState(false);

  const [pauseView, setPauseView] = useState<'menu' | 'subs' | 'settings'>('menu');
  const [selectedOutId, setSelectedOutId] = useState<string | null>(null);
  const [pendingPairs, setPendingPairs] = useState<Array<{ outId: string; inId: string }>>([]);
  const [subError, setSubError] = useState<string | null>(null);
  const [askReplyToast, setAskReplyToast] = useState<string | null>(null);

  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [isDraggingJoy, setIsDraggingJoy] = useState(false);
  const activePointerId = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const passActiveRef = useRef(false);
  const throughActiveRef = useRef(false);
  const shootActiveRef = useRef(false);

  const resetJoystick = () => {
    isDraggingRef.current = false;
    activePointerId.current = null;
    setIsDraggingJoy(false);
    setJoySprintActive(false);
    setJoyKnob({ x: 0, y: 0 });
    onMoveInput(0, 0, false);
  };

  useEffect(() => {
    const handleGlobalRelease = () => {
      if (isDraggingRef.current) {
        resetJoystick();
      }
    };
    window.addEventListener('pointerup', handleGlobalRelease);
    window.addEventListener('pointercancel', handleGlobalRelease);
    window.addEventListener('touchend', handleGlobalRelease);
    window.addEventListener('touchcancel', handleGlobalRelease);
    window.addEventListener('blur', handleGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', handleGlobalRelease);
      window.removeEventListener('pointercancel', handleGlobalRelease);
      window.removeEventListener('touchend', handleGlobalRelease);
      window.removeEventListener('touchcancel', handleGlobalRelease);
      window.removeEventListener('blur', handleGlobalRelease);
    };
  }, []);

  const handleJoystickMove = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Exactly 40px max movement from center as requested
    const maxR = 40;

    // Compensate for 90deg clockwise rotation of #landscape-stage on portrait devices
    const isPortraitRotated = window.matchMedia('(orientation: portrait)').matches;
    let dx = isPortraitRotated ? clientY - cy : clientX - cx;
    let dy = isPortraitRotated ? -(clientX - cx) : clientY - cy;

    const dist = Math.hypot(dx, dy);

    // Dead zone: if less than 6px from center, treat as 0 to prevent ghost drift
    if (dist < 6) {
      setJoyKnob({ x: 0, y: 0 });
      setJoySprintActive(false);
      onMoveInput(0, 0, false);
      return;
    }

    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    const normMag = Math.min(1, dist / maxR);
    const sprinting = normMag > 0.88;
    setJoySprintActive(sprinting);
    setJoyKnob({ x: dx, y: dy });
    onMoveInput(dx / maxR, dy / maxR, sprinting);
  };

  const handlePressToggle = (active: boolean) => {
    setPressHeld(active);
    onTeamPressChange(active);
  };

  const handleSprintToggle = (active: boolean) => {
    setSprintHeld(active);
    onSprintChange(active);
  };

  const pitchPlayers = useMemo(
    () => stats.redRoster.filter((p) => p.activeOnPitch),
    [stats.redRoster]
  );
  const benchPlayers = useMemo(
    () => stats.redRoster.filter((p) => !p.activeOnPitch),
    [stats.redRoster]
  );
  const playerMap = useMemo(() => {
    const m = new Map<string, MatchPlayerSummary>();
    for (const p of stats.redRoster) m.set(p.id, p);
    return m;
  }, [stats.redRoster]);

  const isFreeHalftime = stats.phase === 'paused_halftime' || stats.phase === 'secondhalf_walk';

  const handlePickOutgoing = (p: MatchPlayerSummary) => {
    if (p.redCarded || pendingPairs.some((pair) => pair.outId === p.id)) return;
    setSubError(null);
    setSelectedOutId((prev) => (prev === p.id ? null : p.id));
  };

  const handlePickIncoming = (p: MatchPlayerSummary) => {
    if (p.subbedOut || pendingPairs.some((pair) => pair.inId === p.id)) return;
    if (!selectedOutId) {
      setSubError('اختر أولاً اللاعب الذي سيخرج من الملعب');
      return;
    }
    const maxAllowed = Math.min(3, stats.redMaxSubs - stats.redSubsUsed);
    if (pendingPairs.length >= maxAllowed) {
      setSubError(`متبقي ${stats.redMaxSubs - stats.redSubsUsed} تبديل فقط`);
      return;
    }
    setSubError(null);
    setPendingPairs((prev) => [...prev, { outId: selectedOutId, inId: p.id }]);
    setSelectedOutId(null);
  };

  const handleConfirmSubsClick = () => {
    if (pendingPairs.length === 0) return;
    const res = onConfirmSubs(pendingPairs);
    if (!res.ok) {
      setSubError(res.error ?? 'تعذر إجراء التبديل');
    } else {
      setPendingPairs([]);
      setSelectedOutId(null);
      setPauseView('menu');
    }
  };

  const cycleCamera = () => {
    const order: CameraMode[] = ['hybrid', 'fifa', 'pes', 'pitch'];
    const idx = order.indexOf(stats.cameraMode);
    onCameraMode(order[(idx + 1) % order.length]);
  };

  const WeatherIcon =
    stats.weather === 'rain' ? CloudRain : stats.weather === 'fog' ? CloudFog : Sun;

  const isChargingAny = stats.isChargingPass || stats.isChargingShoot || stats.isChargingThrough;
  const activePowerPct = Math.round(
    (stats.isChargingShoot
      ? stats.shootCharge
      : stats.isChargingThrough
      ? stats.throughCharge
      : stats.isChargingPass
      ? stats.passCharge
      : stats.ballCarrierStamina ?? stats.controlledPlayerStamina ?? 0) * 100
  );
  const activePowerColor =
    activePowerPct >= 80
      ? 'bg-emerald-500'
      : activePowerPct >= 50
      ? 'bg-amber-400'
      : 'bg-red-500';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between select-none">
      {/* PITCH IS 100% CLEAN — Zero floating names or power bars above any player! */}

      {/* Stadium Jumbotron Goal Show Banner */}
      {stats.jumbotronGoalOverlay && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-30 -translate-x-1/2 rounded-2xl border-2 border-amber-400 bg-neutral-950/95 px-5 py-2 text-center shadow-2xl">
          <div className="text-[10px] font-black text-amber-300">📺 شاشة الاستاد العملاقة</div>
          <div className="text-base font-black text-white">
            جووول! {stats.jumbotronGoalOverlay.scorerName}
          </div>
          <div className="font-mono-num text-xs font-extrabold text-emerald-400">
            {stats.jumbotronGoalOverlay.teamName} · {stats.jumbotronGoalOverlay.scoreText}
          </div>
        </div>
      )}

      {/* TOP BAR: Left Compact Scoreboard + Right Minimal Gear/Mute/Camera */}
      <div className="flex items-start justify-between gap-2 p-2 sm:p-3">
        {/* TOP-LEFT: Broadcast Scorebug + Persistent TV LIVE badge + League Round */}
        <div className="pointer-events-auto flex flex-col items-start gap-1">
          {/* Persistent TV LIVE Badge + League Subtitle */}
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[10px] font-black tracking-wider text-white shadow">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
            <span className="rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-neutral-200">
              {stats.matchLeagueTitle ?? 'الدوري المصري الممتاز'} - الجولة {stats.roundNumber ?? 1}
            </span>
          </div>

          <div className="flex items-center overflow-hidden rounded-xl border border-white/15 bg-neutral-950/92 shadow-lg">
            {/* Home Red Team */}
            <div className="flex items-center gap-1.5 border-l border-white/10 px-2 py-1">
              <ClubBadge clubId={stats.redClubId || stats.redTeamName} clubName={stats.redTeamName} size={24} />
              <span className="max-w-[82px] truncate text-[11px] font-extrabold text-white">
                {stats.redTeamName}
              </span>
              <span className="font-mono-num text-sm font-black text-white">{stats.redScore}</span>
            </div>

            {/* Clock + Half + Added Time */}
            <div className="flex items-center gap-1 bg-neutral-900 px-2 py-1">
              <span className="font-mono-num text-xs font-black text-emerald-400">
                {formatMatchClock(stats.matchSeconds)}
              </span>
              <span className="rounded bg-emerald-500/20 px-1 text-[9px] font-bold text-emerald-300">
                +{stats.addedTimeMinutes}
              </span>
              <span className="text-[10px] font-bold text-neutral-300">
                {getHalfShort(stats.half)}
              </span>
            </div>

            {/* Away Blue Team */}
            <div className="flex items-center gap-1.5 border-r border-white/10 px-2 py-1">
              <span className="font-mono-num text-sm font-black text-white">{stats.blueScore}</span>
              <span className="max-w-[82px] truncate text-[11px] font-extrabold text-white">
                {stats.blueTeamName}
              </span>
              <ClubBadge clubId={stats.blueClubId || stats.blueTeamName} clubName={stats.blueTeamName} size={24} />
            </div>

            {/* Tiny Weather Icon */}
            <div className="border-r border-white/10 px-1.5 py-1 text-neutral-200" title={stats.weather}>
              <WeatherIcon
                className={`h-3.5 w-3.5 ${
                  stats.weather === 'rain'
                    ? 'text-sky-400'
                    : stats.weather === 'fog'
                    ? 'text-slate-300'
                    : 'text-amber-300'
                }`}
              />
            </div>
          </div>

          {/* Scout watching badge */}
          {stats.scoutActive && (
            <div className="flex items-center gap-1 rounded-lg border border-amber-400/40 bg-neutral-950/90 px-2 py-0.5 text-[10px] font-extrabold text-amber-300 shadow">
              <span>👀 مدرب {stats.scoutClubName} يتفرج</span>
            </div>
          )}
        </div>

        {/* CENTER-TOP: Crisp Contextual Alert only (Goal / Replay / Halftime / Set piece prompt) */}
        <div className="flex flex-1 flex-col items-center gap-1">
          {stats.phase === 'paused_goal' && (
            <div className="rounded-xl border border-amber-400/40 bg-neutral-950/92 px-3.5 py-1 text-center shadow-lg">
              <div className="text-xs font-black text-amber-300">{stats.lastEventTitle}</div>
              <div className="text-[10px] font-semibold text-neutral-200">{stats.lastEventDetail}</div>
            </div>
          )}
          {stats.userSetPiecePrompt && (
            <div className="rounded-lg border border-emerald-400/50 bg-neutral-950/92 px-3 py-1 text-[11px] font-bold text-emerald-300 shadow">
              {stats.userSetPiecePrompt}
            </div>
          )}
          {stats.halftimeDrinkShown && (
            <div className="rounded-lg border border-sky-400/50 bg-sky-950/95 px-3 py-1 text-[11px] font-extrabold text-sky-200 shadow">
              💧 الجو حار — اللاعبون يشربون الماء بين الشوطين
            </div>
          )}
          {(stats.askSubFeedback || askReplyToast) && (
            <div className="rounded-lg border border-amber-400/40 bg-neutral-950/92 px-3 py-1 text-[11px] font-extrabold text-amber-300 shadow">
              {stats.askSubFeedback ?? askReplyToast}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Camera switch + Sound Mute + Gear Pause */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleCamera}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-neutral-950/90 text-neutral-200 shadow hover:bg-neutral-800"
              title={stats.activeCameraLabel}
            >
              <Camera className="h-4 w-4 text-sky-400" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-neutral-950/90 text-neutral-200 shadow hover:bg-neutral-800"
              aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            >
              {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setPauseView('menu');
                onTogglePause(!stats.isUserPaused);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-neutral-950/92 text-white shadow hover:bg-neutral-800"
              aria-label="الإعدادات والإيقاف"
            >
              <Settings className="h-4 w-4 text-amber-300" />
            </button>
          </div>

          {/* ISOLATED TOP-RIGHT SWITCH BUTTON — ONLY visible when opponent has the ball! */}
          {!stats.isBenchWatch &&
            !stats.isUserPaused &&
            stats.phase === 'playing' &&
            stats.ballState === 'defense' && (
              <button
                type="button"
                data-testid="switch-player-btn"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  onSwitchPlayer();
                }}
                className="flex h-[60px] w-[60px] flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-amber-300 to-amber-500 text-[10px] font-black text-neutral-950 shadow-[0_0_18px_rgba(251,191,36,0.75)] active:scale-95"
              >
                <ArrowLeftRight className="h-4 w-4" />
                <span>تبديل</span>
              </button>
            )}
        </div>
      </div>

      {/* ENTRANCE / FULLTIME ACTION PILLS */}
      {stats.phase === 'entrance' && (
        <div className="pointer-events-auto mx-auto mb-auto mt-2">
          <button
            type="button"
            onClick={onResumeStart}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-xl hover:bg-emerald-500"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>بدء المباراة فوراً</span>
          </button>
        </div>
      )}

      {stats.phase === 'paused_fulltime' && (
        stats.fulltimeStage === 'losing' ? (
          <div className="pointer-events-none fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
            <div className="rounded-xl border border-white/15 bg-black/80 px-5 py-2 text-center shadow-xl">
              <div className="text-sm font-black text-neutral-200">
                صافرة النهاية — خيبة أمل الفريق الخاسر
              </div>
            </div>
          </div>
        ) : stats.fulltimeStage === 'winning' ? (
          <div className="pointer-events-none fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
            <div className="rounded-xl border border-amber-400/50 bg-emerald-950/90 px-5 py-2 text-center shadow-xl">
              <div className="text-sm font-black text-amber-300">
                احتفالات الفوز! {stats.redTeamName} {stats.redScore} - {stats.blueScore} {stats.blueTeamName}
              </div>
            </div>
          </div>
        ) : stats.fulltimeStage === 'motm' && stats.motmOverlay ? (
          <div className="pointer-events-none fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
            <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-amber-400 bg-neutral-950/92 px-6 py-3 text-center shadow-2xl">
              <div className="text-base font-black text-amber-300">
                ⭐ رجل المباراة - {stats.motmOverlay.nameAr}
              </div>
              <div className="text-xs font-bold text-neutral-300">
                {stats.motmOverlay.clubNameAr} · التقييم {stats.motmOverlay.rating.toFixed(1)} · {stats.motmOverlay.goals} هدف · {stats.motmOverlay.assists} أسيست
              </div>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto mx-auto my-auto flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-neutral-950/95 p-5 text-center shadow-2xl">
            <div className="text-lg font-black text-amber-300">نهاية المباراة</div>
            <div className="font-mono-num text-2xl font-black text-white">
              {stats.redTeamName} {stats.redScore} - {stats.blueScore} {stats.blueTeamName}
            </div>
            {stats.motmOverlay && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-950/40 px-4 py-1.5 text-xs font-black text-amber-200">
                ⭐ رجل المباراة - {stats.motmOverlay.nameAr} ({stats.motmOverlay.rating.toFixed(1)})
              </div>
            )}
            <div className="flex gap-2">
              {onFinishMatchNow && (
                <button
                  type="button"
                  onClick={onFinishMatchNow}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
                >
                  متابعة للتقرير وجدول الدوري
                </button>
              )}
              <button
                type="button"
                onClick={onRestartMatch}
                className="rounded-xl border border-white/20 bg-neutral-800 px-4 py-2 text-xs font-bold text-white hover:bg-neutral-700"
              >
                إعادة
              </button>
            </div>
          </div>
        )
      )}

      {/* SLIDE-IN LIVE NOTIFICATIONS (Sub / Tactic / Injury / Coach Decision) */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5 px-3">
        {stats.subOnBanner && (
          <div className="rounded-xl border-2 border-emerald-400 bg-neutral-950/95 px-4 py-1.5 text-xs font-black text-emerald-300 shadow-2xl">
            {stats.subOnBanner}
          </div>
        )}
        {stats.userInjuryAlert && (
          <div className="rounded-xl border-2 border-red-500 bg-red-950/95 px-4 py-1.5 text-xs font-black text-white shadow-2xl">
            {stats.userInjuryAlert}
          </div>
        )}
        {stats.activeCoachTacticCard && (
          <div className="rounded-xl border border-amber-400/50 bg-neutral-950/92 px-3.5 py-1.5 text-xs font-black text-amber-300 shadow-lg">
            {stats.activeCoachTacticCard}
          </div>
        )}
        {stats.activeInjuryCard && (
          <div className="rounded-xl border border-red-500/60 bg-red-950/92 px-3.5 py-1.5 text-xs font-black text-red-200 shadow-lg">
            🚑 إصابة #{stats.activeInjuryCard.playerNumber} {stats.activeInjuryCard.playerName} — المدرب يجهز البديل
          </div>
        )}
        {stats.activeSubCard && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-neutral-950/92 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-lg">
            <span className="text-red-400">⬇ #{stats.activeSubCard.outNumber} {stats.activeSubCard.outName}</span>
            <ArrowLeftRight className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-emerald-400">⬆ #{stats.activeSubCard.inNumber} {stats.activeSubCard.inName}</span>
          </div>
        )}
      </div>

      {/* BENCH WATCH MODE (When injured or benched by coach — cheer & Skip button) */}
      {stats.isBenchWatch && stats.phase !== 'paused_fulltime' && (
        <div
          dir="rtl"
          className="pointer-events-auto fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2 px-4"
        >
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-amber-400/80 bg-neutral-950/95 px-5 py-3 text-center shadow-2xl">
            <div className="text-right">
              <div className="text-xs font-black text-amber-300">
                🪑 جالس على دكة البدلاء — تشاهد المباراة
              </div>
              <div className="text-[11px] font-bold text-neutral-200">
                {stats.coachDecisionMessage ?? 'المدرب يراقب المباراة — استعد للنزول عند الحاجة'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                uiAudio.playClick();
                if (onSkipBenchWatch) onSkipBenchWatch();
                else if (onFinishMatchNow) onFinishMatchNow();
              }}
              className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-neutral-950 shadow-lg hover:bg-amber-300 active:scale-95"
            >
              تخطي / Skip ⏭
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM CONTROLS ROW: Left 120px Joystick + Center Ball Carrier Bar + Right Non-Overlapping Buttons (>=20px gaps) */}
      {!stats.isBenchWatch && (
      <div dir="ltr" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between p-3 sm:p-4 select-none">
        {/* LEFT SIDE: Fixed 120x120 Virtual Joystick */}
        <div className="pointer-events-auto relative shrink-0">
          <div
            ref={joyBaseRef}
            className="relative h-[120px] w-[120px] touch-none rounded-full border border-white/40 bg-neutral-900/75 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              activePointerId.current = e.pointerId;
              isDraggingRef.current = true;
              setIsDraggingJoy(true);
              matchAudio.unlock();
              handleJoystickMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (isDraggingRef.current && activePointerId.current === e.pointerId) {
                handleJoystickMove(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              if (activePointerId.current === e.pointerId) resetJoystick();
            }}
            onPointerCancel={resetJoystick}
          >
            <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-white/20" />
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 flex h-[48px] w-[48px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-neutral-200 bg-white shadow-2xl"
              style={{
                transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`,
                transition: isDraggingJoy ? 'none' : 'transform 0.1s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }}
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-neutral-900" fill="currentColor">
                <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <polygon points="12,7.2 15.6,9.8 14.2,14 9.8,14 8.4,9.8" fill="currentColor" />
                <line x1="12" y1="7.2" x2="12" y2="2.5" stroke="currentColor" strokeWidth="1.4" />
                <line x1="15.6" y1="9.8" x2="20" y2="7.8" stroke="currentColor" strokeWidth="1.4" />
                <line x1="14.2" y1="14" x2="18.5" y2="18" stroke="currentColor" strokeWidth="1.4" />
                <line x1="9.8" y1="14" x2="5.5" y2="18" stroke="currentColor" strokeWidth="1.4" />
                <line x1="8.4" y1="9.8" x2="4" y2="7.8" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </div>
          </div>
        </div>

        {/* CENTER: Corner Aim / Sub Banner + FIFA Bottom Ball Carrier [ Name - Number ] & Power Bar */}
        <div className="pointer-events-auto mx-2 mb-1 flex min-w-0 flex-col items-center gap-1.5">
          {stats.cornerAimLabel && (
            <div className="rounded-xl border border-amber-400/70 bg-neutral-950/92 px-3 py-1 text-center text-xs font-black text-amber-300 shadow-lg">
              الهدف: {stats.cornerAimLabel} · اضغط «تمرير» للتنفيذ
            </div>
          )}

          {stats.activeSubBanner && (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/70 bg-neutral-950/95 px-3.5 py-1.5 text-xs font-black text-white shadow-xl">
              <span className="text-red-400">⬇ خرج: {stats.activeSubBanner.outName}</span>
              <span className="text-neutral-500">|</span>
              <span className="text-emerald-400">⬆ دخل: {stats.activeSubBanner.inName}</span>
            </div>
          )}

          {stats.coachSubSuggestion && (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-400 bg-neutral-950/95 px-3 py-2 text-xs font-black text-white shadow-2xl">
              <span className="text-amber-300">
                المدرب: {stats.coachSubSuggestion.outName} تعب، عايز تبدله؟
              </span>
              <button
                type="button"
                onClick={() => {
                  uiAudio.playClick();
                  onRespondCoachSub?.(true);
                }}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white hover:bg-emerald-500"
              >
                بدل
              </button>
              <button
                type="button"
                onClick={() => {
                  uiAudio.playClick();
                  onRespondCoachSub?.(false);
                }}
                className="rounded-lg border border-white/20 bg-neutral-800 px-2.5 py-1 text-[11px] font-black text-neutral-200 hover:bg-neutral-700"
              >
                لا، خليه
              </button>
            </div>
          )}

          {/* FIXED BOTTOM-SCREEN BALL CARRIER BAR: [ Name - Number ] + Green/Yellow/Red Power Bar */}
          {stats.phase !== 'entrance' && stats.phase !== 'paused_fulltime' && (
            <div
              dir="rtl"
              data-testid="bottom-carrier-bar"
              className="flex w-[210px] max-w-full flex-col items-center gap-1 rounded-xl border border-white/20 bg-neutral-950/90 px-3 py-1.5 shadow-xl sm:w-[240px]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-[15px] font-black leading-none text-white sm:text-[18px]">
                  {stats.ballCarrierTeam
                    ? `${stats.ballCarrierNameAr} - ${stats.ballCarrierNumber ?? stats.controlledPlayerNumber}`
                    : `${stats.controlledPlayerName} - ${stats.controlledPlayerNumber}`}
                </span>
                {isChargingAny && (
                  <span className="font-mono-num shrink-0 text-[10px] font-black text-amber-300">
                    {stats.isChargingShoot ? 'تسديد' : stats.isChargingThrough ? 'بينية' : 'تمرير'} {activePowerPct}%
                  </span>
                )}
              </div>
              <div dir="ltr" className="h-2 w-full overflow-hidden rounded-full bg-neutral-800 ring-1 ring-white/10">
                <div
                  className={`h-full rounded-full transition-[width] duration-75 ${activePowerColor}`}
                  style={{ width: `${Math.max(4, Math.min(100, activePowerPct))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDE: Strict Non-Overlapping Action Buttons (>=20px gap between EVERY circle!) */}
        <div className="pointer-events-auto relative h-[200px] w-[206px] shrink-0">
          {stats.ballState === 'attack' ? (
            <>
              {/* YELLOW: عرضية / Cross (70x70) — Top-Left of cluster, >=22px clear from Pass/Through/Shoot */}
              <button
                type="button"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  onCrossBall?.();
                }}
                className="absolute bottom-[114px] right-[112px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-amber-300 to-amber-500 text-[11px] font-black text-neutral-950 shadow-[0_0_16px_rgba(245,158,11,0.75)] active:scale-95"
              >
                <ArrowUp className="h-4 w-4" />
                <span>عرضية</span>
              </button>

              {/* GREEN: بينية / Through (70x70) — Left of Shoot, >=22px gap */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  uiAudio.playInMatchButton();
                  onThroughStart();
                }}
                onPointerUp={() => onThroughRelease()}
                onPointerCancel={() => onThroughRelease()}
                className="absolute bottom-[12px] right-[114px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-emerald-400 to-emerald-600 text-[11px] font-black text-white shadow-[0_0_16px_rgba(16,185,129,0.75)] active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>بينية</span>
              </button>

              {/* BLUE: تمرير / Pass (70x70) — Above Shoot, >=24px gap */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  uiAudio.playInMatchButton();
                  passActiveRef.current = true;
                  onPassStart();
                }}
                onPointerUp={() => {
                  if (passActiveRef.current) {
                    passActiveRef.current = false;
                    onPassRelease();
                  }
                }}
                onPointerCancel={() => {
                  if (passActiveRef.current) {
                    passActiveRef.current = false;
                    onPassRelease();
                  }
                }}
                className="absolute bottom-[114px] right-[10px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-blue-400 to-blue-600 text-[11px] font-black text-white shadow-[0_0_16px_rgba(37,99,235,0.75)] active:scale-95"
              >
                <ArrowRight className="h-4 w-4" />
                <span>تمرير</span>
              </button>

              {/* BIG RED: تسديد / Shoot (90x90) — Bottom-Right Corner */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  uiAudio.playInMatchButton();
                  shootActiveRef.current = true;
                  onShootStart();
                }}
                onPointerUp={() => {
                  if (shootActiveRef.current) {
                    shootActiveRef.current = false;
                    onShootRelease();
                  }
                }}
                onPointerCancel={() => {
                  if (shootActiveRef.current) {
                    shootActiveRef.current = false;
                    onShootRelease();
                  }
                }}
                className="absolute bottom-0 right-0 flex h-[90px] w-[90px] flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-red-500 to-red-700 text-xs font-black text-white shadow-[0_0_24px_rgba(239,68,68,0.88)] active:scale-95"
              >
                <Zap className="h-6 w-6" />
                <span>تسديد</span>
              </button>
            </>
          ) : stats.ballState === 'defense' ? (
            <>
              {/* GREEN: قطع / Tackle (70x70) — Left of Slide, >=22px gap */}
              <button
                type="button"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  onCleanTackle();
                }}
                className="absolute bottom-[12px] right-[114px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-emerald-400 to-emerald-600 text-[11px] font-black text-white shadow-[0_0_16px_rgba(16,185,129,0.75)] active:scale-95"
              >
                <Check className="h-4 w-4" />
                <span>قطع</span>
              </button>

              {/* BLUE: ضغط / Press (70x70) — Above Slide, >=24px gap */}
              <button
                type="button"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  handlePressToggle(true);
                }}
                onPointerUp={() => handlePressToggle(false)}
                onPointerCancel={() => handlePressToggle(false)}
                className={`absolute bottom-[114px] right-[10px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 text-[11px] font-black text-white shadow-[0_0_16px_rgba(37,99,235,0.75)] active:scale-95 ${
                  pressHeld ? 'bg-blue-500 ring-2 ring-white' : 'bg-gradient-to-br from-blue-400 to-blue-600'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>ضغط</span>
              </button>

              {/* BIG RED: انزلاق / Slide (90x90) — Bottom-Right Corner */}
              <button
                type="button"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  onSlideTackle();
                }}
                className="absolute bottom-0 right-0 flex h-[90px] w-[90px] flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-red-500 to-red-700 text-xs font-black text-white shadow-[0_0_24px_rgba(239,68,68,0.88)] active:scale-95"
              >
                <ArrowDown className="h-6 w-6" />
                <span>انزلاق</span>
              </button>
            </>
          ) : (
            <>
              {/* LOOSE BALL: GREEN تشتيت / Clear (70x70) */}
              <button
                type="button"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  onClearBall?.();
                }}
                className="absolute bottom-[12px] right-[114px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-emerald-400 to-emerald-600 text-[11px] font-black text-white shadow-[0_0_16px_rgba(16,185,129,0.75)] active:scale-95"
              >
                <ArrowUp className="h-4 w-4" />
                <span>تشتيت</span>
              </button>

              {/* LOOSE BALL: BLUE تمرير / Pass (70x70) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  uiAudio.playInMatchButton();
                  passActiveRef.current = true;
                  onPassStart();
                }}
                onPointerUp={() => {
                  if (passActiveRef.current) {
                    passActiveRef.current = false;
                    onPassRelease();
                  }
                }}
                onPointerCancel={() => {
                  if (passActiveRef.current) {
                    passActiveRef.current = false;
                    onPassRelease();
                  }
                }}
                className="absolute bottom-[114px] right-[10px] flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-blue-400 to-blue-600 text-[11px] font-black text-white shadow-[0_0_16px_rgba(37,99,235,0.75)] active:scale-95"
              >
                <ArrowRight className="h-4 w-4" />
                <span>تمرير</span>
              </button>

              {/* LOOSE BALL: BIG RED انزلاق / Slide (90x90) */}
              <button
                type="button"
                onPointerDown={() => {
                  uiAudio.playInMatchButton();
                  onSlideTackle();
                }}
                className="absolute bottom-0 right-0 flex h-[90px] w-[90px] flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-red-500 to-red-700 text-xs font-black text-white shadow-[0_0_24px_rgba(239,68,68,0.88)] active:scale-95"
              >
                <ArrowDown className="h-6 w-6" />
                <span>انزلاق</span>
              </button>
            </>
          )}
        </div>
      </div>
      )}

      {/* GEAR PAUSE MENU & MANUAL SUBSTITUTIONS MODAL (no backdrop-blur over WebGL!) */}
      {stats.isUserPaused && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-neutral-950/92 p-3">
          {pauseView === 'menu' ? (
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-neutral-900 p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="text-base font-black text-white">إيقاف المباراة</h2>
                  <p className="text-[11px] text-neutral-400">
                    {stats.redTeamName} {stats.redScore} - {stats.blueScore} {stats.blueTeamName}
                  </p>
                </div>
                <span className="font-mono-num rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-black text-emerald-300">
                  {formatMatchClock(stats.matchSeconds)}
                </span>
              </div>

              <div className="space-y-2.5">
                {/* 1. Resume (Green) */}
                <button
                  type="button"
                  onClick={() => onTogglePause(false)}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white shadow hover:bg-emerald-500"
                >
                  <span>استئناف اللعب ▶</span>
                </button>

                {/* 2. Formation / Substitutions (Yellow) */}
                <button
                  type="button"
                  onClick={() => setPauseView('subs')}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-neutral-950 shadow hover:bg-amber-300"
                >
                  <span>تغيير التشكيلة / تبديل اللاعبين 🔄</span>
                </button>

                {/* 3. Settings (Gray) */}
                <button
                  type="button"
                  onClick={() => setPauseView('settings')}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-700 px-4 py-2 text-sm font-black text-white shadow hover:bg-neutral-600"
                >
                  <span>الإعدادات ⚙️</span>
                </button>

                {/* 4. Forfeit / End Match 3-0 (Red) — NO "إعادة المباراة"! */}
                <button
                  type="button"
                  onClick={() => {
                    if (onForfeitMatch) onForfeitMatch();
                    else onExitToMenu();
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-black text-white shadow hover:bg-red-500"
                >
                  <span>الانسحاب من المباراة / إنهاء المباراة 🏳️</span>
                </button>
              </div>
            </div>
          ) : pauseView === 'settings' ? (
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-neutral-900 p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-black text-white">الإعدادات ⚙️</h2>
                <button
                  type="button"
                  onClick={() => setPauseView('menu')}
                  className="rounded-lg border border-white/15 bg-neutral-800 px-3 py-1 text-xs font-bold text-neutral-200 hover:bg-neutral-700"
                >
                  رجوع
                </button>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/15 bg-neutral-800 px-4 text-xs font-black text-white hover:bg-neutral-700"
                >
                  <span>صوت المباراة</span>
                  <span className={muted ? 'text-red-400' : 'text-emerald-400'}>
                    {muted ? 'مكتوم 🔇' : 'يعمل 🔊'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={cycleCamera}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/15 bg-neutral-800 px-4 text-xs font-black text-white hover:bg-neutral-700"
                >
                  <span>زاوية الكاميرا</span>
                  <span className="text-sky-300">{stats.activeCameraLabel}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-950 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 bg-neutral-900 px-4 py-2.5">
                <div>
                  <h2 className="text-sm font-black text-white">إدارة التبديلات</h2>
                  <p className="text-[11px] text-neutral-400">
                    التبديلات: {stats.redSubsUsed}/{stats.redMaxSubs} ·{' '}
                    {isFreeHalftime ? 'تبديل مجاني بين الشوطين' : `فرص التوقف: ${stats.redPhasesUsed}/${stats.redMaxPhases}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPauseView('menu')}
                  className="rounded-lg border border-white/15 bg-neutral-800 px-3 py-1 text-xs font-bold text-neutral-200 hover:bg-neutral-700"
                >
                  رجوع
                </button>
              </div>

              {subError && (
                <div className="flex items-center gap-1.5 bg-red-600/25 px-3 py-1.5 text-xs font-bold text-red-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{subError}</span>
                </div>
              )}

              <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-hidden p-2.5">
                <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-neutral-900/80">
                  <div className="border-b border-white/10 bg-red-800/40 px-2.5 py-1.5 text-xs font-extrabold text-white">
                    في الملعب ({pitchPlayers.length})
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto p-1.5">
                    {pitchPlayers.map((p) => {
                      const staged = pendingPairs.some((pair) => pair.outId === p.id);
                      const isSelected = selectedOutId === p.id;
                      const pct = Math.round(p.stamina * 100);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={p.redCarded || staged}
                          onClick={() => handlePickOutgoing(p)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-right ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20'
                              : staged
                              ? 'border-emerald-500/40 bg-emerald-500/10 opacity-60'
                              : 'border-white/10 bg-neutral-950/80 hover:bg-neutral-800'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded bg-red-700 text-[11px] font-black text-white">
                              {p.number}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-white">{p.nameAr}</div>
                              <div className="text-[10px] text-neutral-400">
                                {p.role} {p.injured ? '· مصاب' : ''}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-num text-[10px] font-bold text-neutral-300">{pct}%</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-neutral-900/80">
                  <div className="border-b border-white/10 bg-neutral-800 px-2.5 py-1.5 text-xs font-extrabold text-white">
                    البدلاء ({benchPlayers.filter((p) => !p.subbedOut).length})
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto p-1.5">
                    {benchPlayers.map((p) => {
                      const staged = pendingPairs.some((pair) => pair.inId === p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={p.subbedOut || staged}
                          onClick={() => handlePickIncoming(p)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-right ${
                            staged
                              ? 'border-emerald-400 bg-emerald-500/20'
                              : p.subbedOut
                              ? 'border-white/5 opacity-40'
                              : 'border-white/10 bg-neutral-950/80 hover:bg-neutral-800'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded bg-neutral-700 text-[11px] font-black text-white">
                              {p.number}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-white">{p.nameAr}</div>
                              <div className="text-[10px] text-neutral-400">{p.role}</div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-400">
                            {p.subbedOut ? 'خرج' : '١٠٠٪'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 bg-neutral-900 px-4 py-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {pendingPairs.map((pair) => {
                    const outP = playerMap.get(pair.outId);
                    const inP = playerMap.get(pair.inId);
                    return (
                      <div
                        key={`${pair.outId}_${pair.inId}`}
                        className="flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2 py-1 text-[11px] font-bold text-white"
                      >
                        <span className="text-red-300">#{outP?.number}</span>
                        <ArrowLeftRight className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-300">#{inP?.number}</span>
                        <button
                          type="button"
                          onClick={() => setPendingPairs((prev) => prev.filter((item) => item.outId !== pair.outId))}
                          className="text-neutral-400 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={pendingPairs.length === 0 || stats.redSubsUsed >= stats.redMaxSubs}
                  onClick={handleConfirmSubsClick}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {stats.redSubsUsed >= stats.redMaxSubs
                      ? 'خلصت تبديلاتك'
                      : `نفذ التبديل (${pendingPairs.length})`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ PRE-MATCH 5-6 SECOND TV LINEUP SQUARE (Bottom Slide-Up, NOT full screen!) ═══ */}
      {stats.entranceLineupVisible && (() => {
        const roleRank = (r: string) =>
          r === 'GK' ? 0 : r === 'RB' || r === 'RCB' || r === 'LCB' || r === 'LB' ? 1 : r === 'CDM' || r === 'LCM' || r === 'RCM' || r === 'LM' || r === 'RM' ? 2 : 3;
        const redStarters = stats.redRoster
          .filter((p) => p.activeOnPitch)
          .sort((a, b) => roleRank(a.role) - roleRank(b.role))
          .slice(0, 11);
        const redBench = stats.redRoster.filter((p) => !p.activeOnPitch).slice(0, 5);
        const blueAll = stats.blueRoster ?? [];
        const blueStarters = blueAll
          .filter((p) => p.activeOnPitch)
          .sort((a, b) => roleRank(a.role) - roleRank(b.role))
          .slice(0, 11);
        const blueBench = blueAll.filter((p) => !p.activeOnPitch).slice(0, 5);
        const redCoach = getClubCoachInfo(stats.redClubId ?? 'club_youth');
        const blueCoach = getClubCoachInfo(stats.blueClubId ?? 'club_ahly');

        return (
          <div
            dir="rtl"
            className={`pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 transition-transform duration-500 ${
              stats.entranceLineupClosing ? 'translate-y-[120%]' : 'translate-y-0'
            }`}
          >
            <div className="grid w-full max-w-4xl grid-cols-[1fr_auto_1fr] overflow-hidden rounded-2xl border-y border-white/20 border-r-4 border-r-red-600 border-l-4 border-l-white bg-neutral-950/90 text-white shadow-2xl">
              {/* RIGHT: Your Club */}
              <div className="p-2.5">
                <div className="mb-1.5 flex items-center gap-2 border-b border-white/10 pb-1">
                  <ClubBadge clubId={stats.redClubId ?? 'club_youth'} clubName={stats.redTeamName} size={30} />
                  <span className="truncate font-display text-xs font-black text-white">{stats.redTeamName}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] font-bold text-neutral-100">
                  {redStarters.map((p) => (
                    <div key={p.id} className="truncate">
                      <span className="font-mono-num text-amber-300">{p.number}</span> - {p.nameAr} - <span className="text-neutral-400">{p.role}</span>
                      {p.id === stats.controlledPlayerId && <span className="text-amber-300"> - الكابتن</span>}
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-1 text-[8px] font-bold text-neutral-400">
                  <span className="text-amber-300">الاحتياط: </span>
                  {redBench.map((b) => `${b.number}-${b.nameAr}`).join(' · ')}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[9px] font-black text-emerald-300">
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/40 text-[8px] font-black text-white"
                    style={{ backgroundColor: redCoach.suitHex }}
                  >
                    {redCoach.initials}
                  </span>
                  <span>المدرب: {redCoach.nameAr} - {stats.redTeamName}</span>
                </div>
              </div>

              {/* MIDDLE: VS + Round */}
              <div className="flex flex-col items-center justify-center border-x border-white/10 bg-black/50 px-3 text-center">
                <PremierLeagueBadge size={28} />
                <div className="font-display text-lg font-black text-amber-400">VS</div>
                <div className="text-[9px] font-bold text-neutral-300">الجولة {stats.roundNumber ?? 1}</div>
              </div>

              {/* LEFT: Opponent Club */}
              <div className="p-2.5 text-left" dir="rtl">
                <div className="mb-1.5 flex items-center justify-end gap-2 border-b border-white/10 pb-1">
                  <span className="truncate font-display text-xs font-black text-white">{stats.blueTeamName}</span>
                  <ClubBadge clubId={stats.blueClubId ?? 'club_ahly'} clubName={stats.blueTeamName} size={30} />
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] font-bold text-neutral-100">
                  {blueStarters.map((p) => (
                    <div key={p.id} className="truncate">
                      <span className="font-mono-num text-amber-300">{p.number}</span> - {p.nameAr} - <span className="text-neutral-400">{p.role}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-1 text-[8px] font-bold text-neutral-400">
                  <span className="text-amber-300">الاحتياط: </span>
                  {blueBench.map((b) => `${b.number}-${b.nameAr}`).join(' · ')}
                </div>
                <div className="mt-1 flex items-center justify-end gap-1.5 text-[9px] font-black text-sky-300">
                  <span>المدرب: {blueCoach.nameAr} - {stats.blueTeamName}</span>
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/40 text-[8px] font-black text-white"
                    style={{ backgroundColor: blueCoach.suitHex }}
                  >
                    {blueCoach.initials}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═══ GOAL CELEBRATION BANNER (SIU! + Score + Minute) ═══ */}
      {stats.celebrationBanner && (
        <div dir="rtl" className="pointer-events-none fixed inset-x-0 bottom-8 z-40 flex flex-col items-center gap-1 px-4">
          {stats.celebrationBanner.isSiu && (
            <div className="font-display text-3xl font-black tracking-widest text-amber-300 drop-shadow-[0_4px_16px_rgba(251,191,36,0.9)] animate-bounce">
              SIUUUU! 🔥
            </div>
          )}
          <div className="rounded-2xl border-2 border-amber-400 bg-neutral-950/92 px-5 py-2 text-center shadow-2xl">
            <div className="font-display text-sm font-black text-white sm:text-base">
              ⚽ جون! {stats.celebrationBanner.scorerName} - الدقيقة {stats.celebrationBanner.minute} - {stats.celebrationBanner.scoreText}
            </div>
          </div>
        </div>
      )}

      {/* ═══ REPLAY OVERLAY (0.5s Black Fade + Small Top-Left REPLAY Badge + 2s Cup Transition on Goals ONLY) ═══ */}
      {stats.replayState?.active && (
        <>
          {stats.replayState.fadeBlack && (
            <div className="pointer-events-none fixed inset-0 z-50 bg-black transition-opacity duration-200" />
          )}

          {!stats.replayState.cupTransition && !stats.replayState.fadeBlack && (
            <div className="pointer-events-none fixed left-3 top-20 z-40 flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-black/85 px-2.5 py-1 text-xs font-black text-amber-300 shadow-lg">
              <span>🔁</span>
              <span>إعادة / REPLAY</span>
              <span className="text-[9px] text-neutral-300">زاوية {stats.replayState.angle}</span>
            </div>
          )}

          {/* 2-Second League Cup + Logo + Score Transition (ONLY after goal replay!) */}
          {stats.replayState.cupTransition && (
            <div
              dir="rtl"
              className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-slate-950 via-blue-950 to-slate-950 p-4 text-center text-white"
            >
              <div className="mb-2 flex h-36 w-36 items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-b from-amber-500/30 to-emerald-950/60 shadow-[0_0_50px_rgba(251,191,36,0.65)]">
                <span className="text-7xl drop-shadow-2xl">🏆</span>
              </div>
              <div className="flex items-center gap-2">
                <PremierLeagueBadge size={36} />
                <div className="font-display text-2xl font-black text-amber-300 sm:text-3xl">
                  {stats.matchLeagueTitle ?? 'الدوري المصري الممتاز'}
                </div>
              </div>
              <div className="mt-2 rounded-2xl border border-white/20 bg-black/60 px-6 py-2 font-display text-base font-black text-white sm:text-lg">
                {stats.replayState.scoreText} - الدقيقة {stats.replayState.minute} - {stats.replayState.scorerName} سجل
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
