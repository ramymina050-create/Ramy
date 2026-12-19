import React, { useEffect, useState } from 'react';
import { Award, Coins, Sparkles, TrendingUp, Trophy, Zap } from 'lucide-react';
import { formatMarketValueEur } from '../game/careerStore';
import { MotmSummary } from '../game/careerTypes';
import { ClubBadge } from '../game/clubBadges';
import { uiAudio } from '../game/uiAudio';

interface ManOfTheMatchSceneProps {
  motm: MotmSummary;
  onContinue: () => void;
}

export const ManOfTheMatchScene: React.FC<ManOfTheMatchSceneProps> = ({ motm, onContinue }) => {
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    uiAudio.playSuccess();
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-blue-950 via-slate-950 to-black p-4 text-white"
    >
      {/* Floating Gold + White Confetti */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className={`absolute top-0 h-2.5 w-2 rounded-sm animate-bounce ${
              i % 2 === 0 ? 'bg-amber-400' : 'bg-white'
            }`}
            style={{
              left: `${(i * 4.3 + 2) % 98}%`,
              top: `${(i * 7.1 + 5) % 80}%`,
              opacity: 0.75,
              animationDelay: `${(i % 6) * 0.18}s`,
              animationDuration: `${1.4 + (i % 4) * 0.35}s`,
            }}
          />
        ))}
      </div>

      {/* BIG BLUE + WHITE GLOWING ADVERTISING BOARD */}
      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border-4 border-sky-300 bg-gradient-to-r from-blue-900 via-sky-800 to-blue-900 p-5 text-center shadow-[0_0_55px_rgba(56,189,248,0.65)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/25 pb-2">
          <span className="rounded bg-white px-2.5 py-0.5 text-[11px] font-black tracking-wider text-blue-900">
            MAN OF THE MATCH
          </span>
          <span className="font-display text-sm font-black text-amber-300">
            ★ راجل المباراة ★
          </span>
          <span className="rounded border border-amber-300/70 bg-blue-950/80 px-2.5 py-0.5 text-[11px] font-black text-amber-300">
            {motm.sponsorName || 'PEPSI'}
          </span>
        </div>

        {/* Player Raising Golden Trophy */}
        <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-6">
          <div className="relative flex flex-col items-center">
            <div className="mb-1 flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-300 bg-gradient-to-b from-amber-300 to-amber-600 shadow-[0_0_30px_rgba(251,191,36,0.9)] animate-bounce">
              <Trophy className="h-9 w-9 text-neutral-950" />
            </div>
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-b from-neutral-900 to-blue-950 shadow-2xl">
              <ClubBadge clubId={motm.clubId} clubName={motm.clubNameAr} size={64} />
            </div>
            <span className="font-mono-num -mt-3 rounded-lg border border-amber-300 bg-neutral-950 px-2.5 py-0.5 text-sm font-black text-amber-300">
              #{motm.playerNumber}
            </span>
          </div>

          <div className="text-center sm:text-right">
            <div className="font-display text-2xl font-black text-white sm:text-3xl">
              🏆 راجل المباراة - {motm.nameAr}
            </div>
            <div className="mt-1 text-sm font-extrabold text-sky-200">
              {motm.clubNameAr} · {motm.goals} أهداف + {motm.assists} أسيست · تقييم{' '}
              <span className="font-mono-num text-amber-300">{motm.rating.toFixed(1)}</span>
            </div>
            <div className="mt-1 text-xs font-bold text-white/80">
              نقاط الأداء: <span className="font-mono-num text-emerald-300">{motm.points} نقطة</span>
            </div>

            {motm.isUser ? (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1 text-xs font-black text-white shadow">
                  <TrendingUp className="h-3.5 w-3.5" />
                  +{formatMarketValueEur(Math.max(0, motm.valueDeltaEur))}
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1 text-xs font-black text-neutral-950 shadow">
                  <Zap className="h-3.5 w-3.5" />+{motm.powerPointsEarned} نقاط قوة
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1 text-xs font-black text-amber-300">
                  <Coins className="h-3.5 w-3.5" />+{motm.coinsEarned} 🪙
                </span>
                {motm.starGain > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-purple-600/80 px-3 py-1 text-xs font-black text-white">
                    <Sparkles className="h-3.5 w-3.5" />+{motm.starGain} تقدم نجمة
                  </span>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-white/20 bg-black/40 px-3 py-1.5 text-xs font-bold text-amber-200">
                <Award className="ml-1 inline h-4 w-4 text-amber-300" />
                لاعبك يصفق للخصم بروح رياضية عالية 👏
              </div>
            )}

            {motm.upgradedHint && (
              <div className="mt-2 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-black text-amber-300">
                🎁 مكافأة كل ٥ مباريات: {motm.upgradedHint} للماتش القادم!
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            uiAudio.playClick();
            onContinue();
          }}
          className="mt-5 min-h-[46px] rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 px-8 py-2 text-sm font-black text-neutral-950 shadow-xl hover:scale-105 active:scale-95"
        >
          {secondsLeft > 0 ? `استمرار (${secondsLeft}s)` : 'استمرار لمكافأة الماتش ▶'}
        </button>
      </div>
    </div>
  );
};
