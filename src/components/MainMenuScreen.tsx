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
  Lock,
  Mail,
  Newspaper,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { ClubBadge } from '../game/clubBadges';
import stadCairoImg from '../assets/images/stadium_cairo_giant_1797587880210.jpg';
import {
  acceptClubOffer,
  EUROPE_CLUBS_SEED,
  getCareerUnlocks,
  getFameLabelAr,
  getImportantMatchStatus,
  getSortedStandings,
  getUserFullAttributes,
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
  onEditPlayer: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  career,
  onUpdateCareer,
  onLaunchMatch,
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
  const importantMatch = getImportantMatchStatus(career);
  const myClub =
    career.clubs.find((c) => c.id === career.currentClubId) ??
    EUROPE_CLUBS_SEED.find((c) => c.id === career.currentClubId) ??
    career.clubs[0];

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

  interface DockTile {
    id: string;
    ar: string;
    en: string;
    icon: React.ReactNode;
    primary?: boolean;
    locked?: boolean;
    lockHint?: string;
    badge?: number;
    onOpen: () => void;
  }

  const dockTiles: DockTile[] = [
    {
      id: 'play',
      ar: 'العب',
      en: 'PLAY',
      icon: <Play className="h-5 w-5" />,
      primary: true,
      onOpen: () => setActivePanel('play'),
    },
    {
      id: 'training',
      ar: 'التدريب',
      en: 'TRAIN',
      icon: <Dumbbell className="h-4 w-4" />,
      locked: !unlocks.training.unlocked,
      lockHint: isAr ? unlocks.training.requirementAr : unlocks.training.requirementEn,
      onOpen: () => setActiveCareerModal('training'),
    },
    {
      id: 'cup',
      ar: 'كأس مصر',
      en: 'CUP',
      icon: <Trophy className="h-4 w-4" />,
      locked: !unlocks.cup.unlocked,
      lockHint: isAr ? unlocks.cup.requirementAr : unlocks.cup.requirementEn,
      onOpen: () => setActiveCareerModal('cup'),
    },
    {
      id: 'national',
      ar: 'منتخب مصر',
      en: 'EGYPT NT',
      icon: <Flag className="h-4 w-4" />,
      locked: !unlocks.nationalTeam.unlocked,
      lockHint: isAr ? unlocks.nationalTeam.requirementAr : unlocks.nationalTeam.requirementEn,
      onOpen: () => setActiveCareerModal('national'),
    },
    {
      id: 'caf',
      ar: 'أبطال أفريقيا',
      en: 'CAF CL',
      icon: <Crown className="h-4 w-4" />,
      locked: !career.cafChampions?.unlocked,
      lockHint: isAr ? 'المركز ١ أو ٢ بالدوري' : 'Top 2 League',
      onOpen: () => setActiveCareerModal('caf'),
    },
    {
      id: 'cwc',
      ar: 'كأس العالم للأندية',
      en: 'WORLD CLUBS',
      icon: <Globe className="h-4 w-4" />,
      locked: !career.clubWorldCup?.unlocked,
      lockHint: isAr ? 'بطل أبطال أفريقيا' : 'Win CAF CL',
      onOpen: () => setActiveCareerModal('cwc'),
    },
    {
      id: 'team',
      ar: 'فريقي',
      en: 'TEAM',
      icon: <Users className="h-4 w-4" />,
      onOpen: () => setActiveCareerModal('team'),
    },
    {
      id: 'league',
      ar: 'الدوري',
      en: 'LEAGUE',
      icon: <Crown className="h-4 w-4" />,
      onOpen: () => setActivePanel('league'),
    },
    {
      id: 'store',
      ar: 'المتجر',
      en: 'STORE',
      icon: <ShoppingBag className="h-4 w-4" />,
      onOpen: () => setActivePanel('store'),
    },
    {
      id: 'transfers',
      ar: 'الانتقالات',
      en: 'TRANSFERS',
      icon: <Briefcase className="h-4 w-4" />,
      locked: !unlocks.transfers.unlocked && career.activeTransfers.length === 0 && !unlocks.sponsorship.unlocked,
      lockHint: isAr ? unlocks.transfers.requirementAr : unlocks.transfers.requirementEn,
      badge: career.activeTransfers.length > 0 ? career.activeTransfers.length : undefined,
      onOpen: () => setActiveCareerModal('transfers'),
    },
    {
      id: 'trophies',
      ar: 'أوضة الكؤوس',
      en: 'TROPHIES',
      icon: <Award className="h-4 w-4" />,
      onOpen: () => setActiveCareerModal('trophies'),
    },
    {
      id: 'cars',
      ar: 'عربيتي',
      en: 'GARAGE',
      icon: <Car className="h-4 w-4" />,
      onOpen: () => setActiveCareerModal('cars'),
    },
    {
      id: 'news',
      ar: 'الأخبار',
      en: 'NEWS',
      icon: <Newspaper className="h-4 w-4" />,
      onOpen: () => setActiveCareerModal('news'),
    },
    {
      id: 'friends',
      ar: 'الأصدقاء',
      en: '1v1',
      icon: <Swords className="h-4 w-4" />,
      locked: !unlocks.friends.unlocked,
      lockHint: isAr ? unlocks.friends.requirementAr : unlocks.friends.requirementEn,
      onOpen: () => setActiveCareerModal('friends'),
    },
    {
      id: 'tasks',
      ar: 'المهام',
      en: 'TASKS',
      icon: <CheckSquare className="h-4 w-4" />,
      badge: unclaimedTasks > 0 ? unclaimedTasks : undefined,
      onOpen: () => setActivePanel('tasks'),
    },
    {
      id: 'achievements',
      ar: 'الإنجازات',
      en: 'BADGES',
      icon: <Crown className="h-4 w-4" />,
      onOpen: () => setActiveCareerModal('achievements'),
    },
    {
      id: 'calendar',
      ar: 'التقويم',
      en: 'CALENDAR',
      icon: <Calendar className="h-4 w-4" />,
      onOpen: () => setActiveCareerModal('calendar'),
    },
    {
      id: 'europe',
      ar: 'أوروبا',
      en: 'EUROPE',
      icon: <Globe className="h-4 w-4" />,
      locked: !unlocks.europe.unlocked,
      lockHint: isAr ? unlocks.europe.requirementAr : unlocks.europe.requirementEn,
      onOpen: () => setActiveCareerModal('europe'),
    },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative flex h-full w-full flex-col overflow-hidden bg-neutral-950 text-white select-none"
    >
      {/* Night Stadium Backdrop */}
      {!bgFailed ? (
        <img
          src={stadCairoImg}
          alt="الدوري المصري العالمي"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-38"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-emerald-950/40 to-red-950/40" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/80" />

      {/* Top Navigation Header */}
      <header className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-neutral-950/90 px-3 py-2 sm:px-5">
        {/* Top-Left Player Card */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/70 bg-gradient-to-br from-red-700 to-neutral-900 shadow">
            <span className="font-mono-num text-base font-black text-white">{attrs.ovr}</span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display truncate text-xs font-black text-white sm:text-sm">
                {career.player.name || (isAr ? 'نجم مصر' : 'Egypt Star')}
              </span>
              {career.injuredMatchesLeft > 0 ? (
                <span className="rounded bg-red-600/90 px-1.5 py-0.5 text-[9px] font-black text-white">
                  مصاب ({career.injuredMatchesLeft})
                </span>
              ) : career.isTired ? (
                <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-neutral-950">
                  مرهق
                </span>
              ) : null}
            </div>
            <div className="truncate text-[10px] font-bold text-amber-300">
              {myClub.nameAr} · {progSpec.nameAr} ({career.consecutiveLevelWins ?? 0}/3) · {getFameLabelAr(career.fameTier)}
            </div>
          </div>
        </div>

        {/* Center Title */}
        <div className="hidden text-center lg:block">
          <h1 className="font-display text-lg font-black tracking-tight">
            <span className="text-white">{isAr ? 'الدوري المصري ' : 'EGYPTIAN '}</span>
            <span className="text-amber-400">{isAr ? 'العالمي' : 'GLOBAL LEAGUE'}</span>
          </h1>
        </div>

        {/* Top-Right Coins, Music, Coach Inbox & Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              setActivePanel('coins');
            }}
            className="flex min-h-[34px] items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-xs font-black text-amber-300 hover:bg-amber-500/25"
          >
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-num">{career.coins.toLocaleString()}</span>
          </button>

          {/* Music Toggle Button */}
          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              const nextMusic = !career.musicEnabled;
              menuMusic.setMusicEnabled(nextMusic);
              onUpdateCareer((c) => ({ ...c, musicEnabled: nextMusic }));
            }}
            className={`flex h-[34px] w-[34px] items-center justify-center rounded-xl border text-xs font-black transition-colors ${
              career.musicEnabled
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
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
            className="relative flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-white/15 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
            aria-label="الرسائل"
          >
            <Mail className="h-4 w-4 text-sky-300" />
            {unreadMessages > 0 && (
              <span className="font-mono-num absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-black text-white">
                {unreadMessages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              uiAudio.playClick();
              setActivePanel('settings');
            }}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-white/15 bg-neutral-900 text-neutral-200 hover:bg-neutral-800"
            aria-label="الإعدادات"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Prominent Important Match Coach Message Banner at Top of Main Menu */}
      {importantMatch ? (
        <div className="relative z-20 mx-auto mt-2 w-full max-w-4xl px-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border-2 border-red-500 bg-gradient-to-r from-red-950/95 via-neutral-950/95 to-red-950/95 p-3 sm:p-4 shadow-[0_0_30px_rgba(239,68,68,0.5)]">
            <div className="flex items-center gap-3">
              {/* Motivated / Angry Coach Avatar */}
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-red-400 bg-red-900/90 shadow-lg">
                <span className="text-3xl">🗣️</span>
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-black text-white animate-ping">
                  !
                </span>
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-black text-white">
                  !
                </span>
              </div>
              <div className="text-right">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-black text-white">
                    {importantMatch.titleAr}
                  </span>
                  <span className="text-[11px] font-bold text-amber-300">
                    مكافأة الفوز الإضافية: +{importantMatch.bonusCoins.toLocaleString()} كوين 💰
                  </span>
                </div>
                <div className="mt-1 text-sm sm:text-base font-black text-white">
                  {importantMatch.messageAr}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-neutral-300">
                  ناديك: المركز {myRank} · {myRank > 1 ? `لو كسبت الماتش الجاي هتصعد للمركز ${myRank - 1}` : 'في صدارة الدوري!'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                uiAudio.playImportantMatchButton();
                setShowCoachCutscene(true);
              }}
              className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-amber-400 bg-gradient-to-r from-red-600 to-amber-600 px-5 py-2.5 text-xs font-black text-white shadow-xl hover:scale-105 active:scale-95"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>العب الماتش المهم 🔥</span>
            </button>
          </div>
        </div>
      ) : (
        /* Regular Club Standing Status */
        <div className="relative z-10 mx-auto mt-1 flex items-center justify-center px-3">
          <div className="rounded-xl border border-white/10 bg-neutral-950/80 px-3.5 py-1 text-[11px] font-bold text-neutral-300">
            ناديك ({myClub.nameAr}): المركز <span className="text-amber-300 font-black">{myRank}</span> ·{' '}
            {myRank > 1 ? `لو كسبت الماتش الجاي هتصعد للمركز ${myRank - 1}` : 'في صدارة الدوري المصري!'}
          </div>
        </div>
      )}

      {/* Optional Arrival / Active Sponsor Banners */}
      {(hasLambo || hasTeamBus || career.activeSponsor) && (
        <div className="relative z-10 mx-auto mt-1 flex flex-wrap items-center justify-center gap-2 px-3">
          {hasLambo && (
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-neutral-950/90 px-3 py-1 text-[11px] font-black text-amber-300">
              <Car className="h-3.5 w-3.5 text-amber-400" />
              <span>{isAr ? 'وصول نجم الاستاد بسيارة لامبورجيني الفاخرة' : 'Arrived in Lamborghini'}</span>
            </div>
          )}
          {hasTeamBus && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-neutral-950/90 px-3 py-1 text-[11px] font-black text-emerald-300">
              <span>🚌 حافلة الفريق الفاخرة جاهزة</span>
            </div>
          )}
          {career.activeSponsor && (
            <div className="flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-neutral-950/90 px-3 py-1 text-[11px] font-black text-sky-300">
              <span>
                الراعي: {career.activeSponsor.nameAr} (+{career.activeSponsor.coinsPerMatch}💰 · متبقي{' '}
                {career.activeSponsor.matchesRemaining})
              </span>
            </div>
          )}
        </div>
      )}

      {/* Center Interactive 3D Player Spotlight */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-4 py-1">
        <div className="relative h-full max-h-[340px] w-full max-w-md">
          <PlayerPreview3D
            player={previewNationalKit ? { ...career.player, jerseyNumber: 10 } : career.player}
            kit={equippedKit}
            bootId={career.equippedBootId}
            clubTag={previewNationalKit ? 'مصر' : myClub.shortAr}
            sponsorLabel={career.activeSponsor?.brandCode ?? 'etisalat'}
            className="h-full w-full"
          />

          {/* Quick Toggle: Club Kit vs Egypt National Kit when invited */}
          {unlocks.nationalTeam.unlocked && (
            <button
              type="button"
              onClick={() => setPreviewNationalKit((v) => !v)}
              className="absolute top-2 left-2 rounded-lg border border-white/20 bg-neutral-950/90 px-2.5 py-1 text-[10px] font-black text-amber-300 hover:bg-neutral-800"
            >
              {previewNationalKit ? 'طقم النادي' : '🇪🇬 طقم المنتخب #10'}
            </button>
          )}

          {/* Bottom Nameplate */}
          <div className="pointer-events-none absolute inset-x-4 bottom-1 flex items-center justify-between rounded-xl border border-white/15 bg-neutral-950/90 px-3 py-1.5">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-red-400" />
              <div>
                <div className="font-display text-xs font-black text-white">
                  {career.player.name || (isAr ? 'نجم مصر' : 'Egypt Star')} #
                  {previewNationalKit ? 10 : career.player.jerseyNumber}
                </div>
                <div className="text-[10px] text-neutral-400">
                  {career.player.position} · {previewNationalKit ? 'منتخب مصر' : myClub.nameAr} ·{' '}
                  {career.leagueMatchesInSeason ?? 0}/{SEASON_LEAGUE_MATCHES} · 🥇{career.medals?.gold ?? 0}
                </div>
              </div>
            </div>
            <div className="font-mono-num flex items-center gap-2 text-[11px] font-black">
              <span className="text-emerald-400">PAC {attrs.pac}</span>
              <span className="text-amber-300">SHO {attrs.sho}</span>
              <span className="text-sky-400">DRI {attrs.dri}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Single Bottom Horizontal Scrollable Career Hub Row (w-[110px] h-[72px]) */}
      <footer className="relative z-10 shrink-0 border-t border-white/10 bg-neutral-950/95 px-2.5 py-2">
        <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
          {dockTiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={tile.onOpen}
              className={`relative flex h-[72px] w-[110px] shrink-0 flex-col items-center justify-center rounded-xl border px-1.5 text-center transition-transform active:scale-95 ${
                tile.primary
                  ? 'border-amber-300/70 bg-gradient-to-b from-red-600 to-red-700 text-white shadow-[0_4px_18px_rgba(220,38,38,0.45)]'
                  : tile.locked
                  ? 'border-white/10 bg-neutral-900/90 text-neutral-400 hover:bg-neutral-800'
                  : 'border-amber-400/35 bg-gradient-to-b from-neutral-800 to-neutral-900 text-white hover:border-red-500/70'
              }`}
            >
              {tile.badge && (
                <span className="font-mono-num absolute top-1 left-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-black text-neutral-950">
                  {tile.badge}
                </span>
              )}
              <div className={tile.primary ? 'text-white' : tile.locked ? 'text-neutral-500' : 'text-amber-300'}>
                {tile.locked ? <Lock className="h-4 w-4" /> : tile.icon}
              </div>
              <div className="font-display mt-1 truncate text-[11px] font-black leading-tight">
                {isAr ? tile.ar : tile.en}
              </div>
              {tile.locked && tile.lockHint && (
                <div className="mt-0.5 w-full truncate text-[8px] font-bold text-neutral-400">
                  {tile.lockHint}
                </div>
              )}
            </button>
          ))}
        </div>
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

      {/* Level-Up Celebration Modal (Confetti!) */}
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
        <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border-2 border-red-500 bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 p-6 text-center text-white shadow-[0_0_50px_rgba(239,68,68,0.5)]">
            <div className="text-4xl animate-bounce mb-2">🏟️🗣️</div>
            <div className="text-xs font-black tracking-widest text-amber-400">
              غرفة تبديل الملابس قبل المباراة المهمة
            </div>

            <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-950/40 p-4">
              <div className="text-lg font-black text-white leading-relaxed">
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
                  const nextOpp = career.clubs.find((c) => c.id !== career.currentClubId)?.id || 'club_ahly';
                  onLaunchMatch(nextOpp, 'league');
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
        <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 animate-in fade-in duration-300">
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border-2 border-emerald-400 bg-neutral-950 p-6 text-white shadow-[0_0_40px_rgba(16,185,129,0.4)]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-emerald-400">
                <Briefcase className="h-5 w-5" />
                <span className="font-display text-base font-black">
                  عرض انتقال رسمي من نادٍ أكبر!
                </span>
              </div>
              <span className="rounded bg-emerald-600/30 px-2.5 py-0.5 text-xs font-black text-emerald-300">
                الدوري المصري العالمي
              </span>
            </div>

            {/* Club Card with Team Colors & Stadium */}
            <div className="mt-4 rounded-2xl border border-white/15 bg-neutral-900 p-4">
              <div className="flex items-center gap-3">
                <ClubBadge clubId={career.pendingClubOffer.clubId} clubName={career.pendingClubOffer.clubNameAr} size={48} className="shrink-0" />
                <div>
                  <div className="text-lg font-black text-white">
                    {career.pendingClubOffer.clubNameAr}
                  </div>
                  <div className="text-xs text-neutral-400">
                    ملعب النادي: {career.pendingClubOffer.stadiumNameAr} · القوة OVR {career.pendingClubOffer.ovr}
                  </div>
                </div>
              </div>

              {/* Club Rank and Africa info */}
              <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                <div className="rounded-xl border border-white/10 bg-neutral-950/80 p-2.5">
                  <div className="text-neutral-400 text-[10px]">مركز النادي في الدوري</div>
                  <div className="font-mono-num text-sm font-black text-amber-300">
                    المركز {career.pendingClubOffer.rank}
                  </div>
                  <div className="text-[10px] text-neutral-300 mt-0.5">
                    {career.pendingClubOffer.rankDescriptionAr}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-neutral-950/80 p-2.5">
                  <div className="text-neutral-400 text-[10px]">المشاركة في أفريقيا؟</div>
                  <div className={`font-mono-num text-sm font-black ${career.pendingClubOffer.playsInAfrica ? 'text-emerald-400' : 'text-neutral-300'}`}>
                    {career.pendingClubOffer.playsInAfrica ? 'نعم (دوري الأبطال)' : 'لا'}
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    {career.pendingClubOffer.playsInAfrica ? 'مؤهل للمنافسة القارية' : 'ينافس على مراكز المقدمة'}
                  </div>
                </div>
              </div>

              {/* Salary breakdown */}
              <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-950/30 p-3">
                <div className="text-[11px] font-bold text-amber-300">تفاصيل الراتب المعروض:</div>
                <div className="mt-1 flex justify-around text-xs font-black text-white">
                  <div>
                    راتبك اليومي: <span className="font-mono-num text-amber-400">{career.pendingClubOffer.dailySalary} كوين / يوم</span>
                  </div>
                  <div className="border-r border-white/20 pr-3">
                    راتبك الشهري: <span className="font-mono-num text-emerald-400">{career.pendingClubOffer.monthlySalary.toLocaleString()} كوين / شهر</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-2.5 text-[11px] text-neutral-300 text-center">
              * عند القبول، ستنتقل للنادي الجديد وتستمر مسيرتك بنفس طاقتك وجوائزك وميدالياتك!
            </div>

            {/* 2 Buttons: Accept (Green) and Reject (Red) */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  uiAudio.playBuy();
                  uiAudio.playSuccess();
                  onUpdateCareer((c) => acceptClubOffer(c, career.pendingClubOffer!));
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-black text-white hover:bg-emerald-500 active:scale-95 shadow-lg"
              >
                <span>اقبل العرض ✅</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  uiAudio.playBack();
                  onUpdateCareer((c) => rejectClubOffer(c));
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600 text-xs font-black text-white hover:bg-red-500 active:scale-95 shadow-lg"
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
