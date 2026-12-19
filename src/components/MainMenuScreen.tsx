import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  Calendar,
  Car,
  CheckSquare,
  Coins,
  Crown,
  Dumbbell,
  Flag,
  Globe,
  Home,
  Lock,
  Mail,
  Newspaper,
  Play,
  Settings,
  ShoppingBag,
  Swords,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { ClubBadge, PremierLeagueBadge } from '../game/clubBadges';
import { PWAInstallButton } from './PWAInstallButton';
import stadCairoImg from '../assets/images/stadium_cairo_giant_1797587880210.jpg';
import {
  acceptClubOffer,
  computeClubRating,
  EUROPE_CLUBS_SEED,
  formatMarketValueEur,
  getCareerLevelProgress,
  getCareerUnlocks,
  getClubRatingDelta,
  getCoachMatchDecision,
  getFameLabelAr,
  getImportantMatchStatus,
  getNextLeagueOpponent,
  getOnlineRankInfo,
  getPlayerStars,
  getSortedStandings,
  getUserFullAttributes,
  isCoachTransferWindowOpen,
  PROGRESSION_TIERS,
  rejectClubOffer,
  SEASON_LEAGUE_MATCHES,
  startNewSeason,
  STORE_KITS,
} from '../game/careerStore';
import { CareerState, PostMatchMode } from '../game/careerTypes';
import { menuMusic } from '../game/menuMusic';
import { uiAudio } from '../game/uiAudio';
import { CareerModalId, CareerModals } from './CareerModals';
import { ActivePanelId, MenuPanels } from './MenuPanels';
import { PlayerPreview3D } from './PlayerPreview3D';
import { PostMatchFlow } from './PostMatchFlow';

interface MainMenuScreenProps {
  career: CareerState;
  onUpdateCareer: (updater: (prev: CareerState) => CareerState) => void;
  onLaunchMatch: (
    opponentClubId: string,
    mode?: PostMatchMode,
    opponentNameOverride?: string,
    opponentOvrOverride?: number
  ) => void;
  onOpenOnline: () => void;
  onEditPlayer: () => void;
}

function statBarColor(value: number): string {
  if (value >= 75) return 'bg-emerald-500';
  if (value >= 60) return 'bg-amber-400';
  return 'bg-red-500';
}

function statTextColor(value: number): string {
  if (value >= 75) return 'text-emerald-300';
  if (value >= 60) return 'text-amber-300';
  return 'text-red-300';
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  career,
  onUpdateCareer,
  onLaunchMatch,
  onOpenOnline,
  onEditPlayer,
}) => {
  const [activePanel, setActivePanel] = useState<ActivePanelId>('none');
  const [activeCareerModal, setActiveCareerModal] = useState<CareerModalId>('none');
  const [previewNationalKit, setPreviewNationalKit] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);
  const [showCoachCutscene, setShowCoachCutscene] = useState(false);

  const isAr = career.language === 'ar';
  const unlocks = getCareerUnlocks(career);
  const attrs = getUserFullAttributes(career);
  const sortedClubs = getSortedStandings(career.clubs);
  const myRank = sortedClubs.findIndex((c) => c.id === career.currentClubId) + 1;
  const leagueLeader = sortedClubs[0];
  const importantMatch = getImportantMatchStatus(career);
  const nextOpp = getNextLeagueOpponent(career);
  const myClub =
    career.clubs.find((c) => c.id === career.currentClubId) ??
    EUROPE_CLUBS_SEED.find((c) => c.id === career.currentClubId) ??
    career.clubs[0];

  const myClubRating = computeClubRating(career, myClub.id);
  const ratingDeltaInfo = getClubRatingDelta(career);
  const coachWindow = isCoachTransferWindowOpen(career.currentRound);
  const fitnessPct = Math.max(10, Math.min(100, Math.round(career.fitnessPct ?? 85)));
  const coachDecision = getCoachMatchDecision(career);
  const onlineRank = getOnlineRankInfo(career.onlinePoints ?? 0);

  const nationalKit = {
    primaryHex: '#c8102e',
    trimHex: '#ffffff',
    shortsHex: '#f8fafc',
    socksHex: '#111827',
    clubTag: 'مصر',
  };
  const equippedKit = previewNationalKit
    ? nationalKit
    : STORE_KITS.find((k) => k.id === career.equippedKitId)?.kit ?? myClub.kit;

  const unclaimedTasks = career.tasks.filter((t) => t.progress >= t.target && !t.claimed).length;
  const unreadMessages = career.coachMessages.filter((m) => !m.read).length;
  const hasLambo = career.equippedCarId === 'lamborghini' && career.ownedCarIds.includes('lamborghini');
  const hasTeamBus = Boolean(career.clubInfra?.teamBusOwned);
  const progLevel = career.progressionLevel ?? 1;
  const progSpec = PROGRESSION_TIERS[progLevel];

  interface SideMenuItem {
    id: string;
    ar: string;
    en: string;
    icon: React.ReactNode;
    locked?: boolean;
    lockHint?: string;
    badge?: number;
    onOpen: () => void;
  }

  const sideItems: SideMenuItem[] = [
    {
      id: 'league',
      ar: 'جدول الدوري',
      en: 'LEAGUE',
      icon: <Crown className="h-3.5 w-3.5" />,
      onOpen: () => setActivePanel('league'),
    },
    {
      id: 'training',
      ar: 'التدريب',
      en: 'TRAIN',
      icon: <Dumbbell className="h-3.5 w-3.5" />,
      locked: !unlocks.training.unlocked,
      lockHint: isAr ? unlocks.training.requirementAr : unlocks.training.requirementEn,
      onOpen: () => setActiveCareerModal('training'),
    },
    {
      id: 'cup',
      ar: 'كأس مصر',
      en: 'CUP',
      icon: <Trophy className="h-3.5 w-3.5" />,
      locked: !unlocks.cup.unlocked,
      lockHint: isAr ? unlocks.cup.requirementAr : unlocks.cup.requirementEn,
      onOpen: () => setActiveCareerModal('cup'),
    },
    {
      id: 'national',
      ar: 'منتخب مصر',
      en: 'EGYPT NT',
      icon: <Flag className="h-3.5 w-3.5" />,
      locked: !unlocks.nationalTeam.unlocked,
      lockHint: isAr ? unlocks.nationalTeam.requirementAr : unlocks.nationalTeam.requirementEn,
      onOpen: () => setActiveCareerModal('national'),
    },
    {
      id: 'caf',
      ar: 'أبطال أفريقيا',
      en: 'CAF CL',
      icon: <Crown className="h-3.5 w-3.5" />,
      locked: !career.cafChampions?.unlocked,
      lockHint: isAr ? 'المركز ١ أو ٢ بالدوري' : 'Top 2 League',
      onOpen: () => setActiveCareerModal('caf'),
    },
    {
      id: 'cwc',
      ar: 'كأس العالم',
      en: 'CWC',
      icon: <Globe className="h-3.5 w-3.5" />,
      locked: !career.clubWorldCup?.unlocked,
      lockHint: isAr ? 'بطل أبطال أفريقيا' : 'Win CAF CL',
      onOpen: () => setActiveCareerModal('cwc'),
    },
    {
      id: 'transfers',
      ar: 'الانتقالات',
      en: 'TRANSFERS',
      icon: <Briefcase className="h-3.5 w-3.5" />,
      locked: !unlocks.transfers.unlocked && career.activeTransfers.length === 0 && !unlocks.sponsorship.unlocked,
      lockHint: isAr ? unlocks.transfers.requirementAr : unlocks.transfers.requirementEn,
      badge: career.activeTransfers.length > 0 ? career.activeTransfers.length : undefined,
      onOpen: () => setActiveCareerModal('transfers'),
    },
    {
      id: 'tasks',
      ar: 'المهام',
      en: 'TASKS',
      icon: <CheckSquare className="h-3.5 w-3.5" />,
      badge: unclaimedTasks > 0 ? unclaimedTasks : undefined,
      onOpen: () => setActivePanel('tasks'),
    },
    {
      id: 'trophies',
      ar: 'أوضة الكؤوس',
      en: 'TROPHIES',
      icon: <Award className="h-3.5 w-3.5" />,
      onOpen: () => setActiveCareerModal('trophies'),
    },
    {
      id: 'cars',
      ar: 'عربيتي',
      en: 'GARAGE',
      icon: <Car className="h-3.5 w-3.5" />,
      onOpen: () => setActiveCareerModal('cars'),
    },
    {
      id: 'news',
      ar: 'الأخبار',
      en: 'NEWS',
      icon: <Newspaper className="h-3.5 w-3.5" />,
      onOpen: () => setActiveCareerModal('news'),
    },
    {
      id: 'friends',
      ar: 'الأصدقاء',
      en: '1v1',
      icon: <Swords className="h-3.5 w-3.5" />,
      locked: !unlocks.friends.unlocked,
      lockHint: isAr ? unlocks.friends.requirementAr : unlocks.friends.requirementEn,
      onOpen: () => setActiveCareerModal('friends'),
    },
    {
      id: 'achievements',
      ar: 'الإنجازات',
      en: 'BADGES',
      icon: <Award className="h-3.5 w-3.5" />,
      onOpen: () => setActiveCareerModal('achievements'),
    },
    {
      id: 'calendar',
      ar: 'التقويم',
      en: 'CALENDAR',
      icon: <Calendar className="h-3.5 w-3.5" />,
      onOpen: () => setActiveCareerModal('calendar'),
    },
    {
      id: 'europe',
      ar: 'أوروبا',
      en: 'EUROPE',
      icon: <Globe className="h-3.5 w-3.5" />,
      locked: !unlocks.europe.unlocked,
      lockHint: isAr ? unlocks.europe.requirementAr : unlocks.europe.requirementEn,
      onOpen: () => setActiveCareerModal('europe'),
    },
  ];

  const phyValue =
    attrs.phy ?? Math.min(99, Math.max(40, Math.round(attrs.pac * 0.4 + attrs.def * 0.35 + attrs.ovr * 0.25)));
  const statRows = [
    { key: 'PAC', labelAr: 'السرعة', value: attrs.pac },
    { key: 'SHO', labelAr: 'التسديد', value: attrs.sho },
    { key: 'PAS', labelAr: 'التمرير', value: attrs.pas },
    { key: 'DRI', labelAr: 'المراوغة', value: attrs.dri },
    { key: 'DEF', labelAr: 'الدفاع', value: attrs.def },
    { key: 'PHY', labelAr: 'البدنية', value: phyValue },
  ];

  const stars = getPlayerStars(attrs.ovr);
  const lvlProg = getCareerLevelProgress(career);
  const marketVal = career.marketValueEur ?? 500000;
  const valHist =
    career.marketValueHistory && career.marketValueHistory.length >= 2
      ? career.marketValueHistory
      : [marketVal, marketVal];
  const histMin = Math.min(...valHist);
  const histMax = Math.max(...valHist);
  const histRange = Math.max(1, histMax - histMin);
  const sparkPoints = valHist
    .map((v, i) => {
      const x = (i / (valHist.length - 1)) * 78 + 2;
      const y = 20 - ((v - histMin) / histRange) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const valDelta = career.lastMarketValueDelta ?? 0;

  // Build dynamic scrolling news ticker items
  const tickerItems: string[] = [
    leagueLeader
      ? `🏆 صدارة الدوري المصري: ${leagueLeader.nameAr} (${leagueLeader.pts} نقطة · تقييم ${leagueLeader.ovr})`
      : '🏆 الدوري المصري الممتاز مستمر بحماس كبير!',
    `📊 ناديك ${myClub.nameAr} في المركز ${myRank} بتقييم ${myClubRating}`,
    coachWindow.open
      ? `💼 ${coachWindow.labelAr} — المدربون يبحثون عن صفقات جديدة!`
      : `⏳ سوق الانتقالات: ${coachWindow.labelAr}`,
    ...(career.clubTransfersLog?.slice(0, 4) ?? []).map((t) => `🔄 ${t}`),
    ...(career.newsHistory?.slice(0, 2).map((n) => `📰 ${n.headlineAr}`) ?? []),
  ];
  const tickerRepeated = [...tickerItems, ...tickerItems];

  const handleQuickPlay = () => {
    uiAudio.playClick();
    if (importantMatch) {
      uiAudio.playImportantMatchButton();
      setShowCoachCutscene(true);
      return;
    }
    onLaunchMatch(nextOpp.id, 'league');
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative flex h-full w-full flex-col overflow-hidden bg-neutral-950 text-white select-none"
    >
      {/* Night Stadium Backdrop */}
      {!bgFailed ? (
        <img
          src={stadCairoImg}
          alt="الدوري المصري الممتاز"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-emerald-950/40 to-neutral-950" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/82" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.14),transparent_62%)]" />

      {/* ═══ TOP BAR ═══ */}
      <header className="relative z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-emerald-500/25 bg-neutral-950/92 px-3 sm:px-4">
        {/* Coins + Level + Club Rating */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              setActivePanel('coins');
            }}
            className="flex min-h-[32px] items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-xs font-black text-amber-300 hover:bg-amber-500/25"
          >
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-num">{career.coins.toLocaleString()}</span>
          </button>

          <div className="hidden items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-950/40 px-2.5 py-1 text-[10px] font-black text-emerald-300 sm:flex">
            <ClubBadge clubId={myClub.id} clubName={myClub.nameAr} size={18} />
            <span className="font-mono-num">
              {myClub.shortAr} {myClubRating}
            </span>
          </div>

          <div className="hidden items-center gap-1 rounded-xl border border-white/15 bg-neutral-900 px-2 py-1 text-[10px] font-black text-neutral-200 md:flex">
            <span className="text-amber-300">Lv.{progLevel}</span>
            <span className="text-neutral-500">|</span>
            <span>{progSpec.nameAr.replace('الدوري المصري الممتاز - ', '')}</span>
          </div>
        </div>

        {/* Center League Title + Badge */}
        <div className="flex items-center gap-2">
          <PremierLeagueBadge size={30} />
          <div className="text-center leading-tight">
            <h1 className="font-display text-xs font-black tracking-tight sm:text-sm">
              <span className="text-white">{isAr ? 'الدوري المصري ' : 'EGYPTIAN '}</span>
              <span className="text-amber-400">{isAr ? 'الممتاز' : 'PREMIER'}</span>
            </h1>
            <div className="text-[9px] font-bold text-emerald-300">
              الجولة {career.currentRound} · موسم {career.season ?? 1}
            </div>
          </div>
        </div>

        {/* Music, Messages, Settings */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              const nextMusic = !career.musicEnabled;
              menuMusic.setMusicEnabled(nextMusic);
              onUpdateCareer((c) => ({ ...c, musicEnabled: nextMusic }));
            }}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border text-xs transition-colors ${
              career.musicEnabled
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                : 'border-white/15 bg-neutral-900 text-neutral-500'
            }`}
            title={career.musicEnabled ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى'}
            aria-label="الموسيقى"
          >
            🎵
          </button>

          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              setActiveCareerModal('messages');
            }}
            className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
            aria-label="الرسائل"
          >
            <Mail className="h-4 w-4 text-sky-300" />
            {unreadMessages > 0 && (
              <span className="font-mono-num absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-black text-white">
                {unreadMessages}
              </span>
            )}
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              setActivePanel('settings');
            }}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
            aria-label="الإعدادات"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ═══ MAIN LANDSCAPE BODY ═══ */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        {/* Side Vertical Menu Rail (Right in RTL / Left in LTR) */}
        <aside className="flex w-[142px] shrink-0 flex-col gap-1 overflow-y-auto border-l border-white/10 bg-neutral-950/78 p-1.5 sm:w-[162px]">
          <div className="mb-1.5 flex shrink-0 flex-col gap-2.5">
            <button
              type="button"
              data-testid="start-match-btn"
              onClick={handleQuickPlay}
              className="flex h-[45px] w-full shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-[#00C853] px-2 text-[14px] font-black text-white shadow-[0_0_14px_rgba(0,200,83,0.4)] transition-transform hover:bg-[#00e65c] active:scale-[0.98] sm:text-[15px]"
            >
              ابدأ المباراة ▶
            </button>
            <button
              type="button"
              data-testid="play-online-btn"
              onClick={() => {
                uiAudio.playClick();
                onOpenOnline();
              }}
              className="flex h-[45px] w-full shrink-0 items-center justify-center rounded-xl border border-sky-200/70 bg-gradient-to-b from-sky-400 via-blue-500 to-blue-700 px-2 text-[14px] font-black text-white shadow-[0_0_12px_rgba(14,165,233,0.35)] transition-transform hover:brightness-110 active:scale-[0.98] sm:text-[15px]"
            >
              العب أونلاين 🌐
            </button>
          </div>
          {sideItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                uiAudio.playClick();
                item.onOpen();
              }}
              className={`relative flex shrink-0 items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 text-right transition-colors active:scale-[0.98] ${
                item.locked
                  ? 'border-white/8 bg-neutral-900/70 text-neutral-400 hover:bg-neutral-800/80'
                  : 'border-white/12 bg-neutral-900/95 text-white hover:border-emerald-400/60 hover:bg-emerald-950/35'
              }`}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span className={item.locked ? 'text-neutral-500' : 'text-amber-300'}>
                  {item.locked ? <Lock className="h-3.5 w-3.5" /> : item.icon}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-black leading-tight">
                    {isAr ? item.ar : item.en}
                  </div>
                  {item.locked && item.lockHint && (
                    <div className="truncate text-[8px] font-bold text-amber-400/80">
                      {item.lockHint}
                    </div>
                  )}
                </div>
              </div>
              {item.badge && (
                <span className="font-mono-num flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-black text-neutral-950">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              setActivePanel('play');
            }}
            className="mt-1 flex h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-neutral-900/95 px-2 text-[12px] font-black text-amber-300 hover:border-amber-400/60 hover:bg-neutral-800"
            title="اختيار مباراة أو بطولة"
          >
            <Swords className="h-3.5 w-3.5" />
            <span>ماتش آخر</span>
          </button>
        </aside>

        {/* Center Hero Showcase + Horizontal FIFA Card + Big Glowing Green Play Button */}
        <section className="relative flex min-w-0 flex-1 flex-col justify-between px-3 py-2 sm:px-5">
          {/* Top Compact Context Strip (Important Match OR Club Rating Boost OR Luxury Arrival) */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {importantMatch && (
              <button
                type="button"
                onClick={() => {
                  uiAudio.playImportantMatchButton();
                  setShowCoachCutscene(true);
                }}
                className="flex items-center gap-2 rounded-xl border-2 border-red-500 bg-gradient-to-r from-red-950/95 via-neutral-950 to-red-950/95 px-3 py-1 text-[11px] font-black text-white shadow-[0_0_20px_rgba(239,68,68,0.45)] hover:scale-[1.02]"
              >
                <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px]">{importantMatch.titleAr}</span>
                <span className="truncate max-w-[200px] sm:max-w-none">{importantMatch.messageAr}</span>
                <span className="text-amber-300">+{importantMatch.bonusCoins}💰</span>
              </button>
            )}

            {ratingDeltaInfo.delta > 0 && (
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-950/60 px-3 py-1 text-[11px] font-black text-emerald-300">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>
                  تقييم ناديك: {ratingDeltaInfo.rating} - زاد +{ratingDeltaInfo.delta} عشان انت بقيت أقوى!
                </span>
              </div>
            )}

            {!importantMatch && ratingDeltaInfo.delta <= 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-neutral-950/80 px-3 py-1 text-[11px] font-bold text-neutral-300">
                <span>
                  {myClub.nameAr} · المركز <span className="font-mono-num font-black text-amber-300">{myRank}</span>
                </span>
                <span className="text-neutral-600">|</span>
                <span className="text-emerald-300">
                  تقييم ناديك: <span className="font-mono-num font-black">{myClubRating}</span>
                </span>
                <span className="hidden text-neutral-500 sm:inline">|</span>
                <span className="hidden text-amber-200 sm:inline">{getFameLabelAr(career.fameTier)}</span>
              </div>
            )}

            {hasLambo && (
              <span className="flex items-center gap-1 rounded-lg border border-amber-400/40 bg-neutral-950/85 px-2 py-0.5 text-[10px] font-black text-amber-300">
                <Car className="h-3 w-3" /> لامبورجيني
              </span>
            )}
            {hasTeamBus && (
              <span className="rounded-lg border border-emerald-400/40 bg-neutral-950/85 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                🚌 حافلة الفريق
              </span>
            )}
          </div>

          {/* Middle Row: 3D Player Hero with Semi-Transparent Club Logo + Horizontal FIFA Stat Card */}
          <div className="grid min-h-0 flex-1 grid-cols-1 items-center gap-3 py-1 md:grid-cols-[1.05fr_1fr]">
            {/* 3D Player + Semi-Transparent Giant Club Crest Behind */}
            <div className="relative flex h-full min-h-[170px] items-center justify-center">
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20">
                <ClubBadge
                  clubId={previewNationalKit ? 'egypt_nt' : myClub.id}
                  clubName={previewNationalKit ? 'منتخب مصر' : myClub.nameAr}
                  size={220}
                />
              </div>

              <div className="relative z-10 h-full max-h-[270px] w-full max-w-[290px]">
                <PlayerPreview3D
                  player={previewNationalKit ? { ...career.player, jerseyNumber: 10 } : career.player}
                  kit={equippedKit}
                  bootId={career.equippedBootId}
                  clubTag={previewNationalKit ? 'مصر' : myClub.shortAr}
                  sponsorLabel={career.activeSponsor?.brandCode ?? 'etisalat'}
                  className="h-full w-full"
                />
              </div>

              {unlocks.nationalTeam.unlocked && (
                <button
                  type="button"
                  onClick={() => setPreviewNationalKit((v) => !v)}
                  className="absolute top-1 left-2 z-20 rounded-lg border border-white/20 bg-neutral-950/90 px-2 py-1 text-[10px] font-black text-amber-300 hover:bg-neutral-800"
                >
                  {previewNationalKit ? 'طقم النادي' : '🇪🇬 طقم المنتخب #10'}
                </button>
              )}
            </div>

            {/* Right Column: Horizontal FIFA Player Card + Glowing Green Play Button */}
            <div className="flex flex-col items-center justify-center gap-2.5">
              {/* Horizontal FIFA Player Card with Colored Stat Bars */}
              <div className="w-full max-w-[380px] rounded-2xl border border-amber-400/45 bg-gradient-to-br from-neutral-900/95 via-neutral-950/95 to-emerald-950/45 p-3 shadow-2xl">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-amber-400 bg-gradient-to-b from-amber-500/25 to-neutral-950 shadow-inner">
                      <span className="font-mono-num text-lg font-black leading-none text-amber-300">
                        {attrs.ovr}
                      </span>
                      <span className="text-[9px] font-black text-white">{career.player.position}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-display truncate text-sm font-black text-white">
                        {career.player.name || (isAr ? 'نجم مصر' : 'Egypt Star')} #
                        {previewNationalKit ? 10 : career.player.jerseyNumber}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-neutral-300">
                        <ClubBadge clubId={myClub.id} clubName={myClub.nameAr} size={16} />
                        <span className="truncate">{previewNationalKit ? 'منتخب مصر' : myClub.nameAr}</span>
                        <span className="text-neutral-500">·</span>
                        <span className="font-mono-num text-amber-300">
                          {career.leagueMatchesInSeason ?? 0}/{SEASON_LEAGUE_MATCHES}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {career.injuredMatchesLeft > 0 ? (
                      <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                        🤕 مصاب ({career.injuredMatchesLeft})
                      </span>
                    ) : fitnessPct < 60 ? (
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-neutral-950">
                        دكة (70&apos;)
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-600/30 px-1.5 py-0.5 text-[9px] font-black text-emerald-300">
                        أساسي ⚽
                      </span>
                    )}
                    <span className="text-[9px] font-bold text-sky-300">
                      {onlineRank.badge} {onlineRank.labelAr} · {career.onlinePoints ?? 0}pt
                    </span>
                  </div>
                </div>

                {/* Natural Fitness Bar + Coach Pre-match Decision */}
                <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-white/10 bg-black/45 px-2.5 py-1">
                  <span className="shrink-0 text-[10px] font-black text-white">
                    اللياقة: <span className="font-mono-num">{fitnessPct}%</span>
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        fitnessPct >= 75
                          ? 'bg-emerald-500'
                          : fitnessPct >= 50
                          ? 'bg-amber-400'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${fitnessPct}%` }}
                    />
                  </div>
                  <span className="max-w-[140px] truncate text-[9px] font-bold text-amber-200">
                    {coachDecision.decision === 'starter'
                      ? 'جاهز للمباراة'
                      : coachDecision.decision === 'injured_out'
                      ? career.injuryNameAr ?? 'مصاب'
                      : coachDecision.decision === 'bench_70'
                      ? 'تنزل دقيقة ٧٠'
                      : 'تنزل دقيقة ٦٠'}
                  </span>
                </div>

                {/* 1-5 Stars + Market Value Sparkline + Level 1-50 Progress */}
                <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2 rounded-xl border border-white/10 bg-black/45 px-2.5 py-1.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span
                        className={`text-[11px] tracking-tight ${
                          stars >= 5 ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]' : ''
                        }`}
                      >
                        {Array.from({ length: 5 }, (_, i) => (i < stars ? '⭐' : '☆')).join('')}
                      </span>
                      <span className="font-mono-num text-[9px] font-black text-amber-300">{stars}/5</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-black">
                      <span className="text-neutral-400">القيمة التسويقية:</span>
                      <span className="font-mono-num text-emerald-400">{formatMarketValueEur(marketVal)}</span>
                      {valDelta !== 0 && (
                        <span
                          className={`font-mono-num rounded px-1 py-0.5 text-[8px] font-black ${
                            valDelta > 0
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {valDelta > 0 ? `+${formatMarketValueEur(valDelta)}` : formatMarketValueEur(valDelta)}
                        </span>
                      )}
                    </div>
                  </div>
                  <svg viewBox="0 0 82 24" className="h-6 w-[76px] shrink-0 overflow-visible" aria-hidden="true">
                    <polyline
                      fill="none"
                      stroke={valDelta < 0 ? '#f87171' : '#34d399'}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sparkPoints}
                    />
                  </svg>
                </div>

                {/* Level 1-50 Progress Bar */}
                <div className="mt-1.5 space-y-0.5">
                  <div className="flex items-center justify-between text-[9px] font-black">
                    <span className="text-sky-300">
                      المستوى {lvlProg.level} - {lvlProg.pct}% للمستوى {Math.min(50, lvlProg.level + 1)}
                    </span>
                    <span className="font-mono-num text-neutral-400">باقي {lvlProg.matchesToNext} مباراة</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                      style={{ width: `${Math.max(4, lvlProg.pct)}%` }}
                    />
                  </div>
                </div>

                {/* Colored Horizontal Bars (Green / Yellow / Red) */}
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {statRows.map((s) => (
                    <div key={s.key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] font-black">
                        <span className="text-neutral-300">
                          {s.labelAr} <span className="text-[8px] text-neutral-500">{s.key}</span>
                        </span>
                        <span className={`font-mono-num ${statTextColor(s.value)}`}>{s.value}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${statBarColor(s.value)}`}
                          style={{ width: `${Math.min(100, Math.max(12, s.value))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </section>
      </div>

      {/* ═══ BOTTOM SCROLLING NEWS TICKER ═══ */}
      <div className="relative z-20 flex h-6 shrink-0 items-center overflow-hidden border-t border-emerald-500/25 bg-black/95 px-2 text-[10px] font-bold text-amber-200">
        <span className="ml-2 shrink-0 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white">
          أخبار
        </span>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="animate-ticker-rtl gap-8">
            {tickerRepeated.map((line, i) => (
              <span key={`${i}-${line.slice(0, 8)}`} className="shrink-0">
                {line}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ BOTTOM 4 NAVIGATION TABS ═══ */}
      <footer className="relative z-20 grid h-12 shrink-0 grid-cols-4 border-t border-white/10 bg-neutral-950/98">
        <button
          type="button"
          onClick={() => {
            uiAudio.playClick();
            setActivePanel('none');
            setActiveCareerModal('none');
          }}
          className="flex items-center justify-center gap-1.5 border-t-2 border-emerald-400 bg-emerald-950/25 text-xs font-black text-emerald-300"
        >
          <Home className="h-4 w-4" />
          <span>{isAr ? 'الرئيسية' : 'Home'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            uiAudio.playClick();
            setActiveCareerModal('team');
          }}
          className="flex items-center justify-center gap-1.5 border-t-2 border-transparent text-xs font-black text-neutral-300 hover:bg-neutral-900 hover:text-white"
        >
          <Users className="h-4 w-4 text-amber-300" />
          <span>{isAr ? 'فريقي' : 'My Team'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            uiAudio.playClick();
            setActivePanel('store');
          }}
          className="flex items-center justify-center gap-1.5 border-t-2 border-transparent text-xs font-black text-neutral-300 hover:bg-neutral-900 hover:text-white"
        >
          <ShoppingBag className="h-4 w-4 text-sky-300" />
          <span>{isAr ? 'السوق' : 'Market'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            uiAudio.playClick();
            setActivePanel('settings');
          }}
          className="flex items-center justify-center gap-1.5 border-t-2 border-transparent text-xs font-black text-neutral-300 hover:bg-neutral-900 hover:text-white"
        >
          <Settings className="h-4 w-4 text-neutral-300" />
          <span>{isAr ? 'الإعدادات' : 'Settings'}</span>
        </button>
      </footer>

      {/* Classic Match Setup / League / Store / Tasks / Settings Modals */}
      <MenuPanels
        panel={activePanel}
        career={career}
        onClose={() => setActivePanel('none')}
        onUpdateCareer={onUpdateCareer}
        onLaunchMatch={(oppId, mode, oppName, oppOvr) => {
          setActivePanel('none');
          onLaunchMatch(oppId, mode, oppName, oppOvr);
        }}
        onEditPlayer={() => {
          setActivePanel('none');
          onEditPlayer();
        }}
      />

      {/* New Career Mode Modals */}
      <CareerModals
        modal={activeCareerModal}
        career={career}
        onClose={() => setActiveCareerModal('none')}
        onUpdateCareer={onUpdateCareer}
        onLaunchModeMatch={(mode, oppId, oppName, oppOvr) => {
          setActiveCareerModal('none');
          onLaunchMatch(oppId, mode, oppName, oppOvr);
        }}
      />

      {/* Post-Match Scout / Press Conference / Morning News / Ballon d'Or Flow */}
      <PostMatchFlow career={career} onUpdateCareer={onUpdateCareer} />

      {/* Level-Up Celebration Modal */}
      {!career.pendingPostMatch && career.pendingLevelUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-950/55 via-neutral-950 to-neutral-950 p-6 text-center shadow-2xl">
            <div className="text-4xl">🎊🏆🎉</div>
            <div className="mt-2 font-display text-xl font-black text-amber-300">
              {career.pendingLevelUp.titleAr}
            </div>
            <p className="mt-2 text-sm font-bold text-white">{career.pendingLevelUp.rewardDescAr}</p>
            <button
              type="button"
              onClick={() => onUpdateCareer((prev) => ({ ...prev, pendingLevelUp: null }))}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-amber-400 text-sm font-black text-neutral-950 hover:bg-amber-300"
            >
              استمرار في المسيرة 🚀
            </button>
          </div>
        </div>
      )}

      {/* 32-Match End-of-Season Ceremony Modal */}
      {!career.pendingPostMatch && !career.pendingLevelUp && career.pendingSeasonEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4">
          <div
            className={`w-full max-w-md rounded-2xl border-2 p-6 text-center shadow-2xl ${
              career.pendingSeasonEnd.finalRank === 1
                ? 'border-amber-400 bg-gradient-to-b from-amber-950/60 via-neutral-950 to-neutral-950'
                : career.pendingSeasonEnd.finalRank === 2
                ? 'border-slate-300 bg-gradient-to-b from-slate-800/50 via-neutral-950 to-neutral-950'
                : career.pendingSeasonEnd.finalRank === 3
                ? 'border-amber-700 bg-gradient-to-b from-amber-950/40 via-neutral-950 to-neutral-950'
                : 'border-white/15 bg-neutral-950'
            }`}
          >
            <div className="text-5xl">
              {career.pendingSeasonEnd.finalRank === 1
                ? '🏆🥇'
                : career.pendingSeasonEnd.finalRank === 2
                ? '🥈'
                : career.pendingSeasonEnd.finalRank === 3
                ? '🥉'
                : '😔'}
            </div>
            <div className="mt-3 font-display text-xl font-black text-white">
              {career.pendingSeasonEnd.finalRank === 1
                ? `بطل الدوري المصري (موسم ${career.pendingSeasonEnd.season})!`
                : career.pendingSeasonEnd.finalRank === 2
                ? `الوصيف — المركز الثاني (موسم ${career.pendingSeasonEnd.season})`
                : career.pendingSeasonEnd.finalRank === 3
                ? `المركز الثالث (موسم ${career.pendingSeasonEnd.season})`
                : `نهاية الموسم — المركز #${career.pendingSeasonEnd.finalRank}`}
            </div>

            {career.pendingSeasonEnd.finalRank <= 3 ? (
              <div className="mt-4 space-y-1.5 rounded-xl border border-white/10 bg-black/50 p-3 text-xs font-bold">
                <div className="text-emerald-300">
                  +{career.pendingSeasonEnd.coinsEarned.toLocaleString()} عملة ذهبية
                </div>
                <div className="text-amber-300">+{career.pendingSeasonEnd.ovrBonusEarned} OVR تطوير دائم</div>
                <div className="text-sky-300">+{career.pendingSeasonEnd.fansBonus}% شعبية الجماهير</div>
                {career.pendingSeasonEnd.qualifiedCafCl && (
                  <div className="text-purple-300">🌍 تأهلت إلى دوري أبطال أفريقيا!</div>
                )}
                {career.pendingSeasonEnd.qualifiedEgyptCupFinal && (
                  <div className="text-amber-200">🏆 تأهلت مباشرة إلى نهائي كأس مصر!</div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs font-bold text-neutral-400">
                لم تحقق مركزاً من المراكز الثلاثة الأولى هذا الموسم — حظ أوفر في الموسم القادم!
              </p>
            )}

            <button
              type="button"
              onClick={() => onUpdateCareer((prev) => startNewSeason(prev))}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-red-600 text-sm font-black text-white hover:bg-red-500"
            >
              ابدأ موسم جديد 🏆
            </button>
          </div>
        </div>
      )}

      {/* 5-Second Coach Motivational Cutscene Modal for Important Matches */}
      {showCoachCutscene && importantMatch && (
        <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border-2 border-red-500 bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 p-6 text-center text-white shadow-[0_0_50px_rgba(239,68,68,0.5)]">
            <div className="mb-2 text-4xl">🏟️🗣️</div>
            <div className="text-xs font-black tracking-widest text-amber-400">
              غرفة تبديل الملابس قبل المباراة المهمة
            </div>

            <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-950/40 p-4">
              <div className="text-lg font-black leading-relaxed text-white">
                "{importantMatch.lockerRoomShoutAr}"
              </div>
              <div className="mt-2.5 flex items-center justify-center gap-2 text-xs font-bold text-amber-300">
                <span>👏 اللاعبون يصفقون بحماس شديد! ارتفعت المعنويات +١٠! 🔥</span>
              </div>
            </div>

            <div className="mt-4 text-xs font-extrabold text-neutral-300">
              {importantMatch.messageAr}
            </div>

            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  uiAudio.playClick();
                  setShowCoachCutscene(false);
                  onLaunchMatch(nextOpp.id, 'league');
                }}
                className="flex min-h-[46px] items-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 via-amber-600 to-red-600 px-8 py-2.5 text-sm font-black text-white shadow-2xl hover:scale-105 active:scale-95"
              >
                <Play className="h-4 w-4 fill-white" />
                <span>انزل للملعب ⚽</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sequential Club Offers Modal (FIFA Style) */}
      {career.pendingClubOffer && (
        <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border-2 border-emerald-400 bg-neutral-950 p-6 text-white shadow-[0_0_40px_rgba(16,185,129,0.4)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-emerald-400">
                <Briefcase className="h-5 w-5" />
                <span className="font-display text-base font-black">
                  عرض انتقال رسمي من نادٍ أكبر!
                </span>
              </div>
              <span className="rounded bg-emerald-600/30 px-2.5 py-0.5 text-xs font-black text-emerald-300">
                الدوري المصري الممتاز
              </span>
            </div>

            <div className="mt-4 rounded-2xl border border-white/15 bg-neutral-900 p-4">
              <div className="flex items-center gap-3">
                <ClubBadge
                  clubId={career.pendingClubOffer.clubId}
                  clubName={career.pendingClubOffer.clubNameAr}
                  size={52}
                  className="shrink-0"
                />
                <div>
                  <div className="text-lg font-black text-white">
                    {career.pendingClubOffer.clubNameAr}
                  </div>
                  <div className="text-xs font-bold text-amber-300">
                    تقييم النادي: {career.pendingClubOffer.ovr}
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    ملعب النادي: {career.pendingClubOffer.stadiumNameAr}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-xl border border-white/10 bg-neutral-950/80 p-2.5">
                  <div className="text-[10px] text-neutral-400">مركز النادي في الدوري</div>
                  <div className="font-mono-num text-sm font-black text-amber-300">
                    المركز {career.pendingClubOffer.rank}
                  </div>
                  <div className="mt-0.5 text-[10px] text-neutral-300">
                    {career.pendingClubOffer.rankDescriptionAr}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-neutral-950/80 p-2.5">
                  <div className="text-[10px] text-neutral-400">المشاركة في أفريقيا؟</div>
                  <div
                    className={`font-mono-num text-sm font-black ${
                      career.pendingClubOffer.playsInAfrica ? 'text-emerald-400' : 'text-neutral-300'
                    }`}
                  >
                    {career.pendingClubOffer.playsInAfrica ? 'نعم (دوري الأبطال)' : 'لا'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-neutral-400">
                    {career.pendingClubOffer.playsInAfrica ? 'مؤهل للمنافسة القارية' : 'ينافس على مراكز المقدمة'}
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-950/30 p-3">
                <div className="text-[11px] font-bold text-amber-300">تفاصيل الراتب المعروض:</div>
                <div className="mt-1 flex justify-around text-xs font-black text-white">
                  <div>
                    راتبك اليومي:{' '}
                    <span className="font-mono-num text-amber-400">
                      {career.pendingClubOffer.dailySalary} كوين / يوم
                    </span>
                  </div>
                  <div className="border-r border-white/20 pr-3">
                    راتبك الشهري:{' '}
                    <span className="font-mono-num text-emerald-400">
                      {career.pendingClubOffer.monthlySalary.toLocaleString()} كوين / شهر
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-2.5 text-center text-[11px] text-neutral-300">
              * عند القبول، ستنتقل للنادي الجديد وتستمر مسيرتك بنفس طاقتك وجوائزك وميدالياتك!
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  uiAudio.playBuy();
                  uiAudio.playSuccess();
                  onUpdateCareer((c) => acceptClubOffer(c, career.pendingClubOffer!));
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-black text-white shadow-lg hover:bg-emerald-500 active:scale-95"
              >
                <span>اقبل العرض ✅</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  uiAudio.playBack();
                  onUpdateCareer((c) => rejectClubOffer(c));
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600 text-xs font-black text-white shadow-lg hover:bg-red-500 active:scale-95"
              >
                <span>ارفض ❌</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
