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
import { ClubBadge } from '../game/clubBadges';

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
  onCameraMode: (mode: CameraMode) => void;
  onTogglePause: (paused: boolean) => void;
  onConfirmSubs: (pairs: Array<{ outId: string; inId: string }>) => { ok: boolean; error?: string };
  onAskSub?: () => { approved: boolean; feedback: string };
  onFinishMatchNow?: () => void;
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
  onSlideTackle,
  onCameraMode,
  onTogglePause,
  onConfirmSubs,
  onAskSub,
  onFinishMatchNow,
  onRestartMatch,
  onResumeStart,
  onExitToMenu,
}) => {
  const [pressHeld, setPressHeld] = useState(false);
  const [sprintHeld, setSprintHeld] = useState(false);
  const [joySprintActive, setJoySprintActive] = useState(false);

  const [pauseView, setPauseView] = useState<'menu' | 'subs'>('menu');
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

  const showFloatingStamina =
    stats.controlledScreenPos &&
    !stats.isUserPaused &&
    stats.phase !== 'entrance' &&
    stats.phase !== 'paused_goal' &&
    stats.phase !== 'paused_fulltime' &&
    stats.cameraMode !== 'pitch';

  const WeatherIcon =
    stats.weather === 'rain' ? CloudRain : stats.weather === 'fog' ? CloudFog : Sun;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between select-none">
      {/* AI Pitch Players: Arabic Name + Live Stamina Power Bar beneath feet (User bar untouched) */}
      {stats.cameraMode !== 'pitch' &&
        !stats.isUserPaused &&
        stats.phase !== 'entrance' &&
        stats.phase !== 'paused_fulltime' &&
        stats.playerHudLabels.map((lbl) => (
          <div
            key={lbl.id}
            className="pointer-events-none absolute z-[8] -translate-x-1/2 translate-y-1 flex flex-col items-center gap-[2px]"
            style={{
              left: `${lbl.sx}%`,
              top: `${lbl.sy}%`,
            }}
          >
            <span
              className={`whitespace-nowrap rounded px-1 py-[1px] text-[9px] font-extrabold leading-none shadow-sm ${
                lbl.team === 'red'
                  ? 'bg-neutral-950/75 text-white'
                  : 'bg-slate-950/75 text-sky-200'
              }`}
            >
              {lbl.nameAr}
            </span>
            <div className="h-[3px] w-7 overflow-hidden rounded-full bg-black/80 ring-1 ring-black/60">
              <div
                className={`h-full transition-[width] duration-150 ${getStaminaColor(lbl.stamina)}`}
                style={{ width: `${Math.round(lbl.stamina * 100)}%` }}
              />
            </div>
          </div>
        ))}

      {/* Overhead Floating Stamina Bar projected cleanly above user controlled player head */}
      {showFloatingStamina && stats.controlledScreenPos && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
          style={{
            left: `${stats.controlledScreenPos.x}%`,
            top: `${stats.controlledScreenPos.y}%`,
          }}
        >
          <div className="flex flex-col items-center gap-0.5">
            <div className="h-1.5 w-10 overflow-hidden rounded-full border border-black/80 bg-neutral-950/85 shadow">
              <div
                className={`h-full transition-[width] duration-75 ${getStaminaColor(stats.controlledPlayerStamina)}`}
                style={{ width: `${Math.round(stats.controlledPlayerStamina * 100)}%` }}
              />
            </div>
            {stats.controlledPlayerInjured && (
              <span className="rounded bg-red-600 px-1 text-[8px] font-black text-white">مصاب</span>
            )}
          </div>
        </div>
      )}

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
        {/* TOP-LEFT: Broadcast Scorebug + Added Time + Weather + Scout indicator */}
        <div className="pointer-events-auto flex flex-col items-start gap-1">
          <div className="flex items-center overflow-hidden rounded-xl border border-white/15 bg-neutral-950/90 shadow-lg">
            {/* Home Red Team */}
            <div className="flex items-center gap-1.5 border-l border-white/10 px-2 py-1">
              <ClubBadge clubId={stats.redTeamName} clubName={stats.redTeamName} size={22} />
              <span className="max-w-[78px] truncate text-[11px] font-extrabold text-white">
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
              <span className="max-w-[78px] truncate text-[11px] font-extrabold text-white">
                {stats.blueTeamName}
              </span>
              <ClubBadge clubId={stats.blueTeamName} clubName={stats.blueTeamName} size={22} />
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
        <div className="pointer-events-auto flex items-center gap-1.5">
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
            onClick={() => onTogglePause(!stats.isUserPaused)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-neutral-950/92 text-white shadow hover:bg-neutral-800"
            aria-label="الإعدادات والإيقاف"
          >
            <Settings className="h-4 w-4 text-amber-300" />
          </button>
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
        <div className="pointer-events-auto mx-auto my-auto flex flex-col items-center gap-3 rounded-2xl border border-white/15 bg-neutral-950/95 p-5 text-center shadow-2xl">
          <div className="text-lg font-black text-amber-300">نهاية المباراة</div>
          <div className="font-mono-num text-2xl font-black text-white">
            {stats.redTeamName} {stats.redScore} - {stats.blueScore} {stats.blueTeamName}
          </div>
          <div className="flex gap-2">
            {onFinishMatchNow && (
              <button
                type="button"
                onClick={onFinishMatchNow}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                متابعة للتقرير والمكافآت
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
      )}

      {/* SLIDE-IN LIVE NOTIFICATIONS (Sub / Tactic / Injury) */}
      <div className="pointer-events-none flex flex-col items-center gap-1.5 px-3">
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

      {/* BOTTOM CONTROLS ROW: Left Joystick ONLY + Center Charge Gauge + Right 3 Action Buttons ONLY (Anchored in LTR) */}
      <div dir="ltr" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between p-3.5 sm:p-5 select-none">
        {/* LEFT SIDE: Fixed 140px Virtual Joystick with White Knob and Black Football Icon */}
        <div className="pointer-events-auto relative">
          <div
            ref={joyBaseRef}
            className="relative h-[140px] w-[140px] touch-none rounded-full border border-white/40 bg-neutral-900/60 shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-xs"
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
            {/* Subtle inner guideline */}
            <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-white/20" />

            {/* Solid White Knob with crisp Black Football icon inside */}
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 flex h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-neutral-200 bg-white shadow-2xl"
              style={{
                transform: `translate(calc(-50% + ${joyKnob.x}px), calc(-50% + ${joyKnob.y}px))`,
                transition: isDraggingJoy ? 'none' : 'transform 0.1s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }}
            >
              {/* Black Football Icon with Pentagon and Seams */}
              <svg viewBox="0 0 24 24" className="h-7 w-7 text-neutral-900" fill="currentColor">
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

        {/* CENTER: Power Charge Gauge when charging Pass/Through/Shoot */}
        <div className="mb-2 flex flex-col items-center gap-1">
          {(stats.isChargingPass || stats.isChargingShoot || stats.isChargingThrough) && (
            <div className="w-32 rounded-lg border border-white/20 bg-neutral-950/90 px-2 py-1 shadow-lg">
              <div className="mb-0.5 flex justify-between text-[9px] font-bold text-neutral-300">
                <span>{stats.isChargingShoot ? 'قوة التسديد' : stats.isChargingThrough ? 'تمريرة بينية' : 'قوة التمرير'}</span>
                <span className="font-mono-num text-amber-300">
                  {Math.round((stats.isChargingShoot ? stats.shootCharge : stats.isChargingThrough ? stats.throughCharge : stats.passCharge) * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                <div
                  className="h-full bg-gradient-to-l from-red-500 via-amber-400 to-emerald-400"
                  style={{
                    width: `${Math.round(
                      (stats.isChargingShoot
                        ? stats.shootCharge
                        : stats.isChargingThrough
                        ? stats.throughCharge
                        : stats.passCharge) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDE: Action Buttons ONLY (EXACTLY 3 Buttons as in Image 3) */}
        <div className="pointer-events-auto relative flex h-[140px] w-[140px] items-end justify-end">
          {/* Button 2 - ضغط / PRESS: GREEN circle, medium size, positioned top-left of cluster */}
          <button
            type="button"
            onPointerDown={() => {
              uiAudio.playInMatchButton();
              handlePressToggle(true);
            }}
            onPointerUp={() => handlePressToggle(false)}
            onPointerCancel={() => handlePressToggle(false)}
            className={`absolute left-0 top-1 flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-white/90 text-xs font-black text-white shadow-[0_0_16px_rgba(16,185,129,0.7)] active:scale-95 transition-transform ${
              pressHeld ? 'bg-emerald-500 ring-2 ring-white' : 'bg-gradient-to-br from-emerald-500 to-emerald-700'
            }`}
          >
            ضغط
          </button>

          {/* Button 1 - تمرير / PASS: BLUE circle, medium size, positioned top-right above Slide button */}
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
            className="absolute right-1 top-0 flex h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-white/90 bg-gradient-to-br from-blue-500 to-blue-700 text-xs font-black text-white shadow-[0_0_16px_rgba(37,99,235,0.7)] active:scale-95 transition-transform"
          >
            تمرير
          </button>

          {/* Button 3 - انزلاق / SLIDE (or SHOOT when in possession): RED circle, BIGGEST button in bottom-right corner */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              uiAudio.playInMatchButton();
              if (stats.userHasPossession) {
                shootActiveRef.current = true;
                onShootStart();
              } else {
                onSlideTackle();
              }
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
            className="absolute bottom-0 right-0 flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-red-500 to-red-700 text-sm font-black text-white shadow-[0_0_24px_rgba(239,68,68,0.85)] active:scale-95 transition-transform"
          >
            انزلاق
          </button>
        </div>
      </div>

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

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onTogglePause(false)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-black text-white hover:bg-emerald-500"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>استئناف اللعب</span>
                </button>

                {/* Ask Coach For Sub (max 1 per match!) */}
                {onAskSub && (
                  <button
                    type="button"
                    disabled={stats.askSubUsed}
                    onClick={() => {
                      const res = onAskSub();
                      setAskReplyToast(res.feedback);
                      onTogglePause(false);
                    }}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>{stats.askSubUsed ? 'تم طلب التبديل مسبقاً' : 'اطلب التبديل من المدرب ✋'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPauseView('subs')}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-neutral-800 px-4 py-2 text-xs font-bold text-white hover:bg-neutral-700"
                >
                  <Users className="h-4 w-4 text-sky-400" />
                  <span>التبديلات ({stats.redSubsUsed}/{stats.redMaxSubs})</span>
                </button>

                <button
                  type="button"
                  onClick={onRestartMatch}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-neutral-800 px-4 py-2 text-xs font-bold text-white hover:bg-neutral-700"
                >
                  <RotateCcw className="h-4 w-4 text-amber-300" />
                  <span>إعادة المباراة</span>
                </button>

                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-950/60 px-4 py-2 text-xs font-bold text-red-200 hover:bg-red-900/70"
                >
                  <Home className="h-4 w-4" />
                  <span>العودة للقائمة الرئيسية</span>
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
                  disabled={pendingPairs.length === 0}
                  onClick={handleConfirmSubsClick}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  <span>تأكيد ({pendingPairs.length})</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
