import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Flame, Play, RotateCcw, Target, Timer, Zap } from 'lucide-react';
import { LanguageMode } from '../game/careerTypes';

export type TrainingDrillId = 'speed' | 'shot' | 'dribble';

interface TrainingMiniGameProps {
  drill: TrainingDrillId;
  language: LanguageMode;
  goldenBallActive?: boolean;
  doubleActive?: boolean;
  onComplete: (drill: TrainingDrillId, success: boolean, goalsScored?: number) => void;
  onCancel?: () => void;
}

const DRILL_INFO: Record<
  TrainingDrillId,
  {
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    rewardAr: string;
    rewardEn: string;
    targetScore: number;
  }
> = {
  speed: {
    titleAr: 'تدريب السرعة بين الأقماع',
    titleEn: 'Speed Slalom Cones',
    descAr: 'اجرِ باللاعب عبر الأقماع البرتقالية المضيئة بأقصى سرعة (اجتز ٧ أقماع قبل انتهاء ٣٠ ثانية)',
    descEn: 'Sprint through the glowing orange cones (clear 7 cones in 30s)',
    rewardAr: '+2 PAC',
    rewardEn: '+2 PAC',
    targetScore: 7,
  },
  shot: {
    titleAr: 'تدريب التسديد على المرمى',
    titleEn: 'Target Shooting Drill',
    descAr: 'اضغط تسديد في اللحظة المناسبة لتسجيل ٦ أهداف من ١٠ محاولات في المرمى مع حارس متحرك',
    descEn: 'Time your shots to score 6 goals out of 10 against the moving keeper',
    rewardAr: '+2 SHO',
    rewardEn: '+2 SHO',
    targetScore: 6,
  },
  dribble: {
    titleAr: 'تدريب المراوغة بين المدافعين',
    titleEn: 'Dribble Past Defenders',
    descAr: 'راوغ بالكرة وتخطَّ ٤ مدافعين متحركين لتصل لمنطقة النهاية ٣ مرات خلال ٣٠ ثانية',
    descEn: 'Dribble past 4 moving defenders to reach the end zone 3 times in 30s',
    rewardAr: '+2 DRI',
    rewardEn: '+2 DRI',
    targetScore: 3,
  },
};

export const TrainingMiniGame: React.FC<TrainingMiniGameProps> = ({
  drill,
  language,
  goldenBallActive = false,
  doubleActive = false,
  onComplete,
  onCancel,
}) => {
  const isAr = language === 'ar';
  const info = DRILL_INFO[drill];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef({ vx: 0, vy: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const shootRequestRef = useRef(false);
  const activePointerId = useRef<number | null>(null);

  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState<{ done: boolean; success: boolean; score: number }>({
    done: false,
    success: false,
    score: 0,
  });
  const [hud, setHud] = useState({ score: 0, attemptsLeft: 10, timeLeft: 30 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!started || finished.done) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 520;
    const H = 290;
    let raf = 0;
    let lastT = performance.now();
    let timeLeft = 30;
    let score = 0;
    let attemptsLeft = 10;

    // Player state
    let px = drill === 'shot' ? W / 2 : 48;
    let py = drill === 'shot' ? H - 46 : H / 2;

    // Drill-specific entities
    const cones = [
      { x: 120, y: 90, hit: false },
      { x: 190, y: 205, hit: false },
      { x: 265, y: 80, hit: false },
      { x: 340, y: 210, hit: false },
      { x: 420, y: 95, hit: false },
      { x: 465, y: 195, hit: false },
      { x: 305, y: 145, hit: false },
      { x: 155, y: 145, hit: false },
    ];
    let activeConeIdx = 0;

    // Shot drill state
    let gkX = W / 2;
    let gkDir = 1;
    let ballActive = false;
    let bx = px;
    let by = py - 14;
    let bvx = 0;
    let bvy = 0;
    let shotFlash = '';
    let shotFlashTimer = 0;

    // Dribble defenders
    const defenders = [
      { x: 150, y: 90, vy: 110 },
      { x: 235, y: 200, vy: -125 },
      { x: 325, y: 115, vy: 135 },
      { x: 410, y: 185, vy: -140 },
    ];

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (e.code === 'Space' || e.code === 'Enter') {
        shootRequestRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastHudSync = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;

      timeLeft = Math.max(0, timeLeft - dt);

      // Combine keyboard & virtual joystick
      const keys = keysRef.current;
      let kx = 0;
      let ky = 0;
      if (keys.has('ArrowRight') || keys.has('KeyD')) kx += 1;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) kx -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) ky += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) ky -= 1;
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        kx /= len;
        ky /= len;
      }
      const moveX = kx !== 0 || ky !== 0 ? kx : inputRef.current.vx;
      const moveY = kx !== 0 || ky !== 0 ? ky : inputRef.current.vy;

      const moveSpeed = drill === 'speed' ? 245 : drill === 'shot' ? 190 : 195;
      px = Math.max(22, Math.min(W - 22, px + moveX * moveSpeed * dt));
      py = Math.max(26, Math.min(H - 22, py + moveY * moveSpeed * dt));

      if (shotFlashTimer > 0) shotFlashTimer -= dt;

      // Drill 1: Speed Cones
      if (drill === 'speed') {
        const target = cones[activeConeIdx % cones.length];
        if (Math.hypot(px - target.x, py - target.y) < 26) {
          score += 1;
          activeConeIdx = (activeConeIdx + 1) % cones.length;
        }
      }

      // Drill 2: Shooting
      if (drill === 'shot') {
        py = Math.max(H - 95, Math.min(H - 26, py));
        gkX += gkDir * 165 * dt;
        if (gkX > W / 2 + 88) {
          gkX = W / 2 + 88;
          gkDir = -1;
        } else if (gkX < W / 2 - 88) {
          gkX = W / 2 - 88;
          gkDir = 1;
        }

        if (shootRequestRef.current && !ballActive && attemptsLeft > 0) {
          shootRequestRef.current = false;
          ballActive = true;
          bx = px;
          by = py - 12;
          bvx = moveX * 145;
          bvy = -440;
          attemptsLeft -= 1;
        } else {
          shootRequestRef.current = false;
        }

        if (ballActive) {
          bx += bvx * dt;
          by += bvy * dt;
          // GK block check
          if (Math.abs(by - 58) < 16 && Math.abs(bx - gkX) < 26) {
            ballActive = false;
            shotFlash = isAr ? 'صدها الحارس!' : 'Saved!';
            shotFlashTimer = 0.85;
          } else if (by <= 42) {
            ballActive = false;
            if (bx >= W / 2 - 102 && bx <= W / 2 + 102) {
              score += 1;
              shotFlash = isAr ? 'هدف رائع!' : 'GOAL!';
            } else {
              shotFlash = isAr ? 'خارج المرمى!' : 'Wide!';
            }
            shotFlashTimer = 0.85;
          }
        }
      }

      // Drill 3: Dribble
      if (drill === 'dribble') {
        for (const d of defenders) {
          d.y += d.vy * dt;
          if (d.y < 36) {
            d.y = 36;
            d.vy = Math.abs(d.vy);
          } else if (d.y > H - 36) {
            d.y = H - 36;
            d.vy = -Math.abs(d.vy);
          }
          if (Math.hypot(px - d.x, py - d.y) < 22) {
            // Tackled! Reset run to start
            px = 42;
            py = H / 2;
            shotFlash = isAr ? 'تعرقلت! حاول مجدداً' : 'Tackled!';
            shotFlashTimer = 0.8;
          }
        }
        if (px >= W - 44) {
          score += 1;
          px = 42;
          py = H / 2;
          shotFlash = isAr ? 'اختراق ناجح!' : 'Breakthrough!';
          shotFlashTimer = 0.85;
        }
      }

      // Draw Pitch
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
        ctx.fillRect((W / 10) * i, 0, W / 10 + 1, H);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, W - 20, H - 20);

      if (drill === 'speed') {
        cones.forEach((c, idx) => {
          const isTarget = idx === activeConeIdx % cones.length;
          ctx.beginPath();
          ctx.arc(c.x, c.y, isTarget ? 14 : 9, 0, Math.PI * 2);
          ctx.fillStyle = isTarget ? '#f97316' : 'rgba(251,146,60,0.45)';
          ctx.fill();
          if (isTarget) {
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#fef08a';
            ctx.stroke();
          }
        });
      }

      if (drill === 'shot') {
        // Goal box & Net
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(W / 2 - 105, 14, 210, 32);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect(W / 2 - 105, 14, 210, 32);

        // Goalkeeper
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.roundRect(gkX - 20, 48, 40, 16, 6);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Ball
        const drawBx = ballActive ? bx : px;
        const drawBy = ballActive ? by : py - 15;
        ctx.beginPath();
        ctx.arc(drawBx, drawBy, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (drill === 'dribble') {
        // End zone
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.fillRect(W - 54, 12, 42, H - 24);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isAr ? 'النهاية' : 'GOAL', W - 33, H / 2 + 4);

        // Defenders
        for (const d of defenders) {
          ctx.beginPath();
          ctx.arc(d.x, d.y, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#2563eb';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Draw User Player (+ ball for dribble/speed)
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (drill !== 'shot') {
        ctx.beginPath();
        ctx.arc(px + 12, py + 7, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      if (shotFlashTimer > 0 && shotFlash) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(W / 2 - 90, H / 2 - 20, 180, 34);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 15px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(shotFlash, W / 2, H / 2 + 3);
      }

      if (now - lastHudSync > 90) {
        lastHudSync = now;
        setHud({ score, attemptsLeft, timeLeft: Math.ceil(timeLeft) });
      }

      const wonEarly = score >= info.targetScore;
      const outOfShots = drill === 'shot' && attemptsLeft <= 0 && !ballActive;
      if (wonEarly || outOfShots || timeLeft <= 0) {
        const success = score >= info.targetScore;
        setHud({ score, attemptsLeft, timeLeft: Math.ceil(timeLeft) });
        setFinished({ done: true, success, score });
        return;
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [started, finished.done, drill, info.targetScore, isAr]);

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(rect.width, rect.height) * 0.42;
    const isPortraitRotated = window.matchMedia('(orientation: portrait)').matches;
    let dx = isPortraitRotated ? clientY - cy : clientX - cx;
    let dy = isPortraitRotated ? -(clientX - cx) : clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    inputRef.current = { vx: dx / maxR, vy: dy / maxR };
  };

  const resetJoy = () => {
    activePointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    inputRef.current = { vx: 0, vy: 0 };
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-3">
      {/* Header Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-neutral-900 px-3 py-2">
        <div>
          <div className="font-display text-sm font-black text-white">
            {isAr ? info.titleAr : info.titleEn}
          </div>
          <div className="text-[11px] text-neutral-300">{isAr ? info.descAr : info.descEn}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-num flex items-center gap-1 rounded-lg bg-emerald-600/25 px-2.5 py-1 text-xs font-black text-emerald-300">
            <Target className="h-3.5 w-3.5" />
            {hud.score} / {info.targetScore}
          </span>
          {drill === 'shot' && (
            <span className="font-mono-num rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-black text-amber-300">
              {isAr ? `كرات: ${hud.attemptsLeft}` : `Shots: ${hud.attemptsLeft}`}
            </span>
          )}
          <span className="font-mono-num flex items-center gap-1 rounded-lg bg-red-600/25 px-2.5 py-1 text-xs font-black text-red-200">
            <Timer className="h-3.5 w-3.5" />
            {hud.timeLeft}s
          </span>
        </div>
      </div>

      {/* Pitch Canvas + Touch Controls */}
      <div className="relative overflow-hidden rounded-xl border border-emerald-500/35 bg-neutral-950">
        <canvas width={520} height={290} ref={canvasRef} className="mx-auto block h-auto w-full max-w-[540px]" />

        {!started && !finished.done && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/90 p-4 text-center">
            <Flame className="mb-2 h-8 w-8 text-amber-400" />
            <div className="font-display text-base font-black text-white">
              {isAr ? `المكافأة: ${doubleActive ? '+4 2x' : info.rewardAr}` : `Reward: ${doubleActive ? '+4 (2x)' : info.rewardEn}`}
            </div>
            {(doubleActive || (goldenBallActive && drill === 'shot')) && (
              <div className="mt-1 flex flex-wrap justify-center gap-1.5 text-[11px] font-black">
                {doubleActive && (
                  <span className="rounded bg-emerald-600/30 px-2 py-0.5 text-emerald-300">
                    {isAr ? 'حذاء التمرين المزدوج مفعّل (+4)' : '2x Training Boot Active'}
                  </span>
                )}
                {goldenBallActive && drill === 'shot' && (
                  <span className="rounded bg-amber-500/25 px-2 py-0.5 text-amber-300">
                    {isAr ? 'الكرة الذهبية: +50 عملة لكل هدف' : 'Golden Ball: +50 coins/goal'}
                  </span>
                )}
              </div>
            )}
            <p className="mt-1 max-w-md text-xs text-neutral-300">
              {isAr ? info.descAr : info.descEn}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-black text-white hover:bg-emerald-500"
              >
                <Play className="h-4 w-4" />
                <span>{isAr ? 'ابدأ التمرين الآن' : 'Start Drill'}</span>
              </button>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="min-h-[40px] rounded-xl bg-neutral-800 px-4 text-xs font-bold text-neutral-300 hover:bg-neutral-700"
                >
                  {isAr ? 'تغيير التمرين' : 'Back'}
                </button>
              )}
            </div>
          </div>
        )}

        {finished.done && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/92 p-4 text-center">
            {finished.success ? (
              <CheckCircle2 className="mb-2 h-10 w-10 text-emerald-400" />
            ) : (
              <Award className="mb-2 h-10 w-10 text-amber-400" />
            )}
            <div className="font-display text-lg font-black text-white">
              {finished.success
                ? isAr
                  ? `نجحت! تم إضافة ${info.rewardAr}`
                  : `Drill Passed! ${info.rewardEn}`
                : isAr
                ? 'انتهى الوقت — حاول مجدداً!'
                : 'Time Up — Try Again!'}
            </div>
            <div className="font-mono-num mt-1 text-xs font-bold text-amber-300">
              {isAr ? `النتيجة: ${finished.score} / ${info.targetScore}` : `Score: ${finished.score} / ${info.targetScore}`}
            </div>
            <div className="mt-3 flex gap-2">
              {finished.success ? (
                <button
                  type="button"
                  onClick={() => onComplete(drill, true, drill === 'shot' ? finished.score : 0)}
                  className="flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-600 px-6 text-xs font-black text-white hover:bg-emerald-500"
                >
                  <span>{isAr ? 'استلام التطوير وحفظ النتيجة' : 'Claim Upgrade'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setFinished({ done: false, success: false, score: 0 });
                      setHud({ score: 0, attemptsLeft: 10, timeLeft: 30 });
                      setStarted(true);
                    }}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-600 px-5 text-xs font-black text-white hover:bg-red-500"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{isAr ? 'إعادة التمرين' : 'Retry'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onComplete(drill, false, drill === 'shot' ? finished.score : 0)}
                    className="min-h-[40px] rounded-xl bg-neutral-800 px-4 text-xs font-bold text-neutral-300 hover:bg-neutral-700"
                  >
                    {isAr ? 'إنهاء' : 'Finish'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Touch Joystick + Action Button for Mobile/Tablet */}
      {started && !finished.done && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-neutral-900/90 px-4 py-2">
          <div
            ref={joyRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              activePointerId.current = e.pointerId;
              handleJoyMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activePointerId.current === e.pointerId) handleJoyMove(e.clientX, e.clientY);
            }}
            onPointerUp={resetJoy}
            onPointerCancel={resetJoy}
            className="touch-control relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/25 bg-black/60"
          >
            <div
              className="pointer-events-none h-8 w-8 rounded-full border border-white/60 bg-red-600 shadow"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          <div className="text-center text-[11px] text-neutral-400">
            {isAr ? 'حرك اللاعب بالجويستيك أو أسهم الكيبورد' : 'Move with Joystick or WASD/Arrows'}
          </div>

          {drill === 'shot' ? (
            <button
              type="button"
              onPointerDown={() => {
                shootRequestRef.current = true;
              }}
              className="touch-control flex h-16 w-24 items-center justify-center gap-1.5 rounded-2xl border-2 border-red-400 bg-red-600 text-sm font-black text-white shadow-lg active:scale-95"
            >
              <Zap className="h-4 w-4" />
              <span>{isAr ? 'تسديد' : 'SHOOT'}</span>
            </button>
          ) : (
            <div className="w-20 text-center text-[10px] font-bold text-emerald-400">
              {isAr ? 'سرعة قصوى' : 'MAX SPEED'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
