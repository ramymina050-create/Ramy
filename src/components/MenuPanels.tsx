import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Check,
  Coins,
  Lock,
  Play,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ClubBadge } from '../game/clubBadges';
import stadSmallImg from '../assets/images/stadium_small_night_1797587882522.jpg';
import stadMedImg from '../assets/images/stadium_medium_night_1797587880336.jpg';
import stadCairoImg from '../assets/images/stadium_cairo_giant_1797587880210.jpg';
import {
  buyStoreBoot,
  buyStoreClubInfraItem,
  buyStoreKit,
  buyStoreTrainingItem,
  CELEBRATION_OPTIONS,
  EUROPE_CLUBS_SEED,
  getCareerUnlocks,
  getEligibleClubsForLevel,
  getNextLeagueOpponent,
  getSeasonalWeather,
  getUserFullAttributes,
  getUserOvr,
  isImportantScoutMatch,
  PROGRESSION_TIERS,
  renameOwnedClub,
  resolveYouthAcademyAction,
  restOneMatchRecovery,
  SEASON_LEAGUE_MATCHES,
  signStoreSponsorContract,
  STORE_BOOTS,
  STORE_BOOTS_10,
  STORE_CLUBS_10,
  STORE_KITS,
  STORE_KITS_10,
  STORE_PLAYERS,
  STORE_SPONSORS_10,
  STORE_STADIUMS,
  STORE_TRAINING_10,
} from '../game/careerStore';
import {
  CareerState,
  ControlLayout,
  FormationId,
  GraphicsQuality,
  LanguageMode,
  PostMatchMode,
  StoreTabId,
} from '../game/careerTypes';
import { CameraMode } from '../game/types';
import { menuMusic, MENU_SONGS } from '../game/menuMusic';
import { uiAudio } from '../game/uiAudio';

export type ActivePanelId = 'none' | 'play' | 'team' | 'league' | 'store' | 'tasks' | 'settings' | 'coins';

interface MenuPanelsProps {
  panel: ActivePanelId;
  career: CareerState;
  onClose: () => void;
  onUpdateCareer: (updater: (prev: CareerState) => CareerState) => void;
  onLaunchMatch: (
    opponentClubId: string,
    mode?: PostMatchMode,
    opponentNameOverride?: string,
    opponentOvrOverride?: number
  ) => void;
  onEditPlayer: () => void;
}

const STADIUM_IMAGE_MAP: Record<'small' | 'medium' | 'cairo', string> = {
  small: stadSmallImg,
  medium: stadMedImg,
  cairo: stadCairoImg,
};

export const MenuPanels: React.FC<MenuPanelsProps> = ({
  panel,
  career,
  onClose,
  onUpdateCareer,
  onLaunchMatch,
  onEditPlayer,
}) => {
  const isAr = career.language === 'ar';
  const [leagueTab, setLeagueTab] = useState<'table' | 'fixtures' | 'scorers'>('table');
  const [storeTab, setStoreTab] = useState<StoreTabId>('boots');
  const [teamTab, setTeamTab] = useState<'squad' | 'gear' | 'clubs'>('squad');
  const [swapSelectedId, setSwapSelectedId] = useState<string | null>(null);
  const [customClubInput, setCustomClubInput] = useState<string>(() => career.clubInfra?.customClubName || 'نادي مصر الجديدة');
  const [matchMode, setMatchMode] = useState<Exclude<PostMatchMode, 'online'>>(() =>
    career.isCupWeekNext && career.egyptCup.nextOpponentId ? 'cup' : 'league'
  );
  const [scoutOverlay, setScoutOverlay] = useState<{ oppId: string; mode: Exclude<PostMatchMode, 'online'>; name?: string; ovr?: number } | null>(null);
  const eligibleClubs = getEligibleClubsForLevel(career);
  const [selectedOppId, setSelectedOppId] = useState<string>(() => getNextLeagueOpponent(career).id);

  const sortedClubs = useMemo(() => {
    return [...career.clubs].sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      const gdA = a.gf - a.ga;
      const gdB = b.gf - b.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return b.ovr - a.ovr;
    });
  }, [career.clubs]);

  const sortedScorers = useMemo(() => {
    return [...career.scorers].sort((a, b) => b.goals - a.goals || b.assists - a.assists);
  }, [career.scorers]);

  if (panel === 'none') return null;

  const unlocks = getCareerUnlocks(career);
  const userAttrs = getUserFullAttributes(career);
  const userOvr = getUserOvr(career);
  const progLevel = career.progressionLevel ?? 1;
  const progSpec = PROGRESSION_TIERS[progLevel];

  const todayStr = new Date().toISOString().slice(0, 10);
  const canClaimDailyCoins = career.lastDailyClaimDate !== todayStr;
  const dayNum = Math.floor(Date.now() / 86400000);
  const dailyDealPlayer = STORE_PLAYERS[dayNum % STORE_PLAYERS.length];
  const dailyDealPrice = Math.round(dailyDealPlayer.price * 0.5);
  const dailyDealClaimed =
    career.dailyShopSeedDate === todayStr && career.dailyShopClaimedIds.includes(dailyDealPlayer.id);

  const buyCoinsAllowed = (price: number) => career.coins >= price;

  const handleSwapSquadMember = (memberId: string) => {
    if (!swapSelectedId) {
      setSwapSelectedId(memberId);
      return;
    }
    if (swapSelectedId === memberId) {
      setSwapSelectedId(null);
      return;
    }
    const a = career.squad.find((m) => m.id === swapSelectedId);
    const b = career.squad.find((m) => m.id === memberId);
    if (!a || !b || a.starter === b.starter) {
      setSwapSelectedId(memberId);
      return;
    }
    onUpdateCareer((prev) => ({
      ...prev,
      squad: prev.squad.map((m) => {
        if (m.id === a.id) return { ...m, starter: b.starter };
        if (m.id === b.id) return { ...m, starter: a.starter };
        return m;
      }),
    }));
    setSwapSelectedId(null);
  };

  const myClub =
    career.clubs.find((c) => c.id === career.currentClubId) ??
    EUROPE_CLUBS_SEED.find((c) => c.id === career.currentClubId) ??
    career.clubs[0];
  const selectedOpp =
    eligibleClubs.find((c) => c.id === selectedOppId) ??
    eligibleClubs[0] ??
    career.clubs[1];
  const equippedStad = STORE_STADIUMS.find((s) => s.id === career.equippedStadiumId) ?? STORE_STADIUMS[0];
  const seasonWeather = getSeasonalWeather(career.currentRound);

  const triggerMatchStart = (
    oppId: string,
    mode: Exclude<PostMatchMode, 'online'>,
    oppName?: string,
    oppOvr?: number
  ) => {
    if (career.injuredMatchesLeft > 0) return;
    if (isImportantScoutMatch(career, oppId, mode)) {
      setScoutOverlay({ oppId, mode, name: oppName, ovr: oppOvr });
      window.setTimeout(() => {
        setScoutOverlay(null);
        onLaunchMatch(oppId, mode, oppName, oppOvr);
      }, 2400);
      return;
    }
    onLaunchMatch(oppId, mode, oppName, oppOvr);
  };

  const panelTitle: Record<Exclude<ActivePanelId, 'none'>, string> = {
    play: isAr ? 'تجهيز المباراة' : 'Match Setup',
    team: isAr ? 'فريقي والتشكيل' : 'My Team & Squad',
    league: isAr ? 'الدوري المصري الممتاز' : 'Egyptian Premier League',
    store: isAr ? 'المتجر' : 'Store',
    tasks: isAr ? 'المهام اليومية' : 'Daily Tasks',
    settings: isAr ? 'الإعدادات' : 'Settings',
    coins: isAr ? 'رصيد العملات' : 'Coins Bank',
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/88 p-2 sm:p-4"
    >
      {scoutOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="max-w-md rounded-2xl border-2 border-amber-400 bg-neutral-950 p-6 text-center shadow-2xl">
            <div className="text-3xl">👀</div>
            <div className="mt-2 font-display text-lg font-black text-amber-300">
              {isAr ? 'تنبيه كشاف عالمي!' : 'Global Scout Alert!'}
            </div>
            <p className="mt-1.5 text-sm font-bold text-white">
              {isAr
                ? 'مدرب ريال مدريد (كارلو أنشيلوتي) حاضر في المدرجات لمتابعتك اليوم — قدّم أفضل ما لديك!'
                : 'European Scout is watching your performance live today!'}
            </p>
          </div>
        </div>
      )}
      <div className="flex max-h-[94%] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-950/95 text-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-neutral-900/90 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-base font-black text-white sm:text-lg">
              {panelTitle[panel]}
            </span>
            <span className="font-mono-num flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-xs font-extrabold text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              {career.coins.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {/* 1. PLAY / MATCH SETUP */}
          {panel === 'play' && (
            <div className="space-y-3.5">
              {/* Progression Level & Season Progress */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-950/30 via-neutral-900 to-emerald-950/30 px-3 py-2">
                <div>
                  <div className="font-display text-xs font-black text-amber-300">{progSpec.nameAr}</div>
                  <div className="text-[11px] text-neutral-300">{progSpec.tierDescAr}</div>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-black">
                  <span className="font-mono-num rounded-lg bg-emerald-600/30 px-2.5 py-1 text-emerald-300">
                    سلسلة الفوز: {career.consecutiveLevelWins ?? 0} / 3
                  </span>
                  <span className="font-mono-num rounded-lg bg-sky-600/25 px-2.5 py-1 text-sky-300">
                    ماتشات الدوري: {career.leagueMatchesInSeason ?? 0} / {SEASON_LEAGUE_MATCHES}
                  </span>
                </div>
              </div>

              {/* Match Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMatchMode('league')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                      matchMode === 'league' ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    {isAr ? `الدوري (جولة ${career.currentRound})` : `League R${career.currentRound}`}
                  </button>
                  <button
                    type="button"
                    disabled={!unlocks.cup.unlocked || !career.egyptCup.nextOpponentId}
                    onClick={() => setMatchMode('cup')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                      matchMode === 'cup'
                        ? 'bg-amber-500 text-neutral-950'
                        : 'bg-neutral-800 text-neutral-300 disabled:opacity-45'
                    }`}
                  >
                    {isAr ? 'كأس مصر 🏆' : 'Egypt Cup'}
                  </button>
                  <button
                    type="button"
                    disabled={!unlocks.nationalTeam.unlocked || career.nationalTeam.tournament === 'completed'}
                    onClick={() => setMatchMode('national')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                      matchMode === 'national'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-800 text-neutral-300 disabled:opacity-45'
                    }`}
                  >
                    {isAr ? 'منتخب مصر 🇪🇬' : 'Egypt NT'}
                  </button>
                  <button
                    type="button"
                    disabled={!career.cafChampions?.unlocked || !career.cafChampions.knockoutOpponentId}
                    onClick={() => setMatchMode('caf')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                      matchMode === 'caf'
                        ? 'bg-purple-600 text-white'
                        : 'bg-neutral-800 text-neutral-300 disabled:opacity-45'
                    }`}
                  >
                    أبطال أفريقيا 🌍
                  </button>
                  <button
                    type="button"
                    disabled={!career.clubWorldCup?.unlocked || !career.clubWorldCup.knockoutOpponentId}
                    onClick={() => setMatchMode('cwc')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                      matchMode === 'cwc'
                        ? 'bg-sky-500 text-neutral-950'
                        : 'bg-neutral-800 text-neutral-300 disabled:opacity-45'
                    }`}
                  >
                    كأس العالم للأندية 👑
                  </button>
                </div>

                {/* Weather Forecast Chip */}
                <span className="rounded-lg border border-white/10 bg-neutral-900 px-2.5 py-1 text-[11px] font-bold text-sky-300">
                  {seasonWeather === 'rain'
                    ? isAr ? '🌧️ طقس اليوم: أمطار' : '🌧️ Rainy'
                    : seasonWeather === 'fog'
                    ? isAr ? '🌫️ طقس اليوم: شبورة' : '🌫️ Foggy'
                    : isAr ? '☀️ طقس اليوم: مشمس' : '☀️ Sunny'}
                </span>
              </div>

              {/* Injury / Fatigue Gate */}
              {career.injuredMatchesLeft > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/60 bg-red-950/35 p-3">
                  <div className="text-xs font-bold text-red-200">
                    🏥 أنت مصاب لمدة {career.injuredMatchesLeft} مباراة — اضغط راحة واستشفاء لتتمكن من دخول الملعب!
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateCareer((prev) => restOneMatchRecovery(prev))}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-500"
                  >
                    راحة واستشفاء طبي
                  </button>
                </div>
              ) : career.isTired ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-amber-950/30 p-2.5 text-xs text-amber-200">
                  <span>⚡ أنت مرهق بعد ٥ مباريات متتالية! اللعب الآن يسبب إصابة مباراتين.</span>
                  <button
                    type="button"
                    onClick={() => onUpdateCareer((prev) => restOneMatchRecovery(prev))}
                    className="rounded-lg bg-emerald-600 px-3 py-1 font-black text-white"
                  >
                    استشفاء سريع
                  </button>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {/* User Team */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-red-500/40 bg-red-950/25 p-3 text-center">
                  <span className="mb-1 text-[11px] font-bold text-red-300">
                    {matchMode === 'national'
                      ? 'منتخب مصر (القميص الأحمر #10)'
                      : isAr
                      ? `فريقك (#${career.player.jerseyNumber})`
                      : 'Your Club'}
                  </span>
                  <div className="font-display text-lg font-black text-white">
                    {matchMode === 'national' ? 'منتخب مصر' : myClub.nameAr}
                  </div>
                  <div className="font-mono-num mt-1 text-xs font-bold text-amber-300">OVR {userAttrs.ovr}</div>
                </div>

                {/* Stadium Preview */}
                <div className="relative overflow-hidden rounded-xl border border-white/15 bg-neutral-900 p-3 text-center">
                  <img
                    src={STADIUM_IMAGE_MAP[equippedStad.imageKey]}
                    alt={equippedStad.nameAr}
                    className="absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                  <div className="relative z-10 flex h-full flex-col items-center justify-center">
                    <span className="text-[11px] font-bold text-emerald-300">
                      {matchMode === 'cup'
                        ? `كأس مصر (${career.egyptCup.round})`
                        : matchMode === 'national'
                        ? 'مباراة دولية رسمية'
                        : matchMode === 'caf'
                        ? 'دوري أبطال أفريقيا'
                        : matchMode === 'cwc'
                        ? 'كأس العالم للأندية'
                        : isAr
                        ? `الجولة ${career.currentRound}`
                        : `Round ${career.currentRound}`}
                    </span>
                    <div className="font-display text-base font-black text-white">VS</div>
                    <div className="mt-1 text-xs font-bold text-neutral-200">
                      {matchMode === 'cup' && career.egyptCup.round === 'FINAL'
                        ? 'ستاد القاهرة (٧٥ ألف - ليل)'
                        : equippedStad.nameAr}
                    </div>
                  </div>
                </div>

                {/* Opponent Team */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-blue-500/40 bg-blue-950/25 p-3 text-center">
                  <span className="mb-1 text-[11px] font-bold text-blue-300">
                    {isAr ? 'المنافس' : 'Opponent'}
                  </span>
                  <div className="font-display text-lg font-black text-white">
                    {matchMode === 'cup'
                      ? career.egyptCup.nextOpponentNameAr ?? selectedOpp.nameAr
                      : matchMode === 'national'
                      ? career.nationalTeam.nextOpponentNameAr
                      : matchMode === 'caf'
                      ? career.cafChampions.knockoutOpponentNameAr ?? 'الوداد البيضاوي'
                      : matchMode === 'cwc'
                      ? career.clubWorldCup.knockoutOpponentNameAr ?? 'ريال مدريد'
                      : selectedOpp.nameAr}
                  </div>
                  <div className="font-mono-num mt-1 text-xs font-bold text-amber-300">
                    OVR{' '}
                    {matchMode === 'national'
                      ? career.nationalTeam.nextOpponentOvr
                      : matchMode === 'cup'
                      ? 74
                      : matchMode === 'caf'
                      ? career.cafChampions.knockoutOpponentOvr
                      : matchMode === 'cwc'
                      ? career.clubWorldCup.knockoutOpponentOvr
                      : selectedOpp.ovr}
                  </div>
                </div>
              </div>

              {/* Pick Opponent Club (League mode — filtered strictly by Progression Level 1..5!) */}
              {matchMode === 'league' && (
                <div>
                  <h3 className="mb-2 text-xs font-extrabold text-neutral-300">
                    {progLevel === 5
                      ? 'عمالقة المستوى ٥ (الأهلي / الزمالك / بيراميدز فقط)'
                      : `اختر المنافس (${progSpec.nameAr})`}
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {eligibleClubs.map((club) => {
                      const active = club.id === selectedOpp.id;
                      return (
                        <button
                          key={club.id}
                          type="button"
                          onClick={() => setSelectedOppId(club.id)}
                          className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-right transition-colors ${
                            active
                              ? 'border-red-500 bg-red-600/20 text-white'
                              : 'border-white/10 bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <ClubBadge clubId={club.id} clubName={club.nameAr} size={30} className="shrink-0" />
                            <span className="truncate text-xs font-bold">{club.nameAr}</span>
                          </div>
                          <span className="font-mono-num shrink-0 rounded-lg bg-amber-500/20 px-2 py-0.5 text-sm font-black text-amber-300">
                            {club.ovr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={career.injuredMatchesLeft > 0}
                onClick={() => {
                  if (matchMode === 'cup' && career.egyptCup.nextOpponentId) {
                    triggerMatchStart(
                      career.egyptCup.nextOpponentId,
                      'cup',
                      career.egyptCup.nextOpponentNameAr ?? undefined,
                      career.egyptCup.round === 'FINAL' ? 83 : 74
                    );
                  } else if (matchMode === 'national') {
                    triggerMatchStart(
                      'nt_opp',
                      'national',
                      career.nationalTeam.nextOpponentNameAr,
                      career.nationalTeam.nextOpponentOvr
                    );
                  } else if (matchMode === 'caf' && career.cafChampions.knockoutOpponentId) {
                    triggerMatchStart(
                      career.cafChampions.knockoutOpponentId,
                      'caf',
                      career.cafChampions.knockoutOpponentNameAr ?? undefined,
                      career.cafChampions.knockoutOpponentOvr
                    );
                  } else if (matchMode === 'cwc' && career.clubWorldCup.knockoutOpponentId) {
                    triggerMatchStart(
                      career.clubWorldCup.knockoutOpponentId,
                      'cwc',
                      career.clubWorldCup.knockoutOpponentNameAr ?? undefined,
                      career.clubWorldCup.knockoutOpponentOvr
                    );
                  } else {
                    triggerMatchStart(selectedOpp.id, 'league');
                  }
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 text-sm font-black text-white shadow-lg hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500"
              >
                <Play className="h-5 w-5" />
                <span>
                  {career.injuredMatchesLeft > 0
                    ? isAr ? 'أنت مصاب — اضغط راحة أولاً' : 'Injured — Rest First'
                    : isAr ? 'دخول الملعب وبدء المباراة' : 'Enter Pitch & Start Match'}
                </span>
              </button>
            </div>
          )}

          {/* 2. MY TEAM */}
          {panel === 'team' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {[
                    { id: 'squad' as const, ar: 'التشكيل (11)', en: 'Squad' },
                    { id: 'gear' as const, ar: 'الأطقم والأحذية', en: 'Gear' },
                    { id: 'clubs' as const, ar: 'عروض الأندية', en: 'Club Career' },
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

                {/* Formation Switcher */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-neutral-400">{isAr ? 'الخطة:' : 'Formation:'}</span>
                  {(['4-3-3', '4-4-2', '3-5-2'] as FormationId[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onUpdateCareer((prev) => ({ ...prev, formation: f }))}
                      className={`font-mono-num rounded-md px-2.5 py-1 text-xs font-black ${
                        career.formation === f ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {teamTab === 'squad' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-neutral-900/70 p-2.5">
                    <div className="mb-2 text-xs font-extrabold text-emerald-400">
                      {isAr ? 'الأساسيين (اضغط لاعب ثم بديل للتبديل)' : 'Starters (Tap to swap)'}
                    </div>
                    <div className="space-y-1.5">
                      {career.squad
                        .filter((m) => m.starter)
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSwapSquadMember(m.id)}
                            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-right ${
                              swapSelectedId === m.id
                                ? 'border-amber-400 bg-amber-500/20'
                                : m.isUser
                                ? 'border-red-500/60 bg-red-950/35'
                                : 'border-white/10 bg-neutral-950/70 hover:bg-neutral-800'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                                {m.position}
                              </span>
                              <span className="text-xs font-bold text-white">
                                {m.nameAr} {m.isUser ? (isAr ? '(أنت)' : '(You)') : ''}
                              </span>
                            </div>
                            <span className="font-mono-num text-xs font-black text-emerald-400">{m.ovr}</span>
                          </button>
                        ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-neutral-900/70 p-2.5">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-neutral-300">
                      <ArrowLeftRight className="h-3.5 w-3.5 text-amber-400" />
                      <span>{isAr ? 'الاحتياط والنجوم الجدد' : 'Bench & Signings'}</span>
                    </div>
                    <div className="space-y-1.5">
                      {career.squad
                        .filter((m) => !m.starter)
                        .map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSwapSquadMember(m.id)}
                            className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-right ${
                              swapSelectedId === m.id
                                ? 'border-amber-400 bg-amber-500/20'
                                : 'border-white/10 bg-neutral-950/70 hover:bg-neutral-800'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-black text-neutral-300">
                                {m.position}
                              </span>
                              <span className="text-xs font-bold text-white">{m.nameAr}</span>
                            </div>
                            <span className="font-mono-num text-xs font-black text-amber-300">{m.ovr}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {teamTab === 'gear' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-neutral-900 p-3">
                    <h4 className="mb-2 text-xs font-extrabold text-white">{isAr ? 'الأطقم المملوكة' : 'Owned Kits'}</h4>
                    <div className="space-y-1.5">
                      {STORE_KITS.filter((k) => career.ownedKitIds.includes(k.id)).map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => onUpdateCareer((p) => ({ ...p, equippedKitId: k.id }))}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold ${
                            career.equippedKitId === k.id ? 'border-red-500 bg-red-600/20' : 'border-white/10 bg-neutral-950'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-4 w-4 rounded border border-white/30" style={{ backgroundColor: k.kit.primaryHex }} />
                            <span>{isAr ? k.nameAr : k.nameEn}</span>
                          </div>
                          {career.equippedKitId === k.id && <Check className="h-4 w-4 text-emerald-400" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-neutral-900 p-3">
                    <h4 className="mb-2 text-xs font-extrabold text-white">{isAr ? 'الأحذية المملوكة' : 'Owned Boots'}</h4>
                    <div className="space-y-1.5">
                      {STORE_BOOTS.filter((b) => career.ownedBootIds.includes(b.id)).map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onUpdateCareer((p) => ({ ...p, equippedBootId: b.id }))}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold ${
                            career.equippedBootId === b.id ? 'border-red-500 bg-red-600/20' : 'border-white/10 bg-neutral-950'
                          }`}
                        >
                          <span>
                            {isAr ? b.nameAr : b.nameEn} {b.boostValue > 0 ? `(+${b.boostValue} ${b.boostStat})` : ''}
                          </span>
                          {career.equippedBootId === b.id && <Check className="h-4 w-4 text-emerald-400" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {teamTab === 'clubs' && (
                <div className="space-y-2">
                  <p className="text-xs text-neutral-300">
                    {isAr
                      ? `مستواك الحالي: ${career.level} (${career.xp} XP) — حقق الانتصارات لفتح عروض أندية الدرجة الثانية ثم عمالقة الدوري الممتاز!`
                      : `Current Level: ${career.level} (${career.xp} XP) — Win matches to unlock Second Division & Premier League giant clubs!`}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {career.clubs.map((club) => {
                      const reqLevel = club.tier === 'youth' ? 1 : club.tier === 'second' ? 3 : 5;
                      const unlocked = career.level >= reqLevel;
                      const isCurrent = career.currentClubId === club.id;
                      return (
                        <button
                          key={club.id}
                          type="button"
                          disabled={!unlocked || isCurrent}
                          onClick={() => onUpdateCareer((p) => ({ ...p, currentClubId: club.id }))}
                          className={`flex items-center justify-between rounded-xl border p-2.5 text-right ${
                            isCurrent
                              ? 'border-red-500 bg-red-600/20'
                              : unlocked
                              ? 'border-white/15 bg-neutral-900 hover:bg-neutral-800'
                              : 'border-white/5 bg-neutral-950 opacity-50'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-extrabold text-white">{club.nameAr}</div>
                            <div className="text-[10px] text-neutral-400">
                              {unlocked ? `OVR ${club.ovr}` : isAr ? `يفتح عند المستوى ${reqLevel}` : `Unlocks Lv.${reqLevel}`}
                            </div>
                          </div>
                          {!unlocked ? (
                            <Lock className="h-4 w-4 text-neutral-500" />
                          ) : isCurrent ? (
                            <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold">ناديي</span>
                          ) : (
                            <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold">انتقال</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. EGYPTIAN PREMIER LEAGUE */}
          {panel === 'league' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {[
                    { id: 'table' as const, ar: 'جدول الترتيب (18)', en: 'Standings (18)' },
                    { id: 'fixtures' as const, ar: 'المباريات القادمة', en: 'Fixtures' },
                    { id: 'scorers' as const, ar: 'الهدافون والصناع', en: 'Top Scorers' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setLeagueTab(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                        leagueTab === t.id ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {isAr ? t.ar : t.en}
                    </button>
                  ))}
                </div>

                {leagueTab === 'table' && (
                  <div className="flex items-center gap-3 text-[10px] font-bold">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      {isAr ? 'أول ٢: دوري الأبطال' : 'Top 2: Champions League'}
                    </span>
                    <span className="flex items-center gap-1 text-red-400">
                      <span className="h-2 w-2 rounded-full bg-red-400" />
                      {isAr ? 'آخر ٣: الهبوط' : 'Bottom 3: Relegation'}
                    </span>
                  </div>
                )}
              </div>

              {leagueTab === 'table' && (
                <div className="overflow-x-auto rounded-xl border border-white/10 bg-neutral-900/70">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-white/10 bg-neutral-900 text-[11px] text-neutral-400">
                      <tr>
                        <th className="px-2.5 py-2">#</th>
                        <th className="px-2.5 py-2">{isAr ? 'النادي' : 'Club'}</th>
                        <th className="px-2 py-2 text-center">P</th>
                        <th className="px-2 py-2 text-center">W</th>
                        <th className="px-2 py-2 text-center">D</th>
                        <th className="px-2 py-2 text-center">L</th>
                        <th className="px-2 py-2 text-center">GF</th>
                        <th className="px-2 py-2 text-center">GA</th>
                        <th className="px-2.5 py-2 text-center font-black text-amber-300">PTS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {sortedClubs.map((club, idx) => {
                        const isMine = club.id === career.currentClubId;
                        const isAcl = idx < 2;
                        const isRel = idx >= sortedClubs.length - 3;
                        return (
                          <tr
                            key={club.id}
                            className={
                              isMine
                                ? 'bg-red-600/25 font-black text-white'
                                : isAcl
                                ? 'bg-emerald-950/25'
                                : isRel
                                ? 'bg-red-950/15'
                                : ''
                            }
                          >
                            <td className="font-mono-num px-2.5 py-1.5">
                              <span
                                className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-black ${
                                  isAcl
                                    ? 'bg-emerald-600 text-white'
                                    : isRel
                                    ? 'bg-red-700 text-white'
                                    : 'text-neutral-300'
                                }`}
                              >
                                {idx + 1}
                              </span>
                            </td>
                            <td className="px-2.5 py-1.5">
                              <div className="flex items-center gap-2">
                                <ClubBadge clubId={club.id} clubName={club.nameAr} size={24} />
                                <span>
                                  {isAr ? club.nameAr : club.nameEn}{' '}
                                  <span className="font-mono-num text-amber-300">- {club.ovr}</span>
                                </span>
                              </div>
                            </td>
                            <td className="font-mono-num px-2 py-1.5 text-center">{club.played}</td>
                            <td className="font-mono-num px-2 py-1.5 text-center">{club.won}</td>
                            <td className="font-mono-num px-2 py-1.5 text-center">{club.drawn}</td>
                            <td className="font-mono-num px-2 py-1.5 text-center">{club.lost}</td>
                            <td className="font-mono-num px-2 py-1.5 text-center">{club.gf}</td>
                            <td className="font-mono-num px-2 py-1.5 text-center">{club.ga}</td>
                            <td className="font-mono-num px-2.5 py-1.5 text-center font-black text-amber-300">
                              {club.pts}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {leagueTab === 'fixtures' && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {career.fixtures
                    .filter((f) => f.round === career.currentRound || f.round === career.currentRound + 1)
                    .slice(0, 12)
                    .map((fix) => {
                      const hc = career.clubs.find((c) => c.id === fix.homeClubId);
                      const ac = career.clubs.find((c) => c.id === fix.awayClubId);
                      const involvesMe = fix.homeClubId === career.currentClubId || fix.awayClubId === career.currentClubId;
                      return (
                        <div
                          key={fix.id}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                            involvesMe ? 'border-red-500/60 bg-red-950/25' : 'border-white/10 bg-neutral-900'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 font-bold text-white">
                              <ClubBadge clubId={fix.homeClubId} clubName={hc?.nameAr} size={18} />
                              <span>{hc?.shortAr}</span>
                              <span className="text-neutral-400">VS</span>
                              <ClubBadge clubId={fix.awayClubId} clubName={ac?.nameAr} size={18} />
                              <span>{ac?.shortAr}</span>
                            </div>
                            <div className="text-[10px] text-neutral-400">
                              {isAr ? `الجولة ${fix.round}` : `R${fix.round}`} · {fix.dateLabel} · {fix.stadiumAr}
                            </div>
                          </div>
                          {fix.played ? (
                            <span className="font-mono-num rounded bg-neutral-800 px-2 py-1 font-black text-amber-300">
                              {fix.homeScore} - {fix.awayScore}
                            </span>
                          ) : involvesMe ? (
                            <button
                              type="button"
                              onClick={() => {
                                const oppId = fix.homeClubId === career.currentClubId ? fix.awayClubId : fix.homeClubId;
                                onLaunchMatch(oppId);
                              }}
                              className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-black text-white hover:bg-red-500"
                            >
                              {isAr ? 'العب' : 'Play'}
                            </button>
                          ) : (
                            <span className="text-[10px] text-neutral-500">{isAr ? 'قريباً' : 'Soon'}</span>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {leagueTab === 'scorers' && (
                <div className="overflow-hidden rounded-xl border border-white/10 bg-neutral-900/70">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-white/10 bg-neutral-900 text-[11px] text-neutral-400">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">{isAr ? 'اللاعب' : 'Player'}</th>
                        <th className="px-3 py-2">{isAr ? 'النادي' : 'Club'}</th>
                        <th className="px-3 py-2 text-center">{isAr ? 'أهداف' : 'Goals'}</th>
                        <th className="px-3 py-2 text-center">{isAr ? 'أسيست' : 'Assists'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {sortedScorers.map((sc, i) => (
                        <tr key={sc.id} className={sc.id === 'sc_user' ? 'bg-red-600/25 font-black' : ''}>
                          <td className="font-mono-num px-3 py-2">
                            {i === 0 ? '👑 1' : i + 1}
                          </td>
                          <td className="px-3 py-2 font-bold text-white">
                            {sc.nameAr} {i === 0 && <span className="mr-1 text-[10px] text-amber-300">الهداف</span>}
                          </td>
                          <td className="px-3 py-2 text-neutral-300">{sc.clubNameAr}</td>
                          <td className="font-mono-num px-3 py-2 text-center font-black text-emerald-400">{sc.goals}</td>
                          <td className="font-mono-num px-3 py-2 text-center font-bold text-amber-300">{sc.assists}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 4. STORE (5 SEQUENTIAL SECTIONS x 10 ITEMS = 50 ITEMS) */}
          {panel === 'store' && (
            <div className="space-y-3">
              {/* Daily Rotating 50% Discount Deal */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-950/40 via-neutral-900 to-red-950/35 p-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                    <Sparkles className="h-4 w-4" />
                    <span>{isAr ? 'عرض اليوم الخاص (خصم ٥٠٪)' : 'Daily 50% Flash Deal'}</span>
                  </div>
                  <div className="mt-0.5 text-sm font-black text-white">
                    {dailyDealPlayer.nameAr} ({dailyDealPlayer.position} · OVR {dailyDealPlayer.ovr})
                  </div>
                </div>
                <button
                  type="button"
                  disabled={
                    dailyDealClaimed ||
                    career.squad.some((s) => s.id === dailyDealPlayer.id) ||
                    career.coins < dailyDealPrice
                  }
                  onClick={() => {
                    onUpdateCareer((prev) => ({
                      ...prev,
                      coins: prev.coins - dailyDealPrice,
                      dailyShopSeedDate: todayStr,
                      dailyShopClaimedIds:
                        prev.dailyShopSeedDate === todayStr
                          ? [...prev.dailyShopClaimedIds, dailyDealPlayer.id]
                          : [dailyDealPlayer.id],
                      squad: [
                        ...prev.squad,
                        {
                          id: dailyDealPlayer.id,
                          nameAr: dailyDealPlayer.nameAr,
                          position: dailyDealPlayer.position,
                          ovr: dailyDealPlayer.ovr,
                          pac: dailyDealPlayer.pac,
                          sho: dailyDealPlayer.sho,
                          pas: dailyDealPlayer.pas,
                          dri: dailyDealPlayer.dri,
                          rarity: dailyDealPlayer.rarity,
                          starter: false,
                        },
                      ],
                    }));
                  }}
                  className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-neutral-950 hover:bg-amber-300 disabled:bg-neutral-800 disabled:text-neutral-400"
                >
                  {career.squad.some((s) => s.id === dailyDealPlayer.id)
                    ? isAr ? 'في فريقك ✓' : 'Owned'
                    : `${dailyDealPrice.toLocaleString()} 💰`}
                </button>
              </div>

              {/* 5 Store Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'boots' as const, ar: 'الأحذية (١٠)', en: 'BOOTS (10)' },
                  { id: 'kits' as const, ar: 'الملابس والأطقم (١٠)', en: 'KITS (10)' },
                  { id: 'training' as const, ar: 'التدريب والطاقة (١٠)', en: 'TRAINING (10)' },
                  { id: 'sponsors' as const, ar: 'عقود الرعاية (١٠)', en: 'SPONSORS (10)' },
                  { id: 'clubs' as const, ar: 'النادي والملعب (١٠)', en: 'CLUB & STADIUM (10)' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStoreTab(t.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black transition-colors ${
                      storeTab === t.id ? 'bg-red-600 text-white shadow' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                    }`}
                  >
                    {isAr ? t.ar : t.en}
                  </button>
                ))}
              </div>

              {/* 1. BOOTS (10) */}
              {storeTab === 'boots' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {STORE_BOOTS_10.map((b) => {
                    const owned = career.ownedBootIds.includes(b.id);
                    const equipped = career.equippedBootId === b.id;
                    const ovrLocked = Boolean(b.minOvr && userOvr < b.minOvr);
                    const affordable = buyCoinsAllowed(b.price);
                    return (
                      <div key={b.id} className="flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900 p-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-black text-neutral-300">
                              #{String(b.order).padStart(2, '0')}
                            </span>
                            <span className="rounded bg-emerald-600/30 px-2 py-0.5 text-[11px] font-black text-emerald-300">
                              {b.badgeText}
                            </span>
                          </div>
                          <div className="mt-1.5 font-display text-sm font-black text-white">{b.nameAr}</div>
                          {b.minOvr && (
                            <div className="mt-0.5 text-[11px] font-bold text-amber-300">يتطلب OVR {b.minOvr}+</div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!owned && (ovrLocked || !affordable)}
                          onClick={() => onUpdateCareer((prev) => buyStoreBoot(prev, b.id))}
                          className={`mt-3 min-h-[36px] w-full rounded-lg text-xs font-black ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                              ? 'bg-neutral-700 text-white hover:bg-neutral-600'
                              : !ovrLocked && affordable
                              ? 'bg-red-600 text-white hover:bg-red-500'
                              : 'cursor-not-allowed bg-neutral-800 text-neutral-500'
                          }`}
                        >
                          {equipped
                            ? 'مُجهّز الآن ✓'
                            : owned
                            ? 'ارتداء الحذاء'
                            : ovrLocked
                            ? `مقفل (OVR ${b.minOvr})`
                            : affordable
                            ? `${b.price.toLocaleString()} 💰`
                            : `رصيد غير كافٍ (${b.price.toLocaleString()})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 2. KITS (10) */}
              {storeTab === 'kits' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {STORE_KITS_10.map((k) => {
                    const owned = career.ownedKitIds.includes(k.id);
                    const equipped = career.equippedKitId === k.id;
                    const affordable = buyCoinsAllowed(k.price);
                    return (
                      <div key={k.id} className="flex flex-col justify-between rounded-xl border border-white/15 bg-neutral-900 p-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-14 w-12 shrink-0 items-center justify-center rounded-lg border-2 shadow"
                            style={{ backgroundColor: k.kit.primaryHex, borderColor: k.kit.trimHex }}
                          >
                            <Shield className="h-6 w-6" style={{ color: k.kit.trimHex }} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono-num text-[10px] font-black text-neutral-400">
                                #{String(k.order).padStart(2, '0')}
                              </span>
                              {k.badgeText && (
                                <span className="rounded bg-emerald-600/30 px-1.5 py-0.5 text-[10px] font-black text-emerald-300">
                                  {k.badgeText}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 truncate font-display text-sm font-black text-white">{k.nameAr}</div>
                            <div className="text-[11px] text-neutral-400">{k.kit.clubTag}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!owned && !affordable}
                          onClick={() => onUpdateCareer((prev) => buyStoreKit(prev, k.id))}
                          className={`mt-3 min-h-[36px] w-full rounded-lg text-xs font-black ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                              ? 'bg-neutral-700 text-white hover:bg-neutral-600'
                              : affordable
                              ? 'bg-red-600 text-white hover:bg-red-500'
                              : 'cursor-not-allowed bg-neutral-800 text-neutral-500'
                          }`}
                        >
                          {equipped
                            ? 'مُجهّز الآن ✓'
                            : owned
                            ? 'ارتداء الطقم'
                            : affordable
                            ? `${k.price.toLocaleString()} 💰`
                            : `رصيد غير كافٍ (${k.price.toLocaleString()})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 3. TRAINING & ENERGY (10) */}
              {storeTab === 'training' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STORE_TRAINING_10.map((tr) => {
                    const b = career.storeBuffs;
                    const alreadyActive =
                      (tr.effectKind === 'energy_drink' && b.energyDrinkActive) ||
                      (tr.effectKind === 'coach_pac' && b.coachPacBought) ||
                      (tr.effectKind === 'coach_sho' && b.coachShoBought) ||
                      (tr.effectKind === 'coach_dri' && b.coachDriBought) ||
                      (tr.effectKind === 'golden_ball' && b.goldenBallActive);
                    const disabledByContext =
                      (tr.effectKind === 'fast_heal' && career.injuredMatchesLeft <= 0) ||
                      alreadyActive ||
                      !buyCoinsAllowed(tr.price);

                    return (
                      <div key={tr.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-neutral-900 p-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-black text-neutral-300">
                              #{String(tr.order).padStart(2, '0')}
                            </span>
                            <span className="rounded bg-emerald-600/30 px-1.5 py-0.5 text-[10px] font-black text-emerald-300">
                              {tr.badgeText}
                            </span>
                          </div>
                          <div className="mt-1 font-display text-sm font-black text-white">{tr.nameAr}</div>
                          <div className="text-[11px] text-neutral-400">{tr.descAr}</div>
                        </div>

                        <button
                          type="button"
                          disabled={disabledByContext}
                          onClick={() => onUpdateCareer((prev) => buyStoreTrainingItem(prev, tr.id))}
                          className={`min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-black ${
                            alreadyActive
                              ? 'bg-emerald-700/60 text-emerald-200'
                              : disabledByContext
                              ? 'bg-neutral-800 text-neutral-500'
                              : 'bg-red-600 text-white hover:bg-red-500'
                          }`}
                        >
                          {alreadyActive
                            ? 'مفعّل ✓'
                            : tr.effectKind === 'fast_heal' && career.injuredMatchesLeft <= 0
                            ? 'للمصابين فقط'
                            : `${tr.price.toLocaleString()} 💰`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 4. SPONSORS CONTRACT (10 — STRICTLY 1 ACTIVE CONTRACT AT A TIME) */}
              {storeTab === 'sponsors' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-950/25 p-3 text-xs">
                    {career.activeSponsor ? (
                      <>
                        <div>
                          <div className="font-black text-amber-300">
                            الراعي الحالي: {career.activeSponsor.nameAr} ({career.activeSponsor.brandCode})
                          </div>
                          <div className="text-neutral-300">
                            العائد: +{career.activeSponsor.coinsPerMatch.toLocaleString()} عملة / مباراة · متبقي{' '}
                            <strong className="text-emerald-400">{career.activeSponsor.matchesRemaining}</strong> من{' '}
                            {career.activeSponsor.matchesTotal} مباراة
                          </div>
                        </div>
                        <span className="rounded-lg bg-emerald-600/30 px-2.5 py-1 font-black text-emerald-300">
                          عقد ساري (راعي واحد فقط)
                        </span>
                      </>
                    ) : (
                      <div className="font-bold text-neutral-200">
                        لا يوجد عقد رعاية نشط حالياً — اختر راعياً لتوقيع عقد رسمي والحصول على عملات في كل مباراة!
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {STORE_SPONSORS_10.map((sp) => {
                      const isActive = career.activeSponsor?.sponsorId === sp.id;
                      const lockedByActive = Boolean(career.activeSponsor && career.activeSponsor.matchesRemaining > 0 && !isActive);
                      const lockedByOvr = Boolean(sp.minOvr && userOvr < sp.minOvr);
                      const canSign = !isActive && !lockedByActive && !lockedByOvr;
                      return (
                        <div key={sp.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-neutral-900 p-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-black text-neutral-300">
                                #{String(sp.order).padStart(2, '0')}
                              </span>
                              <span className="rounded bg-emerald-600/30 px-1.5 py-0.5 text-[10px] font-black text-emerald-300">
                                +{sp.coinsPerMatch.toLocaleString()} 💰 × {sp.matchesTotal}م
                              </span>
                            </div>
                            <div className="mt-1 font-display text-sm font-black text-white">{sp.nameAr}</div>
                            <div className="text-[11px] text-neutral-300">{sp.perksAr}</div>
                            {sp.minOvr && (
                              <div className="text-[10px] font-bold text-amber-300">يتطلب OVR {sp.minOvr}+</div>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={!canSign}
                            onClick={() => onUpdateCareer((prev) => signStoreSponsorContract(prev, sp.id))}
                            className={`min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-black ${
                              isActive
                                ? 'bg-emerald-600 text-white'
                                : canSign
                                ? 'bg-amber-400 text-neutral-950 hover:bg-amber-300'
                                : 'bg-neutral-800 text-neutral-500'
                            }`}
                          >
                            {isActive
                              ? 'متعاقد ✓'
                              : lockedByActive
                              ? 'راعي نشط'
                              : lockedByOvr
                              ? `OVR ${sp.minOvr}`
                              : 'توقيع مجاناً'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5. CLUB & STADIUM (10 + RENAME + YOUTH ACADEMY) */}
              {storeTab === 'clubs' && (
                <div className="space-y-3">
                  {/* Custom Club Name Input */}
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-neutral-900 p-3">
                    <span className="text-xs font-black text-amber-300">اسم ناديك الخاص:</span>
                    <input
                      type="text"
                      value={customClubInput}
                      maxLength={22}
                      onChange={(e) => setCustomClubInput(e.target.value)}
                      placeholder="اكتب اسم ناديك..."
                      className="min-w-[160px] flex-1 rounded-lg border border-white/15 bg-neutral-950 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-amber-400"
                    />
                    {career.clubInfra?.customClubOwned && (
                      <button
                        type="button"
                        onClick={() => onUpdateCareer((prev) => renameOwnedClub(prev, customClubInput))}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-500"
                      >
                        تحديث الاسم
                      </button>
                    )}
                  </div>

                  {/* Pending Youth Academy Talent Offer */}
                  {career.clubInfra?.pendingYouthOffer && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/30 p-3">
                      <div>
                        <div className="text-xs font-black text-emerald-300">🌟 اكتشاف أسبوعي من أكاديمية الناشئين!</div>
                        <div className="text-sm font-black text-white">
                          {career.clubInfra.pendingYouthOffer.nameAr} ({career.clubInfra.pendingYouthOffer.position} · OVR{' '}
                          {career.clubInfra.pendingYouthOffer.ovr})
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdateCareer((prev) => resolveYouthAcademyAction(prev, 'recruit'))}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-500"
                        >
                          ضم للفريق
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateCareer((prev) => resolveYouthAcademyAction(prev, 'sell'))}
                          className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-neutral-950 hover:bg-amber-300"
                        >
                          بيع (+{career.clubInfra.pendingYouthOffer.sellPrice.toLocaleString()} 💰)
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {STORE_CLUBS_10.map((cs) => {
                      const owned = career.ownedStoreClubItems.includes(cs.id);
                      const affordable = buyCoinsAllowed(cs.price);
                      return (
                        <div key={cs.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-neutral-900 p-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-black text-neutral-300">
                                #{String(cs.order).padStart(2, '0')}
                              </span>
                              {cs.badgeText && (
                                <span className="rounded bg-emerald-600/30 px-1.5 py-0.5 text-[10px] font-black text-emerald-300">
                                  {cs.badgeText}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 font-display text-sm font-black text-white">{cs.nameAr}</div>
                            <div className="text-[11px] text-neutral-400">{cs.descAr}</div>
                          </div>

                          <button
                            type="button"
                            disabled={owned || !affordable}
                            onClick={() =>
                              onUpdateCareer((prev) =>
                                buyStoreClubInfraItem(prev, cs.id, cs.effectKind === 'buy_club' ? customClubInput : undefined)
                              )
                            }
                            className={`min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-black ${
                              owned
                                ? 'bg-emerald-600 text-white'
                                : affordable
                                ? 'bg-red-600 text-white hover:bg-red-500'
                                : 'bg-neutral-800 text-neutral-500'
                            }`}
                          >
                            {owned ? 'مملوك ✓' : `${cs.price.toLocaleString()} 💰`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. DAILY TASKS */}
          {panel === 'tasks' && (
            <div className="space-y-2.5">
              {career.tasks.map((task) => {
                const done = task.progress >= task.target;
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-neutral-900 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-black text-white">
                        {isAr ? task.titleAr : task.titleEn}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div dir="ltr" className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-800">
                          <div
                            className="h-full bg-gradient-to-r from-red-500 to-emerald-400"
                            style={{ width: `${Math.min(100, (task.progress / task.target) * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-neutral-300">
                          {task.progress}/{task.target}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!done || task.claimed}
                      onClick={() =>
                        onUpdateCareer((prev) => ({
                          ...prev,
                          coins: prev.coins + task.rewardCoins,
                          tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, claimed: true } : t)),
                        }))
                      }
                      className={`min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-black ${
                        task.claimed
                          ? 'bg-emerald-800/40 text-emerald-300'
                          : done
                          ? 'bg-amber-400 text-neutral-950 hover:bg-amber-300'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {task.claimed
                        ? isAr ? 'تم الاستلام' : 'Claimed'
                        : done
                        ? `+${task.rewardCoins} 💰`
                        : `${task.rewardCoins} 💰`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* 6. COINS MODAL */}
          {panel === 'coins' && (
            <div className="space-y-3 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/20">
                <Coins className="h-8 w-8 text-amber-300" />
              </div>
              <div className="font-mono-num text-3xl font-black text-amber-300">
                {career.coins.toLocaleString()}
              </div>
              <p className="text-xs text-neutral-300">
                {isAr
                  ? 'اكسب العملات من الفوز بالمباريات وإكمال المهام اليومية لشراء اللاعبين والأطقم والملاعب.'
                  : 'Earn coins by winning matches and completing daily tasks to buy players, kits, and stadiums.'}
              </p>

              <button
                type="button"
                disabled={!canClaimDailyCoins}
                onClick={() =>
                  onUpdateCareer((prev) => ({
                    ...prev,
                    coins: prev.coins + 250,
                    lastDailyClaimDate: todayStr,
                  }))
                }
                className={`mx-auto flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-6 text-xs font-black ${
                  canClaimDailyCoins
                    ? 'bg-amber-400 text-neutral-950 hover:bg-amber-300'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {canClaimDailyCoins
                    ? isAr ? 'استلام هدية اليوم (+250 عملة)' : 'Claim Daily Gift (+250 Coins)'
                    : isAr ? 'تم استلام هدية اليوم' : 'Daily Gift Claimed'}
                </span>
              </button>
            </div>
          )}

          {/* 7. SETTINGS */}
          {panel === 'settings' && (
            <div className="space-y-3">
              {/* Language */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 p-3">
                <span className="text-xs font-extrabold text-white">{isAr ? 'لغة اللعبة' : 'Game Language'}</span>
                <div className="flex gap-2">
                  {(['ar', 'en'] as LanguageMode[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onUpdateCareer((p) => ({ ...p, language: lang }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                        career.language === lang ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {lang === 'ar' ? 'العربية' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Camera Mode */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-neutral-900 p-3">
                <span className="text-xs font-extrabold text-white">{isAr ? 'زاوية الكاميرا' : 'Broadcast Camera'}</span>
                <div className="flex gap-1.5">
                  {([
                    { id: 'fifa' as CameraMode, ar: 'بث تلفزيوني واسعة', en: 'TV Broadcast' },
                    { id: 'hybrid' as CameraMode, ar: 'ذكية تلقائية', en: 'Dynamic TV' },
                    { id: 'pes' as CameraMode, ar: 'هجوم قريبة', en: 'Close Attack' },
                  ]).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onUpdateCareer((p) => ({ ...p, cameraMode: cam.id }))}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        career.cameraMode === cam.id ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {isAr ? cam.ar : cam.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Control Layout: Joystick vs D-Pad */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 p-3">
                <span className="text-xs font-extrabold text-white">{isAr ? 'أسلوب الحركة' : 'Control Layout'}</span>
                <div className="flex gap-2">
                  {([
                    { id: 'joystick' as ControlLayout, ar: 'عصا تحكم (Joystick)', en: 'Joystick' },
                    { id: 'dpad' as ControlLayout, ar: 'أسهم (D-Pad)', en: 'D-Pad' },
                  ]).map((ctl) => (
                    <button
                      key={ctl.id}
                      type="button"
                      onClick={() => onUpdateCareer((p) => ({ ...p, controlLayout: ctl.id }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                        career.controlLayout === ctl.id ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {isAr ? ctl.ar : ctl.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphics Quality */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 p-3">
                <span className="text-xs font-extrabold text-white">{isAr ? 'جودة الرسوم' : 'Graphics Quality'}</span>
                <div className="flex gap-2">
                  {([
                    { id: 'high' as GraphicsQuality, ar: 'عالية', en: 'High' },
                    { id: 'low' as GraphicsQuality, ar: 'خفيفة (توفير)', en: 'Smooth Low' },
                  ]).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onUpdateCareer((p) => ({ ...p, graphicsQuality: g.id }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                        career.graphicsQuality === g.id ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      {isAr ? g.ar : g.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* FIFA Soundtrack & Menu Music Settings */}
              <div className="rounded-xl border border-white/10 bg-neutral-900 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🎵</span>
                    <span className="text-xs font-extrabold text-white">
                      {isAr ? 'موسيقى القوائم (FIFA Soundtrack)' : 'Menu Music'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      uiAudio.playClick();
                      const next = !career.musicEnabled;
                      menuMusic.setMusicEnabled(next);
                      onUpdateCareer((p) => ({ ...p, musicEnabled: next }));
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black transition-colors ${
                      career.musicEnabled ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {career.musicEnabled ? (isAr ? 'مفعلة' : 'ON') : isAr ? 'معطلة' : 'OFF'}
                  </button>
                </div>

                {career.musicEnabled && (
                  <>
                    {/* Volume Slider / Buttons */}
                    <div className="flex items-center justify-between pt-1 border-t border-white/10 text-xs">
                      <span className="text-neutral-400">{isAr ? 'مستوى الصوت' : 'Volume'}</span>
                      <div className="flex gap-1.5">
                        {(['low', 'medium', 'high'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => {
                              uiAudio.playClick();
                              menuMusic.setVolumeLevel(lvl);
                              onUpdateCareer((p) => ({ ...p, musicVolume: lvl }));
                            }}
                            className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                              career.musicVolume === lvl ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                            }`}
                          >
                            {lvl === 'low' ? (isAr ? 'منخفض' : 'Low') : lvl === 'medium' ? (isAr ? 'متوسط' : 'Med') : isAr ? 'عالي' : 'High'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Choose Song (5 Tracks) */}
                    <div className="space-y-1.5 pt-1 border-t border-white/10">
                      <div className="text-[11px] font-bold text-neutral-400">
                        {isAr ? 'اختر أغنيتك المفضلة (تشغيل فردي أو دوري):' : 'Choose Song:'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {MENU_SONGS.map((song) => (
                          <button
                            key={song.id}
                            type="button"
                            onClick={() => {
                              uiAudio.playClick();
                              menuMusic.selectSong(song.id);
                              onUpdateCareer((p) => ({ ...p, selectedSongId: song.id }));
                            }}
                            className={`rounded-lg border px-2 py-1.5 text-right text-[11px] font-black ${
                              career.selectedSongId === song.id
                                ? 'border-amber-400 bg-amber-500/20 text-amber-300 shadow'
                                : 'border-white/10 bg-neutral-950/60 text-neutral-300 hover:bg-neutral-800'
                            }`}
                          >
                            <div>{song.id}. {isAr ? song.nameAr : song.nameEn}</div>
                            <div className="text-[9px] font-normal text-neutral-400 truncate">{song.genreAr}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* FIFA Button Sound Settings */}
              <div className="rounded-xl border border-white/10 bg-neutral-900 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🔊</span>
                    <span className="text-xs font-extrabold text-white">
                      {isAr ? 'صوت الأزرار (Button Sound)' : 'Button Sounds'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !career.buttonSoundEnabled;
                      uiAudio.setSoundEnabled(next);
                      if (next) uiAudio.playClick();
                      onUpdateCareer((p) => ({ ...p, buttonSoundEnabled: next }));
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black transition-colors ${
                      career.buttonSoundEnabled ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {career.buttonSoundEnabled ? (isAr ? 'مفعل' : 'ON') : isAr ? 'معطل' : 'OFF'}
                  </button>
                </div>

                {career.buttonSoundEnabled && (
                  <div className="flex items-center justify-between pt-1 border-t border-white/10 text-xs">
                    <span className="text-neutral-400">{isAr ? 'مستوى صوت الأزرار' : 'Button Volume'}</span>
                    <div className="flex gap-1.5">
                      {(['low', 'medium', 'high'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            uiAudio.setVolume(lvl);
                            uiAudio.playClick();
                            onUpdateCareer((p) => ({ ...p, buttonSoundVolume: lvl }));
                          }}
                          className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                            career.buttonSoundVolume === lvl ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          {lvl === 'low' ? (isAr ? 'منخفض' : 'Low') : lvl === 'medium' ? (isAr ? 'متوسط' : 'Med') : isAr ? 'عالي' : 'High'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sound & Vibration */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 p-3">
                  <span className="text-xs font-extrabold text-white">{isAr ? 'أصوات الملعب والكرة' : 'Match Audio'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      uiAudio.playClick();
                      onUpdateCareer((p) => ({ ...p, muted: !p.muted }));
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black ${
                      career.muted ? 'bg-neutral-800 text-neutral-400' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {career.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    <span>{career.muted ? (isAr ? 'مكتوم' : 'Muted') : isAr ? 'مفعل' : 'Active'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-neutral-900 p-3">
                  <span className="text-xs font-extrabold text-white">{isAr ? 'الاهتزاز (Haptic)' : 'Vibration'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      uiAudio.playClick();
                      onUpdateCareer((p) => ({ ...p, vibrationEnabled: !p.vibrationEnabled }));
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                      career.vibrationEnabled ? 'bg-emerald-600 text-white' : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {career.vibrationEnabled ? (isAr ? 'مفعل' : 'On') : isAr ? 'معطل' : 'Off'}
                  </button>
                </div>

                {/* Celebration Selector (Default: SIU - Cristiano) */}
                <div className="rounded-xl border border-amber-400/30 bg-neutral-900 p-3">
                  <div className="mb-2 text-xs font-extrabold text-amber-300">
                    {isAr ? 'احتفالية الهدف (Celebration)' : 'Goal Celebration'}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {CELEBRATION_OPTIONS.map((cel) => {
                      const active = (career.celebrationId ?? 'siuuu') === cel.id;
                      return (
                        <button
                          key={cel.id}
                          type="button"
                          onClick={() => {
                            uiAudio.playClick();
                            onUpdateCareer((p) => ({ ...p, celebrationId: cel.id }));
                          }}
                          className={`rounded-lg border px-2 py-1.5 text-right text-[11px] font-black transition-colors ${
                            active
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-white/10 bg-neutral-950 text-neutral-300 hover:bg-neutral-800'
                          }`}
                        >
                          <span className="ml-1">{cel.icon}</span>
                          {isAr ? cel.nameAr : cel.nameEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Edit Player */}
              <button
                type="button"
                onClick={onEditPlayer}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-neutral-800 text-xs font-black text-white hover:bg-neutral-700"
              >
                <Award className="h-4 w-4 text-red-400" />
                <span>{isAr ? 'تعديل شكل ومعلومات اللاعب' : 'Edit Player Appearance & Info'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
