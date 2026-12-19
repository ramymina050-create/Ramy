import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Crown, Eye, Flame, Mic, Newspaper, Star, Timer, Trophy } from 'lucide-react';
import {
  applyPowerPointUpgrade,
  formatMarketValueEur,
  getUserFullAttributes,
} from '../game/careerStore';
import { CareerState } from '../game/careerTypes';
import { menuMusic } from '../game/menuMusic';
import { uiAudio } from '../game/uiAudio';
import { ManOfTheMatchScene } from './ManOfTheMatchScene';

interface PostMatchFlowProps {
  career: CareerState;
  onUpdateCareer: (updater: (prev: CareerState) => CareerState) => void;
}

export const PostMatchFlow: React.FC<PostMatchFlowProps> = ({ career, onUpdateCareer }) => {
  const pending = career.pendingPostMatch;
  const ballon = career.pendingBallonDor;
  const isAr = career.language === 'ar';

  const [scoutResolved, setScoutResolved] = useState(false);
  const [pressIndex, setPressIndex] = useState<0 | 1 | 2>(0); // 0=Q1, 1=Q2, 2=done
  const [secondsLeft, setSecondsLeft] = useState(15);

  const activeScout = pending?.scoutOffer && !scoutResolved ? pending.scoutOffer : null;
  const inPress = Boolean(pending && !activeScout && !pending.pressQuestionsCompleted && pressIndex < 2);

  useEffect(() => {
    setScoutResolved(false);
    setPressIndex(0);
    setSecondsLeft(15);
  }, [pending?.morningNewsId]);

  useEffect(() => {
    if (!inPress) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (pressIndex === 0) {
            setPressIndex(1);
            return 15;
          }
          onUpdateCareer((c) =>
            c.pendingPostMatch
              ? { ...c, pendingPostMatch: { ...c.pendingPostMatch, pressQuestionsCompleted: true } }
              : c
          );
          setPressIndex(2);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [inPress, pressIndex, onUpdateCareer]);

  // 0A. Man of the Match 5-second Trophy Scene (immediately after final whistle!)
  if (career.pendingMotm) {
    return (
      <ManOfTheMatchScene
        motm={career.pendingMotm}
        onContinue={() => onUpdateCareer((c) => ({ ...c, pendingMotm: null }))}
      />
    );
  }

  // 0B. Star Rank-Up Celebration Modal
  if (career.starCelebrationPending) {
    const newStars = career.starCelebrationPending;
    return (
      <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 text-center text-white">
        <div className="w-full max-w-md rounded-3xl border-4 border-amber-400 bg-gradient-to-b from-amber-950/70 via-neutral-950 to-neutral-950 p-6 shadow-[0_0_50px_rgba(251,191,36,0.65)]">
          <div className="flex justify-center gap-1 text-4xl animate-bounce">
            {Array.from({ length: newStars }).map((_, i) => (
              <span key={i}>⭐</span>
            ))}
          </div>
          <div className="mt-3 font-display text-2xl font-black text-amber-300">
            🎉 بقيت {newStars} نجوم!
          </div>
          <p className="mt-2 text-xs font-bold text-neutral-200">
            أصبحت أكثر شهرة وقوة — ستصلك عروض أفضل وراتب أعلى وجماهير أكثر!
          </p>
          <button
            type="button"
            onClick={() => {
              uiAudio.playSuccess();
              onUpdateCareer((c) => ({ ...c, starCelebrationPending: null }));
            }}
            className="mt-5 min-h-[44px] w-full rounded-xl bg-amber-400 text-sm font-black text-neutral-950 hover:bg-amber-300"
          >
            استمرار 🚀
          </button>
        </div>
      </div>
    );
  }

  // 0C. Post-Match Power Point Upgrade + Market Value Toast!
  if (pending && (career.powerPoints ?? 0) > 0 && !activeScout) {
    const attrs = getUserFullAttributes(career);
    const statItems: Array<{ key: 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy'; labelAr: string; val: number }> = [
      { key: 'pac', labelAr: 'سرعة PAC', val: attrs.pac },
      { key: 'sho', labelAr: 'تسديد SHO', val: attrs.sho },
      { key: 'pas', labelAr: 'تمرير PAS', val: attrs.pas },
      { key: 'dri', labelAr: 'مراوغة DRI', val: attrs.dri },
      { key: 'def', labelAr: 'دفاع DEF', val: attrs.def },
      { key: 'phy', labelAr: 'قوة PHY', val: attrs.phy ?? 60 },
    ];
    const delta = career.lastMarketValueDelta ?? 0;

    return (
      <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 text-white">
        <div className="w-full max-w-lg rounded-3xl border-2 border-emerald-400 bg-neutral-950 p-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <div className="font-display text-lg font-black text-emerald-300">مكافأة الماتش ⚡</div>
              <div className="text-xs font-bold text-neutral-300">
                لديك <span className="font-mono-num text-amber-300">{career.powerPoints}</span> نقطة قوة لتطوير لاعبك!
              </div>
            </div>
            {delta !== 0 && (
              <div
                className={`rounded-xl px-3 py-1 text-xs font-black ${
                  delta > 0 ? 'bg-emerald-600/30 text-emerald-300' : 'bg-red-600/30 text-red-300'
                }`}
              >
                💰 قيمتك {delta > 0 ? 'زادت' : 'انخفضت'}: {delta > 0 ? '+' : ''}
                {formatMarketValueEur(Math.abs(delta))}
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {statItems.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  uiAudio.playBuy();
                  onUpdateCareer((c) => applyPowerPointUpgrade(c, s.key));
                }}
                className="flex flex-col gap-1 rounded-xl border border-white/15 bg-neutral-900 p-2.5 text-right hover:border-emerald-400 hover:bg-emerald-950/30"
              >
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-white">{s.labelAr}</span>
                  <span className="font-mono-num text-emerald-300">
                    {s.val} <span className="text-amber-300">+1</span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, s.val)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 1. POST-MATCH FLOW (Scout -> Press Conference -> Morning Newspaper)
  if (pending) {
    const won = pending.redScore > pending.blueScore;
    const newsArticle =
      career.newsHistory.find((n) => n.id === pending.morningNewsId) ?? career.newsHistory[0];

    // Step 1: Scout Offer
    if (activeScout) {
      return (
        <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4">
          <div className="w-full max-w-lg rounded-2xl border-2 border-amber-400/70 bg-neutral-950/95 p-5 text-white shadow-2xl">
            <div className="flex items-center gap-2 text-amber-300">
              <Eye className="h-6 w-6" />
              <span className="font-display text-lg font-black">
                {isAr ? 'تقييم كشاف أوروبا بعد المباراة!' : 'European Scout Offer!'}
              </span>
            </div>
            <div className="mt-3 rounded-xl border border-white/10 bg-neutral-900 p-4">
              <div className="text-sm font-black text-white">
                {activeScout.coachNameAr} — {activeScout.clubNameAr}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                {isAr
                  ? `أُعجب المدرب ${activeScout.coachNameAr} بأدائك المذهل (تقييم ${pending.userRating.toFixed(1)}) ويقدم لك عرض انتقال رسمي إلى ${activeScout.clubNameAr} بقيمة ${(activeScout.feeCoins / 1000000).toFixed(1)} مليون عملة!`
                  : `Coach ${activeScout.coachNameAr} was impressed and offers a move to ${activeScout.clubNameAr}!`}
              </p>
            </div>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateCareer((prev) => ({
                    ...prev,
                    currentClubId: activeScout.clubId,
                    isEuropeanLeague: true,
                    coins: prev.coins + 5000,
                    coachMessages: [
                      {
                        id: `msg_eu_${Date.now()}`,
                        dateLabel: `موسم ${prev.season}`,
                        senderAr: activeScout.clubNameAr,
                        titleAr: `انتقال تاريخي إلى ${activeScout.clubNameAr}!`,
                        bodyAr: `وقعت رسمياً تحت قيادة ${activeScout.coachNameAr} وحصلت على مكافأة توقيع +٥,٠٠٠ عملة.`,
                        read: false,
                      },
                      ...prev.coachMessages.slice(0, 7),
                    ],
                  }));
                  setScoutResolved(true);
                }}
                className="flex-1 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-neutral-950 hover:bg-amber-400"
              >
                {isAr ? 'قبول العرض العالمي ✓' : 'Accept Global Offer'}
              </button>
              <button
                type="button"
                onClick={() => setScoutResolved(true)}
                className="rounded-xl border border-white/15 bg-neutral-800 px-4 py-2.5 text-xs font-bold text-neutral-300 hover:bg-neutral-700"
              >
                {isAr ? 'تأجيل الآن' : 'Decline'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Step 2: Press Conference (2 questions, 15s timer)
    if (inPress) {
      const questions = [
        {
          qAr: won
            ? `أداء قوي أمام ${pending.opponentNameAr}! لمن تهدي هذا الفوز؟`
            : `تعثر صعب أمام ${pending.opponentNameAr}، ما رسالتك للجماهير؟`,
          options: [
            { label: 'أهدي الأداء للجماهير الرائعة التي ساندتنا', fans: 6, coach: 3, refStrict: false },
            { label: 'الالتزام بتعليمات المدرب وروح الفريق سر النجاح', fans: 2, coach: 7, refStrict: false },
            { label: 'أركز على أهدافي الشخصية والرقم القياسي فقط', fans: -4, coach: -3, refStrict: false },
          ],
        },
        {
          qAr: 'ما رأيك في قرارات الحكم وإدارة المباراة اليوم؟',
          options: [
            { label: 'أحترم قرارات التحكيم ونركز على المباراة القادمة', fans: 3, coach: 4, refStrict: false },
            { label: 'الحكم تحامل علينا كثيراً وحرمنا من فرص واضحة!', fans: 2, coach: -2, refStrict: true },
            { label: 'سأتدرب بجهد أكبر لأكون في أفضل جاهزية بدنية', fans: 4, coach: 5, refStrict: false },
          ],
        },
      ];
      const curQ = questions[pressIndex];

      return (
        <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-neutral-950/95 p-5 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Mic className="h-5 w-5 text-red-400" />
                <span className="font-display text-base font-black">
                  {isAr ? `المؤتمر الصحفي (${pressIndex + 1}/2)` : `Press Conference (${pressIndex + 1}/2)`}
                </span>
              </div>
              <span className="font-mono-num flex items-center gap-1 rounded-lg bg-red-600/25 px-2.5 py-1 text-xs font-black text-red-300">
                <Timer className="h-3.5 w-3.5" />
                {secondsLeft}s
              </span>
            </div>

            <div className="mt-4 rounded-xl bg-neutral-900 p-3.5 text-sm font-bold text-white">
              {curQ.qAr}
            </div>

            <div className="mt-3 space-y-2">
              {curQ.options.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    onUpdateCareer((prev) => ({
                      ...prev,
                      fansLove: Math.min(100, Math.max(5, prev.fansLove + opt.fans)),
                      coachTrust: Math.min(100, Math.max(5, prev.coachTrust + opt.coach)),
                      refereeStrictNextMatch: prev.refereeStrictNextMatch || opt.refStrict,
                      pendingPostMatch:
                        pressIndex === 1 && prev.pendingPostMatch
                          ? { ...prev.pendingPostMatch, pressQuestionsCompleted: true }
                          : prev.pendingPostMatch,
                    }));
                    if (pressIndex === 0) {
                      setPressIndex(1);
                      setSecondsLeft(15);
                    } else {
                      setPressIndex(2);
                    }
                  }}
                  className="w-full rounded-xl border border-white/15 bg-neutral-900 px-3.5 py-2.5 text-right text-xs font-bold text-neutral-100 hover:border-amber-400 hover:bg-neutral-800"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // Step 3: Morning Newspaper Front Page & Summary
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4">
        <div className="w-full max-w-lg rounded-2xl border border-amber-400/50 bg-neutral-950/95 p-5 text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-amber-300">
              <Newspaper className="h-5 w-5" />
              <span className="font-display text-base font-black">
                {isAr ? 'جريدة الصباح الرياضية' : 'Morning Sports Headline'}
              </span>
            </div>
            <span className="font-mono-num rounded bg-emerald-600/30 px-2.5 py-0.5 text-xs font-black text-emerald-300">
              تقييم {pending.userRating.toFixed(1)} ⭐
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-neutral-900 p-2">
              <div className="text-neutral-400">النتيجة</div>
              <div className="font-mono-num text-base font-black text-white">
                {pending.redScore} - {pending.blueScore}
              </div>
            </div>
            <div className="rounded-xl bg-neutral-900 p-2">
              <div className="text-neutral-400">أهدافك</div>
              <div className="font-mono-num text-base font-black text-emerald-400">{pending.userGoals}</div>
            </div>
            <div className="rounded-xl bg-neutral-900 p-2">
              <div className="text-neutral-400">أسيست</div>
              <div className="font-mono-num text-base font-black text-amber-300">{pending.userAssists}</div>
            </div>
          </div>

          {/* Important Match Win / Loss Breakdown */}
          {pending.importantMatchResult && (
            <div
              className={`mt-3 rounded-xl border p-3 text-center shadow-lg ${
                pending.importantMatchResult.won
                  ? 'border-amber-400 bg-gradient-to-br from-amber-950/80 via-neutral-900 to-emerald-950/80'
                  : 'border-red-500/50 bg-red-950/40'
              }`}
            >
              {pending.importantMatchResult.won ? (
                <>
                  <div className="flex items-center justify-center gap-1.5 text-xs font-black text-amber-300">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    <span>المدرب: برافو! كسبنا الماتش المهم! انتوا رجالة!</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-neutral-950/70 p-2 text-center text-[11px]">
                    <div>
                      <div className="text-neutral-400">مكسب الماتش</div>
                      <div className="font-mono-num font-black text-amber-300">
                        {pending.importantMatchResult.normalCoins} كوين
                      </div>
                    </div>
                    <div>
                      <div className="text-emerald-400">مكافأة الماتش المهم</div>
                      <div className="font-mono-num font-black text-emerald-400">
                        +{pending.importantMatchResult.bonusCoins} كوين
                      </div>
                    </div>
                    <div>
                      <div className="text-white">الإجمالي</div>
                      <div className="font-mono-num font-black text-amber-400">
                        {pending.importantMatchResult.totalCoins} كوين
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-xs font-black text-red-300">
                  خسرنا الماتش المهم، لازم نعوض الماتش الجاي
                </div>
              )}
            </div>
          )}

          {newsArticle && (
            <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-950/20 p-3.5">
              <div className="font-display text-base font-black text-amber-200">{newsArticle.headlineAr}</div>
              <p className="mt-1 text-xs leading-relaxed text-neutral-300">{newsArticle.bodyAr}</p>
            </div>
          )}

          {career.refereeStrictNextMatch && (
            <div className="mt-2 rounded-lg bg-red-950/40 px-3 py-1.5 text-[11px] font-bold text-red-300">
              ⚠️ تنبيه: تصريحاتك ضد التحكيم ستجعل الحكم أكثر صرامة في المباراة القادمة!
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              if (pending.importantMatchResult?.won) {
                menuMusic.playCelebrationFanfare();
              }
              onUpdateCareer((prev) => ({
                ...prev,
                pendingPostMatch: null,
              }));
            }}
            className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-xs font-black text-white hover:bg-red-500"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isAr ? 'متابعة المسيرة' : 'Continue Career'}</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. END-OF-SEASON BALLON D'OR CEREMONY
  if (ballon && !ballon.seen) {
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
        <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-950/45 via-neutral-950 to-neutral-950 p-6 text-center text-white shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/20">
            {ballon.won ? <Crown className="h-9 w-9 text-amber-300" /> : <Award className="h-9 w-9 text-amber-300" />}
          </div>

          <div className="mt-3 font-display text-xl font-black text-amber-300">
            {ballon.won
              ? isAr
                ? `تتويج الكرة الذهبية — موسم ${ballon.season}!`
                : `Golden Ball Winner — Season ${ballon.season}!`
              : isAr
              ? `حفل جوائز نهاية الموسم ${ballon.season}`
              : `Season ${ballon.season} Awards`}
          </div>

          <p className="mt-2 text-xs text-neutral-300">
            {ballon.won
              ? 'مبروك! حصلت على الجائزة الكبرى +١٠,٠٠٠ عملة وتم وضع الكرة الذهبية في منتصف أوضة الكؤوس!'
              : `المركز في التصويت: #${ballon.rank} — سجل أهدافاً أكثر وحافظ على تقييم ٧.٢+ للفوز بالكرة الذهبية الموسم القادم!`}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-black/50 p-3 text-xs">
            <div>
              <div className="text-neutral-400">الأهداف</div>
              <div className="font-mono-num font-black text-emerald-400">{ballon.goals}</div>
            </div>
            <div>
              <div className="text-neutral-400">الأسيست</div>
              <div className="font-mono-num font-black text-amber-300">{ballon.assists}</div>
            </div>
            <div>
              <div className="text-neutral-400">متوسط التقييم</div>
              <div className="font-mono-num flex items-center justify-center gap-1 font-black text-white">
                <Star className="h-3 w-3 text-amber-300" />
                {ballon.avgRating.toFixed(1)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateCareer((prev) => ({
                ...prev,
                pendingBallonDor: prev.pendingBallonDor ? { ...prev.pendingBallonDor, seen: true } : null,
                ballonDorHistory: prev.pendingBallonDor
                  ? [...prev.ballonDorHistory, { ...prev.pendingBallonDor, seen: true }]
                  : prev.ballonDorHistory,
              }))
            }
            className="mt-4 min-h-[42px] w-full rounded-xl bg-amber-400 text-xs font-black text-neutral-950 hover:bg-amber-300"
          >
            {isAr ? 'بدء الموسم الجديد 🏆' : 'Start Next Season'}
          </button>
        </div>
      </div>
    );
  }

  return null;
};
