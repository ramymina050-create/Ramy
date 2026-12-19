import React, { useState } from 'react';
import {
  Activity,
  Briefcase,
  Calendar,
  Car,
  Check,
  Coins,
  Crown,
  Flag,
  Globe,
  HeartPulse,
  Lock,
  Mail,
  MailOpen,
  Newspaper,
  Play,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ClubBadge } from '../game/clubBadges';
import {
  applyTrainingDrillReward,
  CAR_CATALOG,
  CELEBRATION_OPTIONS,
  EGYPT_NATIONAL_SQUAD,
  EUROPE_CLUBS_SEED,
  getCareerUnlocks,
  getFameLabelAr,
  getTransferWindowStatus,
  getUserFullAttributes,
  getUserOvr,
  restOneMatchRecovery,
  SEASON_LEAGUE_MATCHES,
  SPONSOR_CATALOG,
  STORE_BOOTS,
  STORE_KITS,
} from '../game/careerStore';
import { CareerState, CarId, FormationId, PostMatchMode, SponsorTier, TrophyItem } from '../game/careerTypes';
import { TrainingDrillId, TrainingMiniGame } from './TrainingMiniGame';

export type CareerModalId =
  | 'none'
  | 'team'
  | 'training'
  | 'cup'
  | 'national'
  | 'caf'
  | 'cwc'
  | 'transfers'
  | 'trophies'
  | 'cars'
  | 'news'
  | 'friends'
  | 'achievements'
  | 'calendar'
  | 'messages'
  | 'europe';

interface CareerModalsProps {
  modal: CareerModalId;
  career: CareerState;
  onClose: () => void;
  onUpdateCareer: (updater: (prev: CareerState) => CareerState) => void;
  onLaunchModeMatch: (
    mode: PostMatchMode,
    opponentId: string,
    opponentNameOverride?: string,
    opponentOvrOverride?: number
  ) => void;
}

const CUP_ROUND_LABELS: Record<string, string> = {
  R32: 'دور الـ ٣٢',
  R16: 'دور الـ ١٦',
  QF: 'ربع النهائي',
  SF: 'نصف النهائي',
  FINAL: 'النهائي (ستاد القاهرة)',
  WON: 'بطل الكأس 🏆',
  ELIMINATED: 'خروج من البطولة',
};

const NT_TOURNAMENT_LABELS: Record<string, string> = {
  none: 'بانتظار الاستدعاء الدولي',
  afcon: 'كأس أمم أفريقيا',
  qualifiers: 'تصفيات كأس العالم',
  worldcup: 'بطولة العالم للمنتخبات',
  completed: 'بطل أفريقيا والعالم',
};

export const CareerModals: React.FC<CareerModalsProps> = ({
  modal,
  career,
  onClose,
  onUpdateCareer,
  onLaunchModeMatch,
}) => {
  const isAr = career.language === 'ar';
  const [teamTab, setTeamTab] = useState<'fitness' | 'squad' | 'celebration' | 'gear' | 'offer_self'>('fitness');
  const [swapId, setSwapId] = useState<string | null>(null);
  const [activeDrill, setActiveDrill] = useState<TrainingDrillId | null>(null);
  const [selectedTrophy, setSelectedTrophy] = useState<TrophyItem | null>(null);
  const [lamboToast, setLamboToast] = useState(false);

  if (modal === 'none') return null;

  const unlocks = getCareerUnlocks(career);
  const ovr = getUserOvr(career);
  const attrs = getUserFullAttributes(career);
  const winStatus = getTransferWindowStatus(career.currentRound);
  const myClub = career.clubs.find((c) => c.id === career.currentClubId) ?? career.clubs[0];

  const MODAL_TITLES: Record<Exclude<CareerModalId, 'none'>, string> = {
    team: isAr ? 'فريقي واللياقة والاحتفالات' : 'My Team, Fitness & Style',
    training: isAr ? 'معسكر التدريب اليومي' : 'Daily Training Camp',
    cup: isAr ? 'كأس مصر (خروج المغلوب)' : 'Egypt Cup Knockout',
    national: isAr ? 'منتخب مصر الأول' : 'Egypt National Team',
    caf: isAr ? 'دوري أبطال أفريقيا' : 'CAF Champions League',
    cwc: isAr ? 'كأس العالم للأندية' : 'Club World Cup',
    transfers: isAr ? 'الانتقالات والوكيل والرعاة' : 'Transfers, Agent & Sponsors',
    trophies: isAr ? 'أوضة الكؤوس والميداليات' : 'Trophy & Medals Cabinet',
    cars: isAr ? 'معرض السيارات الخاص' : 'My Car Garage',
    news: isAr ? 'الصحافة الرياضية' : 'Sports Newspaper',
    friends: isAr ? 'مباريات الأصدقاء ١ ضد ١' : 'Friends 1v1 Challenge',
    achievements: isAr ? 'الإنجازات والجوائز' : 'Career Achievements',
    calendar: isAr ? 'تقويم الموسم والطقس' : 'Season Calendar & Weather',
    messages: isAr ? 'صندوق رسائل المدرب والإدارة' : 'Coach & Club Inbox',
    europe: isAr ? 'التحدي الأوروبي العالمي' : 'European Giants Challenge',
  };

  const handleSwapMember = (id: string) => {
    if (!swapId) {
      setSwapId(id);
      return;
    }
    if (swapId === id) {
      setSwapId(null);
      return;
    }
    const a = career.squad.find((s) => s.id === swapId);
    const b = career.squad.find((s) => s.id === id);
    if (!a || !b || a.starter === b.starter) {
      setSwapId(id);
      return;
    }
    onUpdateCareer((prev) => ({
      ...prev,
      squad: prev.squad.map((m) =>
        m.id === a.id ? { ...m, starter: b.starter } : m.id === b.id ? { ...m, starter: a.starter } : m
      ),
    }));
    setSwapId(null);
  };

  const handleBuyOrEquipCar = (carId: CarId) => {
    const spec = CAR_CATALOG.find((c) => c.id === carId);
    if (!spec) return;
    if (career.ownedCarIds.includes(carId)) {
      onUpdateCareer((p) => ({ ...p, equippedCarId: carId }));
      return;
    }
    if (career.coins < spec.price || ovr < spec.minOvr) return;
    onUpdateCareer((p) => ({
      ...p,
      coins: p.coins - spec.price,
      ownedCarIds: [...p.ownedCarIds, carId],
      equippedCarId: carId,
    }));
    if (carId === 'lamborghini') {
      setLamboToast(true);
      window.setTimeout(() => setLamboToast(false), 3800);
    }
  };

  const handleSignSponsor = (tier: Exclude<SponsorTier, 'none'>) => {
    if (!unlocks.sponsorship.unlocked) return;
    if (tier === 'medium' && career.sponsorTier !== 'small') return;
    if (tier === 'big' && career.sponsorTier !== 'medium') return;
    onUpdateCareer((prev) => ({
      ...prev,
      sponsorTier: tier,
      coachMessages: [
        {
          id: `msg_sp_${Date.now()}`,
          dateLabel: `جولة ${prev.currentRound}`,
          senderAr: 'قسم التسويق',
          titleAr: `توقيع عقد رعاية: ${SPONSOR_CATALOG[tier].nameAr}`,
          bodyAr: SPONSOR_CATALOG[tier].perkAr,
          read: false,
        },
        ...prev.coachMessages.slice(0, 7),
      ],
    }));
  };

  const handleAcceptTransfer = (offerId: string) => {
    const offer = career.activeTransfers.find((o) => o.id === offerId);
    if (!offer) return;
    onUpdateCareer((prev) => ({
      ...prev,
      currentClubId: offer.clubId,
      isEuropeanLeague: offer.clubId.startsWith('eu_'),
      coins: prev.coins + offer.salaryCoins,
      activeTransfers: prev.activeTransfers.filter((o) => o.id !== offerId),
      coachMessages: [
        {
          id: `msg_tr_${Date.now()}`,
          dateLabel: `جولة ${prev.currentRound}`,
          senderAr: offer.clubNameAr,
          titleAr: `مرحباً بك في ${offer.clubNameAr}!`,
          bodyAr: `تم توقيع العقد الرسمي بدور (${offer.roleLabelAr}) وراتب +${offer.salaryCoins} عملة.`,
          read: false,
        },
        ...prev.coachMessages.slice(0, 7),
      ],
    }));
  };

  const handleAgentNegotiate = (offerId: string) => {
    if (!unlocks.agent.unlocked) return;
    onUpdateCareer((prev) => ({
      ...prev,
      activeTransfers: prev.activeTransfers.map((o) =>
        o.id === offerId && !o.negotiatedBoostApplied
          ? {
              ...o,
              salaryCoins: Math.round(o.salaryCoins * 1.2),
              transferFeeCoins: Math.round(o.transferFeeCoins * 1.1),
              negotiatedBoostApplied: true,
            }
          : o
      ),
    }));
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-2 sm:p-4"
    >
      <div className="flex max-h-[94%] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-950/95 text-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-neutral-900 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-base font-black text-white sm:text-lg">
              {MODAL_TITLES[modal]}
            </span>
            <span className="font-mono-num flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-xs font-black text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              {career.coins.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveDrill(null);
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {/* 1. TEAM / FITNESS / CELEBRATION / OFFER SELF */}
          {modal === 'team' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'fitness' as const, ar: 'التطور واللياقة', en: 'Fitness & Growth' },
                    { id: 'squad' as const, ar: 'التشكيل', en: 'Squad' },
                    { id: 'celebration' as const, ar: 'الاحتفالات (٥)', en: 'Celebrations' },
                    { id: 'gear' as const, ar: 'الأطقم والأحذية', en: 'Kits & Boots' },
                    { id: 'offer_self' as const, ar: 'اعرض نفسك', en: 'Offer Yourself' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTeamTab(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                        teamTab === t.id ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {isAr ? t.ar : t.en}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  {(['4-3-3', '4-4-2', '3-5-2'] as FormationId[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onUpdateCareer((p) => ({ ...p, formation: f }))}
                      className={`font-mono-num rounded px-2 py-1 text-[11px] font-black ${
                        career.formation === f ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {teamTab === 'fitness' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {/* Attributes Card */}
                  <div className="rounded-xl border border-white/10 bg-neutral-900 p-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-display text-sm font-black text-white">
                        {isAr ? 'مؤشرات تطور اللاعب' : 'Player Growth Bars'}
                      </span>
                      <span className="font-mono-num rounded bg-red-600/30 px-2 py-0.5 text-xs font-black text-red-200">
                        OVR {ovr}
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      {[
                        { label: 'PAC السرعة', val: attrs.pac, col: 'bg-emerald-500' },
                        { label: 'SHO التسديد', val: attrs.sho, col: 'bg-amber-400' },
                        { label: 'DRI المراوغة', val: attrs.dri, col: 'bg-sky-400' },
                        { label: 'PAS التمرير', val: attrs.pas, col: 'bg-purple-400' },
                      ].map((bar) => (
                        <div key={bar.label}>
                          <div className="mb-0.5 flex justify-between font-bold">
                            <span className="text-neutral-300">{bar.label}</span>
                            <span className="font-mono-num text-white">{bar.val}</span>
                          </div>
                          <div dir="ltr" className="h-2 overflow-hidden rounded-full bg-neutral-800">
                            <div className={`h-full ${bar.col}`} style={{ width: `${bar.val}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Fitness & Injury Status */}
                  <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-neutral-900 p-3.5">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-display text-sm font-black text-white">
                          <HeartPulse className="h-4 w-4 text-rose-400" />
                          <span>{isAr ? 'الحالة البدنية والطبية' : 'Medical & Stamina'}</span>
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
                            career.injuredMatchesLeft > 0
                              ? 'bg-red-600/30 text-red-300'
                              : career.isTired
                              ? 'bg-amber-500/30 text-amber-300'
                              : 'bg-emerald-600/30 text-emerald-300'
                          }`}
                        >
                          {career.injuredMatchesLeft > 0
                            ? `مصاب (${career.injuredMatchesLeft} مباراة)`
                            : career.isTired
                            ? 'مرهق (راحة مطلوبة)'
                            : 'جاهز ١٠٠٪'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="rounded-lg bg-black/50 p-2">
                          <div className="text-neutral-400">{isAr ? 'ثقة المدرب' : 'Coach Trust'}</div>
                          <div className="font-mono-num text-sm font-black text-emerald-400">{career.coachTrust}%</div>
                        </div>
                        <div className="rounded-lg bg-black/50 p-2">
                          <div className="text-neutral-400">{isAr ? 'حب الجماهير' : 'Fans Love'}</div>
                          <div className="font-mono-num text-sm font-black text-amber-300">{career.fansLove}%</div>
                        </div>
                      </div>

                      <p className="text-[11px] text-neutral-400">
                        {isAr
                          ? `مباريات متتالية بدون راحة: ${career.consecutiveMatchesPlayed}/5 (اللعب وأنت مرهق يسبب إصابة مباراتين).`
                          : `Consecutive matches: ${career.consecutiveMatchesPlayed}/5`}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!career.isTired && career.injuredMatchesLeft === 0 && career.consecutiveMatchesPlayed === 0}
                      onClick={() => onUpdateCareer((prev) => restOneMatchRecovery(prev))}
                      className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-black text-white hover:bg-emerald-500 disabled:bg-neutral-800 disabled:text-neutral-500"
                    >
                      <Activity className="h-4 w-4" />
                      <span>{isAr ? 'راحة واستشفاء طبي الآن' : 'Rest & Recover Now'}</span>
                    </button>
                  </div>
                </div>
              )}

              {teamTab === 'squad' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-neutral-900 p-2.5">
                    <div className="mb-1.5 text-xs font-extrabold text-emerald-400">
                      {isAr ? 'التشكيلة الأساسية (١١)' : 'Starters (11)'}
                    </div>
                    <div className="space-y-1">
                      {career.squad.filter((m) => m.starter).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSwapMember(m.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                            swapId === m.id
                              ? 'border-amber-400 bg-amber-500/20'
                              : m.isUser
                              ? 'border-red-500/60 bg-red-950/35'
                              : 'border-white/10 bg-neutral-950'
                          }`}
                        >
                          <span className="font-bold">
                            <span className="ml-1.5 text-[10px] text-amber-300">{m.position}</span>
                            {m.nameAr} {m.isUser ? '(أنت)' : ''}
                          </span>
                          <span className="font-mono-num font-black text-emerald-400">{m.ovr}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-neutral-900 p-2.5">
                    <div className="mb-1.5 text-xs font-extrabold text-neutral-300">
                      {isAr ? 'دكة البدلاء' : 'Bench'}
                    </div>
                    <div className="space-y-1">
                      {career.squad.filter((m) => !m.starter).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSwapMember(m.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                            swapId === m.id ? 'border-amber-400 bg-amber-500/20' : 'border-white/10 bg-neutral-950'
                          }`}
                        >
                          <span className="font-bold">
                            <span className="ml-1.5 text-[10px] text-neutral-400">{m.position}</span>
                            {m.nameAr}
                          </span>
                          <span className="font-mono-num font-black text-amber-300">{m.ovr}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {teamTab === 'celebration' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {CELEBRATION_OPTIONS.map((cel) => {
                    const active = career.celebrationId === cel.id;
                    return (
                      <button
                        key={cel.id}
                        type="button"
                        onClick={() => onUpdateCareer((p) => ({ ...p, celebrationId: cel.id }))}
                        className={`flex flex-col items-start rounded-xl border p-3 text-right transition-colors ${
                          active ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 bg-neutral-900 hover:bg-neutral-800'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-xl">{cel.icon}</span>
                          {active && <Check className="h-4 w-4 text-emerald-400" />}
                        </div>
                        <div className="mt-1.5 font-display text-sm font-black text-white">
                          {isAr ? cel.nameAr : cel.nameEn}
                        </div>
                        <div className="mt-0.5 text-[11px] text-neutral-400">{cel.descAr}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {teamTab === 'gear' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 rounded-xl border border-white/10 bg-neutral-900 p-3">
                    <div className="text-xs font-black text-white">{isAr ? 'الأطقم المملوكة' : 'Kits'}</div>
                    {STORE_KITS.filter((k) => career.ownedKitIds.includes(k.id)).map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => onUpdateCareer((p) => ({ ...p, equippedKitId: k.id }))}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold ${
                          career.equippedKitId === k.id ? 'border-red-500 bg-red-600/20' : 'border-white/10 bg-neutral-950'
                        }`}
                      >
                        <span>{isAr ? k.nameAr : k.nameEn}</span>
                        {career.equippedKitId === k.id && <Check className="h-4 w-4 text-emerald-400" />}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1.5 rounded-xl border border-white/10 bg-neutral-900 p-3">
                    <div className="text-xs font-black text-white">{isAr ? 'الأحذية المملوكة' : 'Boots'}</div>
                    {STORE_BOOTS.filter((b) => career.ownedBootIds.includes(b.id)).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onUpdateCareer((p) => ({ ...p, equippedBootId: b.id }))}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold ${
                          career.equippedBootId === b.id ? 'border-red-500 bg-red-600/20' : 'border-white/10 bg-neutral-950'
                        }`}
                      >
                        <span>{isAr ? b.nameAr : b.nameEn}</span>
                        {career.equippedBootId === b.id && <Check className="h-4 w-4 text-emerald-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {teamTab === 'offer_self' && (
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                    {career.offerSelfPendingClubId
                      ? `طلبك قيد المراجعة لدى النادي المختار — سيصلك الرد بعد ${career.offerSelfMatchesRemaining} مباراة.`
                      : 'اختر نادياً لعرض نفسك عليه! يصل الرد الرسمي بعد مباراة واحدة في صندوق الرسائل والانتقالات.'}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {career.clubs
                      .filter((c) => c.id !== career.currentClubId)
                      .map((club) => (
                        <button
                          key={club.id}
                          type="button"
                          disabled={Boolean(career.offerSelfPendingClubId)}
                          onClick={() =>
                            onUpdateCareer((p) => ({
                              ...p,
                              offerSelfPendingClubId: club.id,
                              offerSelfMatchesRemaining: 1,
                            }))
                          }
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 p-2.5 text-right hover:bg-neutral-800 disabled:opacity-50"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <ClubBadge clubId={club.id} clubName={club.nameAr} size={30} className="shrink-0" />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-black text-white">{club.nameAr}</div>
                              <div className="text-[10px] font-bold text-amber-300">
                                تقييم النادي: {club.ovr}
                              </div>
                            </div>
                          </div>
                          <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                            {career.offerSelfPendingClubId === club.id ? 'قيد الانتظار' : 'اطلب اللعب'}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. TRAINING CAMP */}
          {modal === 'training' && (
            <div className="space-y-3">
              {!unlocks.training.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">
                    {isAr ? 'التدريب مقفل حالياً' : 'Training Locked'}
                  </div>
                  <div className="mt-1 text-xs text-amber-300">{unlocks.training.requirementAr}</div>
                </div>
              ) : career.lastTrainedRound >= career.currentRound ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-6 text-center">
                  <Sparkles className="mb-2 h-9 w-9 text-emerald-400" />
                  <div className="font-display text-base font-black text-white">
                    {isAr ? `تم تدريب هذه الجولة (جولة ${career.currentRound})` : 'Round Training Completed'}
                  </div>
                  <p className="mt-1 text-xs text-neutral-300">
                    {isAr
                      ? `مكاسبك من التدريب: +${career.trainingStats.speed} PAC · +${career.trainingStats.shot} SHO · +${career.trainingStats.dribble} DRI`
                      : `Bonus: +${career.trainingStats.speed} PAC · +${career.trainingStats.shot} SHO · +${career.trainingStats.dribble} DRI`}
                  </p>
                </div>
              ) : activeDrill ? (
                <TrainingMiniGame
                  drill={activeDrill}
                  language={career.language}
                  goldenBallActive={Boolean(career.storeBuffs?.goldenBallActive)}
                  doubleActive={(career.storeBuffs?.trainingBootDoubleLeft ?? 0) > 0}
                  onCancel={() => setActiveDrill(null)}
                  onComplete={(drill, success, goalsScored) => {
                    onUpdateCareer((prev) => applyTrainingDrillReward(prev, drill, success, goalsScored ?? 0));
                    setActiveDrill(null);
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      id: 'speed' as const,
                      title: 'تدريب السرعة',
                      stat: '+2 PAC',
                      desc: 'الجري بين الأقماع وتجاوزها قبل انتهاء الوقت',
                      cur: career.trainingStats.speed,
                    },
                    {
                      id: 'shot' as const,
                      title: 'تدريب التسديد',
                      stat: '+2 SHO',
                      desc: '١٠ كرات أمام الحارس المتحرك — سجل ٦ أهداف',
                      cur: career.trainingStats.shot,
                    },
                    {
                      id: 'dribble' as const,
                      title: 'تدريب المراوغة',
                      stat: '+2 DRI',
                      desc: 'راوغ ٤ مدافعين دون أن يقطعوا الكرة ٣ مرات',
                      cur: career.trainingStats.dribble,
                    },
                  ].map((d) => (
                    <div key={d.id} className="flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900 p-3.5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-black text-white">{d.title}</span>
                          <span className="font-mono-num rounded bg-emerald-600/30 px-2 py-0.5 text-[11px] font-black text-emerald-300">
                            {d.stat}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-neutral-300">{d.desc}</p>
                        <div className="mt-2 text-[11px] text-amber-300">المكسب الحالي: +{d.cur}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveDrill(d.id)}
                        className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 text-xs font-black text-white hover:bg-red-500"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>ابدأ التمرين</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. EGYPT CUP */}
          {modal === 'cup' && (
            <div className="space-y-3">
              {!unlocks.cup.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">كأس مصر مقفل حالياً</div>
                  <div className="mt-1 text-xs text-amber-300">{unlocks.cup.requirementAr}</div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
                    <div>
                      <div className="font-display text-sm font-black text-amber-300">
                        الدور الحالي: {CUP_ROUND_LABELS[career.egyptCup.round]}
                      </div>
                      <div className="text-xs text-neutral-300">
                        بطولة خروج المغلوب (٣٢ فريقاً) — الجائزة: +٣,٠٠٠ عملة + كأس ذهبي في أوضة الكؤوس!
                      </div>
                    </div>
                    {career.egyptCup.nextOpponentId && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchModeMatch(
                            'cup',
                            career.egyptCup.nextOpponentId!,
                            career.egyptCup.nextOpponentNameAr ?? undefined,
                            career.egyptCup.round === 'R32' ? 67 : career.egyptCup.round === 'FINAL' ? 83 : 74
                          );
                        }}
                        className="flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-black text-white hover:bg-red-500"
                      >
                        <Play className="h-4 w-4" />
                        <span>العب أمام {career.egyptCup.nextOpponentNameAr}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {career.egyptCup.matches
                      .filter((m) => m.round === career.egyptCup.round || m.played)
                      .slice(0, 12)
                      .map((m) => {
                        const isMine = m.homeClubId === career.currentClubId || m.awayClubId === career.currentClubId;
                        return (
                          <div
                            key={m.id}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                              isMine ? 'border-amber-400/60 bg-amber-950/25' : 'border-white/10 bg-neutral-900'
                            }`}
                          >
                            <div>
                              <div className="font-bold text-white">
                                {m.homeNameAr} × {m.awayNameAr}
                              </div>
                              <div className="text-[10px] text-neutral-400">{CUP_ROUND_LABELS[m.round]}</div>
                            </div>
                            <span className="font-mono-num rounded bg-black/50 px-2 py-1 font-black text-amber-300">
                              {m.played ? `${m.homeScore} - ${m.awayScore}` : 'قادم'}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 4. EGYPT NATIONAL TEAM */}
          {modal === 'national' && (
            <div className="space-y-3">
              {!unlocks.nationalTeam.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">استدعاء منتخب مصر مقفل</div>
                  <div className="mt-1 text-xs text-amber-300">{unlocks.nationalTeam.requirementAr}</div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/40 bg-red-950/25 p-3">
                    <div>
                      <div className="flex items-center gap-2 font-display text-sm font-black text-white">
                        <Flag className="h-4 w-4 text-red-400" />
                        <span>{NT_TOURNAMENT_LABELS[career.nationalTeam.tournament]}</span>
                      </div>
                      <div className="text-xs text-neutral-300">
                        المباريات الدولية: {career.nationalTeam.caps} · أهدافك مع المنتخب: {career.nationalTeam.goals} · القميص الأحمر #١٠
                      </div>
                    </div>
                    {career.nationalTeam.tournament !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchModeMatch(
                            'national',
                            'nt_opp',
                            career.nationalTeam.nextOpponentNameAr,
                            career.nationalTeam.nextOpponentOvr
                          );
                        }}
                        className="flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-black text-white hover:bg-red-500"
                      >
                        <Play className="h-4 w-4" />
                        <span>مواجهة {career.nationalTeam.nextOpponentNameAr}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {EGYPT_NATIONAL_SQUAD.map((p) => (
                      <div
                        key={p.number}
                        className={`rounded-xl border p-2 text-xs ${
                          p.number === 10
                            ? 'border-amber-400 bg-amber-500/15 font-black'
                            : 'border-white/10 bg-neutral-900'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-red-400">#{p.number}</span>
                          <span className="text-[10px] text-neutral-400">{p.role}</span>
                        </div>
                        <div className="mt-0.5 text-white">
                          {p.number === 10 ? career.player.name || 'أنت (نجم مصر)' : p.nameAr}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 4B. CAF CHAMPIONS LEAGUE */}
          {modal === 'caf' && (
            <div className="space-y-3">
              {!career.cafChampions?.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">دوري أبطال أفريقيا مقفل حالياً</div>
                  <div className="mt-1 text-xs text-amber-300">
                    أنهِ الموسم (٣٢ مباراة) في المركز الأول أو الثاني للتأهل إلى دوري أبطال أفريقيا!
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-500/40 bg-purple-950/25 p-3">
                    <div>
                      <div className="font-display text-sm font-black text-purple-300">
                        المرحلة الحالية:{' '}
                        {career.cafChampions.phase === 'group'
                          ? `دور المجموعات (${career.cafChampions.groupMatchIndex + 1}/6)`
                          : career.cafChampions.phase === 'qf'
                          ? `ربع النهائي (مباراة ${career.cafChampions.knockoutLeg}/2)`
                          : career.cafChampions.phase === 'sf'
                          ? `نصف النهائي (مباراة ${career.cafChampions.knockoutLeg}/2)`
                          : career.cafChampions.phase === 'final'
                          ? 'النهائي القاري الكبير 🏆'
                          : career.cafChampions.phase === 'won'
                          ? 'بطل أفريقيا! تأهلت لكأس العالم للأندية 👑'
                          : 'خروج من البطولة'}
                      </div>
                      <div className="text-xs text-neutral-300">
                        البطل يحصل على +30,000 عملة + 3 OVR + التأهل إلى كأس العالم للأندية!
                      </div>
                    </div>
                    {career.cafChampions.knockoutOpponentId && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchModeMatch(
                            'caf',
                            career.cafChampions.knockoutOpponentId!,
                            career.cafChampions.knockoutOpponentNameAr ?? undefined,
                            career.cafChampions.knockoutOpponentOvr
                          );
                        }}
                        className="flex min-h-[40px] items-center gap-2 rounded-xl bg-purple-600 px-4 text-xs font-black text-white hover:bg-purple-500"
                      >
                        <Play className="h-4 w-4" />
                        <span>مواجهة {career.cafChampions.knockoutOpponentNameAr}</span>
                      </button>
                    )}
                  </div>

                  {/* Group Standings */}
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-neutral-900">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-white/10 bg-neutral-950 text-[11px] text-neutral-400">
                        <tr>
                          <th className="px-3 py-2">الفريق</th>
                          <th className="px-2 py-2 text-center">لعب</th>
                          <th className="px-2 py-2 text-center">فاز</th>
                          <th className="px-2 py-2 text-center">أهداف</th>
                          <th className="px-3 py-2 text-center text-amber-300">نقاط</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {[...career.cafChampions.groupTeams]
                          .sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga))
                          .map((t, i) => (
                            <tr key={t.id} className={t.id === career.currentClubId ? 'bg-red-600/20 font-black' : ''}>
                              <td className="px-3 py-2">
                                <span className={`ml-1.5 inline-block h-2 w-2 rounded-full ${i < 2 ? 'bg-emerald-400' : 'bg-neutral-600'}`} />
                                {t.nameAr}
                              </td>
                              <td className="font-mono-num px-2 py-2 text-center">{t.played}</td>
                              <td className="font-mono-num px-2 py-2 text-center">{t.won}</td>
                              <td className="font-mono-num px-2 py-2 text-center">
                                {t.gf}:{t.ga}
                              </td>
                              <td className="font-mono-num px-3 py-2 text-center font-black text-amber-300">{t.pts}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 4C. CLUB WORLD CUP */}
          {modal === 'cwc' && (
            <div className="space-y-3">
              {!career.clubWorldCup?.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">كأس العالم للأندية مقفل حالياً</div>
                  <div className="mt-1 text-xs text-amber-300">
                    فُز بلقب دوري أبطال أفريقيا للتأهل ومواجهة عمالقة العالم (ريال مدريد ومانشستر سيتي)!
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-sky-950/25 p-3">
                    <div>
                      <div className="font-display text-sm font-black text-sky-300">
                        {career.clubWorldCup.phase === 'group'
                          ? `دور المجموعات العالمي (${career.clubWorldCup.groupMatchIndex + 1}/3)`
                          : career.clubWorldCup.phase === 'qf'
                          ? 'ربع نهائي كأس العالم للأندية'
                          : career.clubWorldCup.phase === 'sf'
                          ? 'نصف نهائي كأس العالم للأندية'
                          : career.clubWorldCup.phase === 'final'
                          ? 'نهائي العالم الكبير 🌍👑'
                          : career.clubWorldCup.phase === 'won'
                          ? 'بطل العالم للأندية! أسطورة تاريخية 👑'
                          : 'خروج من البطولة'}
                      </div>
                      <div className="text-xs text-neutral-300">
                        الجائزة الكبرى: +100,000 عملة + 5 OVR + لقب الأسطورة الدائم!
                      </div>
                    </div>
                    {career.clubWorldCup.knockoutOpponentId && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchModeMatch(
                            'cwc',
                            career.clubWorldCup.knockoutOpponentId!,
                            career.clubWorldCup.knockoutOpponentNameAr ?? undefined,
                            career.clubWorldCup.knockoutOpponentOvr
                          );
                        }}
                        className="flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-500 px-4 text-xs font-black text-neutral-950 hover:bg-sky-400"
                      >
                        <Play className="h-4 w-4" />
                        <span>مواجهة {career.clubWorldCup.knockoutOpponentNameAr}</span>
                      </button>
                    )}
                  </div>

                  <div className="overflow-hidden rounded-xl border border-white/10 bg-neutral-900">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-white/10 bg-neutral-950 text-[11px] text-neutral-400">
                        <tr>
                          <th className="px-3 py-2">النادي العالمي</th>
                          <th className="px-2 py-2 text-center">لعب</th>
                          <th className="px-2 py-2 text-center">فاز</th>
                          <th className="px-2 py-2 text-center">أهداف</th>
                          <th className="px-3 py-2 text-center text-amber-300">نقاط</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {[...career.clubWorldCup.groupTeams]
                          .sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga))
                          .map((t, i) => (
                            <tr key={t.id} className={t.id === career.currentClubId ? 'bg-red-600/20 font-black' : ''}>
                              <td className="px-3 py-2">
                                <span className={`ml-1.5 inline-block h-2 w-2 rounded-full ${i < 2 ? 'bg-emerald-400' : 'bg-neutral-600'}`} />
                                {t.nameAr}
                              </td>
                              <td className="font-mono-num px-2 py-2 text-center">{t.played}</td>
                              <td className="font-mono-num px-2 py-2 text-center">{t.won}</td>
                              <td className="font-mono-num px-2 py-2 text-center">
                                {t.gf}:{t.ga}
                              </td>
                              <td className="font-mono-num px-3 py-2 text-center font-black text-amber-300">{t.pts}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 5. TRANSFERS, AGENT & SPONSORS */}
          {modal === 'transfers' && (
            <div className="space-y-4">
              {/* Agent + Transfer Window */}
              <div className="rounded-xl border border-white/10 bg-neutral-900 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-display text-sm font-black text-white">
                      <Briefcase className="h-4 w-4 text-amber-400" />
                      <span>سوق الانتقالات والوكيل (كابتن أحمد)</span>
                    </div>
                    <div className="text-[11px] text-neutral-400">{winStatus.labelAr}</div>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
                      winStatus.isOpen ? 'bg-emerald-600/30 text-emerald-300' : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {winStatus.isOpen ? 'السوق مفتوح الآن' : 'السوق مغلق'}
                  </span>
                </div>

                {!unlocks.agent.unlocked && (
                  <div className="mb-2 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2 text-xs text-amber-200">
                    🔒 {unlocks.agent.requirementAr}
                  </div>
                )}

                {career.activeTransfers.length === 0 ? (
                  <div className="rounded-lg bg-black/40 p-3 text-center text-xs text-neutral-400">
                    لا توجد عروض رسمية حالياً — تتوفر العروض عند فتح سوق يناير أو يوليو، أو من اعرض نفسك / الكشاف!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {career.activeTransfers.map((offer) => (
                      <div key={offer.id} className="flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-950 p-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <ClubBadge clubId={offer.clubId} clubName={offer.clubNameAr} size={28} />
                              <span className="font-display text-sm font-black text-white">{offer.clubNameAr}</span>
                            </div>
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                              {offer.windowLabel}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-neutral-300">
                            الدور: <span className="font-bold text-emerald-400">{offer.roleLabelAr}</span> · الراتب:{' '}
                            <span className="font-mono-num text-amber-300">+{offer.salaryCoins}💰/مباراة</span>
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            قيمة الصفقة: {offer.transferFeeCoins.toLocaleString()} عملة
                          </div>
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleAcceptTransfer(offer.id)}
                            className="flex-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-black text-white hover:bg-emerald-500"
                          >
                            قبول الانتقال
                          </button>
                          <button
                            type="button"
                            disabled={!unlocks.agent.unlocked || offer.negotiatedBoostApplied}
                            onClick={() => handleAgentNegotiate(offer.id)}
                            className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-300 disabled:opacity-40"
                          >
                            {offer.negotiatedBoostApplied ? 'تم التفاوض ✓' : 'تفاوض الوكيل'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sponsors */}
              <div className="rounded-xl border border-white/10 bg-neutral-900 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-sm font-black text-white">عقود الرعاية والإعلانات</span>
                  {!unlocks.sponsorship.unlocked && (
                    <span className="text-[11px] text-amber-300">🔒 {unlocks.sponsorship.requirementAr}</span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(['small', 'medium', 'big'] as Array<Exclude<SponsorTier, 'none'>>).map((tier, idx) => {
                    const spec = SPONSOR_CATALOG[tier];
                    const active = career.sponsorTier === tier;
                    const alreadyPast =
                      (tier === 'small' && (career.sponsorTier === 'medium' || career.sponsorTier === 'big')) ||
                      (tier === 'medium' && career.sponsorTier === 'big');
                    const canSign =
                      unlocks.sponsorship.unlocked &&
                      !active &&
                      !alreadyPast &&
                      (tier === 'small' ||
                        (tier === 'medium' && career.sponsorTier === 'small') ||
                        (tier === 'big' && career.sponsorTier === 'medium'));

                    return (
                      <div key={tier} className="flex flex-col justify-between rounded-xl border border-white/10 bg-neutral-950 p-3">
                        <div>
                          <div className="text-[10px] font-black text-amber-400">المستوى {idx + 1}</div>
                          <div className="font-display text-sm font-black text-white">{spec.nameAr}</div>
                          <div className="mt-1 text-xs text-neutral-300">{spec.perkAr}</div>
                        </div>
                        <button
                          type="button"
                          disabled={!canSign}
                          onClick={() => handleSignSponsor(tier)}
                          className={`mt-2.5 rounded-lg py-1.5 text-xs font-black ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : canSign
                              ? 'bg-red-600 text-white hover:bg-red-500'
                              : 'bg-neutral-800 text-neutral-500'
                          }`}
                        >
                          {active ? 'الراعي الحالي ✓' : alreadyPast ? 'مكتمل' : canSign ? 'توقيع العقد' : 'مقفل'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 6. TROPHY & MEDALS CABINET */}
          {modal === 'trophies' && (
            <div className="space-y-3">
              {/* Permanent Medals Tally */}
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center justify-between rounded-xl border border-amber-400/50 bg-amber-950/30 px-3 py-2.5">
                  <span className="text-xs font-black text-amber-200">🥇 ميداليات ذهبية</span>
                  <span className="font-mono-num text-lg font-black text-amber-300">{career.medals?.gold ?? 0}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-300/40 bg-slate-900/60 px-3 py-2.5">
                  <span className="text-xs font-black text-slate-200">🥈 ميداليات فضية</span>
                  <span className="font-mono-num text-lg font-black text-slate-100">{career.medals?.silver ?? 0}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-amber-700/50 bg-amber-950/20 px-3 py-2.5">
                  <span className="text-xs font-black text-amber-500">🥉 ميداليات برونزية</span>
                  <span className="font-mono-num text-lg font-black text-amber-400">{career.medals?.bronze ?? 0}</span>
                </div>
              </div>

              {/* Center Ballon d'Or Table */}
              <div className="rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-950/35 via-neutral-900 to-amber-950/35 p-3 text-center">
                <Crown className="mx-auto h-7 w-7 text-amber-400" />
                <div className="font-display text-sm font-black text-amber-300">منصة الكرة الذهبية (وسط الغرفة)</div>
                <div className="mt-1 text-xs text-neutral-300">
                  {career.trophies.filter((t) => t.shelf === 'ballondor').length > 0
                    ? `فزت بـ ${career.trophies.filter((t) => t.shelf === 'ballondor').length} كرة ذهبية!`
                    : 'تُمنح في نهاية الموسم لأفضل لاعب في الدوري بالأهداف والتقييم.'}
                </div>
              </div>

              {/* 3 Trophy Shelves */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { shelf: 'league' as const, title: 'رف بطولات الدوري' },
                  { shelf: 'cup' as const, title: 'رف كأس مصر' },
                  { shelf: 'africa' as const, title: 'رف أفريقيا والعالم' },
                ].map((sh) => {
                  const items = career.trophies.filter((t) => t.shelf === sh.shelf);
                  return (
                    <div key={sh.shelf} className="rounded-xl border border-white/10 bg-neutral-900 p-3">
                      <div className="mb-2 border-b border-white/10 pb-1.5 text-xs font-black text-amber-300">
                        {sh.title} ({items.length})
                      </div>
                      {items.length === 0 ? (
                        <div className="py-4 text-center text-[11px] text-neutral-500">لا توجد كؤوس بعد</div>
                      ) : (
                        <div className="space-y-1.5">
                          {items.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setSelectedTrophy(t)}
                              className="flex w-full items-center gap-2 rounded-lg border border-amber-400/30 bg-black/50 p-2 text-right hover:bg-neutral-800"
                            >
                              <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-bold text-white">{t.titleAr}</div>
                                <div className="text-[10px] text-neutral-400">{t.scoreLine}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedTrophy && (
                <div className="rounded-xl border border-amber-400/50 bg-neutral-900 p-3 text-xs">
                  <div className="font-display font-black text-amber-300">{selectedTrophy.titleAr}</div>
                  <div className="mt-1 text-neutral-200">
                    التاريخ: {selectedTrophy.wonDate} · الخصم: {selectedTrophy.opponentAr} · النتيجة: {selectedTrophy.scoreLine}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 7. CAR GARAGE */}
          {modal === 'cars' && (
            <div className="space-y-3">
              {lamboToast && (
                <div className="rounded-xl border border-amber-400 bg-amber-500/20 p-3 text-center text-xs font-black text-amber-200">
                  🏎️✨ تهانينا! وصلت بسيارة لامبورجيني الفاخرة إلى ستاد المباراة!
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CAR_CATALOG.map((car) => {
                  const owned = career.ownedCarIds.includes(car.id);
                  const equipped = career.equippedCarId === car.id;
                  const canBuy = ovr >= car.minOvr && career.coins >= car.price;
                  return (
                    <div key={car.id} className="flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900 p-3.5">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <Car className="h-5 w-5" style={{ color: car.colorHex }} />
                            <span className="font-display text-sm font-black text-white">{car.nameAr}</span>
                          </div>
                          <div className="mt-1 text-[11px] text-neutral-400">{car.badgeAr} · يتطلب OVR {car.minOvr}+</div>
                        </div>
                        <span className="font-mono-num text-xs font-black text-amber-300">
                          {car.price.toLocaleString()} 💰
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!owned && !canBuy}
                        onClick={() => handleBuyOrEquipCar(car.id)}
                        className={`mt-3 min-h-[36px] rounded-xl text-xs font-black ${
                          equipped
                            ? 'bg-emerald-600 text-white'
                            : owned
                            ? 'bg-neutral-700 text-white hover:bg-neutral-600'
                            : canBuy
                            ? 'bg-red-600 text-white hover:bg-red-500'
                            : 'bg-neutral-800 text-neutral-500'
                        }`}
                      >
                        {equipped
                          ? 'مستخدمة للوصول للاستاد ✓'
                          : owned
                          ? 'اختر هذه السيارة'
                          : ovr < car.minOvr
                          ? `يتطلب OVR ${car.minOvr}`
                          : `شراء (${car.price.toLocaleString()} 💰)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. NEWSPAPER */}
          {modal === 'news' && (
            <div className="space-y-2.5">
              {career.newsHistory.map((n, idx) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 ${
                    idx === 0 ? 'border-amber-400/45 bg-amber-950/20' : 'border-white/10 bg-neutral-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-amber-300">
                    <span className="flex items-center gap-1 font-bold">
                      <Newspaper className="h-3.5 w-3.5" />
                      صحيفة الكرة المصرية
                    </span>
                    <span>{n.dateLabel}</span>
                  </div>
                  <div className="mt-1 font-display text-sm font-black text-white">{n.headlineAr}</div>
                  <p className="mt-1 text-xs text-neutral-300">{n.bodyAr}</p>
                </div>
              ))}
            </div>
          )}

          {/* 9. FRIENDS 1v1 (STRICTLY SEPARATE FROM LEAGUE) */}
          {modal === 'friends' && (
            <div className="space-y-3">
              {!unlocks.friends.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">تحدي الأصدقاء مقفل</div>
                  <div className="mt-1 text-xs text-amber-300">{unlocks.friends.requirementAr}</div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-sky-400/35 bg-sky-950/25 p-3 text-xs">
                    <span>
                      سجلك في تحديات الأصدقاء ١ ضد ١: <strong className="text-emerald-400">{career.onlineRecord.won} فوز</strong> من{' '}
                      {career.onlineRecord.played} مباراة (منفصل تماماً عن جدول الدوري)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {career.friends.map((fr) => (
                      <div key={fr.id} className="flex flex-col justify-between rounded-xl border border-white/10 bg-neutral-900 p-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-display text-sm font-black text-white">{fr.nameAr}</span>
                            <span className="font-mono-num rounded bg-sky-600/30 px-2 py-0.5 text-xs font-black text-sky-300">
                              OVR {fr.ovr}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-neutral-400">
                            {fr.clubNameAr} · {fr.wins} فوز · {fr.goals} هدف
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onLaunchModeMatch('online', fr.id, fr.nameAr, fr.ovr);
                          }}
                          className="mt-3 flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-sky-600 text-xs font-black text-white hover:bg-sky-500"
                        >
                          <Swords className="h-4 w-4" />
                          <span>تحدي ١ ضد ١</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* 10. ACHIEVEMENTS */}
          {modal === 'achievements' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {career.achievements.map((ach) => (
                <div key={ach.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-neutral-900 p-3">
                  <div>
                    <div className="font-display text-sm font-black text-white">{ach.titleAr}</div>
                    <div className="text-[11px] text-neutral-400">{ach.descAr}</div>
                  </div>
                  <button
                    type="button"
                    disabled={!ach.unlocked || ach.claimed}
                    onClick={() =>
                      onUpdateCareer((prev) => ({
                        ...prev,
                        coins: prev.coins + ach.rewardCoins,
                        achievements: prev.achievements.map((a) => (a.id === ach.id ? { ...a, claimed: true } : a)),
                      }))
                    }
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-black ${
                      ach.claimed
                        ? 'bg-emerald-800/40 text-emerald-300'
                        : ach.unlocked
                        ? 'bg-amber-400 text-neutral-950'
                        : 'bg-neutral-800 text-neutral-500'
                    }`}
                  >
                    {ach.claimed ? 'تم ✓' : ach.unlocked ? `+${ach.rewardCoins} 💰` : `${ach.rewardCoins} 💰`}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 11. CALENDAR */}
          {modal === 'calendar' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3 text-xs">
                  <div className="font-black text-emerald-300">نهاية الأسبوع: الدوري المصري</div>
                  <div className="mt-1 text-neutral-300">
                    ماتشات الموسم: {career.leagueMatchesInSeason ?? 0} / {SEASON_LEAGUE_MATCHES}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3 text-xs">
                  <div className="font-black text-amber-300">منتصف الأسبوع: كأس مصر</div>
                  <div className="mt-1 text-neutral-300">{CUP_ROUND_LABELS[career.egyptCup.round]}</div>
                </div>
                <div className="rounded-xl border border-sky-500/35 bg-sky-950/20 p-3 text-xs">
                  <div className="font-black text-sky-300">الطقس المتوقع في الجولة</div>
                  <div className="mt-1 text-neutral-300">
                    {career.weatherSeason === 'rain' ? '🌧️ أمطار' : career.weatherSeason === 'fog' ? '🌫️ شبورة' : '☀️ مشمس'}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                {career.fixtures
                  .filter((f) => f.homeClubId === career.currentClubId || f.awayClubId === career.currentClubId)
                  .slice(Math.max(0, career.currentRound - 1), career.currentRound + 5)
                  .map((fix) => {
                    const hc = career.clubs.find((c) => c.id === fix.homeClubId);
                    const ac = career.clubs.find((c) => c.id === fix.awayClubId);
                    return (
                      <div key={fix.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs">
                        <span className="font-bold text-white">
                          <Calendar className="ml-1.5 inline h-3.5 w-3.5 text-red-400" />
                          الجولة {fix.round}: {hc?.shortAr} × {ac?.shortAr}
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          {fix.dateLabel} · {fix.stadiumAr}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* 12. COACH MESSAGES */}
          {modal === 'messages' && (
            <div className="space-y-2">
              {career.coachMessages.map((msg) => (
                <div
                  key={msg.id}
                  onClick={() =>
                    onUpdateCareer((p) => ({
                      ...p,
                      coachMessages: p.coachMessages.map((m) => (m.id === msg.id ? { ...m, read: true } : m)),
                    }))
                  }
                  className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                    msg.read ? 'border-white/10 bg-neutral-900' : 'border-amber-400/60 bg-amber-950/25'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 font-bold text-amber-300">
                      {msg.read ? <MailOpen className="h-3.5 w-3.5" /> : <Mail className="h-3.5 w-3.5" />}
                      {msg.senderAr}
                    </span>
                    <span className="text-neutral-400">{msg.dateLabel}</span>
                  </div>
                  <div className="mt-1 font-display text-sm font-black text-white">{msg.titleAr}</div>
                  <p className="mt-0.5 text-xs text-neutral-300">{msg.bodyAr}</p>
                </div>
              ))}
            </div>
          )}

          {/* 13. EUROPE CHALLENGE */}
          {modal === 'europe' && (
            <div className="space-y-3">
              {!unlocks.europe.unlocked ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-neutral-900 p-6 text-center">
                  <Lock className="mb-2 h-8 w-8 text-neutral-400" />
                  <div className="font-display text-base font-black text-white">أوروبا مقفلة حالياً</div>
                  <div className="mt-1 text-xs text-amber-300">{unlocks.europe.requirementAr}</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {EUROPE_CLUBS_SEED.map((eu) => (
                    <div key={eu.id} className="flex flex-col justify-between rounded-xl border border-amber-400/40 bg-neutral-900 p-3.5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-black text-white">{eu.nameAr}</span>
                          <Globe className="h-4 w-4 text-amber-400" />
                        </div>
                        <div className="mt-1 text-xs text-amber-300">OVR {eu.ovr} · {eu.stadiumAr}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchModeMatch('league', eu.id, eu.nameAr, eu.ovr);
                        }}
                        className="mt-3 rounded-xl bg-amber-500 py-2 text-xs font-black text-neutral-950 hover:bg-amber-400"
                      >
                        مواجهة {eu.shortAr}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Info Bar */}
        <div className="flex shrink-0 items-center justify-between border-t border-white/10 bg-neutral-900 px-4 py-2 text-[11px] text-neutral-400">
          <span>
            <UserCheck className="ml-1 inline h-3.5 w-3.5 text-emerald-400" />
            {myClub.nameAr} · {getFameLabelAr(career.fameTier)}
          </span>
          <span>
            <Users className="ml-1 inline h-3.5 w-3.5 text-amber-300" />
            {career.followersCount.toLocaleString()} {isAr ? 'متابع' : 'Followers'}
          </span>
        </div>
      </div>
    </div>
  );
};
