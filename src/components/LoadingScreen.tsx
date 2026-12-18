import React, { useEffect, useState } from 'react';
import heroImg from '../assets/images/loading_stadium_hero_1797587881124.jpg';
import { LanguageMode } from '../game/careerTypes';

interface LoadingScreenProps {
  language: LanguageMode;
  onFinish: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ language, onFinish }) => {
  const [progress, setProgress] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const durationMs = 3000;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        onFinish();
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onFinish]);

  const isAr = language === 'ar';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-neutral-950 select-none"
    >
      {/* Full-Screen Stadium Hero Image with atmospheric vignette fallback */}
      {!imgFailed ? (
        <img
          src={heroImg}
          alt="الدوري المصري العالمي"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-neutral-950 to-red-950" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/35 to-black/92" />

      {/* Top Center Title: White + Gold */}
      <div className="relative z-10 flex flex-col items-center pt-5 text-center sm:pt-8">
        <div className="mb-1 text-[11px] font-bold tracking-[0.22em] text-amber-300/90 uppercase">
          {isAr ? 'النسخة الاحترافية للمسيرة والدوري' : 'PRO CAREER & PREMIER LEAGUE'}
        </div>
        <h1 className="font-display text-3xl font-black tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] sm:text-5xl">
          <span className="text-white">{isAr ? 'الدوري المصري ' : 'EGYPTIAN '}</span>
          <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
            {isAr ? 'العالمي' : 'GLOBAL LEAGUE'}
          </span>
        </h1>
      </div>

      {/* Bottom Area: Loading text, Red-to-Green Bar, Tip Box */}
      <div className="relative z-10 flex flex-col gap-3 px-5 pb-5 sm:px-8 sm:pb-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* Bottom Left in visual layout (dir-aware) */}
          <div className="flex flex-col">
            <span className="font-display text-xl font-black text-white drop-shadow sm:text-2xl">
              {isAr ? 'جارى التحميل...' : 'Loading...'}
            </span>
            <span className="text-xs font-bold text-emerald-300">
              {isAr ? 'دخول الاستاد...' : 'Entering Stadium...'}
            </span>
          </div>

          {/* Tip Box */}
          <div className="max-w-sm rounded-xl border border-amber-400/35 bg-neutral-950/85 px-3.5 py-2 text-xs text-neutral-100 shadow-lg backdrop-blur-sm">
            <span className="font-bold text-amber-400">{isAr ? 'نصيحة: ' : 'Tip: '}</span>
            <span>
              {isAr
                ? 'اضغط تسديد وانت بتشوط عشان تشوط بقوة'
                : 'Hold Shoot while striking to unleash a power shot'}
            </span>
          </div>
        </div>

        {/* Red-to-Green Progress Bar 0% -> 100% */}
        <div className="flex items-center gap-3">
          <div dir="ltr" className="h-3 flex-1 overflow-hidden rounded-full border border-white/15 bg-neutral-900/90 p-0.5 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-600 via-amber-400 to-emerald-500 transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="font-mono-num w-11 text-right text-xs font-extrabold text-amber-300">
            {Math.round(progress)}%
          </span>
        </div>
      </div>
    </div>
  );
};
