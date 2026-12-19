import {
  AchievementItem,
  ActiveClubOffer,
  ActiveSponsorContract,
  BallonDorSummary,
  CafChampionsState,
  CafGroupTeam,
  CarId,
  CareerPosition,
  CareerState,
  CarSpec,
  ClubInfrastructure,
  ClubSquadPlayer,
  ClubWorldCupState,
  CoachMessage,
  CreatedPlayer,
  CupMatchNode,
  CupRound,
  DailyTask,
  EgyptCupState,
  FameTier,
  FriendProfile,
  ImportantMatchInfo,
  ImportantMatchPostResult,
  LeagueClub,
  LeagueFixture,
  NationalTournament,
  NewsArticle,
  PendingLevelUpNotice,
  PlayerAttributes,
  PostMatchMode,
  ProgressionLevel,
  ScorerLeader,
  SeasonEndSummary,
  SponsorTier,
  SquadMember,
  StoreBootItem,
  StoreBootOffer,
  StoreClubStadiumItem,
  StoreKitItem,
  StoreKitOffer,
  StorePlayerOffer,
  StoreSkillOffer,
  StoreSponsorItem,
  StoreStadiumOffer,
  StoreTrainingBuffs,
  StoreTrainingItem,
  TransferOffer,
  TrophyItem,
  YouthAcademyOffer,
} from './careerTypes';
import { GoalCelebrationId, HairStyle, MatchFinishSummary, PlayerRole, SkinTone, WeatherType } from './types';

const STORAGE_KEY = 'egypt_global_league_career_v2';
export const SEASON_LEAGUE_MATCHES = 32;

export const NATIONALITIES = [
  { code: 'EG', flag: '🇪🇬', ar: 'مصر', en: 'Egypt' },
  { code: 'SA', flag: '🇸🇦', ar: 'السعودية', en: 'Saudi Arabia' },
  { code: 'MA', flag: '🇲🇦', ar: 'المغرب', en: 'Morocco' },
  { code: 'DZ', flag: '🇩🇿', ar: 'الجزائر', en: 'Algeria' },
  { code: 'TN', flag: '🇹🇳', ar: 'تونس', en: 'Tunisia' },
  { code: 'AE', flag: '🇦🇪', ar: 'الإمارات', en: 'UAE' },
  { code: 'BR', flag: '🇧🇷', ar: 'البرازيل', en: 'Brazil' },
  { code: 'FR', flag: '🇫🇷', ar: 'فرنسا', en: 'France' },
] as const;

export const SKIN_TONES: Array<{ hex: SkinTone; label: string }> = [
  { hex: '#f1c7a6', label: 'فاتح' },
  { hex: '#e0ad87', label: 'قمحي' },
  { hex: '#c68b59', label: 'برونزي' },
  { hex: '#9c663b', label: 'أسمر' },
  { hex: '#4b2c17', label: 'داكن' },
];

export const HAIR_OPTIONS: Array<{ id: HairStyle; labelAr: string; labelEn: string; color: string }> = [
  { id: 'short', labelAr: 'قصير', labelEn: 'Short', color: '#181513' },
  { id: 'curly', labelAr: 'كيرلي', labelEn: 'Curly', color: '#161412' },
  { id: 'long', labelAr: 'طويل', labelEn: 'Long', color: '#2b2019' },
  { id: 'mohawk', labelAr: 'موهوك', labelEn: 'Mohawk', color: '#1c1816' },
  { id: 'bald', labelAr: 'أصلع', labelEn: 'Bald', color: '#181513' },
];

export const CELEBRATION_OPTIONS: Array<{ id: GoalCelebrationId; nameAr: string; nameEn: string; descAr: string; icon: string }> = [
  { id: 'siuuu', nameAr: 'SIU - كريستيانو', nameEn: 'SIU - Cristiano', descAr: 'جري وقفزة عالية ودوران 180° وصيحة SIUUUU', icon: '⚡' },
  { id: 'knee_slide', nameAr: 'ركبة على الأرض', nameEn: 'Knee Slide', descAr: 'تزحلق على الركبتين نحو الراية الركنية', icon: '🔥' },
  { id: 'heart', nameAr: 'قلب للجماهير', nameEn: 'Heart Hands', descAr: 'علامة القلب باليدين للكاميرا والجمهور', icon: '❤️' },
  { id: 'sujood', nameAr: 'سجدة شكر', nameEn: 'Sujud', descAr: 'سجدة شكر على عشب الملعب مثل محمد صلاح', icon: '🤲' },
  { id: 'dance', nameAr: 'رقص برازيلي', nameEn: 'Dance', descAr: 'رقصة احتفالية سريعة مع الزملاء', icon: '🕺' },
];

export const REAL_CLUB_COACHES: Record<string, { nameAr: string; initials: string; suitHex: string }> = {
  club_ahly: { nameAr: 'مارسيل كولر', initials: 'م ك', suitHex: '#991b1b' },
  club_zamalek: { nameAr: 'جوزيه جوميز', initials: 'ج ج', suitHex: '#334155' },
  club_pyramids: { nameAr: 'كرونسلاف يورتشيتش', initials: 'ك ي', suitHex: '#1e3a8a' },
  club_masry: { nameAr: 'علي ماهر', initials: 'ع م', suitHex: '#166534' },
  club_ismaily: { nameAr: 'حمد إبراهيم', initials: 'ح إ', suitHex: '#a16207' },
  club_ittihad: { nameAr: 'بابا فاسيليو', initials: 'ب ف', suitHex: '#15803d' },
  club_ceramica: { nameAr: 'أيمن الرمادي', initials: 'أ ر', suitHex: '#991b1b' },
  club_enppi: { nameAr: 'سيد ياسين', initials: 'س ي', suitHex: '#1d4ed8' },
  club_smouha: { nameAr: 'أحمد سامي', initials: 'أ س', suitHex: '#0284c7' },
  club_bank: { nameAr: 'طارق مصطفى', initials: 'ط م', suitHex: '#14532d' },
  club_modern: { nameAr: 'طلعت يوسف', initials: 'ط ي', suitHex: '#1f2937' },
  club_petrojet: { nameAr: 'سيد عيد', initials: 'س ع', suitHex: '#be123c' },
  club_mahalla: { nameAr: 'أحمد عيد عبد الملك', initials: 'أ ع', suitHex: '#0369a1' },
  club_gouna: { nameAr: 'علاء عبد العال', initials: 'ع ع', suitHex: '#a16207' },
  club_talaea: { nameAr: 'عبد الحميد بسيوني', initials: 'ع ب', suitHex: '#991b1b' },
  club_haras: { nameAr: 'محمد يوسف', initials: 'م ي', suitHex: '#7f1d1d' },
  club_zed: { nameAr: 'مجدي عبد العاطي', initials: 'م ع', suitHex: '#111827' },
  club_pharco: { nameAr: 'أحمد خطاب', initials: 'أ خ', suitHex: '#c2410c' },
  club_kahraba: { nameAr: 'ياسر الكناني', initials: 'ي ك', suitHex: '#ca8a04' },
  club_mokawloon: { nameAr: 'مكي محمد', initials: 'م م', suitHex: '#a16207' },
  club_wadi_degla: { nameAr: 'محمد الشيخ', initials: 'م ش', suitHex: '#b45309' },
  club_youth: { nameAr: 'كابتن خالد جلال', initials: 'خ ج', suitHex: '#047857' },
  eu_madrid: { nameAr: 'كارلو أنشيلوتي', initials: 'ك أ', suitHex: '#1e293b' },
  eu_barca: { nameAr: 'هانسي فليك', initials: 'هـ ف', suitHex: '#1e3a8a' },
  eu_liverpool: { nameAr: 'آرني سلوت', initials: 'آ س', suitHex: '#991b1b' },
  cwc_city: { nameAr: 'بيب جوارديولا', initials: 'ب ج', suitHex: '#0284c7' },
};

export function getClubCoachInfo(clubId: string): { nameAr: string; initials: string; suitHex: string } {
  return (
    REAL_CLUB_COACHES[clubId] ?? {
      nameAr: 'مدرب الفريق الأول',
      initials: 'م ف',
      suitHex: '#1f2937',
    }
  );
}

export function getOnlineRankInfo(points: number): {
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  labelAr: string;
  badge: string;
  colorClass: string;
} {
  if (points >= 300) return { tier: 'platinum', labelAr: 'بلاتيني', badge: '💎', colorClass: 'text-cyan-300' };
  if (points >= 180) return { tier: 'gold', labelAr: 'ذهبي', badge: '🥇', colorClass: 'text-amber-300' };
  if (points >= 80) return { tier: 'silver', labelAr: 'فضي', badge: '🥈', colorClass: 'text-slate-200' };
  return { tier: 'bronze', labelAr: 'برونزي', badge: '🥉', colorClass: 'text-orange-300' };
}

export function getCoachMatchDecision(career: CareerState): {
  decision: 'starter' | 'bench_60' | 'bench_70' | 'bench_80' | 'injured_out';
  subOnMinute: number;
  messageAr: string;
} {
  const playerName = career.player.name || 'رامي';
  const fitness = career.fitnessPct ?? 85;
  const lastRating = career.lastMatchRating ?? 7.2;

  if (career.injuredMatchesLeft > 0) {
    const injLabel = career.injuryNameAr || 'شد عضلي';
    return {
      decision: 'injured_out',
      subOnMinute: 99,
      messageAr: `المدرب: ${playerName} مصاب (${injLabel})، مش هيلعب الماتش ده — باقي ${career.injuredMatchesLeft} ماتش`,
    };
  }
  if (career.matchesPlayed < 2) {
    return {
      decision: 'bench_80',
      subOnMinute: 80,
      messageAr: `المدرب: ${playerName} لاعب شاب (١٧ سنة) — ابدأ على الدكة وهتنزل آخر ١٠ دقايق (الدقيقة 80) لإثبات نفسك!`,
    };
  }
  if (fitness < 60) {
    return {
      decision: 'bench_70',
      subOnMinute: 70,
      messageAr: `المدرب: ${playerName} تعبان (اللياقة ${fitness}%)، هقعده احتياط وهنزله آخر ٢٠ دقيقة`,
    };
  }
  if (career.matchesPlayed > 0 && lastRating < 6.0) {
    return {
      decision: 'bench_60',
      subOnMinute: 60,
      messageAr: `المدرب: ${playerName}، انت احتياط النهارده، استعد، هنزلك الشوط التاني الدقيقة 60`,
    };
  }
  return {
    decision: 'starter',
    subOnMinute: 0,
    messageAr: `المدرب: ${playerName} أساسي اليوم لمدة ٩٠ دقيقة — العب بقوة!`,
  };
}

export function getPlayerStars(ovr: number): 1 | 2 | 3 | 4 | 5 {
  if (ovr >= 90) return 5;
  if (ovr >= 80) return 4;
  if (ovr >= 70) return 3;
  if (ovr >= 60) return 2;
  return 1;
}

export function formatMarketValueEur(val: number): string {
  const safe = Math.max(100000, Math.round(val));
  if (safe >= 1000000) {
    const m = (safe / 1000000).toFixed(safe % 1000000 === 0 ? 1 : 2).replace(/\.00$/, '.0');
    return `${m} مليون €`;
  }
  return `${Math.round(safe / 1000)} ألف €`;
}

export function getCareerLevelProgress(career: CareerState): {
  level: number;
  pct: number;
  matchesToNext: number;
} {
  const mp = career.matchesPlayed ?? 0;
  const level = Math.min(50, Math.max(1, 1 + Math.floor(mp / 10)));
  const pct = level >= 50 ? 100 : (mp % 10) * 10;
  const matchesToNext = level >= 50 ? 0 : 10 - (mp % 10);
  return { level, pct, matchesToNext };
}

export function applyPowerPointUpgrade(
  career: CareerState,
  stat: 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy'
): CareerState {
  const pts = career.powerPoints ?? 0;
  if (pts <= 0) return career;
  const prevUp = career.powerUpgrades ?? { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 };
  const nextUp = { ...prevUp, [stat]: prevUp[stat] + 1 };
  const nextState: CareerState = {
    ...career,
    powerPoints: pts - 1,
    powerUpgrades: nextUp,
  };
  const newOvr = getUserOvr(nextState);
  const prevStars = career.previousStars ?? getPlayerStars(getUserOvr(career));
  const newStars = getPlayerStars(newOvr);
  const finalState: CareerState = {
    ...nextState,
    previousStars: newStars,
    starCelebrationPending: newStars > prevStars ? newStars : nextState.starCelebrationPending,
  };
  saveCareerState(finalState);
  return finalState;
}

export const CAR_CATALOG: CarSpec[] = [
  { id: 'fiat128', nameAr: 'فيات ١٢٨', nameEn: 'Fiat 128', price: 500, minOvr: 60, colorHex: '#dc2626', badgeAr: 'بداية متواضعة' },
  { id: 'verna', nameAr: 'فيرنا', nameEn: 'Verna Sedan', price: 2000, minOvr: 64, colorHex: '#cbd5e1', badgeAr: 'سيارة المدينة' },
  { id: 'bmw', nameAr: 'بي إم دبليو', nameEn: 'BMW Coupe', price: 10000, minOvr: 70, colorHex: '#1d4ed8', badgeAr: 'نجم الدوري' },
  { id: 'lamborghini', nameAr: 'لامبورجيني', nameEn: 'Lamborghini', price: 50000, minOvr: 80, colorHex: '#facc15', badgeAr: 'أسطورة الملاعب' },
];

export const SPONSOR_CATALOG: Record<Exclude<SponsorTier, 'none'>, {
  nameAr: string;
  nameEn: string;
  perMatchCoins: number;
  perkAr: string;
}> = {
  small: { nameAr: 'راعي الأحذية المحلي', nameEn: 'Local Boot Sponsor', perMatchCoins: 200, perkAr: '+٢٠٠ عملة/مباراة' },
  medium: { nameAr: 'شركة المشروبات الرياضية', nameEn: 'Pro Energy Drink', perMatchCoins: 500, perkAr: '+٥٠٠ عملة/مباراة' },
  big: { nameAr: 'اتصالات العالمي', nameEn: 'etisalat Global', perMatchCoins: 1000, perkAr: '+١٠٠٠ عملة/مباراة' },
};

// =====================================================================
// 50 FIXED SEQUENTIAL STORE ITEMS (5 SECTIONS x 10 ITEMS)
// =====================================================================

// 1. BOOTS (10)
export const STORE_BOOTS_10: StoreBootItem[] = [
  { id: 'boot_spd_white', order: 1, nameAr: 'حذاء سرعة أبيض', price: 500, bootColor: 'white', pacBoost: 2, shoBoost: 0, driBoost: 0, badgeText: '+2 PAC' },
  { id: 'boot_spd_red', order: 2, nameAr: 'حذاء سرعة أحمر', price: 1500, bootColor: 'red', pacBoost: 4, shoBoost: 0, driBoost: 0, badgeText: '+4 PAC' },
  { id: 'boot_spd_gold', order: 3, nameAr: 'حذاء سرعة ذهبي', price: 4000, bootColor: 'white', pacBoost: 6, shoBoost: 0, driBoost: 0, badgeText: '+6 PAC' },
  { id: 'boot_sho_black', order: 4, nameAr: 'حذاء تسديد أسود', price: 500, bootColor: 'black', pacBoost: 0, shoBoost: 2, driBoost: 0, badgeText: '+2 SHO' },
  { id: 'boot_sho_blue', order: 5, nameAr: 'حذاء تسديد أزرق', price: 1500, bootColor: 'blue', pacBoost: 0, shoBoost: 4, driBoost: 0, badgeText: '+4 SHO' },
  { id: 'boot_sho_gold', order: 6, nameAr: 'حذاء تسديد ذهبي', price: 4000, bootColor: 'black', pacBoost: 0, shoBoost: 6, driBoost: 0, badgeText: '+6 SHO' },
  { id: 'boot_dri_green', order: 7, nameAr: 'حذاء مراوغة أخضر', price: 500, bootColor: 'black', pacBoost: 0, shoBoost: 0, driBoost: 2, badgeText: '+2 DRI' },
  { id: 'boot_dri_orange', order: 8, nameAr: 'حذاء مراوغة برتقالي', price: 1500, bootColor: 'red', pacBoost: 0, shoBoost: 0, driBoost: 4, badgeText: '+4 DRI' },
  { id: 'boot_dri_gold', order: 9, nameAr: 'حذاء مراوغة ذهبي', price: 4000, bootColor: 'white', pacBoost: 0, shoBoost: 0, driBoost: 6, badgeText: '+6 DRI' },
  { id: 'boot_legend', order: 10, nameAr: 'حذاء الأسطورة', price: 10000, bootColor: 'white', pacBoost: 4, shoBoost: 4, driBoost: 4, minOvr: 80, badgeText: '+4 PAC/SHO/DRI' },
];

// 2. KITS (10)
export const STORE_KITS_10: StoreKitItem[] = [
  { id: 'kit_ahly', order: 1, nameAr: 'قميص الأهلي (أحمر)', price: 800, kit: { primaryHex: '#c81e2b', trimHex: '#ffffff', shortsHex: '#f8fafc', socksHex: '#c81e2b', clubTag: 'الأهلي' }, badgeText: 'طقم رسمي' },
  { id: 'kit_zamalek', order: 2, nameAr: 'قميص الزمالك (أبيض)', price: 800, kit: { primaryHex: '#f8fafc', trimHex: '#dc2626', shortsHex: '#f8fafc', socksHex: '#f8fafc', clubTag: 'الزمالك' }, badgeText: 'طقم رسمي' },
  { id: 'kit_pyramids', order: 3, nameAr: 'قميص بيراميدز (أزرق)', price: 800, kit: { primaryHex: '#1d4ed8', trimHex: '#38bdf8', shortsHex: '#1e3a8a', socksHex: '#1d4ed8', clubTag: 'بيراميدز' }, badgeText: 'طقم رسمي' },
  { id: 'kit_real', order: 4, nameAr: 'قميص ريال مدريد', price: 2000, kit: { primaryHex: '#f8fafc', trimHex: '#fbbf24', shortsHex: '#f8fafc', socksHex: '#f8fafc', clubTag: 'MADRID' }, badgeText: 'طقم أوروبي' },
  { id: 'kit_liverpool', order: 5, nameAr: 'قميص ليفربول', price: 2000, kit: { primaryHex: '#b91c1c', trimHex: '#ffffff', shortsHex: '#b91c1c', socksHex: '#b91c1c', clubTag: 'LIVERPOOL' }, badgeText: 'طقم أوروبي' },
  { id: 'kit_barca', order: 6, nameAr: 'قميص برشلونة', price: 2000, kit: { primaryHex: '#1e3a8a', trimHex: '#dc2626', shortsHex: '#1e3a8a', socksHex: '#991b1b', clubTag: 'BARCA' }, badgeText: 'طقم أوروبي' },
  { id: 'kit_special_gold', order: 7, nameAr: 'قميص ذهبي خاص', price: 5000, kit: { primaryHex: '#d97706', trimHex: '#fef08a', shortsHex: '#111827', socksHex: '#d97706', clubTag: 'الذهبي' }, ovrBonusAll: 1, badgeText: '+1 OVR للفريق' },
  { id: 'kit_rain', order: 8, nameAr: 'طقم المطر (مضاد للانزلاق)', price: 1000, kit: { primaryHex: '#0f766e', trimHex: '#5eead4', shortsHex: '#115e59', socksHex: '#0f766e', clubTag: 'العاصفة' }, noRainSlip: true, badgeText: 'منع الانزلاق' },
  { id: 'kit_winter', order: 9, nameAr: 'طقم الشتاء (دافئ)', price: 1000, kit: { primaryHex: '#1e293b', trimHex: '#38bdf8', shortsHex: '#0f172a', socksHex: '#1e293b', clubTag: 'الشتاء' }, slowColdDrain: true, badgeText: 'توفير الطاقة' },
  { id: 'kit_captain', order: 10, nameAr: 'قميص الكابتن (شارة القيادة)', price: 3000, kit: { primaryHex: '#991b1b', trimHex: '#facc15', shortsHex: '#111827', socksHex: '#991b1b', clubTag: 'الكابتن' }, isCaptainArmband: true, badgeText: 'أولوية التمرير' },
];

// 3. TRAINING & ENERGY (10)
export const STORE_TRAINING_10: StoreTrainingItem[] = [
  { id: 'tr_energy_drink', order: 1, nameAr: 'مشروب طاقة', descAr: 'طاقة ١٠٠٪ طوال المباراة القادمة', price: 200, effectKind: 'energy_drink', badgeText: '100% طاقة' },
  { id: 'tr_camp_3d', order: 2, nameAr: 'معسكر تدريبي ٣ أيام', descAr: '+3 لكل المهارات لمدة ٣ ماتشات', price: 1000, effectKind: 'camp_3d', badgeText: '+3 ALL (3م)' },
  { id: 'tr_coach_pac', order: 3, nameAr: 'مدرب شخصي (سرعة)', descAr: 'زيادة دائمة في السرعة', price: 2000, effectKind: 'coach_pac', badgeText: '+5 PAC' },
  { id: 'tr_coach_sho', order: 4, nameAr: 'مدرب شخصي (تسديد)', descAr: 'زيادة دائمة في التسديد', price: 2000, effectKind: 'coach_sho', badgeText: '+5 SHO' },
  { id: 'tr_coach_dri', order: 5, nameAr: 'مدرب شخصي (مراوغة)', descAr: 'زيادة دائمة في المراوغة', price: 2000, effectKind: 'coach_dri', badgeText: '+5 DRI' },
  { id: 'tr_fast_heal', order: 6, nameAr: 'علاج إصابة سريع', descAr: 'يقلص مدة الإصابة لماتش ١ فقط', price: 500, effectKind: 'fast_heal', badgeText: 'شفاء عاجل' },
  { id: 'tr_full_rest', order: 7, nameAr: 'راحة كاملة', descAr: 'طاقة ١٠٠٪ فوراً وإزالة الإرهاق', price: 300, effectKind: 'full_rest', badgeText: 'تعافي فوري' },
  { id: 'tr_vitamin', order: 8, nameAr: 'فيتامينات رياضية', descAr: 'منع الإصابات لمدة ٥ ماتشات', price: 400, effectKind: 'vitamin', badgeText: 'حماية 5م' },
  { id: 'tr_training_boot', order: 9, nameAr: 'حذاء التمرين المزدوج', descAr: 'التمرين القادم يعطيك +4 بدل +2', price: 800, effectKind: 'training_boot', badgeText: '2x تمرين (+4)' },
  { id: 'tr_golden_ball', order: 10, nameAr: 'كرة تدريب ذهبية', descAr: 'تكسب +50 عملة لكل هدف في التمرين', price: 1500, effectKind: 'golden_ball', badgeText: '+50 عملة/هدف' },
];

// 4. SPONSORS CONTRACT (10)
export const STORE_SPONSORS_10: StoreSponsorItem[] = [
  { id: 'sp_koshary', order: 1, nameAr: 'كشري التحرير', brandCode: 'التحرير', matchesTotal: 5, coinsPerMatch: 200, perksAr: 'شعار صغير + إعلان ٥ ثواني قبل الماتش', showJerseyLogo: true, showPreMatchAd5s: true },
  { id: 'sp_juhayna', order: 2, nameAr: 'جهينة', brandCode: 'جهينة', matchesTotal: 5, coinsPerMatch: 300, perksAr: 'شعار على القميص + مكافأة فوز', showJerseyLogo: true },
  { id: 'sp_etisalat', order: 3, nameAr: 'اتصالات', brandCode: 'etisalat', matchesTotal: 10, coinsPerMatch: 500, perksAr: 'شعار وسط القميص + إعلان في المنيو', showJerseyLogo: true, showMenuBanner: true },
  { id: 'sp_riyadh', order: 4, nameAr: 'موسم الرياض', brandCode: 'الرياض', matchesTotal: 10, coinsPerMatch: 800, perksAr: 'لافتات وإعلانات حول الملعب', showJerseyLogo: true, showStadiumBoards: true },
  { id: 'sp_nike', order: 5, nameAr: 'نايكي', brandCode: 'NIKE', matchesTotal: 15, coinsPerMatch: 1200, perksAr: 'حذاء خاص + إعلانات في الملعب', showJerseyLogo: true, showStadiumBoards: true },
  { id: 'sp_adidas', order: 6, nameAr: 'أديداس', brandCode: 'adidas', matchesTotal: 15, coinsPerMatch: 1200, perksAr: 'شعار القميص ولوحات الملعب', showJerseyLogo: true, showStadiumBoards: true },
  { id: 'sp_pepsi', order: 7, nameAr: 'بيبسي', brandCode: 'PEPSI', matchesTotal: 20, coinsPerMatch: 1500, perksAr: 'لوحات بيبسي حول الملعب', showJerseyLogo: true, showStadiumBoards: true },
  { id: 'sp_nbe', order: 8, nameAr: 'البنك الأهلي المصري', brandCode: 'NBE', matchesTotal: 20, coinsPerMatch: 2000, perksAr: 'رعاية رسمية على القميص والملعب', showJerseyLogo: true, showStadiumBoards: true },
  { id: 'sp_bmw', order: 9, nameAr: 'بي إم دبليو (BMW)', brandCode: 'BMW', matchesTotal: 20, coinsPerMatch: 2500, perksAr: '+ سيارة BMW مجاناً في الجراج!', freeCar: 'bmw', showJerseyLogo: true, showStadiumBoards: true },
  { id: 'sp_emirates', order: 10, nameAr: 'طيران الإمارات', brandCode: 'Emirates', matchesTotal: 32, coinsPerMatch: 5000, minOvr: 85, perksAr: '+ شعار القميص + لامبورجيني مجاناً!', freeCar: 'lamborghini', showJerseyLogo: true, showMenuBanner: true, showStadiumBoards: true },
];

// 5. CLUBS & STADIUM (10)
export const STORE_CLUBS_10: StoreClubStadiumItem[] = [
  { id: 'cs_buy_club', order: 1, nameAr: 'شراء نادي وتسميته', descAr: 'امتلك نادياً خاصاً باسمك في الدوري', price: 5000, effectKind: 'buy_club', badgeText: 'ملكية نادي' },
  { id: 'cs_stad_10k', order: 2, nameAr: 'ملعب ١٠ آلاف متفرج', descAr: '+200 عملة إضافية عند كل فوز في أرضك', price: 3000, effectKind: 'stad_10k', winBonus: 200, badgeText: '+200/فوز' },
  { id: 'cs_stad_30k', order: 3, nameAr: 'ملعب ٣٠ ألف متفرج', descAr: '+350 عملة إضافية عند كل فوز في أرضك', price: 10000, effectKind: 'stad_30k', winBonus: 350, badgeText: '+350/فوز' },
  { id: 'cs_stad_75k', order: 4, nameAr: 'ستاد القاهرة ٧٥ ألف', descAr: '+500 عملة/فوز + احتفال تيفو جماهيري', price: 30000, effectKind: 'stad_75k', winBonus: 500, badgeText: '+500 + تيفو' },
  { id: 'cs_floodlights', order: 5, nameAr: 'تطوير الإضاءة الكاشفة', descAr: 'مباريات ليلية ساطعة دون ظلال', price: 2000, effectKind: 'floodlights', badgeText: 'إضاءة فائقة' },
  { id: 'cs_jumbotron', order: 6, nameAr: 'شاشة عملاقة في الملعب', descAr: 'عرض وجهك واسمك ودقيقة الهدف على الشاشة', price: 5000, effectKind: 'jumbotron', badgeText: 'شاشة أهداف' },
  { id: 'cs_new_turf', order: 7, nameAr: 'عشب أرضي جديد', descAr: 'أرضية خضراء زاهية ودحرجة كرة أسرع', price: 4000, effectKind: 'new_turf', badgeText: 'أرضية ناعمة' },
  { id: 'cs_dressing_room', order: 8, nameAr: 'غرفة ملابس حديثة', descAr: 'استرجاع معنويات ولياقة أعلى بين الشوطين', price: 3000, effectKind: 'dressing_room', badgeText: '+5% بين الشوطين' },
  { id: 'cs_team_bus', order: 9, nameAr: 'حافلة فاخرة للفريق', descAr: 'شارة وصول فاخرة في القائمة الرئيسية', price: 8000, effectKind: 'team_bus', badgeText: 'وصول أسطوري' },
  { id: 'cs_youth_academy', order: 10, nameAr: 'أكاديمية ناشئين', descAr: 'توليد موهبة OVR 60+ كل أسبوع للضم أو البيع', price: 15000, effectKind: 'youth_academy', badgeText: 'ناشئ أسبوعي' },
];

// Legacy compatible views for CreatePlayer / Squad / PostMatch components
export const STORE_KITS: StoreKitOffer[] = [
  {
    id: 'kit_home_red',
    nameAr: 'طقم أحمر أساسي',
    nameEn: 'Home Red Kit',
    price: 0,
    kit: { primaryHex: '#dc2626', trimHex: '#ffffff', shortsHex: '#991b1b', socksHex: '#dc2626', clubTag: 'الأحمر' },
  },
  ...STORE_KITS_10.map((k) => ({ id: k.id, nameAr: k.nameAr, nameEn: k.nameAr, price: k.price, kit: k.kit })),
];

export const STORE_BOOTS: StoreBootOffer[] = [
  { id: 'boot_default', nameAr: 'حذاء البداية الأسود', nameEn: 'Starter Black Boots', bootColor: 'black', boostStat: 'PAC', boostValue: 0, price: 0 },
  ...STORE_BOOTS_10.map((b) => ({
    id: b.id,
    nameAr: b.nameAr,
    nameEn: b.nameAr,
    bootColor: b.bootColor,
    boostStat: (b.shoBoost >= b.pacBoost && b.shoBoost >= b.driBoost ? 'SHO' : b.driBoost > b.pacBoost ? 'DRI' : 'PAC') as 'PAC' | 'SHO' | 'DRI',
    boostValue: Math.max(b.pacBoost, b.shoBoost, b.driBoost),
    price: b.price,
  })),
];

export const STORE_STADIUMS: StoreStadiumOffer[] = [
  { id: 'stad_small', nameAr: 'ملعب الناشئين (١٠ آلاف)', nameEn: 'Youth Stadium (10k)', capacityLabel: '10,000', imageKey: 'small', price: 0 },
  { id: 'stad_medium', nameAr: 'ملعب المدينة (٣٠ ألف)', nameEn: 'City Stadium (30k)', capacityLabel: '30,000', imageKey: 'medium', price: 10000 },
  { id: 'stad_cairo', nameAr: 'ستاد القاهرة الكبير (٧٥ ألف)', nameEn: 'Cairo Giant Stadium (75k)', capacityLabel: '75,000', imageKey: 'cairo', price: 30000 },
];

export const STORE_SKILLS: StoreSkillOffer[] = [
  { id: 'speed', nameAr: 'تطوير السرعة', nameEn: 'Speed Upgrade', statLabel: 'PAC +2', maxLevel: 3, prices: [600, 1400, 2800] },
  { id: 'shot', nameAr: 'قوة التسديد', nameEn: 'Shot Power', statLabel: 'SHO +2', maxLevel: 3, prices: [600, 1400, 2800] },
  { id: 'dribble', nameAr: 'مهارة المراوغة', nameEn: 'Dribbling Skill', statLabel: 'DRI +2', maxLevel: 3, prices: [600, 1400, 2800] },
];

export const STORE_PLAYERS: StorePlayerOffer[] = [
  { id: 'sp_b1', nameAr: 'أحمد حمدي', position: 'MF', ovr: 62, pac: 64, sho: 58, pas: 65, dri: 63, rarity: 'bronze', price: 350 },
  { id: 'sp_b2', nameAr: 'خالد صبحي', position: 'DF', ovr: 64, pac: 61, sho: 49, pas: 60, dri: 57, rarity: 'bronze', price: 420 },
  { id: 'sp_s1', nameAr: 'إبراهيم عادل', position: 'FW', ovr: 72, pac: 78, sho: 71, pas: 69, dri: 76, rarity: 'silver', price: 1150 },
  { id: 'sp_s2', nameAr: 'محمد شحاتة', position: 'MF', ovr: 73, pac: 73, sho: 68, pas: 75, dri: 74, rarity: 'silver', price: 1300 },
  { id: 'sp_s3', nameAr: 'أحمد فتوح', position: 'DF', ovr: 74, pac: 76, sho: 63, pas: 74, dri: 75, rarity: 'silver', price: 1450 },
  { id: 'sp_g1', nameAr: 'إمام عاشور', position: 'MF', ovr: 80, pac: 81, sho: 79, pas: 82, dri: 81, rarity: 'gold', price: 2900 },
  { id: 'sp_g2', nameAr: 'أحمد سيد زيزو', position: 'FW', ovr: 82, pac: 85, sho: 81, pas: 80, dri: 84, rarity: 'gold', price: 3400 },
  { id: 'sp_g3', nameAr: 'محمد الشناوي', position: 'GK', ovr: 81, pac: 55, sho: 44, pas: 72, dri: 62, rarity: 'gold', price: 3100 },
  { id: 'sp_sp1', nameAr: 'محمد صلاح', position: 'FW', ovr: 90, pac: 91, sho: 89, pas: 86, dri: 92, rarity: 'special', price: 6800 },
  { id: 'sp_sp2', nameAr: 'عمر مرموش', position: 'FW', ovr: 87, pac: 92, sho: 85, pas: 81, dri: 88, rarity: 'special', price: 5400 },
];

// =====================================================================
// 5-LEVEL PROGRESSION TIERS (3 WINS IN A ROW -> LEVEL UP)
// =====================================================================
export interface ProgressionTierSpec {
  level: ProgressionLevel;
  nameAr: string;
  tierDescAr: string;
  oppOvrRange: [number, number];
  oppSpeedMult: number;
  superGk: boolean;
  staminaDrainMult: number;
  crowd75k: boolean;
  winCoins: number;
  levelUpOvr: number;
  trophyOnClear: boolean;
  clubIds: string[];
}

export const PROGRESSION_TIERS: Record<ProgressionLevel, ProgressionTierSpec> = {
  1: {
    level: 1,
    nameAr: 'الدوري المصري الممتاز - المستوى ١',
    tierDescAr: 'خصوم ٥٥-٦٠ OVR · سرعة هادئة · فوز = +٢٠٠ عملة',
    oppOvrRange: [55, 60],
    oppSpeedMult: 0.88,
    superGk: false,
    staminaDrainMult: 0.9,
    crowd75k: false,
    winCoins: 200,
    levelUpOvr: 1,
    trophyOnClear: false,
    clubIds: ['club_mahalla', 'club_petrojet', 'club_gouna', 'club_pharco'],
  },
  2: {
    level: 2,
    nameAr: 'المستوى ٢: دوري الدرجة الثالثة',
    tierDescAr: 'خصوم ٦٠-٦٥ OVR · أسرع +٥٪ · فوز = +٣٠٠ عملة',
    oppOvrRange: [60, 65],
    oppSpeedMult: 0.96,
    superGk: false,
    staminaDrainMult: 1.0,
    crowd75k: false,
    winCoins: 300,
    levelUpOvr: 1,
    trophyOnClear: false,
    clubIds: ['club_bank', 'club_talaea', 'club_pharco', 'club_gouna'],
  },
  3: {
    level: 3,
    nameAr: 'المستوى ٣: دوري الدرجة الثانية',
    tierDescAr: 'خصوم ٦٥-٧٠ OVR · صعوبة متوسطة · فوز = +٥٠٠ عملة',
    oppOvrRange: [65, 70],
    oppSpeedMult: 1.0,
    superGk: false,
    staminaDrainMult: 1.05,
    crowd75k: false,
    winCoins: 500,
    levelUpOvr: 1,
    trophyOnClear: false,
    clubIds: ['club_enppi', 'club_smouha', 'club_bank', 'club_talaea'],
  },
  4: {
    level: 4,
    nameAr: 'المستوى ٤: الدوري الممتاز (أندية متوسطة)',
    tierDescAr: 'الإسماعيلي / المصري / سموحة / إنبي · فوز = +٨٠٠ عملة',
    oppOvrRange: [70, 75],
    oppSpeedMult: 1.06,
    superGk: false,
    staminaDrainMult: 1.12,
    crowd75k: false,
    winCoins: 800,
    levelUpOvr: 1,
    trophyOnClear: false,
    clubIds: ['club_ismaily', 'club_masry', 'club_smouha', 'club_enppi', 'club_ittihad', 'club_ceramica'],
  },
  5: {
    level: 5,
    nameAr: 'المستوى ٥: عمالقة الممتاز (الأسطوري)',
    tierDescAr: 'الأهلي / الزمالك / بيراميدز فقط · حارس خارق · ٧٥ ألف متفرج',
    oppOvrRange: [80, 88],
    oppSpeedMult: 1.15,
    superGk: true,
    staminaDrainMult: 1.25,
    crowd75k: true,
    winCoins: 2000,
    levelUpOvr: 2,
    trophyOnClear: true,
    clubIds: ['club_ahly', 'club_zamalek', 'club_pyramids'],
  },
};

export const EGYPTIAN_CLUBS_SEED: Array<Omit<LeagueClub, 'played' | 'won' | 'drawn' | 'lost' | 'gf' | 'ga' | 'pts'>> = [
  { id: 'club_ahly', nameAr: 'الأهلي', nameEn: 'Al Ahly SC', shortAr: 'الأهلي', ovr: 78, tier: 'premier', stadiumAr: 'ستاد القاهرة الدولي', kit: { primaryHex: '#c81e2b', trimHex: '#ffffff', shortsHex: '#f8fafc', socksHex: '#c81e2b', clubTag: 'الأهلي' } },
  { id: 'club_zamalek', nameAr: 'الزمالك', nameEn: 'Zamalek SC', shortAr: 'الزمالك', ovr: 75, tier: 'premier', stadiumAr: 'ستاد القاهرة الدولي', kit: { primaryHex: '#f8fafc', trimHex: '#dc2626', shortsHex: '#f8fafc', socksHex: '#f8fafc', clubTag: 'الزمالك' } },
  { id: 'club_pyramids', nameAr: 'بيراميدز', nameEn: 'Pyramids FC', shortAr: 'بيراميدز', ovr: 74, tier: 'premier', stadiumAr: 'ستاد الدفاع الجوي', kit: { primaryHex: '#1d4ed8', trimHex: '#38bdf8', shortsHex: '#1e3a8a', socksHex: '#1d4ed8', clubTag: 'بيراميدز' } },
  { id: 'club_masry', nameAr: 'المصري', nameEn: 'Al Masry SC', shortAr: 'المصري', ovr: 70, tier: 'premier', stadiumAr: 'ستاد بورسعيد', kit: { primaryHex: '#15803d', trimHex: '#ffffff', shortsHex: '#166534', socksHex: '#15803d', clubTag: 'المصري' } },
  { id: 'club_ismaily', nameAr: 'الإسماعيلي', nameEn: 'Ismaily SC', shortAr: 'الإسماعيلي', ovr: 68, tier: 'premier', stadiumAr: 'ستاد الإسماعيلية', kit: { primaryHex: '#eab308', trimHex: '#1d4ed8', shortsHex: '#1e40af', socksHex: '#eab308', clubTag: 'الدراويش' } },
  { id: 'club_ittihad', nameAr: 'الاتحاد السكندري', nameEn: 'Al Ittihad Alexandria', shortAr: 'الاتحاد', ovr: 68, tier: 'premier', stadiumAr: 'ستاد الإسكندرية', kit: { primaryHex: '#166534', trimHex: '#ffffff', shortsHex: '#f8fafc', socksHex: '#166534', clubTag: 'الاتحاد' } },
  { id: 'club_ceramica', nameAr: 'سيراميكا كليوباترا', nameEn: 'Ceramica Cleopatra', shortAr: 'سيراميكا', ovr: 70, tier: 'premier', stadiumAr: 'ستاد المقاولون العرب', kit: { primaryHex: '#b91c1c', trimHex: '#fbbf24', shortsHex: '#7f1d1d', socksHex: '#b91c1c', clubTag: 'سيراميكا' } },
  { id: 'club_enppi', nameAr: 'إنبي', nameEn: 'ENPPI', shortAr: 'إنبي', ovr: 67, tier: 'second', stadiumAr: 'ستاد بتروسبورت', kit: { primaryHex: '#2563eb', trimHex: '#f97316', shortsHex: '#1e3a8a', socksHex: '#2563eb', clubTag: 'إنبي' } },
  { id: 'club_smouha', nameAr: 'سموحة', nameEn: 'Smouha', shortAr: 'سموحة', ovr: 67, tier: 'second', stadiumAr: 'ستاد الإسكندرية', kit: { primaryHex: '#0284c7', trimHex: '#ffffff', shortsHex: '#0369a1', socksHex: '#0284c7', clubTag: 'سموحة' } },
  { id: 'club_bank', nameAr: 'البنك الأهلي', nameEn: 'National Bank of Egypt', shortAr: 'البنك', ovr: 66, tier: 'second', stadiumAr: 'ستاد بتروسبورت', kit: { primaryHex: '#14532d', trimHex: '#f97316', shortsHex: '#111827', socksHex: '#14532d', clubTag: 'البنك' } },
  { id: 'club_modern', nameAr: 'مودرن سبورت', nameEn: 'Modern Sport', shortAr: 'مودرن', ovr: 67, tier: 'premier', stadiumAr: 'ستاد السلام', kit: { primaryHex: '#f8fafc', trimHex: '#dc2626', shortsHex: '#111827', socksHex: '#f8fafc', clubTag: 'مودرن' } },
  { id: 'club_petrojet', nameAr: 'بتروجيت', nameEn: 'Petrojet', shortAr: 'بتروجيت', ovr: 63, tier: 'second', stadiumAr: 'ستاد السويس', kit: { primaryHex: '#be123c', trimHex: '#38bdf8', shortsHex: '#1e293b', socksHex: '#be123c', clubTag: 'بتروجيت' } },
  { id: 'club_mahalla', nameAr: 'غزل المحلة', nameEn: 'Ghazl El Mahalla', shortAr: 'المحلة', ovr: 63, tier: 'second', stadiumAr: 'ستاد المحلة', kit: { primaryHex: '#0ea5e9', trimHex: '#ffffff', shortsHex: '#0284c7', socksHex: '#0ea5e9', clubTag: 'المحلة' } },
  { id: 'club_gouna', nameAr: 'الجونة', nameEn: 'El Gouna', shortAr: 'الجونة', ovr: 64, tier: 'second', stadiumAr: 'ملعب خالد بشارة', kit: { primaryHex: '#facc15', trimHex: '#0f172a', shortsHex: '#0f172a', socksHex: '#facc15', clubTag: 'الجونة' } },
  { id: 'club_talaea', nameAr: 'طلائع الجيش', nameEn: "Tala'ea El Gaish", shortAr: 'الطلائع', ovr: 65, tier: 'second', stadiumAr: 'ستاد جهاز الرياضة', kit: { primaryHex: '#b91c1c', trimHex: '#111827', shortsHex: '#111827', socksHex: '#b91c1c', clubTag: 'الطلائع' } },
  { id: 'club_haras', nameAr: 'حرس الحدود', nameEn: 'Haras El Hodoud', shortAr: 'الحرس', ovr: 62, tier: 'second', stadiumAr: 'ستاد حرس الحدود', kit: { primaryHex: '#991b1b', trimHex: '#f8fafc', shortsHex: '#1e293b', socksHex: '#991b1b', clubTag: 'الحرس' } },
  { id: 'club_zed', nameAr: 'زد', nameEn: 'ZED FC', shortAr: 'زد', ovr: 68, tier: 'premier', stadiumAr: 'ستاد القاهرة الدولي', kit: { primaryHex: '#111827', trimHex: '#a3e635', shortsHex: '#111827', socksHex: '#111827', clubTag: 'زد' } },
  { id: 'club_pharco', nameAr: 'فاركو', nameEn: 'Pharco', shortAr: 'فاركو', ovr: 64, tier: 'second', stadiumAr: 'ستاد برج العرب', kit: { primaryHex: '#ea580c', trimHex: '#ffffff', shortsHex: '#1e293b', socksHex: '#ea580c', clubTag: 'فاركو' } },
  { id: 'club_kahraba', nameAr: 'كهرباء الإسماعيلية', nameEn: 'Kahraba Ismailia', shortAr: 'الكهرباء', ovr: 60, tier: 'youth', stadiumAr: 'ستاد الإسماعيلية', kit: { primaryHex: '#facc15', trimHex: '#1e3a8a', shortsHex: '#1e3a8a', socksHex: '#facc15', clubTag: 'كهرباء' } },
  { id: 'club_mokawloon', nameAr: 'المقاولون العرب', nameEn: 'Al Mokawloon', shortAr: 'المقاولون', ovr: 64, tier: 'second', stadiumAr: 'ستاد عثمان أحمد عثمان', kit: { primaryHex: '#eab308', trimHex: '#111827', shortsHex: '#111827', socksHex: '#eab308', clubTag: 'المقاولون' } },
  { id: 'club_wadi_degla', nameAr: 'وادي دجلة', nameEn: 'Wadi Degla', shortAr: 'دجلة', ovr: 63, tier: 'second', stadiumAr: 'ستاد السلام', kit: { primaryHex: '#f59e0b', trimHex: '#111827', shortsHex: '#111827', socksHex: '#f59e0b', clubTag: 'دجلة' } },
];

export const SECOND_DIV_CLUBS_SEED: Array<{ id: string; nameAr: string; ovr: number; kit: LeagueClub['kit'] }> = [
  { id: 'div2_mokawloon', nameAr: 'المقاولون العرب', ovr: 68, kit: { primaryHex: '#eab308', trimHex: '#111827', shortsHex: '#111827', socksHex: '#eab308', clubTag: 'المقاولون' } },
  { id: 'div2_baladeya', nameAr: 'بلدية المحلة', ovr: 66, kit: { primaryHex: '#dc2626', trimHex: '#ffffff', shortsHex: '#dc2626', socksHex: '#dc2626', clubTag: 'البلدية' } },
  { id: 'div2_dakhleya', nameAr: 'الداخلية', ovr: 66, kit: { primaryHex: '#b91c1c', trimHex: '#0f172a', shortsHex: '#0f172a', socksHex: '#b91c1c', clubTag: 'الداخلية' } },
  { id: 'div2_haras', nameAr: 'حرس الحدود', ovr: 68, kit: { primaryHex: '#991b1b', trimHex: '#ffffff', shortsHex: '#1e293b', socksHex: '#991b1b', clubTag: 'الحرس' } },
  { id: 'div2_wadi', nameAr: 'وادي دجلة', ovr: 67, kit: { primaryHex: '#f59e0b', trimHex: '#111827', shortsHex: '#111827', socksHex: '#f59e0b', clubTag: 'دجلة' } },
  { id: 'div2_qanah', nameAr: 'القناة', ovr: 65, kit: { primaryHex: '#0284c7', trimHex: '#facc15', shortsHex: '#0369a1', socksHex: '#0284c7', clubTag: 'القناة' } },
  { id: 'div2_aswan', nameAr: 'أسوان', ovr: 65, kit: { primaryHex: '#1d4ed8', trimHex: '#ffffff', shortsHex: '#1e3a8a', socksHex: '#1d4ed8', clubTag: 'أسوان' } },
  { id: 'div2_tersana', nameAr: 'الترسانة', ovr: 66, kit: { primaryHex: '#0369a1', trimHex: '#ffffff', shortsHex: '#0f172a', socksHex: '#0369a1', clubTag: 'الشواكيش' } },
  { id: 'div2_proxy', nameAr: 'بروكسي', ovr: 64, kit: { primaryHex: '#7c3aed', trimHex: '#ffffff', shortsHex: '#4c1d95', socksHex: '#7c3aed', clubTag: 'بروكسي' } },
  { id: 'div2_la_vienna', nameAr: 'لافيينا', ovr: 66, kit: { primaryHex: '#0ea5e9', trimHex: '#0f172a', shortsHex: '#0f172a', socksHex: '#0ea5e9', clubTag: 'لافيينا' } },
  { id: 'div2_mansoura', nameAr: 'المنصورة', ovr: 65, kit: { primaryHex: '#ea580c', trimHex: '#ffffff', shortsHex: '#9a3412', socksHex: '#ea580c', clubTag: 'المنصورة' } },
  { id: 'div2_tantaa', nameAr: 'طنطا', ovr: 64, kit: { primaryHex: '#eab308', trimHex: '#1e293b', shortsHex: '#1e293b', socksHex: '#eab308', clubTag: 'طنطا' } },
  { id: 'div2_suez', nameAr: 'منتخب السويس', ovr: 64, kit: { primaryHex: '#16a34a', trimHex: '#ffffff', shortsHex: '#14532d', socksHex: '#16a34a', clubTag: 'السويس' } },
  { id: 'div2_sekkah', nameAr: 'السكة الحديد', ovr: 65, kit: { primaryHex: '#dc2626', trimHex: '#facc15', shortsHex: '#111827', socksHex: '#dc2626', clubTag: 'السكة' } },
];

export const EUROPE_CLUBS_SEED: Array<Omit<LeagueClub, 'played' | 'won' | 'drawn' | 'lost' | 'gf' | 'ga' | 'pts'>> = [
  { id: 'eu_real_madrid', nameAr: 'ريال مدريد', nameEn: 'Real Madrid', shortAr: 'الريال', ovr: 92, tier: 'europe', stadiumAr: 'سانتياغو برنابيو', kit: { primaryHex: '#f8fafc', trimHex: '#fbbf24', shortsHex: '#f8fafc', socksHex: '#f8fafc', clubTag: 'MADRID' } },
  { id: 'eu_liverpool', nameAr: 'ليفربول', nameEn: 'Liverpool FC', shortAr: 'الريدز', ovr: 90, tier: 'europe', stadiumAr: 'أنفيلد', kit: { primaryHex: '#c8102e', trimHex: '#ffffff', shortsHex: '#c8102e', socksHex: '#c8102e', clubTag: 'LIVERPOOL' } },
  { id: 'eu_barcelona', nameAr: 'برشلونة', nameEn: 'FC Barcelona', shortAr: 'البرسا', ovr: 90, tier: 'europe', stadiumAr: 'كامب نو', kit: { primaryHex: '#1e3a8a', trimHex: '#dc2626', shortsHex: '#1e3a8a', socksHex: '#b91c1c', clubTag: 'BARCA' } },
];

export const EGYPT_NATIONAL_SQUAD: Array<{ nameAr: string; number: number; role: PlayerRole }> = [
  { nameAr: 'محمد الشناوي', number: 1, role: 'GK' },
  { nameAr: 'محمد هاني', number: 3, role: 'RB' },
  { nameAr: 'محمد عبد المنعم', number: 24, role: 'RCB' },
  { nameAr: 'رامي ربيعة', number: 5, role: 'LCB' },
  { nameAr: 'أحمد فتوح', number: 13, role: 'LB' },
  { nameAr: 'مروان عطية', number: 19, role: 'CDM' },
  { nameAr: 'إمام عاشور', number: 8, role: 'LCM' },
  { nameAr: 'حمدي فتحي', number: 14, role: 'RCM' },
  { nameAr: 'محمد صلاح', number: 11, role: 'RW' },
  { nameAr: 'عمر مرموش', number: 7, role: 'LW' },
  { nameAr: 'النجم المصري', number: 10, role: 'ST' },
];

export const CWC_CLUB_ROSTERS: Record<string, Array<{ nameAr: string; number: number; role: PlayerRole }>> = {
  cwc_real: [
    { nameAr: 'تيبو كورتوا', number: 1, role: 'GK' },
    { nameAr: 'كارفاخال', number: 2, role: 'RB' },
    { nameAr: 'روديجر', number: 22, role: 'RCB' },
    { nameAr: 'ميليتاو', number: 3, role: 'LCB' },
    { nameAr: 'ميندي', number: 23, role: 'LB' },
    { nameAr: 'تشواميني', number: 14, role: 'CDM' },
    { nameAr: 'فالفيردي', number: 8, role: 'RCM' },
    { nameAr: 'بيلينجهام', number: 5, role: 'LCM' },
    { nameAr: 'رودريجو', number: 11, role: 'RW' },
    { nameAr: 'فينيسيوس', number: 7, role: 'LW' },
    { nameAr: 'مبابي', number: 9, role: 'ST' },
  ],
  cwc_city: [
    { nameAr: 'إيديرسون', number: 31, role: 'GK' },
    { nameAr: 'ووكر', number: 2, role: 'RB' },
    { nameAr: 'روبن دياز', number: 3, role: 'RCB' },
    { nameAr: 'ستونز', number: 5, role: 'LCB' },
    { nameAr: 'جفارديول', number: 24, role: 'LB' },
    { nameAr: 'رودري', number: 16, role: 'CDM' },
    { nameAr: 'دي بروين', number: 17, role: 'LCM' },
    { nameAr: 'فودين', number: 47, role: 'RCM' },
    { nameAr: 'برناردو سيلفا', number: 20, role: 'RW' },
    { nameAr: 'دوكو', number: 11, role: 'LW' },
    { nameAr: 'هالاند', number: 9, role: 'ST' },
  ],
  cwc_flamengo: [
    { nameAr: 'روسي', number: 1, role: 'GK' },
    { nameAr: 'ويسلي', number: 43, role: 'RB' },
    { nameAr: 'ليو أورتيز', number: 3, role: 'RCB' },
    { nameAr: 'فابريسيو', number: 15, role: 'LCB' },
    { nameAr: 'أيرتون لوكاس', number: 6, role: 'LB' },
    { nameAr: 'بولجار', number: 5, role: 'CDM' },
    { nameAr: 'جيرسون', number: 8, role: 'RCM' },
    { nameAr: 'أراسكايتا', number: 14, role: 'LCM' },
    { nameAr: 'برونو هنريكي', number: 27, role: 'LW' },
    { nameAr: 'لويز أراوخو', number: 7, role: 'RW' },
    { nameAr: 'بيدرو', number: 9, role: 'ST' },
  ],
  cwc_alain: [
    { nameAr: 'خالد عيسى', number: 17, role: 'GK' },
    { nameAr: 'بندر الأحبابي', number: 11, role: 'RB' },
    { nameAr: 'كوامي أوتون', number: 3, role: 'RCB' },
    { nameAr: 'خالد الهاشمي', number: 5, role: 'LCB' },
    { nameAr: 'إريك', number: 15, role: 'LB' },
    { nameAr: 'بارك يونغ', number: 6, role: 'CDM' },
    { nameAr: 'يحيى نادر', number: 8, role: 'LCM' },
    { nameAr: 'ماتياس بالاسيوس', number: 20, role: 'RCM' },
    { nameAr: 'كاكو', number: 10, role: 'RW' },
    { nameAr: 'سفيان رحيمي', number: 21, role: 'LW' },
    { nameAr: 'لابا كودجو', number: 9, role: 'ST' },
  ],
};

export const DEFAULT_YOUTH_ROSTER: Array<{ nameAr: string; number: number; role: PlayerRole }> = [
  { nameAr: 'أحمد علي', number: 1, role: 'GK' },
  { nameAr: 'محمد خالد', number: 2, role: 'RB' },
  { nameAr: 'يوسف سامي', number: 3, role: 'RCB' },
  { nameAr: 'عمر طارق', number: 4, role: 'LCB' },
  { nameAr: 'كريم محمود', number: 5, role: 'LB' },
  { nameAr: 'إسلام حسن', number: 6, role: 'CDM' },
  { nameAr: 'محمود فوزي', number: 8, role: 'LCM' },
  { nameAr: 'طارق سعيد', number: 7, role: 'RW' },
  { nameAr: 'مصطفى مراد', number: 11, role: 'LW' },
  { nameAr: 'حسن عبد الله', number: 9, role: 'ST' },
  { nameAr: 'وليد صبري', number: 10, role: 'ST' },
  { nameAr: 'أحمد رجب', number: 16, role: 'GK' },
  { nameAr: 'محمد عادل', number: 12, role: 'RCB' },
  { nameAr: 'محمود شحاتة', number: 14, role: 'LCM' },
  { nameAr: 'إبراهيم سعيد', number: 15, role: 'RW' },
  { nameAr: 'هاني سالم', number: 18, role: 'ST' },
];

export const CLUB_REAL_ROSTERS: Record<string, Array<{ nameAr: string; number: number; role: PlayerRole }>> = {
  club_ahly: [
    { nameAr: 'محمد الشناوي', number: 1, role: 'GK' },
    { nameAr: 'محمد هاني', number: 30, role: 'RB' },
    { nameAr: 'أشرف داري', number: 15, role: 'RCB' },
    { nameAr: 'ياسر إبراهيم', number: 6, role: 'LCB' },
    { nameAr: 'يحيى عطية الله', number: 21, role: 'LB' },
    { nameAr: 'مروان عطية', number: 13, role: 'CDM' },
    { nameAr: 'إمام عاشور', number: 22, role: 'LCM' },
    { nameAr: 'أحمد رضا', number: 17, role: 'RCM' },
    { nameAr: 'حسين الشحات', number: 14, role: 'RW' },
    { nameAr: 'طاهر محمد طاهر', number: 27, role: 'LW' },
    { nameAr: 'وسام أبو علي', number: 9, role: 'ST' },
    { nameAr: 'مصطفى شوبير', number: 31, role: 'GK' },
    { nameAr: 'كريم نيدفيد', number: 18, role: 'LCM' },
    { nameAr: 'أحمد نبيل كوكا', number: 36, role: 'LB' },
    { nameAr: 'رامي ربيعة', number: 5, role: 'RCB' },
    { nameAr: 'محمد مجدي أفشة', number: 19, role: 'RCM' },
    { nameAr: 'محمود عبد المنعم كهربا', number: 7, role: 'ST' },
    { nameAr: 'عمرو السولية', number: 17, role: 'CDM' },
  ],
  club_zamalek: [
    { nameAr: 'محمد عواد', number: 1, role: 'GK' },
    { nameAr: 'عمر جابر', number: 4, role: 'RB' },
    { nameAr: 'محمود حمدي الونش', number: 28, role: 'RCB' },
    { nameAr: 'حسام عبد المجيد', number: 5, role: 'LCB' },
    { nameAr: 'محمود بنتايج', number: 29, role: 'LB' },
    { nameAr: 'نبيل عماد دونجا', number: 8, role: 'CDM' },
    { nameAr: 'عبد الله السعيد', number: 19, role: 'LCM' },
    { nameAr: 'أحمد سيد زيزو', number: 25, role: 'RW' },
    { nameAr: 'مصطفى شلبي', number: 11, role: 'LW' },
    { nameAr: 'سيف الدين الجزيري', number: 30, role: 'ST' },
    { nameAr: 'ناصر منسي', number: 9, role: 'ST' },
    { nameAr: 'محمد صبحي', number: 16, role: 'GK' },
    { nameAr: 'محمد شحاتة', number: 17, role: 'LCM' },
    { nameAr: 'ناصر ماهر', number: 22, role: 'RCM' },
    { nameAr: 'أحمد حمدي', number: 15, role: 'LCM' },
    { nameAr: 'شيكابالا', number: 10, role: 'RW' },
    { nameAr: 'حسام أشرف', number: 18, role: 'ST' },
    { nameAr: 'محمد طارق', number: 20, role: 'RB' },
  ],
  club_pyramids: [
    { nameAr: 'أحمد الشناوي', number: 1, role: 'GK' },
    { nameAr: 'محمد الشيبي', number: 15, role: 'RB' },
    { nameAr: 'أحمد سامي', number: 4, role: 'RCB' },
    { nameAr: 'محمود مرعي', number: 3, role: 'LCB' },
    { nameAr: 'محمد حمدي', number: 14, role: 'LB' },
    { nameAr: 'مهند لاشين', number: 6, role: 'CDM' },
    { nameAr: 'وليد الكرتي', number: 21, role: 'LCM' },
    { nameAr: 'بلاتي توريه', number: 17, role: 'RCM' },
    { nameAr: 'مصطفى فتحي', number: 20, role: 'RW' },
    { nameAr: 'إبراهيم عادل', number: 24, role: 'LW' },
    { nameAr: 'فيستون ماييلي', number: 9, role: 'ST' },
    { nameAr: 'شريف إكرامي', number: 22, role: 'GK' },
    { nameAr: 'أسامة جلال', number: 5, role: 'RCB' },
    { nameAr: 'أحمد توفيق', number: 8, role: 'LCM' },
    { nameAr: 'رمضان صبحي', number: 10, role: 'LW' },
    { nameAr: 'فخري لاكاي', number: 28, role: 'ST' },
    { nameAr: 'مروان حمدي', number: 19, role: 'ST' },
    { nameAr: 'دودو الجباس', number: 11, role: 'ST' },
  ],
  club_masry: [
    { nameAr: 'محمود جاد', number: 1, role: 'GK' },
    { nameAr: 'كريم العراقي', number: 2, role: 'RB' },
    { nameAr: 'باهر المحمدي', number: 5, role: 'RCB' },
    { nameAr: 'خالد صبحي', number: 4, role: 'LCB' },
    { nameAr: 'عمرو سعداوي', number: 13, role: 'LB' },
    { nameAr: 'محمد مخلوف', number: 16, role: 'CDM' },
    { nameAr: 'محمود حمادة', number: 8, role: 'LCM' },
    { nameAr: 'ميدو جابر', number: 11, role: 'RW' },
    { nameAr: 'سمير إبراهيم', number: 17, role: 'LW' },
    { nameAr: 'صلاح محسن', number: 19, role: 'ST' },
    { nameAr: 'فخر الدين بن يوسف', number: 9, role: 'ST' },
    { nameAr: 'عصام ثروت', number: 31, role: 'GK' },
    { nameAr: 'حسين السيد', number: 22, role: 'LB' },
    { nameAr: 'يوسف الجوهري', number: 14, role: 'LCM' },
    { nameAr: 'أحمد عيد', number: 24, role: 'RB' },
    { nameAr: 'عبد الرحيم دغموم', number: 10, role: 'LW' },
    { nameAr: 'بابا بادجي', number: 25, role: 'ST' },
    { nameAr: 'محمد الشامي', number: 7, role: 'ST' },
  ],
  club_ismaily: [
    { nameAr: 'أحمد عادل عبد المنعم', number: 16, role: 'GK' },
    { nameAr: 'عصام صبحي', number: 2, role: 'RB' },
    { nameAr: 'محمد نصر', number: 4, role: 'RCB' },
    { nameAr: 'عماد حمدي', number: 14, role: 'LCB' },
    { nameAr: 'محمد عمار', number: 5, role: 'LB' },
    { nameAr: 'محمد بيومي', number: 8, role: 'CDM' },
    { nameAr: 'نادر فرج', number: 11, role: 'RW' },
    { nameAr: 'عمر الساعي', number: 17, role: 'LCM' },
    { nameAr: 'عبد الرحمن مجدي', number: 10, role: 'LW' },
    { nameAr: 'محمد حسن', number: 6, role: 'LCM' },
    { nameAr: 'إريك تراوري', number: 9, role: 'ST' },
    { nameAr: 'كمال السيد', number: 1, role: 'GK' },
    { nameAr: 'حاتم سكر', number: 23, role: 'LB' },
    { nameAr: 'محمد عبد السميع', number: 7, role: 'LW' },
    { nameAr: 'بشار الحنيطي', number: 19, role: 'LCM' },
    { nameAr: 'مروان حمدي', number: 20, role: 'ST' },
    { nameAr: 'علي الملواني', number: 21, role: 'RW' },
    { nameAr: 'عبد الله جمال', number: 22, role: 'GK' },
  ],
  club_smouha: [
    { nameAr: 'الهاني سليمان', number: 1, role: 'GK' },
    { nameAr: 'بركات حجاج', number: 2, role: 'RB' },
    { nameAr: 'محمد مصطفى ميدو', number: 4, role: 'RCB' },
    { nameAr: 'أحمد حكم', number: 5, role: 'LCB' },
    { nameAr: 'طارق علاء', number: 13, role: 'LB' },
    { nameAr: 'محمد كناريا', number: 8, role: 'CDM' },
    { nameAr: 'إسلام جابر', number: 14, role: 'LCM' },
    { nameAr: 'عبد الكبير الوادي', number: 10, role: 'RW' },
    { nameAr: 'صهيب عادل', number: 11, role: 'LW' },
    { nameAr: 'حسام حسن', number: 9, role: 'ST' },
    { nameAr: 'فادي فريد', number: 19, role: 'ST' },
    { nameAr: 'حسين كبوكا', number: 16, role: 'GK' },
    { nameAr: 'مصطفى البدري', number: 17, role: 'RW' },
    { nameAr: 'أبو بكر ليادي', number: 18, role: 'LCM' },
    { nameAr: 'الحبيب أحمد', number: 20, role: 'ST' },
    { nameAr: 'أحمد خالد', number: 21, role: 'RCB' },
    { nameAr: 'دوكو دودو', number: 22, role: 'LCM' },
    { nameAr: 'محمد مغربي', number: 23, role: 'GK' },
  ],
  club_enppi: [
    { nameAr: 'عبد العزيز البلعوطي', number: 1, role: 'GK' },
    { nameAr: 'علي فوزي', number: 24, role: 'RB' },
    { nameAr: 'أحمد كالوشا', number: 5, role: 'RCB' },
    { nameAr: 'محمد حامد', number: 4, role: 'LCB' },
    { nameAr: 'مروان داود', number: 13, role: 'LB' },
    { nameAr: 'أحمد العجوز', number: 8, role: 'CDM' },
    { nameAr: 'زياد كمال', number: 17, role: 'LCM' },
    { nameAr: 'محمد النحاس', number: 11, role: 'RW' },
    { nameAr: 'رفيق كابو', number: 10, role: 'LW' },
    { nameAr: 'أحمد أمين أوفا', number: 9, role: 'ST' },
    { nameAr: 'محمد حمدي', number: 19, role: 'ST' },
    { nameAr: 'رمضان مصطفى', number: 16, role: 'GK' },
    { nameAr: 'مصطفى شكشك', number: 14, role: 'LCM' },
    { nameAr: 'يوسف لافي', number: 15, role: 'LW' },
    { nameAr: 'سيف الخشاب', number: 3, role: 'RCB' },
    { nameAr: 'يوسف عادل', number: 18, role: 'ST' },
    { nameAr: 'أحمد صبيحة', number: 2, role: 'RCB' },
    { nameAr: 'عبد الرحمن جباس', number: 20, role: 'GK' },
  ],
  club_ceramica: [
    { nameAr: 'محمد بسام', number: 1, role: 'GK' },
    { nameAr: 'أحمد هاني', number: 2, role: 'RB' },
    { nameAr: 'رجب نبيل', number: 5, role: 'RCB' },
    { nameAr: 'سعد سمير', number: 20, role: 'LCB' },
    { nameAr: 'جون إيبوكا', number: 9, role: 'ST' },
    { nameAr: 'صامويل أمتشوكو', number: 11, role: 'LW' },
    { nameAr: 'محمد إبراهيم', number: 10, role: 'RCM' },
    { nameAr: 'أحمد القندوسي', number: 8, role: 'LCM' },
    { nameAr: 'محمود الزنفلي', number: 16, role: 'GK' },
    { nameAr: 'عبد الرحمن بسبس', number: 14, role: 'RW' },
    { nameAr: 'صديق أوجولا', number: 7, role: 'RW' },
    { nameAr: 'إسلام رجب', number: 3, role: 'RCB' },
    { nameAr: 'محمد توني', number: 12, role: 'LCM' },
    { nameAr: 'عبد الله مجدي', number: 15, role: 'RB' },
    { nameAr: 'أحمد بلحاج', number: 22, role: 'RCM' },
    { nameAr: 'فخري عادل', number: 18, role: 'ST' },
    { nameAr: 'محمد صادق', number: 21, role: 'LW' },
    { nameAr: 'علي الجزايري', number: 23, role: 'GK' },
  ],
  club_ittihad: [
    { nameAr: 'المهدي سليمان', number: 1, role: 'GK' },
    { nameAr: 'هشام صلاح', number: 2, role: 'RB' },
    { nameAr: 'محمود شبانة', number: 4, role: 'RCB' },
    { nameAr: 'سيف تقي', number: 5, role: 'LCB' },
    { nameAr: 'صبري رحيل', number: 6, role: 'LB' },
    { nameAr: 'مورو ساليفو', number: 8, role: 'CDM' },
    { nameAr: 'ناصر ناصر', number: 14, role: 'LCM' },
    { nameAr: 'بواتينج', number: 11, role: 'RW' },
    { nameAr: 'غستار فام بيني', number: 17, role: 'LW' },
    { nameAr: 'مابولولو', number: 9, role: 'ST' },
    { nameAr: 'بنجامين بواتينج', number: 19, role: 'ST' },
    { nameAr: 'عمرو خليل', number: 16, role: 'GK' },
    { nameAr: 'مصطفى إبراهيم', number: 3, role: 'RB' },
    { nameAr: 'إسلام أبو سليمة', number: 13, role: 'RCB' },
    { nameAr: 'خالد الغندور', number: 10, role: 'RCM' },
    { nameAr: 'أحمد عيد', number: 15, role: 'RW' },
    { nameAr: 'ناصر الشناوي', number: 18, role: 'ST' },
    { nameAr: 'حازم مرسي', number: 20, role: 'ST' },
  ],
  club_bank: [
    { nameAr: 'محمد أبو جبل', number: 1, role: 'GK' },
    { nameAr: 'عاصم صلاح', number: 2, role: 'LB' },
    { nameAr: 'أيمن أشرف', number: 3, role: 'RCB' },
    { nameAr: 'سعيدو سمبوري', number: 5, role: 'CDM' },
    { nameAr: 'إسحاق يعقوبو', number: 12, role: 'LB' },
    { nameAr: 'محمد فتحي', number: 8, role: 'LCM' },
    { nameAr: 'محمود قاعود', number: 10, role: 'RW' },
    { nameAr: 'محمد هلال', number: 14, role: 'RCM' },
    { nameAr: 'ياو أنور', number: 11, role: 'LW' },
    { nameAr: 'أسامة فيصل', number: 9, role: 'ST' },
    { nameAr: 'كريم بامبو', number: 7, role: 'RW' },
    { nameAr: 'أحمد صبحي', number: 16, role: 'GK' },
    { nameAr: 'إبراهيم حسن', number: 19, role: 'LW' },
    { nameAr: 'أمير مدحت', number: 4, role: 'RCB' },
    { nameAr: 'سيرجى أكا', number: 6, role: 'LCM' },
    { nameAr: 'جريندو', number: 17, role: 'ST' },
    { nameAr: 'محمد بسيوني', number: 21, role: 'RM' },
    { nameAr: 'محمود الزنفلي', number: 22, role: 'GK' },
  ],
  club_talaea: [
    { nameAr: 'محمد شعبان', number: 1, role: 'GK' },
    { nameAr: 'محمد سمير', number: 3, role: 'RCB' },
    { nameAr: 'خالد سطوحي', number: 4, role: 'RCB' },
    { nameAr: 'عبد الرحمن عموري', number: 10, role: 'RCM' },
    { nameAr: 'إسلام محارب', number: 14, role: 'LW' },
    { nameAr: 'فريد شوقي', number: 8, role: 'CDM' },
    { nameAr: 'محمد هاني دفنس', number: 2, role: 'RB' },
    { nameAr: 'أحمد متعب', number: 13, role: 'LB' },
    { nameAr: 'موسى دياوارا', number: 7, role: 'RW' },
    { nameAr: 'يسري وحيد', number: 11, role: 'LW' },
    { nameAr: 'بول جوليوس', number: 9, role: 'ST' },
    { nameAr: 'عماد السيد', number: 16, role: 'GK' },
    { nameAr: 'أحمد زولا', number: 22, role: 'RB' },
    { nameAr: 'محمد دياب', number: 5, role: 'RCB' },
    { nameAr: 'علي حمدي', number: 6, role: 'LCM' },
    { nameAr: 'عمر بركات', number: 15, role: 'RW' },
    { nameAr: 'كريم طارق', number: 19, role: 'LW' },
    { nameAr: 'محمد أشرف', number: 20, role: 'ST' },
  ],
  eu_real_madrid: [
    { nameAr: 'تيبو كورتوا', number: 1, role: 'GK' },
    { nameAr: 'كارفاخال', number: 2, role: 'RB' },
    { nameAr: 'روديجر', number: 22, role: 'RCB' },
    { nameAr: 'ميليتاو', number: 3, role: 'LCB' },
    { nameAr: 'ميندي', number: 23, role: 'LB' },
    { nameAr: 'تشواميني', number: 14, role: 'CDM' },
    { nameAr: 'فالفيردي', number: 8, role: 'RCM' },
    { nameAr: 'بيلينجهام', number: 5, role: 'LCM' },
    { nameAr: 'رودريجو', number: 11, role: 'RW' },
    { nameAr: 'فينيسيوس', number: 7, role: 'LW' },
    { nameAr: 'مبابي', number: 9, role: 'ST' },
    { nameAr: 'لونين', number: 13, role: 'GK' },
    { nameAr: 'كامافينجا', number: 6, role: 'LCM' },
    { nameAr: 'مودريتش', number: 10, role: 'LCM' },
    { nameAr: 'أردا غولر', number: 15, role: 'RCM' },
    { nameAr: 'إندريك', number: 16, role: 'ST' },
    { nameAr: 'فاسكيز', number: 17, role: 'RB' },
    { nameAr: 'ميندي بديل', number: 20, role: 'LB' },
  ],
  eu_liverpool: [
    { nameAr: 'أليسون بيكر', number: 1, role: 'GK' },
    { nameAr: 'ترينت ألكسندر أرنولد', number: 66, role: 'RB' },
    { nameAr: 'فان دايك', number: 4, role: 'RCB' },
    { nameAr: 'كوناتي', number: 5, role: 'LCB' },
    { nameAr: 'روبرتسون', number: 26, role: 'LB' },
    { nameAr: 'ماك أليستر', number: 10, role: 'CDM' },
    { nameAr: 'سوبوسلاي', number: 8, role: 'RCM' },
    { nameAr: 'رافين بيرخ', number: 38, role: 'LCM' },
    { nameAr: 'محمد صلاح', number: 11, role: 'RW' },
    { nameAr: 'لويس دياز', number: 7, role: 'LW' },
    { nameAr: 'داروين نونيز', number: 9, role: 'ST' },
    { nameAr: 'كيليهير', number: 62, role: 'GK' },
    { nameAr: 'جو جوميز', number: 2, role: 'RCB' },
    { nameAr: 'إندو', number: 3, role: 'CDM' },
    { nameAr: 'كودي جاكبو', number: 18, role: 'LW' },
    { nameAr: 'ديوغو جوتا', number: 20, role: 'ST' },
    { nameAr: 'كوانساه', number: 78, role: 'RCB' },
    { nameAr: 'برادلي', number: 84, role: 'RB' },
  ],
  eu_barcelona: [
    { nameAr: 'تير شتيغن', number: 1, role: 'GK' },
    { nameAr: 'كوندي', number: 23, role: 'RB' },
    { nameAr: 'أراوخو', number: 4, role: 'RCB' },
    { nameAr: 'كوبارسي', number: 2, role: 'LCB' },
    { nameAr: 'بالدي', number: 3, role: 'LB' },
    { nameAr: 'بيدري', number: 8, role: 'LCM' },
    { nameAr: 'فرينكي دي يونج', number: 21, role: 'LCM' },
    { nameAr: 'داني أولمو', number: 20, role: 'RCM' },
    { nameAr: 'لامين يامال', number: 19, role: 'RW' },
    { nameAr: 'رافينيا', number: 11, role: 'LW' },
    { nameAr: 'روبرت ليفاندوفسكي', number: 9, role: 'ST' },
    { nameAr: 'إينياكي بينيا', number: 13, role: 'GK' },
    { nameAr: 'جافي', number: 6, role: 'LCM' },
    { nameAr: 'فيبرين روبيرتو', number: 20, role: 'LCM' },
    { nameAr: 'فيران توريس', number: 7, role: 'ST' },
    { nameAr: 'إريك جارسيا', number: 24, role: 'RCB' },
    { nameAr: 'فورت', number: 32, role: 'RB' },
    { nameAr: 'باو فيكتور', number: 18, role: 'ST' },
  ],
  club_haras: [
    { nameAr: 'محمد سيحا', number: 1, role: 'GK' },
    { nameAr: 'مؤمن عوض', number: 2, role: 'RB' },
    { nameAr: 'إسلام عبد الله', number: 4, role: 'RCB' },
    { nameAr: 'إبراهيم القاضي', number: 5, role: 'LCB' },
    { nameAr: 'أحمد شديد', number: 13, role: 'LB' },
    { nameAr: 'مصطفى جمال', number: 8, role: 'CDM' },
    { nameAr: 'فوزي الحناوي', number: 14, role: 'LCM' },
    { nameAr: 'أحمد داوودا', number: 10, role: 'RCM' },
    { nameAr: 'حازم محمد', number: 11, role: 'RW' },
    { nameAr: 'كاريديولا', number: 7, role: 'LW' },
    { nameAr: 'محمود ممدوح', number: 9, role: 'ST' },
    { nameAr: 'محمود الزنفلي', number: 16, role: 'GK' },
    { nameAr: 'محمد أشرف روقا', number: 15, role: 'LCM' },
    { nameAr: 'عمرو جمال', number: 19, role: 'ST' },
    { nameAr: 'محمد الدغيمي', number: 3, role: 'RCB' },
    { nameAr: 'كريم يحيى', number: 22, role: 'RB' },
  ],
  club_kahraba: [
    { nameAr: 'علي فرج', number: 1, role: 'GK' },
    { nameAr: 'محمد شكري', number: 2, role: 'RB' },
    { nameAr: 'حسن مجدي', number: 4, role: 'RCB' },
    { nameAr: 'أحمد سمير', number: 5, role: 'LCB' },
    { nameAr: 'عمر نبيل', number: 13, role: 'LB' },
    { nameAr: 'يوسف جلال', number: 6, role: 'CDM' },
    { nameAr: 'سيف الدين عادل', number: 8, role: 'LCM' },
    { nameAr: 'أحمد فتحي كهربا', number: 10, role: 'RCM' },
    { nameAr: 'كريم حسن', number: 7, role: 'RW' },
    { nameAr: 'شادي محمود', number: 11, role: 'LW' },
    { nameAr: 'محمد أوناجم', number: 9, role: 'ST' },
    { nameAr: 'رامي حسن', number: 16, role: 'GK' },
    { nameAr: 'إسلام فوزي', number: 12, role: 'RCB' },
    { nameAr: 'خالد سعيد', number: 14, role: 'LCM' },
    { nameAr: 'طارق علي', number: 17, role: 'RW' },
    { nameAr: 'سامح إبراهيم', number: 19, role: 'ST' },
  ],
  club_mokawloon: [
    { nameAr: 'محمود أبو السعود', number: 1, role: 'GK' },
    { nameAr: 'أمير عابد', number: 2, role: 'RB' },
    { nameAr: 'فاروقا نور الدين', number: 4, role: 'RCB' },
    { nameAr: 'أحمد علاء', number: 5, role: 'LCB' },
    { nameAr: 'جوزيف أوشايا', number: 13, role: 'LB' },
    { nameAr: 'أحمد الشيمي', number: 8, role: 'CDM' },
    { nameAr: 'محمد مجلي', number: 6, role: 'LCM' },
    { nameAr: 'عبد الرحمن خالد جبنة', number: 10, role: 'RCM' },
    { nameAr: 'لؤي وائل', number: 11, role: 'RW' },
    { nameAr: 'عماد ميهوب', number: 7, role: 'LW' },
    { nameAr: 'محمد سالم', number: 9, role: 'ST' },
    { nameAr: 'عامر عامر', number: 16, role: 'GK' },
    { nameAr: 'عمر سافيولا', number: 14, role: 'LCM' },
    { nameAr: 'أحمد مودي', number: 15, role: 'RCB' },
    { nameAr: 'زياد فرج', number: 18, role: 'LW' },
    { nameAr: 'مامادو نياس', number: 19, role: 'ST' },
  ],
  club_wadi_degla: [
    { nameAr: 'عمرو حسام', number: 1, role: 'GK' },
    { nameAr: 'أحمد دحروج', number: 2, role: 'RB' },
    { nameAr: 'إسلام كانو', number: 4, role: 'RCB' },
    { nameAr: 'محمود مرعي دجلة', number: 5, role: 'LCB' },
    { nameAr: 'كريم الدبيس', number: 13, role: 'LB' },
    { nameAr: 'أحمد أيمن', number: 6, role: 'CDM' },
    { nameAr: 'محمد عبد العاطي', number: 8, role: 'LCM' },
    { nameAr: 'يوسف وائل', number: 10, role: 'RCM' },
    { nameAr: 'إبراهيم البهنسي', number: 7, role: 'RW' },
    { nameAr: 'محمود دياسطي', number: 11, role: 'LW' },
    { nameAr: 'علي حسين', number: 9, role: 'ST' },
    { nameAr: 'عبد الرحمن عاطف', number: 16, role: 'GK' },
    { nameAr: 'مصطفى شبيطة', number: 14, role: 'LCM' },
    { nameAr: 'عمر رضا', number: 15, role: 'RCB' },
    { nameAr: 'حسن مصطفى', number: 17, role: 'RW' },
    { nameAr: 'أحمد حسن', number: 19, role: 'ST' },
  ],
  club_modern: [
    { nameAr: 'محمود جنش', number: 1, role: 'GK' },
    { nameAr: 'باسم علي', number: 2, role: 'RB' },
    { nameAr: 'محمود رزق', number: 4, role: 'RCB' },
    { nameAr: 'علي الفيل', number: 5, role: 'LCB' },
    { nameAr: 'جوناثان نجويم', number: 13, role: 'LB' },
    { nameAr: 'غنام محمد', number: 6, role: 'CDM' },
    { nameAr: 'محمد صادق مودرن', number: 8, role: 'LCM' },
    { nameAr: 'محمد فاروق', number: 10, role: 'RCM' },
    { nameAr: 'علي زعزع', number: 7, role: 'RW' },
    { nameAr: 'أحمد عاطف', number: 11, role: 'LW' },
    { nameAr: 'أرنولد إيبا', number: 9, role: 'ST' },
    { nameAr: 'أحمد يحيى', number: 16, role: 'GK' },
    { nameAr: 'عبد الكبير', number: 14, role: 'LCM' },
    { nameAr: 'طارق طه', number: 15, role: 'LB' },
    { nameAr: 'أحمد خالد كباكا', number: 18, role: 'RCM' },
    { nameAr: 'مروان محسن', number: 19, role: 'ST' },
  ],
  club_zed: [
    { nameAr: 'علي لطفي', number: 1, role: 'GK' },
    { nameAr: 'أحمد سيد عبد النبي', number: 2, role: 'RB' },
    { nameAr: 'محمد إسماعيل', number: 4, role: 'RCB' },
    { nameAr: 'مصطفى العش', number: 5, role: 'LCB' },
    { nameAr: 'محمد أشرف', number: 13, role: 'LB' },
    { nameAr: 'أحمد الصغيري', number: 6, role: 'CDM' },
    { nameAr: 'بيتر موتوموسي', number: 8, role: 'LCM' },
    { nameAr: 'ماتاجو ماجاسا', number: 10, role: 'RCM' },
    { nameAr: 'مصطفى سعد ميسي', number: 7, role: 'RW' },
    { nameAr: 'عبد الرحمن البانوبي', number: 11, role: 'LW' },
    { nameAr: 'شادي حسين', number: 9, role: 'ST' },
    { nameAr: 'عمرو حسام زد', number: 16, role: 'GK' },
    { nameAr: 'أحمد زكي', number: 14, role: 'LB' },
    { nameAr: 'محمد سوانيه', number: 15, role: 'RW' },
    { nameAr: 'عمار حمدي', number: 17, role: 'RCM' },
    { nameAr: 'ديلسون كاموني', number: 19, role: 'ST' },
  ],
  club_pharco: [
    { nameAr: 'محمد سعيد شيكا', number: 1, role: 'GK' },
    { nameAr: 'جيفرسون إنكادا', number: 2, role: 'RB' },
    { nameAr: 'ياسين مرعي', number: 4, role: 'RCB' },
    { nameAr: 'أحمد عوض', number: 5, role: 'LCB' },
    { nameAr: 'عزمي غومة', number: 13, role: 'LB' },
    { nameAr: 'محمود جهاد', number: 6, role: 'CDM' },
    { nameAr: 'أحمد البحراوي', number: 8, role: 'LCM' },
    { nameAr: 'إينوك بنجامين', number: 10, role: 'RCM' },
    { nameAr: 'أحمد شريف', number: 7, role: 'RW' },
    { nameAr: 'وليد علي', number: 11, role: 'LW' },
    { nameAr: 'عمرو ناصر', number: 9, role: 'ST' },
    { nameAr: 'محمد نديم', number: 16, role: 'GK' },
    { nameAr: 'سيف تيري', number: 14, role: 'ST' },
    { nameAr: 'بابا كولي', number: 15, role: 'RCB' },
    { nameAr: 'محمد فخري', number: 18, role: 'LCM' },
    { nameAr: 'أحمد فؤاد', number: 19, role: 'LW' },
  ],
  club_gouna: [
    { nameAr: 'محمد علاء', number: 1, role: 'GK' },
    { nameAr: 'أحمد مجدي', number: 2, role: 'RB' },
    { nameAr: 'أحمد العش', number: 4, role: 'RCB' },
    { nameAr: 'أحمد شوشة', number: 5, role: 'LCB' },
    { nameAr: 'أليو جاتا', number: 13, role: 'LB' },
    { nameAr: 'نور السيد', number: 6, role: 'CDM' },
    { nameAr: 'حفيظ إبراهيم', number: 8, role: 'LCM' },
    { nameAr: 'رضا صلاح', number: 10, role: 'RCM' },
    { nameAr: 'سيف شيكا', number: 7, role: 'RW' },
    { nameAr: 'أحمد محمود', number: 11, role: 'LW' },
    { nameAr: 'أرنو راندريانانتيناينا', number: 9, role: 'ST' },
    { nameAr: 'أحمد مسعود', number: 16, role: 'GK' },
    { nameAr: 'كريم ممدوح', number: 14, role: 'RW' },
    { nameAr: 'محمود عبده', number: 15, role: 'LB' },
    { nameAr: 'بلال السيد', number: 18, role: 'LCM' },
    { nameAr: 'مروان محسن الجونة', number: 19, role: 'ST' },
  ],
  club_mahalla: [
    { nameAr: 'عامر عامر محلة', number: 1, role: 'GK' },
    { nameAr: 'عمرو الجزار', number: 2, role: 'RB' },
    { nameAr: 'أحمد كاستيلو', number: 4, role: 'RCB' },
    { nameAr: 'محمد جابر', number: 5, role: 'LCB' },
    { nameAr: 'يحيى زكريا', number: 13, role: 'LB' },
    { nameAr: 'خالد الإخميمي', number: 6, role: 'CDM' },
    { nameAr: 'حميدو فتاو', number: 8, role: 'LCM' },
    { nameAr: 'إبراهيم حسن محلة', number: 10, role: 'RCM' },
    { nameAr: 'محمد أشرف محلة', number: 7, role: 'RW' },
    { nameAr: 'حسام جريشة', number: 11, role: 'LW' },
    { nameAr: 'محمد بن حمودة', number: 9, role: 'ST' },
    { nameAr: 'أحمد النفراوي', number: 16, role: 'GK' },
    { nameAr: 'أسامة النجار', number: 14, role: 'RCB' },
    { nameAr: 'محمد حمدي زكي', number: 15, role: 'ST' },
    { nameAr: 'موري توريه', number: 18, role: 'CDM' },
    { nameAr: 'عبده يحيى', number: 19, role: 'LW' },
  ],
  club_petrojet: [
    { nameAr: 'عمر صلاح', number: 1, role: 'GK' },
    { nameAr: 'محمود شديد', number: 2, role: 'RB' },
    { nameAr: 'هادي رياض', number: 4, role: 'RCB' },
    { nameAr: 'أحمد بحبح', number: 5, role: 'LCB' },
    { nameAr: 'توفيق محمد', number: 13, role: 'LB' },
    { nameAr: 'محمد علي عكاشة', number: 6, role: 'CDM' },
    { nameAr: 'رشاد المتولي', number: 8, role: 'LCM' },
    { nameAr: 'حامد حمدان', number: 10, role: 'RCM' },
    { nameAr: 'بدر موسى', number: 7, role: 'RW' },
    { nameAr: 'مصطفى الجمل', number: 11, role: 'LW' },
    { nameAr: 'غابرييل شيكودي', number: 9, role: 'ST' },
    { nameAr: 'محمد خليفة', number: 16, role: 'GK' },
    { nameAr: 'خالد أبو زيادة', number: 14, role: 'LCM' },
    { nameAr: 'أدهم حامد', number: 15, role: 'CDM' },
    { nameAr: 'إسلام هشام', number: 17, role: 'RW' },
    { nameAr: 'أحمد فاروق', number: 19, role: 'ST' },
  ],
};

export const DEFAULT_CLUB_BUDGETS: Record<string, number> = {
  club_ahly: 1200000,
  club_zamalek: 850000,
  club_pyramids: 1400000,
  club_masry: 320000,
  club_ceramica: 380000,
  club_ismaily: 160000,
  club_ittihad: 200000,
  club_modern: 300000,
  club_zed: 350000,
  club_enppi: 220000,
  club_smouha: 200000,
  club_bank: 260000,
  club_talaea: 150000,
  club_pharco: 110000,
  club_gouna: 90000,
  club_mahalla: 50000,
  club_petrojet: 45000,
  club_haras: 60000,
  club_kahraba: 40000,
  club_mokawloon: 120000,
  club_wadi_degla: 130000,
  club_youth: 20000,
  eu_real_madrid: 5000000,
  eu_liverpool: 4000000,
  eu_barcelona: 3200000,
};

const REAL_CLUB_CAPTAIN_NAMES: Record<string, string> = {
  club_ahly: 'محمد الشناوي',
  club_zamalek: 'عمر جابر',
  club_pyramids: 'أحمد الشناوي',
  club_masry: 'باهر المحمدي',
  club_ismaily: 'عماد حمدي',
  club_smouha: 'الهاني سليمان',
  club_enppi: 'علي فوزي',
  club_ceramica: 'محمد بسام',
  club_ittihad: 'المهدي سليمان',
  club_bank: 'محمد أبو جبل',
  club_talaea: 'محمد شعبان',
  eu_real_madrid: 'كارفاخال',
  eu_liverpool: 'فان دايك',
  eu_barcelona: 'تير شتيغن',
};

const COACH_SIGNING_POOL_BY_TIER: Record<'rich' | 'mid' | 'poor', Array<{ nameAr: string; role: PlayerRole; ovr: number; price: number }>> = {
  rich: [
    { nameAr: 'أحمد فتوح', role: 'LB', ovr: 80, price: 220000 },
    { nameAr: 'عمر مرموش', role: 'ST', ovr: 84, price: 320000 },
    { nameAr: 'حمدي فتحي', role: 'CDM', ovr: 81, price: 240000 },
    { nameAr: 'محمد عبد المنعم', role: 'RCB', ovr: 82, price: 260000 },
    { nameAr: 'مصطفى محمد', role: 'ST', ovr: 82, price: 280000 },
    { nameAr: 'إبراهيم عادل', role: 'LW', ovr: 80, price: 250000 },
    { nameAr: 'محمد النني', role: 'LCM', ovr: 79, price: 190000 },
    { nameAr: 'محمود حسن تريزيجيه', role: 'RW', ovr: 81, price: 260000 },
  ],
  mid: [
    { nameAr: 'علي جبر', role: 'RCB', ovr: 74, price: 90000 },
    { nameAr: 'طارق حامد', role: 'CDM', ovr: 76, price: 110000 },
    { nameAr: 'أحمد رفعت', role: 'LW', ovr: 74, price: 95000 },
    { nameAr: 'حسام حسن مهاجم', role: 'ST', ovr: 73, price: 85000 },
    { nameAr: 'محمد شريف', role: 'ST', ovr: 76, price: 120000 },
    { nameAr: 'كريم فؤاد', role: 'RB', ovr: 74, price: 80000 },
    { nameAr: 'أكرم توفيق', role: 'CDM', ovr: 76, price: 115000 },
  ],
  poor: [
    { nameAr: 'يوسف عبد الله', role: 'ST', ovr: 61, price: 15000 },
    { nameAr: 'زياد طارق', role: 'RW', ovr: 62, price: 18000 },
    { nameAr: 'أحمد ممدوح', role: 'RCB', ovr: 60, price: 12000 },
    { nameAr: 'سيف مجدي', role: 'LCM', ovr: 61, price: 14000 },
    { nameAr: 'خالد سامي', role: 'GK', ovr: 60, price: 12000 },
    { nameAr: 'عمر خالد', role: 'LB', ovr: 61, price: 15000 },
  ],
};

function getTargetAvgForClub(clubId: string): number {
  const seed = EGYPTIAN_CLUBS_SEED.find((c) => c.id === clubId) ?? EUROPE_CLUBS_SEED.find((c) => c.id === clubId);
  return seed?.ovr ?? 55;
}

export function buildClubSquadPlayers(clubId: string): ClubSquadPlayer[] {
  const roster = CLUB_REAL_ROSTERS[clubId] ?? DEFAULT_YOUTH_ROSTER;
  const targetAvg = getTargetAvgForClub(clubId);
  const captainName = REAL_CLUB_CAPTAIN_NAMES[clubId] ?? roster[0]?.nameAr;
  const slice = roster.slice(0, 16);
  // Realistic individual OVR distribution around club average (starters stronger, bench slightly lower)
  const offsets = [7, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -4, -5, -6, -6, -7];
  return slice.map((p, idx) => {
    const rawOvr = targetAvg + (offsets[idx] ?? -4);
    const clampedOvr = clubId === 'club_youth' ? Math.max(50, Math.min(60, rawOvr)) : Math.max(50, Math.min(93, rawOvr));
    return {
      id: `${clubId}_p_${idx}`,
      nameAr: p.nameAr,
      number: p.number,
      role: p.role,
      ovr: clampedOvr,
      isCaptain: p.nameAr === captainName || (idx === 0 && !captainName),
    };
  });
}

export function buildInitialClubSquadMap(): Record<string, ClubSquadPlayer[]> {
  const map: Record<string, ClubSquadPlayer[]> = {};
  for (const c of [...EGYPTIAN_CLUBS_SEED, ...EUROPE_CLUBS_SEED]) {
    map[c.id] = buildClubSquadPlayers(c.id);
  }
  return map;
}

export function computeClubRating(career: CareerState, clubId: string): number {
  const squad = career.clubSquadPlayers?.[clubId] ?? buildClubSquadPlayers(clubId);
  if (squad.length === 0) return getTargetAvgForClub(clubId);
  const starters = squad.slice(0, 11);
  const userOvr = getUserOvr(career);
  let sum = 0;
  if (clubId === career.currentClubId) {
    // Replace lowest-rated starter slot with the user's real OVR so user growth boosts club rating!
    const sorted = [...starters].sort((a, b) => a.ovr - b.ovr);
    for (let i = 0; i < sorted.length; i++) {
      sum += i === 0 ? userOvr : sorted[i].ovr;
    }
  } else {
    for (const p of starters) sum += p.ovr;
  }
  return Math.round(sum / starters.length);
}

export function getClubRatingDelta(career: CareerState): { rating: number; delta: number } {
  const rating = computeClubRating(career, career.currentClubId);
  const prev = career.previousUserClubRating ?? rating;
  return { rating, delta: rating - prev };
}

export function getClubCaptain(
  clubId: string,
  career?: CareerState
): { nameAr: string; number: number; role: PlayerRole; ovr: number } {
  const squad = career?.clubSquadPlayers?.[clubId] ?? buildClubSquadPlayers(clubId);
  const cap = squad.find((p) => p.isCaptain) ?? squad[0];
  if (cap) {
    return {
      nameAr: cap.nameAr,
      number: cap.number,
      role: cap.role,
      ovr: cap.ovr,
    };
  }
  return { nameAr: 'الكابتن', number: 1, role: 'GK', ovr: getTargetAvgForClub(clubId) };
}

export function isCoachTransferWindowOpen(round: number): { open: boolean; labelAr: string } {
  if (round === 1 || round >= 32) return { open: true, labelAr: 'سوق الانتقالات الصيفية (يوليو)' };
  if (round >= 15 && round <= 18) return { open: true, labelAr: 'سوق الانتقالات الشتوية (يناير)' };
  return { open: false, labelAr: '' };
}

export function runCoachTransferWindow(career: CareerState, round: number): CareerState {
  const win = isCoachTransferWindowOpen(round);
  if (!win.open || career.lastCoachWindowRound === round) return career;

  const budgets: Record<string, number> = { ...DEFAULT_CLUB_BUDGETS, ...(career.clubBudgets ?? {}) };
  const squads: Record<string, ClubSquadPlayer[]> = {
    ...buildInitialClubSquadMap(),
    ...(career.clubSquadPlayers ?? {}),
  };
  const logs: string[] = [...(career.clubTransfersLog ?? [])];
  const newArticles: NewsArticle[] = [];

  const clubsToProcess = [
    career.currentClubId,
    'club_ahly',
    'club_zamalek',
    'club_pyramids',
    'club_ismaily',
    'club_masry',
    'club_smouha',
    'club_enppi',
  ];
  const seen = new Set<string>();
  const roleLabelAr: Record<string, string> = {
    GK: 'حارس مرمى',
    RB: 'ظهير أيمن',
    LB: 'ظهير أيسر',
    RCB: 'مدافع',
    LCB: 'مدافع',
    CDM: 'وسط دفاعي',
    LCM: 'وسط ملعب',
    RCM: 'صانع ألعاب',
    RW: 'جناح أيمن',
    LW: 'جناح أيسر',
    ST: 'مهاجم',
  };

  for (const clubId of clubsToProcess) {
    if (seen.has(clubId)) continue;
    seen.add(clubId);
    const club = career.clubs.find((c) => c.id === clubId);
    if (!club) continue;
    let budget = budgets[clubId] ?? 50000;
    const squad = [...(squads[clubId] ?? buildClubSquadPlayers(clubId))];
    const tier: 'rich' | 'mid' | 'poor' =
      budget >= 250000 ? 'rich' : budget >= 75000 ? 'mid' : 'poor';
    const pool = COACH_SIGNING_POOL_BY_TIER[tier];

    let buys = 0;
    while (buys < 2) {
      const weakestIdx = squad
        .slice(0, 11)
        .reduce((minI, p, idx, arr) => (p.ovr < arr[minI].ovr ? idx : minI), 0);
      const weakest = squad[weakestIdx];
      if (!weakest) break;
      const affordable = pool.filter(
        (cand) => cand.price <= budget && cand.ovr > weakest.ovr && !squad.some((s) => s.nameAr === cand.nameAr)
      );
      const choice = affordable.find((c) => c.role === weakest.role) ?? affordable[0];
      if (!choice) break;

      budget -= choice.price;
      const boughtPlayer: ClubSquadPlayer = {
        id: `${clubId}_buy_${round}_${buys}_${Date.now()}`,
        nameAr: choice.nameAr,
        number: weakest.number,
        role: choice.role,
        ovr: choice.ovr,
        isBought: true,
      };
      squad[weakestIdx] = boughtPlayer;
      squad.push({ ...weakest, id: `${weakest.id}_bench` });

      const msg = `${club.shortAr} اشترى ${roleLabelAr[choice.role] ?? 'لاعب'} جديد (${choice.nameAr} - OVR ${choice.ovr})!`;
      logs.unshift(msg);
      newArticles.unshift({
        id: `news_coach_${clubId}_${round}_${buys}_${Date.now()}`,
        dateLabel: win.labelAr,
        headlineAr: msg,
        headlineEn: `${club.nameEn} signed ${choice.nameAr} (${choice.ovr} OVR)`,
        bodyAr: `دعّم مدرب ${club.nameAr} صفوف الفريق بصفقة من خزينة النادي لتقوية أضعف مركز خلال ${win.labelAr}.`,
        bodyEn: `AI coach strengthened the squad using club budget during the transfer window.`,
        tag: 'transfer',
      });
      buys += 1;
    }

    budgets[clubId] = budget;
    squads[clubId] = squad;
  }

  const nextClubs = career.clubs.map((c) => ({
    ...c,
    ovr: computeClubRating({ ...career, clubSquadPlayers: squads }, c.id),
  }));

  return {
    ...career,
    clubBudgets: budgets,
    clubSquadPlayers: squads,
    clubTransfersLog: logs.slice(0, 12),
    lastCoachWindowRound: round,
    clubs: nextClubs,
    newsHistory: [...newArticles.slice(0, 3), ...career.newsHistory].slice(0, 10),
  };
}

export const NATIONAL_TEAM_OPPONENTS: Record<Exclude<NationalTournament, 'none' | 'completed'>, Array<{ nameAr: string; ovr: number }>> = {
  afcon: [
    { nameAr: 'منتخب نيجيريا', ovr: 79 },
    { nameAr: 'منتخب السنغال', ovr: 82 },
    { nameAr: 'منتخب المغرب (نهائي أفريقيا)', ovr: 84 },
  ],
  qualifiers: [
    { nameAr: 'منتخب بوركينا فاسو', ovr: 76 },
    { nameAr: 'منتخب ساحل العاج', ovr: 81 },
    { nameAr: 'منتخب الجزائر (حسم التأهل)', ovr: 83 },
  ],
  worldcup: [
    { nameAr: 'منتخب إسبانيا', ovr: 86 },
    { nameAr: 'منتخب الأرجنتين', ovr: 88 },
    { nameAr: 'منتخب البرازيل (نهائي العالم)', ovr: 89 },
  ],
};

export interface CareerUnlocks {
  training: { unlocked: boolean; requirementAr: string; requirementEn: string };
  cup: { unlocked: boolean; requirementAr: string; requirementEn: string };
  fame: { unlocked: boolean; requirementAr: string; requirementEn: string };
  sponsorship: { unlocked: boolean; requirementAr: string; requirementEn: string };
  transfers: { unlocked: boolean; requirementAr: string; requirementEn: string; windowOpen: boolean; windowLabelAr: string };
  agent: { unlocked: boolean; requirementAr: string; requirementEn: string };
  nationalTeam: { unlocked: boolean; requirementAr: string; requirementEn: string };
  friends: { unlocked: boolean; requirementAr: string; requirementEn: string };
  europe: { unlocked: boolean; requirementAr: string; requirementEn: string };
}

export function computePlayerAttributes(
  player: CreatedPlayer,
  skillLevels = { speed: 0, shot: 0, dribble: 0 },
  equippedBootId = 'boot_default',
  level = 1,
  trainingStats = { speed: 0, shot: 0, dribble: 0 },
  storeBuffs?: StoreTrainingBuffs,
  equippedKitId?: string,
  bonusOvrPoints = 0
): PlayerAttributes {
  const lvlBonus = Math.min(18, (level - 1) * 2);
  const boot10 = STORE_BOOTS_10.find((b) => b.id === equippedBootId);
  const legacyBoot = STORE_BOOTS.find((b) => b.id === equippedBootId);
  const bootPac = boot10 ? boot10.pacBoost : legacyBoot?.boostStat === 'PAC' ? legacyBoot.boostValue : 0;
  const bootSho = boot10 ? boot10.shoBoost : legacyBoot?.boostStat === 'SHO' ? legacyBoot.boostValue : 0;
  const bootDri = boot10 ? boot10.driBoost : legacyBoot?.boostStat === 'DRI' ? legacyBoot.boostValue : 0;

  const campBonus = (storeBuffs?.camp3dMatchesLeft ?? 0) > 0 ? 3 : 0;
  const coachPac = storeBuffs?.coachPacBought ? 5 : 0;
  const coachSho = storeBuffs?.coachShoBought ? 5 : 0;
  const coachDri = storeBuffs?.coachDriBought ? 5 : 0;
  const kitItem = STORE_KITS_10.find((k) => k.id === equippedKitId);
  const kitOvr = kitItem?.ovrBonusAll ?? 0;

  let pac = 62;
  let sho = 59;
  let pas = 60;
  let dri = 61;
  let def = 50;
  let gk = 30;

  if (player.position === 'FW') {
    pac = 62;
    sho = 61;
    pas = 57;
    dri = 61;
    def = 42;
  } else if (player.position === 'MF') {
    pac = 60;
    sho = 57;
    pas = 63;
    dri = 61;
    def = 56;
  } else if (player.position === 'DF') {
    pac = 59;
    sho = 48;
    pas = 58;
    dri = 55;
    def = 64;
  } else {
    pac = 52;
    sho = 40;
    pas = 58;
    dri = 52;
    def = 45;
    gk = 62;
  }

  const hDiff = Math.round((178 - player.heightCm) * 0.1);
  pac = Math.min(99, Math.max(40, pac + hDiff + skillLevels.speed * 2 + bootPac + lvlBonus + (trainingStats?.speed ?? 0) + coachPac + campBonus));
  sho = Math.min(99, Math.max(40, sho + skillLevels.shot * 2 + bootSho + lvlBonus + (trainingStats?.shot ?? 0) + coachSho + campBonus));
  pas = Math.min(99, Math.max(40, pas + Math.floor(lvlBonus * 0.9) + campBonus));
  dri = Math.min(99, Math.max(40, dri + hDiff + skillLevels.dribble * 2 + bootDri + lvlBonus + (trainingStats?.dribble ?? 0) + coachDri + campBonus));
  def = Math.min(99, Math.max(35, def + Math.floor(lvlBonus * 0.85) + campBonus));
  gk = Math.min(99, Math.max(25, gk + lvlBonus + Math.floor((trainingStats?.speed ?? 0) * 0.4) + campBonus));

  const baseOvr =
    player.position === 'FW'
      ? Math.round(pac * 0.25 + sho * 0.35 + pas * 0.15 + dri * 0.25)
      : player.position === 'MF'
      ? Math.round(pac * 0.2 + sho * 0.18 + pas * 0.32 + dri * 0.22 + def * 0.08)
      : player.position === 'DF'
      ? Math.round(pac * 0.2 + pas * 0.2 + dri * 0.12 + def * 0.48)
      : gk;

  return { pac, sho, pas, dri, def, gk, ovr: Math.min(99, baseOvr + bonusOvrPoints + kitOvr) };
}

export function getUserOvr(career: CareerState): number {
  return computePlayerAttributes(
    career.player,
    career.skillLevels,
    career.equippedBootId,
    career.level,
    career.trainingStats,
    career.storeBuffs,
    career.equippedKitId,
    career.bonusOvrPoints ?? 0
  ).ovr;
}

export function getUserFullAttributes(career: CareerState): PlayerAttributes {
  const base = computePlayerAttributes(
    career.player,
    career.skillLevels,
    career.equippedBootId,
    career.level,
    career.trainingStats,
    career.storeBuffs,
    career.equippedKitId,
    career.bonusOvrPoints ?? 0
  );
  const up = career.powerUpgrades ?? { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 };
  const lvlBonus = Math.min(49, Math.floor((career.matchesPlayed ?? 0) / 10));
  const boost = career.specialBoostNextMatch;
  const b = (k: 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy') =>
    boost && boost.stat === k ? boost.amount : 0;

  const pac = Math.min(99, base.pac + up.pac + b('pac'));
  const sho = Math.min(99, base.sho + up.sho + b('sho'));
  const pas = Math.min(99, base.pas + up.pas + b('pas'));
  const dri = Math.min(99, base.dri + up.dri + b('dri'));
  const def = Math.min(99, base.def + up.def + b('def'));
  const phy = Math.min(99, Math.max(40, Math.round(pac * 0.35 + def * 0.35 + base.ovr * 0.3) + up.phy + b('phy')));
  const upAvg = Math.floor((up.pac + up.sho + up.pas + up.dri + up.def + up.phy) / 6);
  const ovr = Math.min(99, base.ovr + upAvg + Math.floor(lvlBonus * 0.5));
  return { ...base, pac, sho, pas, dri, def, phy, ovr };
}

export function getTransferWindowStatus(currentRound: number): { isOpen: boolean; windowType: 'january' | 'july' | 'closed'; labelAr: string } {
  if (currentRound >= 6 && currentRound <= 10) {
    return { isOpen: true, windowType: 'january', labelAr: 'سوق الانتقالات الشتوي (يناير)' };
  }
  if (currentRound >= 16 && currentRound <= 22) {
    return { isOpen: true, windowType: 'july', labelAr: 'سوق الانتقالات الصيفي (يوليو)' };
  }
  return { isOpen: false, windowType: 'closed', labelAr: 'يفتح في يناير (جولة ٦-١٠) أو يوليو (جولة ١٦-٢٢)' };
}

export function getCareerUnlocks(career: CareerState): CareerUnlocks {
  const ovr = getUserOvr(career);
  const winInfo = getTransferWindowStatus(career.currentRound);
  const fameOkForSponsor = career.fameTier === 'national' || career.fameTier === 'superstar';

  return {
    training: {
      unlocked: career.matchesPlayed >= 1,
      requirementAr: 'متاح يومياً قبل المباريات',
      requirementEn: 'Available daily before matches',
    },
    cup: {
      unlocked: career.matchesPlayed >= 3,
      requirementAr: `العب ٣ مباريات دوري (${Math.min(3, career.matchesPlayed)}/٣)`,
      requirementEn: `Play 3 League matches (${Math.min(3, career.matchesPlayed)}/3)`,
    },
    fame: {
      unlocked: career.userTotalGoals >= 3,
      requirementAr: `سجل ٣ أهداف في الدوري (${Math.min(3, career.userTotalGoals)}/٣)`,
      requirementEn: `Score 3 League goals (${Math.min(3, career.userTotalGoals)}/3)`,
    },
    sponsorship: {
      unlocked: ovr >= 60 || fameOkForSponsor,
      requirementAr: 'متاح عبر قسم الرعاة في المتجر',
      requirementEn: 'Available in Store Sponsors tab',
    },
    transfers: {
      unlocked: ovr >= 70 && winInfo.isOpen,
      requirementAr: ovr < 70 ? `تحتاج OVR 70+ (الحالي ${ovr})` : winInfo.labelAr,
      requirementEn: ovr < 70 ? `Need OVR 70+ (Now ${ovr})` : 'Opens in Jan or Jul window',
      windowOpen: winInfo.isOpen,
      windowLabelAr: winInfo.labelAr,
    },
    agent: {
      unlocked: ovr >= 70,
      requirementAr: `اوصل OVR 70 لفتح الوكيل (الحالي ${ovr})`,
      requirementEn: `Reach OVR 70 to unlock Agent (${ovr}/70)`,
    },
    nationalTeam: {
      unlocked: ovr >= 75,
      requirementAr: `اوصل OVR 75+ لدعوة منتخب مصر (الحالي ${ovr})`,
      requirementEn: `Reach OVR 75+ for Egypt NT (${ovr}/75)`,
    },
    friends: {
      unlocked: true,
      requirementAr: 'متاح للتحدي الودي',
      requirementEn: 'Ready for friendly matches',
    },
    europe: {
      unlocked: career.cafChampions?.titlesWon >= 1 || career.leaguesWon >= 1,
      requirementAr: 'فُز بالدوري المصري أو دوري أبطال أفريقيا',
      requirementEn: 'Win Egyptian League or CAF CL',
    },
  };
}

export function getFameLabelAr(tier: FameTier): string {
  if (tier === 'superstar') return 'أسطورة';
  if (tier === 'national') return 'نجم وطني';
  if (tier === 'local') return 'نجم محلي';
  return 'مغمور';
}

export function computeFameAndFollowers(goals: number, leaguesWon: number, cupsWon: number, africaCupsWon: number): { tier: FameTier; followers: number } {
  if (goals < 3 && leaguesWon === 0) {
    return { tier: 'unknown', followers: goals * 850 };
  }
  const baseFollowers = 10000 + Math.max(0, goals - 3) * 9500 + leaguesWon * 220000 + cupsWon * 90000 + africaCupsWon * 500000;
  if (baseFollowers >= 1000000 || africaCupsWon >= 1) {
    return { tier: 'superstar', followers: Math.max(1000000, baseFollowers) };
  }
  if (baseFollowers >= 100000 || goals >= 15 || leaguesWon >= 1 || cupsWon >= 1) {
    return { tier: 'national', followers: Math.max(100000, baseFollowers) };
  }
  return { tier: 'local', followers: Math.max(10000, baseFollowers) };
}

function generateFixtures(clubs: LeagueClub[]): LeagueFixture[] {
  const fixtures: LeagueFixture[] = [];
  const ids = clubs.map((c) => c.id);
  const n = ids.length;
  const arr = [...ids];
  const baseDate = new Date(2026, 8, 12);

  // First 17 rounds (Home & Away leg 1) + Rounds 18..34 (Reversed Home & Away leg 2) = full 34-round season (32+ matches guaranteed!)
  const leg1: LeagueFixture[] = [];
  for (let round = 1; round <= 17; round++) {
    const d = new Date(baseDate.getTime() + (round - 1) * 7 * 86400000);
    const dateLabel = `${d.getDate()}/${d.getMonth() + 1}`;
    for (let i = 0; i < n / 2; i++) {
      const homeId = round % 2 === 1 ? arr[i] : arr[n - 1 - i];
      const awayId = round % 2 === 1 ? arr[n - 1 - i] : arr[i];
      const homeClub = clubs.find((c) => c.id === homeId)!;
      const fx: LeagueFixture = {
        id: `fix_r${round}_${i}`,
        round,
        homeClubId: homeId,
        awayClubId: awayId,
        dateLabel,
        stadiumAr: homeClub.stadiumAr,
        played: false,
      };
      fixtures.push(fx);
      leg1.push(fx);
    }
    const last = arr.pop()!;
    arr.splice(1, 0, last);
  }

  for (const fx of leg1) {
    const round2 = fx.round + 17;
    const d2 = new Date(baseDate.getTime() + (round2 - 1) * 7 * 86400000);
    const awayClub = clubs.find((c) => c.id === fx.awayClubId)!;
    fixtures.push({
      id: `fix_r${round2}_${fx.awayClubId}_${fx.homeClubId}`,
      round: round2,
      homeClubId: fx.awayClubId,
      awayClubId: fx.homeClubId,
      dateLabel: `${d2.getDate()}/${d2.getMonth() + 1}`,
      stadiumAr: awayClub.stadiumAr,
      played: false,
    });
  }

  return fixtures;
}

export function buildEgyptCupBracket(season: number, userClubId: string, premierClubs: LeagueClub[]): EgyptCupState {
  const pool: Array<{ id: string; nameAr: string }> = [
    ...premierClubs.map((c) => ({ id: c.id, nameAr: c.nameAr })),
    ...SECOND_DIV_CLUBS_SEED.map((c) => ({ id: c.id, nameAr: c.nameAr })),
  ].slice(0, 32);

  const userClub = pool.find((c) => c.id === userClubId) ?? pool[0];
  const others = pool.filter((c) => c.id !== userClub.id);
  const div2Opp = others.find((c) => c.id.startsWith('div2_')) ?? others[0];
  const rest = others.filter((c) => c.id !== div2Opp.id);

  const matches: CupMatchNode[] = [];
  matches.push({
    id: `cup_s${season}_R32_0`,
    round: 'R32',
    homeClubId: userClub.id,
    awayClubId: div2Opp.id,
    homeNameAr: userClub.nameAr,
    awayNameAr: div2Opp.nameAr,
    played: false,
  });

  for (let i = 0; i < rest.length - 1; i += 2) {
    const a = rest[i];
    const b = rest[i + 1];
    matches.push({
      id: `cup_s${season}_R32_${matches.length}`,
      round: 'R32',
      homeClubId: a.id,
      awayClubId: b.id,
      homeNameAr: a.nameAr,
      awayNameAr: b.nameAr,
      played: false,
    });
  }

  return {
    season,
    round: 'R32',
    matches,
    nextOpponentId: div2Opp.id,
    nextOpponentNameAr: div2Opp.nameAr,
  };
}

export function buildInitialCafState(season = 1, unlocked = false, userClub?: LeagueClub): CafChampionsState {
  const meTeam: CafGroupTeam = {
    id: userClub?.id ?? 'club_youth',
    nameAr: userClub?.nameAr ?? 'نادي الناشئين',
    ovr: userClub?.ovr ?? 78,
    kit: userClub?.kit ?? { primaryHex: '#dc2626', trimHex: '#ffffff', shortsHex: '#991b1b', socksHex: '#dc2626', clubTag: 'مصر' },
    played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0,
  };
  const groupOpps: CafGroupTeam[] = [
    userClub?.id === 'club_ahly'
      ? { id: 'caf_wydad', nameAr: 'الوداد البيضاوي', ovr: 85, kit: { primaryHex: '#dc2626', trimHex: '#ffffff', shortsHex: '#dc2626', socksHex: '#dc2626', clubTag: 'الوداد' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 }
      : { id: 'caf_ahly', nameAr: 'النادي الأهلي', ovr: 86, kit: { primaryHex: '#c81e2b', trimHex: '#ffffff', shortsHex: '#f8fafc', socksHex: '#c81e2b', clubTag: 'الأهلي' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'caf_sundowns', nameAr: 'ماميلودي صن داونز', ovr: 85, kit: { primaryHex: '#facc15', trimHex: '#15803d', shortsHex: '#1d4ed8', socksHex: '#facc15', clubTag: 'صن داونز' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'caf_taraji', nameAr: 'الترجي التونسي', ovr: 84, kit: { primaryHex: '#eab308', trimHex: '#dc2626', shortsHex: '#111827', socksHex: '#eab308', clubTag: 'الترجي' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
  ];
  return {
    season,
    unlocked,
    phase: unlocked ? 'group' : 'locked',
    groupTeams: [meTeam, ...groupOpps],
    groupMatchIndex: 0,
    knockoutOpponentId: unlocked ? groupOpps[0].id : null,
    knockoutOpponentNameAr: unlocked ? groupOpps[0].nameAr : null,
    knockoutOpponentOvr: unlocked ? groupOpps[0].ovr : 85,
    knockoutLeg: 1,
    leg1UserGoals: 0,
    leg1OppGoals: 0,
    titlesWon: 0,
  };
}

export function buildInitialCwcState(season = 1, unlocked = false, userClub?: LeagueClub): ClubWorldCupState {
  const meTeam: CafGroupTeam = {
    id: userClub?.id ?? 'club_youth',
    nameAr: userClub?.nameAr ?? 'نادي الناشئين',
    ovr: userClub?.ovr ?? 85,
    kit: userClub?.kit ?? { primaryHex: '#dc2626', trimHex: '#ffffff', shortsHex: '#991b1b', socksHex: '#dc2626', clubTag: 'مصر' },
    played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0,
  };
  const worldOpps: CafGroupTeam[] = [
    { id: 'cwc_real', nameAr: 'ريال مدريد', ovr: 94, kit: { primaryHex: '#f8fafc', trimHex: '#fbbf24', shortsHex: '#f8fafc', socksHex: '#f8fafc', clubTag: 'MADRID' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'cwc_flamengo', nameAr: 'فلامنجو البرازيلي', ovr: 90, kit: { primaryHex: '#dc2626', trimHex: '#111827', shortsHex: '#f8fafc', socksHex: '#dc2626', clubTag: 'FLAMENGO' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
    { id: 'cwc_alain', nameAr: 'العين الإماراتي', ovr: 86, kit: { primaryHex: '#7e22ce', trimHex: '#f8fafc', shortsHex: '#581c87', socksHex: '#7e22ce', clubTag: 'العين' }, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 },
  ];
  return {
    season,
    unlocked,
    phase: unlocked ? 'group' : 'locked',
    groupTeams: [meTeam, ...worldOpps],
    groupMatchIndex: 0,
    knockoutOpponentId: unlocked ? worldOpps[0].id : null,
    knockoutOpponentNameAr: unlocked ? worldOpps[0].nameAr : null,
    knockoutOpponentOvr: unlocked ? worldOpps[0].ovr : 94,
    titlesWon: 0,
  };
}

function buildStarterSquad(userPlayer: CreatedPlayer): SquadMember[] {
  const attrs = computePlayerAttributes(userPlayer);
  return [
    { id: 'sq_user', nameAr: userPlayer.name.trim() || 'البطل', position: userPlayer.position, ovr: attrs.ovr, pac: attrs.pac, sho: attrs.sho, pas: attrs.pas, dri: attrs.dri, rarity: 'special', starter: true, isUser: true },
    { id: 'sq_gk1', nameAr: 'كريم علاء', position: 'GK', ovr: 61, pac: 51, sho: 40, pas: 58, dri: 52, rarity: 'bronze', starter: true },
    { id: 'sq_df1', nameAr: 'محمود حمدي', position: 'DF', ovr: 61, pac: 62, sho: 48, pas: 58, dri: 56, rarity: 'bronze', starter: true },
    { id: 'sq_df2', nameAr: 'ياسر نبيل', position: 'DF', ovr: 60, pac: 61, sho: 45, pas: 57, dri: 55, rarity: 'bronze', starter: true },
    { id: 'sq_df3', nameAr: 'أحمد طارق', position: 'DF', ovr: 61, pac: 63, sho: 46, pas: 59, dri: 57, rarity: 'bronze', starter: true },
    { id: 'sq_df4', nameAr: 'مروان خالد', position: 'DF', ovr: 59, pac: 62, sho: 45, pas: 56, dri: 55, rarity: 'bronze', starter: true },
    { id: 'sq_mf1', nameAr: 'علي مصطفى', position: 'MF', ovr: 62, pac: 63, sho: 59, pas: 64, dri: 61, rarity: 'bronze', starter: true },
    { id: 'sq_mf2', nameAr: 'سيف الدين', position: 'MF', ovr: 61, pac: 62, sho: 57, pas: 63, dri: 60, rarity: 'bronze', starter: true },
    { id: 'sq_mf3', nameAr: 'زياد فؤاد', position: 'MF', ovr: 62, pac: 64, sho: 60, pas: 64, dri: 62, rarity: 'bronze', starter: true },
    { id: 'sq_fw1', nameAr: 'حسام عادل', position: 'FW', ovr: 62, pac: 66, sho: 62, pas: 58, dri: 62, rarity: 'bronze', starter: true },
    { id: 'sq_fw2', nameAr: 'عمر شريف', position: 'FW', ovr: 61, pac: 65, sho: 61, pas: 57, dri: 61, rarity: 'bronze', starter: true },
    { id: 'sq_sub1', nameAr: 'بلال وائل', position: 'MF', ovr: 59, pac: 60, sho: 55, pas: 60, dri: 58, rarity: 'bronze', starter: false },
    { id: 'sq_sub2', nameAr: 'مصطفى إيهاب', position: 'FW', ovr: 60, pac: 64, sho: 59, pas: 54, dri: 59, rarity: 'bronze', starter: false },
    { id: 'sq_sub3', nameAr: 'عمران سامي', position: 'DF', ovr: 59, pac: 59, sho: 44, pas: 55, dri: 53, rarity: 'bronze', starter: false },
  ];
}

function buildInitialScorers(): ScorerLeader[] {
  return [
    { id: 'sc_1', nameAr: 'وسام أبو علي', clubId: 'club_ahly', clubNameAr: 'النادي الأهلي', goals: 4, assists: 2 },
    { id: 'sc_2', nameAr: 'أحمد سيد زيزو', clubId: 'club_zamalek', clubNameAr: 'نادي الزمالك', goals: 4, assists: 3 },
    { id: 'sc_3', nameAr: 'فيستون ماييلي', clubId: 'club_pyramids', clubNameAr: 'بيراميدز', goals: 3, assists: 1 },
    { id: 'sc_4', nameAr: 'صلاح محسن', clubId: 'club_masry', clubNameAr: 'المصري البورسعيدي', goals: 3, assists: 1 },
    { id: 'sc_5', nameAr: 'إمام عاشور', clubId: 'club_ahly', clubNameAr: 'النادي الأهلي', goals: 2, assists: 4 },
  ];
}

function buildInitialTasks(): DailyTask[] {
  return [
    { id: 'win_1', titleAr: 'فز في مباراة واحدة', titleEn: 'Win 1 Match', rewardCoins: 100, target: 1, progress: 0, claimed: false },
    { id: 'score_2', titleAr: 'سجل هدفين', titleEn: 'Score 2 Goals', rewardCoins: 50, target: 2, progress: 0, claimed: false },
    { id: 'play_3', titleAr: 'العب ٣ مباريات', titleEn: 'Play 3 Matches', rewardCoins: 200, target: 3, progress: 0, claimed: false },
  ];
}

function buildInitialAchievements(): AchievementItem[] {
  return [
    { id: 'ach_first_goal', titleAr: 'أول هدف في المسيرة', titleEn: 'First Career Goal', descAr: 'سجل أول هدف لك في الدوري', rewardCoins: 300, unlocked: false, claimed: false },
    { id: 'ach_hattrick', titleAr: 'هاتريك ناري', titleEn: 'Hat-Trick Hero', descAr: 'سجل ٣ أهداف في مباراة واحدة', rewardCoins: 1000, unlocked: false, claimed: false },
    { id: 'ach_top_scorer', titleAr: 'هداف الدوري', titleEn: 'League Top Scorer', descAr: 'تصدّر جدول الهدافين برصيد ١٠+ أهداف', rewardCoins: 1500, unlocked: false, claimed: false },
    { id: 'ach_cup_win', titleAr: 'بطل كأس مصر', titleEn: 'Egypt Cup Winner', descAr: 'ارفع كأس مصر في ستاد القاهرة', rewardCoins: 2000, unlocked: false, claimed: false },
    { id: 'ach_league_win', titleAr: 'درع الدوري الممتاز', titleEn: 'League Champion', descAr: 'تُوج بلقب الدوري المصري العالمي', rewardCoins: 3000, unlocked: false, claimed: false },
    { id: 'ach_lambo', titleAr: 'أسطورة الجراج', titleEn: 'Garage Legend', descAr: 'امتلك سيارة لامبورجيني الفاخرة', rewardCoins: 2500, unlocked: false, claimed: false },
  ];
}

function buildInitialFriends(): FriendProfile[] {
  return [
    {
      id: 'fr_1',
      nameAr: 'يوسف الزملكاوي',
      clubNameAr: 'نادي الزمالك',
      ovr: 78,
      wins: 14,
      goals: 29,
      kit: { primaryHex: '#f8fafc', trimHex: '#dc2626', shortsHex: '#f8fafc', socksHex: '#f8fafc', clubTag: 'الزمالك' },
    },
    {
      id: 'fr_2',
      nameAr: 'كريم الأهلاوي',
      clubNameAr: 'النادي الأهلي',
      ovr: 81,
      wins: 19,
      goals: 36,
      kit: { primaryHex: '#c81e2b', trimHex: '#ffffff', shortsHex: '#f8fafc', socksHex: '#c81e2b', clubTag: 'الأهلي' },
    },
    {
      id: 'fr_3',
      nameAr: 'تامر السكندري',
      clubNameAr: 'الاتحاد السكندري',
      ovr: 74,
      wins: 9,
      goals: 18,
      kit: { primaryHex: '#166534', trimHex: '#ffffff', shortsHex: '#f8fafc', socksHex: '#166534', clubTag: 'الاتحاد' },
    },
  ];
}

export const DEFAULT_PLAYER: CreatedPlayer = {
  name: '',
  nationalityCode: 'EG',
  nationalityAr: 'مصر',
  nationalityEn: 'Egypt',
  age: 17,
  preferredFoot: 'right',
  position: 'FW',
  skinTone: '#c68b59',
  hairStyle: 'short',
  hairColor: '#181513',
  heightCm: 178,
  jerseyNumber: 30,
};

const DEFAULT_STORE_BUFFS: StoreTrainingBuffs = {
  energyDrinkActive: false,
  camp3dMatchesLeft: 0,
  coachPacBought: false,
  coachShoBought: false,
  coachDriBought: false,
  vitaminMatchesLeft: 0,
  trainingBootDoubleLeft: 0,
  goldenBallActive: false,
};

const DEFAULT_CLUB_INFRA: ClubInfrastructure = {
  customClubOwned: false,
  customClubName: 'نادي مصر الجديدة',
  stadiumLevel: 'none',
  floodlightsOwned: false,
  jumbotronOwned: false,
  newTurfOwned: false,
  dressingRoomOwned: false,
  teamBusOwned: false,
  youthAcademyOwned: false,
  youthAcademyCounter: 0,
  pendingYouthOffer: null,
};

export function createInitialCareerState(): CareerState {
  const clubs: LeagueClub[] = EGYPTIAN_CLUBS_SEED.map((c) => ({
    ...c,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    pts: 0,
  }));
  const today = new Date().toISOString().slice(0, 10);
  return {
    hasCreatedPlayer: false,
    player: { ...DEFAULT_PLAYER },
    coins: 1500,
    xp: 0,
    level: 1,
    bonusOvrPoints: 0,
    progressionLevel: 1,
    consecutiveLevelWins: 0,
    pendingLevelUp: null,
    medals: { gold: 0, silver: 0, bronze: 0 },
    season: 1,
    leagueMatchesInSeason: 0,
    pendingSeasonEnd: null,
    currentClubId: 'club_kahraba',
    isEuropeanLeague: false,
    currentRound: 1,
    matchesPlayed: 0,
    matchesWon: 0,
    userTotalGoals: 0,
    userTotalAssists: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonRatingSum: 0,
    seasonMatchesCount: 0,
    hatTricksCount: 0,
    consecutiveMatchesPlayed: 0,
    isTired: false,
    injuredMatchesLeft: 0,
    benchedMatchesLeft: 0,
    fitnessPct: 85,
    injuryNameAr: null,
    injurySeverity: 'none',
    lastMatchRating: 7.2,
    consecutiveBenchMatches: 0,
    onlinePoints: 0,
    onlineRankTier: 'bronze',
    fameTier: 'unknown',
    followersCount: 0,
    fansLove: 55,
    coachTrust: 65,
    refereeStrictNextMatch: false,
    isCupWeekNext: false,
    lastTrainedRound: 0,
    trainingStats: { speed: 0, shot: 0, dribble: 0 },
    weatherSeason: 'sunny',
    leaguesWon: 0,
    cupsWon: 0,
    africaCupsWon: 0,
    egyptCup: buildEgyptCupBracket(1, 'club_youth', clubs),
    nationalTeam: {
      invited: false,
      tournament: 'none',
      stageMatchIndex: 0,
      caps: 0,
      goals: 0,
      nextOpponentNameAr: 'منتخب نيجيريا',
      nextOpponentOvr: 79,
    },
    cafChampions: buildInitialCafState(1, false, clubs[0]),
    clubWorldCup: buildInitialCwcState(1, false, clubs[0]),
    sponsorTier: 'none',
    activeSponsor: null,
    storeBuffs: { ...DEFAULT_STORE_BUFFS },
    clubInfra: { ...DEFAULT_CLUB_INFRA },
    ownedStoreClubItems: [],
    activeTransfers: [],
    agentUnlocked: false,
    offerSelfPendingClubId: null,
    offerSelfMatchesRemaining: 0,
    lastScoutMatchNumber: -99,
    celebrationId: 'siuuu',
    ownedCarIds: [],
    equippedCarId: 'fiat128',
    trophies: [],
    newsHistory: [
      {
        id: 'news_init',
        dateLabel: 'بداية الموسم',
        headlineAr: 'نجم جديد ينضم إلى نادي الناشئين!',
        headlineEn: 'New Talent Joins Youth Academy!',
        bodyAr: 'تتجه أنظار جماهير الدوري المصري العالمي نحو الموهبة الصاعدة في نادي الناشئين مع انطلاق الموسم الجديد.',
        bodyEn: 'Eyes across the league turn to the rising prospect starting at Youth Academy FC.',
        tag: 'normal',
      },
    ],
    coachMessages: [
      {
        id: 'msg_welcome',
        dateLabel: 'الجولة ١',
        senderAr: 'مدرب الفريق الأول',
        titleAr: 'مرحباً بك في الفريق',
        bodyAr: 'حقق ٣ انتصارات متتالية للصعود إلى المستوى الأعلى وفتح تحديات أكبر!',
        read: false,
      },
    ],
    achievements: buildInitialAchievements(),
    friends: buildInitialFriends(),
    onlineRecord: { played: 0, won: 0, goals: 0 },
    ballonDorHistory: [],
    pendingBallonDor: null,
    pendingPostMatch: null,
    musicEnabled: true,
    musicVolume: 'medium',
    selectedSongId: 1,
    buttonSoundEnabled: true,
    buttonSoundVolume: 'medium',
    pendingClubOffer: null,
    matchesSinceLastOffer: 0,
    clubOfferOrderTier: 'medium',
    marketValueEur: 500000,
    marketValueHistory: [500000],
    lastMarketValueDelta: 0,
    powerPoints: 0,
    powerUpgrades: { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 },
    starProgress: 0,
    previousStars: 2,
    starCelebrationPending: null,
    matchesWithoutGoal: 0,
    specialBoostNextMatch: null,
    pendingMotm: null,
    formation: '4-3-3',
    cameraMode: 'fifa',
    muted: false,
    language: 'ar',
    graphicsQuality: 'high',
    controlLayout: 'joystick',
    vibrationEnabled: true,
    equippedKitId: 'kit_home_red',
    ownedKitIds: ['kit_home_red'],
    equippedBootId: 'boot_default',
    ownedBootIds: ['boot_default'],
    equippedStadiumId: 'stad_small',
    ownedStadiumIds: ['stad_small'],
    skillLevels: { speed: 0, shot: 0, dribble: 0 },
    squad: buildStarterSquad(DEFAULT_PLAYER),
    clubs,
    clubBudgets: { ...DEFAULT_CLUB_BUDGETS },
    clubSquadPlayers: buildInitialClubSquadMap(),
    clubTransfersLog: [],
    previousUserClubRating: 55,
    lastCoachWindowRound: 0,
    fixtures: generateFixtures(clubs),
    scorers: buildInitialScorers(),
    tasks: buildInitialTasks(),
    lastDailyClaimDate: null,
    dailyShopSeedDate: today,
    dailyShopClaimedIds: [],
  };
}

export function loadCareerState(): CareerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('egypt_global_league_career_v1');
    if (!raw) return createInitialCareerState();
    const parsed = JSON.parse(raw) as Partial<CareerState>;
    const fresh = createInitialCareerState();
    return {
      ...fresh,
      ...parsed,
      player: { ...fresh.player, ...(parsed.player ?? {}) },
      medals: { ...fresh.medals, ...(parsed.medals ?? {}) },
      storeBuffs: { ...fresh.storeBuffs, ...(parsed.storeBuffs ?? {}) },
      clubInfra: { ...fresh.clubInfra, ...(parsed.clubInfra ?? {}) },
      skillLevels: { ...fresh.skillLevels, ...(parsed.skillLevels ?? {}) },
      trainingStats: { ...fresh.trainingStats, ...(parsed.trainingStats ?? {}) },
      egyptCup: parsed.egyptCup?.matches?.length ? parsed.egyptCup : fresh.egyptCup,
      nationalTeam: { ...fresh.nationalTeam, ...(parsed.nationalTeam ?? {}) },
      cafChampions: parsed.cafChampions?.groupTeams?.length ? parsed.cafChampions : fresh.cafChampions,
      clubWorldCup: parsed.clubWorldCup?.groupTeams?.length ? parsed.clubWorldCup : fresh.clubWorldCup,
      onlineRecord: { ...fresh.onlineRecord, ...(parsed.onlineRecord ?? {}) },
      clubs: Array.isArray(parsed.clubs) && parsed.clubs.length === 21 ? parsed.clubs : fresh.clubs,
      currentClubId:
        parsed.currentClubId && fresh.clubs.some((c) => c.id === parsed.currentClubId)
          ? parsed.currentClubId
          : 'club_kahraba',
      clubBudgets: { ...DEFAULT_CLUB_BUDGETS, ...(parsed.clubBudgets ?? {}) },
      clubSquadPlayers: parsed.clubSquadPlayers && Object.keys(parsed.clubSquadPlayers).length >= 21 ? parsed.clubSquadPlayers : buildInitialClubSquadMap(),
      clubTransfersLog: Array.isArray(parsed.clubTransfersLog) ? parsed.clubTransfersLog : [],
      previousUserClubRating: parsed.previousUserClubRating ?? fresh.previousUserClubRating,
      lastCoachWindowRound: parsed.lastCoachWindowRound ?? 0,
      fixtures: Array.isArray(parsed.fixtures) && parsed.fixtures.length >= 210 ? parsed.fixtures : generateFixtures(fresh.clubs),
      tasks: Array.isArray(parsed.tasks) && parsed.tasks.length > 0 ? parsed.tasks : fresh.tasks,
      squad: Array.isArray(parsed.squad) && parsed.squad.length > 0 ? parsed.squad : fresh.squad,
      scorers: Array.isArray(parsed.scorers) && parsed.scorers.length > 0 ? parsed.scorers : fresh.scorers,
      achievements: Array.isArray(parsed.achievements) && parsed.achievements.length > 0 ? parsed.achievements : fresh.achievements,
      friends: Array.isArray(parsed.friends) && parsed.friends.length > 0 ? parsed.friends : fresh.friends,
      newsHistory: Array.isArray(parsed.newsHistory) && parsed.newsHistory.length > 0 ? parsed.newsHistory : fresh.newsHistory,
      coachMessages: Array.isArray(parsed.coachMessages) && parsed.coachMessages.length > 0 ? parsed.coachMessages : fresh.coachMessages,
    };
  } catch {
    return createInitialCareerState();
  }
}

export function saveCareerState(state: CareerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function syncSquadUserStats(state: CareerState): CareerState {
  const attrs = getUserFullAttributes(state);
  return {
    ...state,
    squad: state.squad.map((m) =>
      m.isUser
        ? { ...m, nameAr: state.player.name.trim() || m.nameAr, position: state.player.position, ovr: attrs.ovr, pac: attrs.pac, sho: attrs.sho, pas: attrs.pas, dri: attrs.dri }
        : m
    ),
  };
}

export function finalizeCreatedPlayer(
  prev: CareerState,
  created: CreatedPlayer,
  startingClubId?: string
): CareerState {
  const cleanedName = created.name.trim() || (prev.language === 'ar' ? 'نجم مصر' : 'Egypt Star');
  const nextPlayer: CreatedPlayer = { ...created, name: cleanedName };
  const allowedStarterIds = ['club_kahraba', 'club_wadi_degla', 'club_mahalla'];
  const chosenClubId =
    startingClubId && allowedStarterIds.includes(startingClubId) && prev.clubs.some((c) => c.id === startingClubId)
      ? startingClubId
      : 'club_kahraba';
  const next = syncSquadUserStats({
    ...prev,
    hasCreatedPlayer: true,
    player: { ...nextPlayer, age: nextPlayer.age || 17, jerseyNumber: nextPlayer.jerseyNumber || 30 },
    currentClubId: chosenClubId,
  });
  saveCareerState(next);
  return next;
}

export function getSortedStandings(clubs: LeagueClub[]): LeagueClub[] {
  return [...clubs].sort(
    (a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || b.ovr - a.ovr
  );
}

export function getEligibleClubsForLevel(career: CareerState): LeagueClub[] {
  const spec = PROGRESSION_TIERS[career.progressionLevel ?? 1];
  const filtered = career.clubs.filter((c) => c.id !== career.currentClubId && spec.clubIds.includes(c.id));
  if (filtered.length > 0) return filtered;
  return career.clubs.filter((c) => c.id !== career.currentClubId).slice(0, 4);
}

export function getNextLeagueOpponent(career: CareerState): LeagueClub {
  const eligible = getEligibleClubsForLevel(career);
  // In Level 5, ONLY الأهلي / الزمالك / بيراميدز!
  if ((career.progressionLevel ?? 1) === 5) {
    return eligible[career.leagueMatchesInSeason % eligible.length] ?? eligible[0];
  }
  const fix = career.fixtures.find(
    (f) =>
      f.round === career.currentRound &&
      !f.played &&
      (f.homeClubId === career.currentClubId || f.awayClubId === career.currentClubId)
  );
  if (fix) {
    const oppId = fix.homeClubId === career.currentClubId ? fix.awayClubId : fix.homeClubId;
    const found = career.clubs.find((c) => c.id === oppId);
    if (found && eligible.some((e) => e.id === found.id)) return found;
  }
  return eligible[career.leagueMatchesInSeason % eligible.length] ?? career.clubs[1];
}

export function getSeasonalWeather(round: number): WeatherType {
  if (round >= 8 && round <= 14) return 'rain';
  if (round >= 18 && round <= 22) return 'fog';
  return 'sunny';
}

export function isImportantScoutMatch(career: CareerState, oppClubId: string, mode: PostMatchMode): boolean {
  if (mode === 'online') return false;
  if (career.matchesPlayed - career.lastScoutMatchNumber < 4) return false;
  if (mode === 'cup' && (career.egyptCup.round === 'SF' || career.egyptCup.round === 'FINAL')) return true;
  if (mode === 'caf' || mode === 'cwc') return true;
  if (oppClubId === 'club_ahly' || oppClubId === 'club_zamalek' || oppClubId === 'club_pyramids') return true;
  return false;
}

export function isBigTifoMatch(career: CareerState, oppClubId: string, mode: PostMatchMode): boolean {
  if (career.clubInfra?.stadiumLevel === '75k') return true;
  if (mode === 'cup' && (career.egyptCup.round === 'SF' || career.egyptCup.round === 'FINAL')) return true;
  if (mode === 'caf' && (career.cafChampions.phase === 'sf' || career.cafChampions.phase === 'final')) return true;
  if (mode === 'cwc') return true;
  if (mode === 'national' && career.nationalTeam.stageMatchIndex >= 2) return true;
  return oppClubId === 'club_ahly' || oppClubId === 'club_zamalek';
}

// =====================================================================
// 50-ITEM STORE ACTIONS
// =====================================================================
export function buyStoreBoot(prev: CareerState, bootId: string): CareerState {
  const boot = STORE_BOOTS_10.find((b) => b.id === bootId);
  if (!boot) return prev;
  if (prev.ownedBootIds.includes(boot.id)) {
    const next = syncSquadUserStats({ ...prev, equippedBootId: boot.id });
    saveCareerState(next);
    return next;
  }
  const ovr = getUserOvr(prev);
  if (boot.minOvr && ovr < boot.minOvr) return prev;
  if (prev.coins < boot.price) return prev;

  const next = syncSquadUserStats({
    ...prev,
    coins: prev.coins - boot.price,
    ownedBootIds: [...prev.ownedBootIds, boot.id],
    equippedBootId: boot.id,
  });
  saveCareerState(next);
  return next;
}

export function buyStoreKit(prev: CareerState, kitId: string): CareerState {
  const kit = STORE_KITS_10.find((k) => k.id === kitId);
  if (!kit) return prev;
  if (prev.ownedKitIds.includes(kit.id)) {
    const next = syncSquadUserStats({ ...prev, equippedKitId: kit.id });
    saveCareerState(next);
    return next;
  }
  if (prev.coins < kit.price) return prev;
  const next = syncSquadUserStats({
    ...prev,
    coins: prev.coins - kit.price,
    ownedKitIds: [...prev.ownedKitIds, kit.id],
    equippedKitId: kit.id,
  });
  saveCareerState(next);
  return next;
}

export function buyStoreTrainingItem(prev: CareerState, itemId: string): CareerState {
  const item = STORE_TRAINING_10.find((t) => t.id === itemId);
  if (!item || prev.coins < item.price) return prev;
  const b = { ...prev.storeBuffs };
  let injuredLeft = prev.injuredMatchesLeft;
  let isTired = prev.isTired;
  let consecutive = prev.consecutiveMatchesPlayed;

  if (item.effectKind === 'energy_drink') {
    if (b.energyDrinkActive) return prev;
    b.energyDrinkActive = true;
  } else if (item.effectKind === 'camp_3d') {
    b.camp3dMatchesLeft = Math.max(b.camp3dMatchesLeft, 3);
  } else if (item.effectKind === 'coach_pac') {
    if (b.coachPacBought) return prev;
    b.coachPacBought = true;
  } else if (item.effectKind === 'coach_sho') {
    if (b.coachShoBought) return prev;
    b.coachShoBought = true;
  } else if (item.effectKind === 'coach_dri') {
    if (b.coachDriBought) return prev;
    b.coachDriBought = true;
  } else if (item.effectKind === 'fast_heal') {
    if (injuredLeft <= 0) return prev;
    injuredLeft = 1;
  } else if (item.effectKind === 'full_rest') {
    isTired = false;
    consecutive = 0;
  } else if (item.effectKind === 'vitamin') {
    b.vitaminMatchesLeft = Math.max(b.vitaminMatchesLeft, 5);
  } else if (item.effectKind === 'training_boot') {
    b.trainingBootDoubleLeft += 1;
  } else if (item.effectKind === 'golden_ball') {
    if (b.goldenBallActive) return prev;
    b.goldenBallActive = true;
  }

  const next = syncSquadUserStats({
    ...prev,
    coins: prev.coins - item.price,
    storeBuffs: b,
    injuredMatchesLeft: injuredLeft,
    isTired,
    consecutiveMatchesPlayed: consecutive,
  });
  saveCareerState(next);
  return next;
}

export function signStoreSponsorContract(prev: CareerState, sponsorId: string): CareerState {
  // Rule: Strictly 1 active sponsor contract at a time!
  if (prev.activeSponsor && prev.activeSponsor.matchesRemaining > 0) return prev;
  const sp = STORE_SPONSORS_10.find((s) => s.id === sponsorId);
  if (!sp) return prev;
  const ovr = getUserOvr(prev);
  if (sp.minOvr && ovr < sp.minOvr) return prev;

  const contract: ActiveSponsorContract = {
    sponsorId: sp.id,
    nameAr: sp.nameAr,
    brandCode: sp.brandCode,
    coinsPerMatch: sp.coinsPerMatch,
    matchesTotal: sp.matchesTotal,
    matchesRemaining: sp.matchesTotal,
    showJerseyLogo: sp.showJerseyLogo,
    showMenuBanner: sp.showMenuBanner,
    showPreMatchAd5s: sp.showPreMatchAd5s,
    showStadiumBoards: sp.showStadiumBoards,
  };

  let ownedCars = [...prev.ownedCarIds];
  let equippedCar = prev.equippedCarId;
  if (sp.freeCar && !ownedCars.includes(sp.freeCar)) {
    ownedCars.push(sp.freeCar);
    equippedCar = sp.freeCar;
  }

  const next: CareerState = {
    ...prev,
    activeSponsor: contract,
    ownedCarIds: ownedCars,
    equippedCarId: equippedCar,
    coachMessages: [
      {
        id: `msg_sp_${Date.now()}`,
        dateLabel: `موسم ${prev.season}`,
        senderAr: sp.nameAr,
        titleAr: `توقيع عقد رعاية جديد مع ${sp.nameAr}!`,
        bodyAr: `تحصل على +${sp.coinsPerMatch.toLocaleString('en-US')} عملة في كل مباراة لمدة ${sp.matchesTotal} مباراة${sp.freeCar ? ' + سيارة مجانية فاخرة!' : '.'}`,
        read: false,
      },
      ...prev.coachMessages.slice(0, 7),
    ],
  };
  saveCareerState(next);
  return next;
}

export function buyStoreClubInfraItem(prev: CareerState, itemId: string, customClubName?: string): CareerState {
  const item = STORE_CLUBS_10.find((c) => c.id === itemId);
  if (!item) return prev;
  if (prev.ownedStoreClubItems.includes(item.id)) return prev;
  if (prev.coins < item.price) return prev;

  const infra = { ...prev.clubInfra };
  let clubs = prev.clubs.map((c) => ({ ...c }));
  let equippedStad = prev.equippedStadiumId;
  let ownedStads = [...prev.ownedStadiumIds];

  if (item.effectKind === 'buy_club') {
    const cleanName = customClubName?.trim() || infra.customClubName || 'نادي مصر الجديدة';
    infra.customClubOwned = true;
    infra.customClubName = cleanName;
    clubs = clubs.map((c) =>
      c.id === prev.currentClubId
        ? { ...c, nameAr: cleanName, shortAr: cleanName.slice(0, 8), kit: { ...c.kit, clubTag: cleanName.slice(0, 8) } }
        : c
    );
  } else if (item.effectKind === 'stad_10k') {
    infra.stadiumLevel = '10k';
    if (!ownedStads.includes('stad_small')) ownedStads.push('stad_small');
    equippedStad = 'stad_small';
  } else if (item.effectKind === 'stad_30k') {
    infra.stadiumLevel = '30k';
    if (!ownedStads.includes('stad_medium')) ownedStads.push('stad_medium');
    equippedStad = 'stad_medium';
  } else if (item.effectKind === 'stad_75k') {
    infra.stadiumLevel = '75k';
    if (!ownedStads.includes('stad_cairo')) ownedStads.push('stad_cairo');
    equippedStad = 'stad_cairo';
  } else if (item.effectKind === 'floodlights') {
    infra.floodlightsOwned = true;
  } else if (item.effectKind === 'jumbotron') {
    infra.jumbotronOwned = true;
  } else if (item.effectKind === 'new_turf') {
    infra.newTurfOwned = true;
  } else if (item.effectKind === 'dressing_room') {
    infra.dressingRoomOwned = true;
  } else if (item.effectKind === 'team_bus') {
    infra.teamBusOwned = true;
  } else if (item.effectKind === 'youth_academy') {
    infra.youthAcademyOwned = true;
    infra.pendingYouthOffer = generateRandomYouthOffer();
  }

  const next: CareerState = {
    ...prev,
    coins: prev.coins - item.price,
    clubInfra: infra,
    clubs,
    equippedStadiumId: equippedStad,
    ownedStadiumIds: ownedStads,
    ownedStoreClubItems: [...prev.ownedStoreClubItems, item.id],
  };
  saveCareerState(next);
  return next;
}

export function renameOwnedClub(prev: CareerState, newName: string): CareerState {
  const clean = newName.trim();
  if (!clean || !prev.clubInfra.customClubOwned) return prev;
  const next: CareerState = {
    ...prev,
    clubInfra: { ...prev.clubInfra, customClubName: clean },
    clubs: prev.clubs.map((c) =>
      c.id === prev.currentClubId
        ? { ...c, nameAr: clean, shortAr: clean.slice(0, 8), kit: { ...c.kit, clubTag: clean.slice(0, 8) } }
        : c
    ),
  };
  saveCareerState(next);
  return next;
}

function generateRandomYouthOffer(): YouthAcademyOffer {
  const names = ['حمزة علاء', 'آدم وائل', 'ياسين طارق', 'بدر الدين', 'يحيى أشرف', 'كريم فادي'];
  const positions: CareerPosition[] = ['FW', 'MF', 'DF'];
  const ovr = 60 + Math.floor(Math.random() * 8);
  return {
    id: `youth_${Date.now()}`,
    nameAr: names[Math.floor(Math.random() * names.length)],
    position: positions[Math.floor(Math.random() * positions.length)],
    ovr,
    pac: ovr + 3,
    sho: ovr - 1,
    pas: ovr + 1,
    dri: ovr + 2,
    sellPrice: 600 + (ovr - 60) * 180,
  };
}

export function resolveYouthAcademyAction(prev: CareerState, action: 'recruit' | 'sell'): CareerState {
  const offer = prev.clubInfra.pendingYouthOffer;
  if (!offer) return prev;
  if (action === 'sell') {
    const next: CareerState = {
      ...prev,
      coins: prev.coins + offer.sellPrice,
      clubInfra: { ...prev.clubInfra, pendingYouthOffer: null },
    };
    saveCareerState(next);
    return next;
  }
  const newMember: SquadMember = {
    id: offer.id,
    nameAr: offer.nameAr,
    position: offer.position,
    ovr: offer.ovr,
    pac: offer.pac,
    sho: offer.sho,
    pas: offer.pas,
    dri: offer.dri,
    rarity: offer.ovr >= 65 ? 'silver' : 'bronze',
    starter: false,
  };
  const next: CareerState = {
    ...prev,
    squad: [...prev.squad, newMember],
    clubInfra: { ...prev.clubInfra, pendingYouthOffer: null },
  };
  saveCareerState(next);
  return next;
}

export function getImportantMatchStatus(career: CareerState): ImportantMatchInfo | null {
  // 1. Promotion match: 2 consecutive wins in current level -> 3rd win will level up!
  if (career.consecutiveLevelWins === 2 && career.progressionLevel < 5) {
    return {
      isImportant: true,
      reason: 'promote',
      titleAr: '⚠️ ماتش مهم يا رجالة!',
      messageAr: 'لو كسبنا الماتش ده هنصعد للدرجة اللي بعدها!',
      bonusCoins: 1000,
      lockerRoomShoutAr: 'يلا يا رجالة! الماتش ده بتاعنا! اللي هيكسب هيصعد للدرجة الأعلى! شدوا حيلكم!',
    };
  }

  const sorted = getSortedStandings(career.clubs);
  const myRank = sorted.findIndex((c) => c.id === career.currentClubId) + 1;

  // 2. Relegation escape match: if in bottom 3
  if (myRank >= 16 && career.currentRound >= 10) {
    return {
      isImportant: true,
      reason: 'relegation',
      titleAr: '⚠️ ماتش مهم يا رجالة!',
      messageAr: 'مباراة البقاء! لا بديل عن الفوز للهروب من شبح الهبوط!',
      bonusCoins: 1500,
      lockerRoomShoutAr: 'يلا يا رجالة! ماتش البقاء! لازم نقاتل على كل كورة عشان ما نهبطش!',
    };
  }

  // 3. Final match: Egypt Cup Final, CAF Final, CWC Final
  if (
    career.egyptCup.round === 'FINAL' ||
    career.cafChampions.phase === 'final' ||
    career.clubWorldCup.phase === 'final'
  ) {
    return {
      isImportant: true,
      reason: 'final',
      titleAr: '⚠️ ماتش مهم يا رجالة!',
      messageAr: 'المباراة النهائية! الفوز يمنحنا الكأس التاريخية ويخلد أسامينا!',
      bonusCoins: 10000,
      lockerRoomShoutAr: 'الماتش النهائي يا رجالة! ٩٠ دقيقة تفصلنا عن رفع الكأس والذهب! شدوا حيلكم!',
    };
  }

  // 4. Semi-Final match: Egypt Cup SF, CAF SF, CWC SF
  if (
    career.egyptCup.round === 'SF' ||
    career.cafChampions.phase === 'sf' ||
    career.clubWorldCup.phase === 'sf'
  ) {
    return {
      isImportant: true,
      reason: 'semi_final',
      titleAr: '⚠️ ماتش مهم يا رجالة!',
      messageAr: 'نصف النهائي! خطوة واحدة تفصلنا عن الصعود للمباراة النهائية!',
      bonusCoins: 5000,
      lockerRoomShoutAr: 'نصف النهائي يا أبطال! خطوة واحدة على النهائي الكبير! اللي هيكسب هيبقى بطل!',
    };
  }

  // 5. 1st Place match: if currently 2nd or 3rd with close points to 1st
  const leaderPts = sorted[0]?.pts ?? 0;
  const myPts = sorted.find((c) => c.id === career.currentClubId)?.pts ?? 0;
  if (myRank >= 2 && myRank <= 3 && leaderPts - myPts <= 3 && career.currentRound >= 2) {
    return {
      isImportant: true,
      reason: 'first_place',
      titleAr: '⚠️ ماتش مهم يا رجالة!',
      messageAr: 'الماتش الجاي لو كسبنا هنبقى المركز الأول على الدوري!',
      bonusCoins: 2000,
      lockerRoomShoutAr: 'الماتش ده هيوصلنا لقمة الدوري والمركز الأول! يلا يا رجالة نفرح جماهيرنا!',
    };
  }

  // 6. Africa Champions League qualification (Top 2 spots)
  if (career.currentRound >= 20 && (myRank === 2 || myRank === 3)) {
    return {
      isImportant: true,
      reason: 'africa',
      titleAr: '⚠️ ماتش مهم يا رجالة!',
      messageAr: 'الماتش ده هيوصلك لأفريقيا، لو كسبنا هنتأهل رسمياً لدوري الأبطال!',
      bonusCoins: 3000,
      lockerRoomShoutAr: 'مباراة التأهل لأفريقيا يا رجالة! الفوز يضمن بطاقة دوري أبطال أفريقيا!',
    };
  }

  return null;
}

export function generateClubOffer(career: CareerState): ActiveClubOffer | null {
  const currentTier = career.clubOfferOrderTier ?? 'medium';
  const sorted = getSortedStandings(career.clubs);

  let targetClubId = '';
  let nextTier: 'medium' | 'pyramids' | 'giants' = 'medium';
  let dailySalary = 200;

  if (currentTier === 'medium') {
    // Medium clubs: Smouha, ENPPI, Ismaily, Ceramica, Ittihad
    const mediumCandidates = ['club_smouha', 'club_enppi', 'club_ismaily', 'club_ceramica', 'club_ittihad']
      .filter((id) => id !== career.currentClubId);
    targetClubId = mediumCandidates[Math.floor(Math.random() * mediumCandidates.length)] || 'club_smouha';
    nextTier = 'pyramids';
    dailySalary = 250;
  } else if (currentTier === 'pyramids') {
    if (career.currentClubId === 'club_pyramids') {
      targetClubId = Math.random() > 0.5 ? 'club_ahly' : 'club_zamalek';
      nextTier = 'giants';
      dailySalary = 1000;
    } else {
      targetClubId = 'club_pyramids';
      nextTier = 'giants';
      dailySalary = 500;
    }
  } else {
    // Giants: Al Ahly or Zamalek
    targetClubId = career.currentClubId === 'club_ahly' ? 'club_zamalek' : 'club_ahly';
    nextTier = 'giants';
    dailySalary = 1000;
  }

  const club = career.clubs.find((c) => c.id === targetClubId);
  if (!club) return null;

  const rank = sorted.findIndex((c) => c.id === club.id) + 1;
  const playsInAfrica = rank <= 2;
  const rankDescriptionAr = playsInAfrica
    ? `المركز ${rank} - نادي قوي جداً، مؤهل لدوري أبطال أفريقيا`
    : rank <= 10
    ? `المركز ${rank} - نادي متقدم في جدول الدوري`
    : `المركز ${rank} - يحتاج نجم حقيقي لقيادته نحو القمة`;

  return {
    id: `club_offer_${Date.now()}`,
    clubId: club.id,
    clubNameAr: club.nameAr,
    clubNameEn: club.nameEn,
    shortAr: club.shortAr,
    ovr: club.ovr,
    rank,
    stadiumNameAr: club.stadiumAr,
    kit: club.kit,
    dailySalary,
    monthlySalary: dailySalary * 30,
    playsInAfrica,
    rankDescriptionAr,
    orderTier: currentTier,
  };
}

export function acceptClubOffer(prev: CareerState, offer: ActiveClubOffer): CareerState {
  const newClub = prev.clubs.find((c) => c.id === offer.clubId);
  const nextTier: 'medium' | 'pyramids' | 'giants' =
    offer.orderTier === 'medium' ? 'pyramids' : 'giants';

  const welcomeMessage: CoachMessage = {
    id: `msg_transfer_${Date.now()}`,
    dateLabel: `الجولة ${prev.currentRound}`,
    senderAr: offer.clubNameAr,
    titleAr: `أهلاً بك في صفوف ${offer.clubNameAr}!`,
    bodyAr: `تم توقيع العقد بنجاح براتب يومي ${offer.dailySalary} كوين (${offer.monthlySalary} شهرياً). ننتظر تألقك في المباراة القادمة!`,
    read: false,
  };

  const nextSquad = newClub
    ? prev.squad.map((m) => (m.isUser ? m : { ...m, clubTag: newClub.shortAr }))
    : prev.squad;

  const next: CareerState = {
    ...prev,
    currentClubId: offer.clubId,
    pendingClubOffer: null,
    matchesSinceLastOffer: 0,
    clubOfferOrderTier: nextTier,
    coachMessages: [welcomeMessage, ...prev.coachMessages],
    squad: nextSquad,
  };

  saveCareerState(next);
  return next;
}

export function rejectClubOffer(prev: CareerState): CareerState {
  const nextTier: 'medium' | 'pyramids' | 'giants' =
    prev.clubOfferOrderTier === 'medium' ? 'pyramids' : 'giants';

  const next: CareerState = {
    ...prev,
    pendingClubOffer: null,
    matchesSinceLastOffer: 0,
    clubOfferOrderTier: nextTier,
  };

  saveCareerState(next);
  return next;
}

export function generateTransferOffersForWindow(career: CareerState): TransferOffer[] {
  const ovr = getUserOvr(career);
  const win = getTransferWindowStatus(career.currentRound);
  if (!win.isOpen || ovr < 70) return [];

  const desiredCount = win.windowType === 'july' && ovr >= 75 ? 2 : 1;
  const candidates = career.clubs
    .filter((c) => c.id !== career.currentClubId && Math.abs(c.ovr - ovr) <= 14)
    .sort((a, b) => b.ovr - a.ovr);

  return candidates.slice(0, desiredCount).map((c, idx) => ({
    id: `tr_${career.season}_${career.currentRound}_${c.id}_${idx}`,
    clubId: c.id,
    clubNameAr: c.nameAr,
    clubNameEn: c.nameEn,
    kit: c.kit,
    ovr: c.ovr,
    salaryCoins: 350 + (c.ovr - 65) * 45,
    roleLabelAr: ovr >= c.ovr ? 'نجم' : ovr >= c.ovr - 4 ? 'أساسي' : 'احتياط',
    roleLabelEn: ovr >= c.ovr ? 'Star' : ovr >= c.ovr - 4 ? 'Starter' : 'Bench',
    transferFeeCoins: 250000 + (ovr - 65) * 140000,
    negotiatedBoostApplied: false,
    windowLabel: win.windowType === 'january' ? 'يناير' : 'يوليو',
  }));
}

export function applyTrainingDrillReward(
  prev: CareerState,
  drill: 'speed' | 'shot' | 'dribble',
  success: boolean,
  goalsScored = 0
): CareerState {
  const goldenBonus = prev.storeBuffs.goldenBallActive ? goalsScored * 50 : 0;
  if (!success) {
    const next: CareerState = {
      ...prev,
      coins: prev.coins + goldenBonus,
      lastTrainedRound: prev.currentRound,
    };
    saveCareerState(next);
    return next;
  }

  const doubled = prev.storeBuffs.trainingBootDoubleLeft > 0;
  const gain = doubled ? 4 : 2;
  const nextTraining = {
    ...prev.trainingStats,
    [drill]: Math.min(24, (prev.trainingStats[drill] ?? 0) + gain),
  };
  const nextBuffs: StoreTrainingBuffs = {
    ...prev.storeBuffs,
    trainingBootDoubleLeft: Math.max(0, prev.storeBuffs.trainingBootDoubleLeft - (doubled ? 1 : 0)),
  };

  const next = syncSquadUserStats({
    ...prev,
    coins: prev.coins + goldenBonus,
    storeBuffs: nextBuffs,
    lastTrainedRound: prev.currentRound,
    trainingStats: nextTraining,
    coachTrust: Math.min(100, prev.coachTrust + 4),
  });
  saveCareerState(next);
  return next;
}

export function restOneMatchRecovery(prev: CareerState): CareerState {
  const nextInjured = prev.injuredMatchesLeft > 0 ? prev.injuredMatchesLeft - 1 : 0;
  const next: CareerState = {
    ...prev,
    consecutiveMatchesPlayed: 0,
    isTired: false,
    injuredMatchesLeft: nextInjured,
    coachMessages: [
      {
        id: `msg_rest_${Date.now()}`,
        dateLabel: `جولة ${prev.currentRound}`,
        senderAr: 'الجهاز الطبي',
        titleAr: nextInjured === 0 ? 'تعافٍ كامل ١٠٠٪' : `تقدم العلاج (${nextInjured} متبقي)`,
        bodyAr: nextInjured === 0 ? 'استعد اللاعب كامل لياقته وجاهز للمشاركة في المباراة القادمة.' : 'يواصل اللاعب التأهيل البدني في العيادة.',
        read: false,
      },
      ...prev.coachMessages.slice(0, 7),
    ],
  };
  saveCareerState(next);
  return next;
}

export function advanceCupRound(cup: EgyptCupState, userClubId: string, userWon: boolean, redScore: number, blueScore: number, clubs: LeagueClub[]): EgyptCupState {
  const roundOrder: Array<Exclude<CupRound, 'WON' | 'ELIMINATED'>> = ['R32', 'R16', 'QF', 'SF', 'FINAL'];
  const currentIdx = roundOrder.indexOf(cup.round as Exclude<CupRound, 'WON' | 'ELIMINATED'>);
  if (currentIdx === -1) return cup;

  const ovrLookup = new Map<string, number>();
  for (const c of clubs) ovrLookup.set(c.id, c.ovr);
  for (const d2 of SECOND_DIV_CLUBS_SEED) ovrLookup.set(d2.id, d2.ovr);

  const winners: Array<{ id: string; nameAr: string }> = [];
  const updatedMatches = cup.matches.map((m) => {
    if (m.round !== cup.round || m.played) return m;
    const isUserMatch = m.homeClubId === userClubId || m.awayClubId === userClubId;
    if (isUserMatch) {
      const winnerId = userWon ? userClubId : (m.homeClubId === userClubId ? m.awayClubId : m.homeClubId);
      const winnerName = winnerId === m.homeClubId ? m.homeNameAr : m.awayNameAr;
      winners.push({ id: winnerId, nameAr: winnerName });
      return {
        ...m,
        homeScore: m.homeClubId === userClubId ? redScore : blueScore,
        awayScore: m.homeClubId === userClubId ? blueScore : redScore,
        played: true,
        winnerClubId: winnerId,
      };
    }
    const ho = ovrLookup.get(m.homeClubId) ?? 70;
    const ao = ovrLookup.get(m.awayClubId) ?? 70;
    const hg = Math.max(0, Math.round(1.2 + (ho - ao) * 0.06 + (Math.random() - 0.35)));
    let ag = Math.max(0, Math.round(1.1 - (ho - ao) * 0.06 + (Math.random() - 0.35)));
    if (hg === ag) ag += ho >= ao ? 0 : 1;
    const wId = hg >= ag ? m.homeClubId : m.awayClubId;
    const wName = wId === m.homeClubId ? m.homeNameAr : m.awayNameAr;
    winners.push({ id: wId, nameAr: wName });
    return { ...m, homeScore: hg, awayScore: ag, played: true, winnerClubId: wId };
  });

  if (!userWon) {
    return { ...cup, round: 'ELIMINATED', matches: updatedMatches, nextOpponentId: null, nextOpponentNameAr: null };
  }
  if (cup.round === 'FINAL') {
    return { ...cup, round: 'WON', matches: updatedMatches, nextOpponentId: null, nextOpponentNameAr: null };
  }

  const nextRound = roundOrder[currentIdx + 1];
  const userObj = winners.find((w) => w.id === userClubId) ?? winners[0];
  const otherWinners = winners.filter((w) => w.id !== userObj.id);
  const nextOpp = otherWinners[0];
  const rest = otherWinners.slice(1);

  const nextRoundMatches: CupMatchNode[] = [];
  if (nextOpp) {
    nextRoundMatches.push({
      id: `cup_s${cup.season}_${nextRound}_0`,
      round: nextRound,
      homeClubId: userObj.id,
      awayClubId: nextOpp.id,
      homeNameAr: userObj.nameAr,
      awayNameAr: nextOpp.nameAr,
      played: false,
    });
  }
  for (let i = 0; i < rest.length - 1; i += 2) {
    nextRoundMatches.push({
      id: `cup_s${cup.season}_${nextRound}_${nextRoundMatches.length}`,
      round: nextRound,
      homeClubId: rest[i].id,
      awayClubId: rest[i + 1].id,
      homeNameAr: rest[i].nameAr,
      awayNameAr: rest[i + 1].nameAr,
      played: false,
    });
  }

  return {
    ...cup,
    round: nextRound,
    matches: [...updatedMatches, ...nextRoundMatches],
    nextOpponentId: nextOpp?.id ?? null,
    nextOpponentNameAr: nextOpp?.nameAr ?? null,
  };
}

// =====================================================================
// CAF CHAMPIONS LEAGUE PROGRESSION
// =====================================================================
function advanceCafTournament(
  caf: CafChampionsState,
  redScore: number,
  blueScore: number
): {
  nextCaf: CafChampionsState;
  extraCoins: number;
  extraOvr: number;
  goldMedal: boolean;
  silverMedal: boolean;
  newTrophy: TrophyItem | null;
  unlockCwc: boolean;
} {
  let extraCoins = 0;
  let extraOvr = 0;
  let goldMedal = false;
  let silverMedal = false;
  let newTrophy: TrophyItem | null = null;
  let unlockCwc = false;

  const won = redScore > blueScore;
  const draw = redScore === blueScore;

  if (caf.phase === 'group') {
    const teams = caf.groupTeams.map((t) => ({ ...t }));
    const userTeam = teams[0];
    const oppIdx = 1 + (caf.groupMatchIndex % 3);
    const oppTeam = teams[oppIdx];

    userTeam.played += 1;
    userTeam.gf += redScore;
    userTeam.ga += blueScore;
    oppTeam.played += 1;
    oppTeam.gf += blueScore;
    oppTeam.ga += redScore;
    if (won) {
      userTeam.won += 1;
      userTeam.pts += 3;
      oppTeam.lost += 1;
    } else if (draw) {
      userTeam.drawn += 1;
      userTeam.pts += 1;
      oppTeam.drawn += 1;
      oppTeam.pts += 1;
    } else {
      userTeam.lost += 1;
      oppTeam.won += 1;
      oppTeam.pts += 3;
    }

    // Simulate the other 2 group teams' match
    const othersIdx = [1, 2, 3].filter((idx) => idx !== oppIdx);
    if (othersIdx.length === 2) {
      const a = teams[othersIdx[0]];
      const b = teams[othersIdx[1]];
      const ag = 1 + Math.floor(Math.random() * 2);
      const bg = 1 + Math.floor(Math.random() * 2);
      a.played += 1;
      b.played += 1;
      a.gf += ag;
      a.ga += bg;
      b.gf += bg;
      b.ga += ag;
      if (ag > bg) {
        a.won += 1;
        a.pts += 3;
        b.lost += 1;
      } else if (bg > ag) {
        b.won += 1;
        b.pts += 3;
        a.lost += 1;
      } else {
        a.drawn += 1;
        b.drawn += 1;
        a.pts += 1;
        b.pts += 1;
      }
    }

    const nextIdx = caf.groupMatchIndex + 1;
    if (nextIdx < 6) {
      const nextOpp = teams[1 + (nextIdx % 3)];
      return {
        nextCaf: {
          ...caf,
          groupTeams: teams,
          groupMatchIndex: nextIdx,
          knockoutOpponentId: nextOpp.id,
          knockoutOpponentNameAr: nextOpp.nameAr,
          knockoutOpponentOvr: nextOpp.ovr,
        },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        unlockCwc,
      };
    }

    const sorted = [...teams].sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga));
    const rank = sorted.findIndex((t) => t.id === userTeam.id) + 1;
    if (rank <= 2) {
      return {
        nextCaf: {
          ...caf,
          groupTeams: teams,
          groupMatchIndex: 6,
          phase: 'qf',
          knockoutLeg: 1,
          leg1UserGoals: 0,
          leg1OppGoals: 0,
          knockoutOpponentId: 'caf_raja',
          knockoutOpponentNameAr: 'الرجاء البيضاوي',
          knockoutOpponentOvr: 86,
        },
        extraCoins: 2500,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        unlockCwc,
      };
    }
    return {
      nextCaf: { ...caf, groupTeams: teams, groupMatchIndex: 6, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
      extraCoins,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      unlockCwc,
    };
  }

  if (caf.phase === 'qf' || caf.phase === 'sf') {
    if (caf.knockoutLeg === 1) {
      return {
        nextCaf: {
          ...caf,
          knockoutLeg: 2,
          leg1UserGoals: redScore,
          leg1OppGoals: blueScore,
        },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        unlockCwc,
      };
    }
    const aggUser = caf.leg1UserGoals + redScore;
    const aggOpp = caf.leg1OppGoals + blueScore;
    const qualified = aggUser > aggOpp || (aggUser === aggOpp && redScore >= caf.leg1OppGoals && won);
    if (!qualified) {
      return {
        nextCaf: { ...caf, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        unlockCwc,
      };
    }
    if (caf.phase === 'qf') {
      return {
        nextCaf: {
          ...caf,
          phase: 'sf',
          knockoutLeg: 1,
          leg1UserGoals: 0,
          leg1OppGoals: 0,
          knockoutOpponentId: 'caf_wydad_sf',
          knockoutOpponentNameAr: 'الوداد المغربي',
          knockoutOpponentOvr: 88,
        },
        extraCoins: 4000,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        unlockCwc,
      };
    }
    return {
      nextCaf: {
        ...caf,
        phase: 'final',
        knockoutLeg: 1,
        leg1UserGoals: 0,
        leg1OppGoals: 0,
        knockoutOpponentId: 'caf_final_ahly',
        knockoutOpponentNameAr: 'النادي الأهلي (نهائي أفريقيا)',
        knockoutOpponentOvr: 90,
      },
      extraCoins: 6000,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      unlockCwc,
    };
  }

  if (caf.phase === 'final') {
    if (won) {
      extraCoins = 30000;
      extraOvr = 3;
      goldMedal = true;
      unlockCwc = true;
      newTrophy = {
        id: `tr_caf_cl_s${caf.season}_${Date.now()}`,
        shelf: 'africa',
        titleAr: `دوري أبطال أفريقيا (موسم ${caf.season})`,
        titleEn: `CAF Champions League (Season ${caf.season})`,
        wonDate: `موسم ${caf.season}`,
        opponentAr: caf.knockoutOpponentNameAr ?? 'النادي الأهلي',
        scoreLine: `${redScore} - ${blueScore}`,
      };
      return {
        nextCaf: {
          ...caf,
          phase: 'won',
          titlesWon: caf.titlesWon + 1,
          knockoutOpponentId: null,
          knockoutOpponentNameAr: null,
        },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        unlockCwc,
      };
    }
    silverMedal = true;
    extraCoins = 10000;
    return {
      nextCaf: { ...caf, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
      extraCoins,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      unlockCwc,
    };
  }

  return { nextCaf: caf, extraCoins, extraOvr, goldMedal, silverMedal, newTrophy, unlockCwc };
}

// =====================================================================
// CLUB WORLD CUP PROGRESSION
// =====================================================================
function advanceCwcTournament(
  cwc: ClubWorldCupState,
  redScore: number,
  blueScore: number
): {
  nextCwc: ClubWorldCupState;
  extraCoins: number;
  extraOvr: number;
  goldMedal: boolean;
  silverMedal: boolean;
  newTrophy: TrophyItem | null;
  legendUnlocked: boolean;
} {
  let extraCoins = 0;
  let extraOvr = 0;
  let goldMedal = false;
  let silverMedal = false;
  let newTrophy: TrophyItem | null = null;
  let legendUnlocked = false;

  const won = redScore > blueScore;
  const draw = redScore === blueScore;

  if (cwc.phase === 'group') {
    const teams = cwc.groupTeams.map((t) => ({ ...t }));
    const userTeam = teams[0];
    const oppIdx = 1 + (cwc.groupMatchIndex % 3);
    const oppTeam = teams[oppIdx];

    userTeam.played += 1;
    userTeam.gf += redScore;
    userTeam.ga += blueScore;
    oppTeam.played += 1;
    oppTeam.gf += blueScore;
    oppTeam.ga += redScore;
    if (won) {
      userTeam.won += 1;
      userTeam.pts += 3;
      oppTeam.lost += 1;
    } else if (draw) {
      userTeam.drawn += 1;
      userTeam.pts += 1;
      oppTeam.drawn += 1;
      oppTeam.pts += 1;
    } else {
      userTeam.lost += 1;
      oppTeam.won += 1;
      oppTeam.pts += 3;
    }

    const othersIdx = [1, 2, 3].filter((idx) => idx !== oppIdx);
    if (othersIdx.length === 2) {
      const a = teams[othersIdx[0]];
      const b = teams[othersIdx[1]];
      const ag = 2;
      const bg = 1;
      a.played += 1;
      b.played += 1;
      a.gf += ag;
      a.ga += bg;
      b.gf += bg;
      b.ga += ag;
      a.won += 1;
      a.pts += 3;
      b.lost += 1;
    }

    const nextIdx = cwc.groupMatchIndex + 1;
    if (nextIdx < 3) {
      const nextOpp = teams[1 + nextIdx];
      return {
        nextCwc: {
          ...cwc,
          groupTeams: teams,
          groupMatchIndex: nextIdx,
          knockoutOpponentId: nextOpp.id,
          knockoutOpponentNameAr: nextOpp.nameAr,
          knockoutOpponentOvr: nextOpp.ovr,
        },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        legendUnlocked,
      };
    }

    const sorted = [...teams].sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga));
    const rank = sorted.findIndex((t) => t.id === userTeam.id) + 1;
    if (rank <= 2) {
      return {
        nextCwc: {
          ...cwc,
          groupTeams: teams,
          groupMatchIndex: 3,
          phase: 'qf',
          knockoutOpponentId: 'cwc_real',
          knockoutOpponentNameAr: 'بايرن ميونخ',
          knockoutOpponentOvr: 92,
        },
        extraCoins: 8000,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        legendUnlocked,
      };
    }
    return {
      nextCwc: { ...cwc, groupTeams: teams, groupMatchIndex: 3, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
      extraCoins,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      legendUnlocked,
    };
  }

  if (cwc.phase === 'qf') {
    if (!won) {
      return {
        nextCwc: { ...cwc, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        legendUnlocked,
      };
    }
    return {
      nextCwc: {
        ...cwc,
        phase: 'sf',
        knockoutOpponentId: 'cwc_flamengo',
        knockoutOpponentNameAr: 'إنتر ميلان',
        knockoutOpponentOvr: 93,
      },
      extraCoins: 10000,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      legendUnlocked,
    };
  }

  if (cwc.phase === 'sf') {
    if (!won) {
      return {
        nextCwc: { ...cwc, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        legendUnlocked,
      };
    }
    return {
      nextCwc: {
        ...cwc,
        phase: 'final',
        knockoutOpponentId: 'cwc_city',
        knockoutOpponentNameAr: 'مانشستر سيتي (نهائي العالم)',
        knockoutOpponentOvr: 95,
      },
      extraCoins: 15000,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      legendUnlocked,
    };
  }

  if (cwc.phase === 'final') {
    if (won) {
      extraCoins = 100000;
      extraOvr = 5;
      goldMedal = true;
      legendUnlocked = true;
      newTrophy = {
        id: `tr_cwc_s${cwc.season}_${Date.now()}`,
        shelf: 'africa',
        titleAr: `كأس العالم للأندية (موسم ${cwc.season})`,
        titleEn: `Club World Cup (Season ${cwc.season})`,
        wonDate: `موسم ${cwc.season}`,
        opponentAr: cwc.knockoutOpponentNameAr ?? 'مانشستر سيتي',
        scoreLine: `${redScore} - ${blueScore}`,
      };
      return {
        nextCwc: {
          ...cwc,
          phase: 'won',
          titlesWon: cwc.titlesWon + 1,
          knockoutOpponentId: null,
          knockoutOpponentNameAr: null,
        },
        extraCoins,
        extraOvr,
        goldMedal,
        silverMedal,
        newTrophy,
        legendUnlocked,
      };
    }
    silverMedal = true;
    extraCoins = 20000;
    return {
      nextCwc: { ...cwc, phase: 'eliminated', knockoutOpponentId: null, knockoutOpponentNameAr: null },
      extraCoins,
      extraOvr,
      goldMedal,
      silverMedal,
      newTrophy,
      legendUnlocked,
    };
  }

  return { nextCwc: cwc, extraCoins, extraOvr, goldMedal, silverMedal, newTrophy, legendUnlocked };
}

export function startNewSeason(prev: CareerState): CareerState {
  const nextSeason = prev.season + 1;
  const resetClubs = prev.clubs.map((c) => ({
    ...c,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    pts: 0,
  }));
  const myClub = resetClubs.find((c) => c.id === prev.currentClubId) ?? resetClubs[0];
  let nextCup = buildEgyptCupBracket(nextSeason, prev.currentClubId, resetClubs);
  if (prev.pendingSeasonEnd?.qualifiedEgyptCupFinal) {
    nextCup = {
      ...nextCup,
      round: 'FINAL',
      nextOpponentId: 'club_ahly',
      nextOpponentNameAr: prev.currentClubId === 'club_ahly' ? 'نادي الزمالك' : 'النادي الأهلي',
    };
  }

  let nextCaf = prev.cafChampions;
  if (prev.pendingSeasonEnd?.qualifiedCafCl) {
    nextCaf = buildInitialCafState(nextSeason, true, myClub);
    nextCaf.titlesWon = prev.cafChampions.titlesWon;
  }

  const next: CareerState = {
    ...prev,
    season: nextSeason,
    leagueMatchesInSeason: 0,
    currentRound: 1,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonRatingSum: 0,
    seasonMatchesCount: 0,
    pendingSeasonEnd: null,
    clubs: resetClubs,
    fixtures: generateFixtures(resetClubs),
    egyptCup: nextCup,
    cafChampions: nextCaf,
  };
  saveCareerState(next);
  return next;
}

export function generateMorningNewsArticle(
  career: CareerState,
  oppNameAr: string,
  summary: MatchFinishSummary,
  mode: PostMatchMode
): NewsArticle {
  const won = summary.redScore > summary.blueScore;
  const dateLabel = `موسم ${career.season} · جولة ${career.currentRound}`;
  const playerName = career.player.name || 'نجم مصر';

  if (mode === 'cwc' && won) {
    return {
      id: `news_${Date.now()}`,
      dateLabel,
      headlineAr: `خبر عاجل عالمي! ${playerName} يزلزل كأس العالم للأندية أمام ${oppNameAr}!`,
      headlineEn: `World Breaking News! ${playerName} Shines vs ${oppNameAr}`,
      bodyAr: `صحف العالم تتغنى بأداء ${playerName} بعد الفوز التاريخي بنتيجة ${summary.redScore}-${summary.blueScore}.`,
      bodyEn: `World press celebrates ${playerName}'s historic display.`,
      tag: 'hattrick',
    };
  }
  if (mode === 'caf' && won) {
    return {
      id: `news_${Date.now()}`,
      dateLabel,
      headlineAr: `ملحمة أفريقية! ${playerName} يقود فريقه للتفوق على ${oppNameAr}`,
      headlineEn: `CAF Glory! ${playerName} Defeats ${oppNameAr}`,
      bodyAr: `تألق قاري مبهر في دوري أبطال أفريقيا بتقييم ${summary.userRating.toFixed(1)} ومستوى يليق بالأبطال.`,
      bodyEn: `Continental brilliance in CAF Champions League.`,
      tag: 'cup',
    };
  }
  if (summary.userGoals >= 3) {
    return {
      id: `news_${Date.now()}`,
      dateLabel,
      headlineAr: `هاتريك تاريخي! ${playerName} يكتسح ${oppNameAr}!`,
      headlineEn: `Historic Hat-Trick! ${playerName} Sinks ${oppNameAr}!`,
      bodyAr: `قاد ${playerName} فريقه للفوز (${summary.redScore}-${summary.blueScore}) بتسجيله ${summary.userGoals} أهداف في ليلة استثنائية أمام ${oppNameAr}.`,
      bodyEn: `${playerName} scored ${summary.userGoals} goals in a commanding win over ${oppNameAr}.`,
      tag: 'hattrick',
    };
  }
  if ((oppNameAr.includes('الأهلي') || oppNameAr.includes('الزمالك')) && won) {
    return {
      id: `news_${Date.now()}`,
      dateLabel,
      headlineAr: `ليلة الديربي! ${playerName} يحسم القمة أمام ${oppNameAr}`,
      headlineEn: `Derby Night! ${playerName} Decides Big Clash`,
      bodyAr: `تألّق ${playerName} في قمة جماهيرية كبرى وساهم في الفوز بنتيجة ${summary.redScore}-${summary.blueScore}.`,
      bodyEn: `${playerName} shone in the biggest derby of the round.`,
      tag: 'derby',
    };
  }
  if (summary.userRating < 6.0) {
    return {
      id: `news_${Date.now()}`,
      dateLabel,
      headlineAr: `مستوى باهت لـ ${playerName} أمام ${oppNameAr}`,
      headlineEn: `Quiet Night for ${playerName} vs ${oppNameAr}`,
      bodyAr: `حصل ${playerName} على تقييم ${summary.userRating.toFixed(1)} بعد مواجهة صعبة أمام ${oppNameAr}.`,
      bodyEn: `Critics urge ${playerName} to step up training.`,
      tag: 'low',
    };
  }
  return {
    id: `news_${Date.now()}`,
    dateLabel,
    headlineAr: won ? `${playerName} يتألق في فوز مهم على ${oppNameAr}` : `تعثر أمام ${oppNameAr} بنتيجة ${summary.redScore}-${summary.blueScore}`,
    headlineEn: won ? `${playerName} Shines Over ${oppNameAr}` : `Tough Match vs ${oppNameAr}`,
    bodyAr: `قدّم ${playerName} أداءً متوازناً بتقييم ${summary.userRating.toFixed(1)} وسجل ${summary.userGoals} هدفاً في اللقاء.`,
    bodyEn: `${playerName} posted a ${summary.userRating.toFixed(1)} rating with ${summary.userGoals} goal(s).`,
    tag: mode === 'national' ? 'national' : 'normal',
  };
}

export function recordCareerMatchResult(
  prev: CareerState,
  opponentClubId: string,
  redScore: number,
  blueScore: number,
  userGoals: number,
  extraSummary?: Partial<MatchFinishSummary> & { matchMode?: PostMatchMode; opponentNameOverride?: string }
): CareerState {
  const mode: PostMatchMode = extraSummary?.matchMode ?? 'league';
  const won = redScore > blueScore;
  const draw = redScore === blueScore;
  const lost = redScore < blueScore;

  if (mode === 'online') {
    const onlineCoins = won ? 250 : draw ? 100 : 50;
    const prevOnlinePts = prev.onlinePoints ?? 0;
    const nextOnlinePts = Math.max(0, prevOnlinePts + (won ? 30 : lost ? -20 : 5));
    const nextOnlineRank = getOnlineRankInfo(nextOnlinePts).tier;
    const next: CareerState = {
      ...prev,
      coins: prev.coins + onlineCoins,
      onlinePoints: nextOnlinePts,
      onlineRankTier: nextOnlineRank,
      onlineRecord: {
        played: prev.onlineRecord.played + 1,
        won: prev.onlineRecord.won + (won ? 1 : 0),
        goals: prev.onlineRecord.goals + userGoals,
      },
    };
    saveCareerState(next);
    return next;
  }

  const userAssists = extraSummary?.userAssists ?? Math.max(0, redScore - userGoals);
  const userRating = extraSummary?.userRating ?? (won ? 7.6 : draw ? 6.8 : 6.1) + userGoals * 0.5;
  const askedSub = extraSummary?.askedSub ?? false;
  const coachSubbedUser = extraSummary?.coachSubbedUser ?? false;

  // Store Sponsor Contract payment & countdown
  let nextSponsor = prev.activeSponsor ? { ...prev.activeSponsor } : null;
  let sponsorCoinsEarned = 0;
  if (nextSponsor && nextSponsor.matchesRemaining > 0) {
    sponsorCoinsEarned = nextSponsor.coinsPerMatch;
    nextSponsor.matchesRemaining -= 1;
    if (nextSponsor.matchesRemaining <= 0) {
      nextSponsor = null;
    }
  } else if (prev.sponsorTier !== 'none') {
    sponsorCoinsEarned = SPONSOR_CATALOG[prev.sponsorTier].perMatchCoins;
  }

  // Stadium Home Win Bonus
  let stadiumWinBonus = 0;
  if (won) {
    if (prev.clubInfra.stadiumLevel === '75k') stadiumWinBonus = 500;
    else if (prev.clubInfra.stadiumLevel === '30k') stadiumWinBonus = 350;
    else if (prev.clubInfra.stadiumLevel === '10k') stadiumWinBonus = 200;
  }

  // Progression Level Rewards + 3-Win Streak Level Up!
  const currentTierSpec = PROGRESSION_TIERS[prev.progressionLevel ?? 1];
  const tierWinReward = won ? currentTierSpec.winCoins : draw ? Math.round(currentTierSpec.winCoins * 0.35) : 40;
  const earnedCoins = tierWinReward + redScore * 25 + userGoals * 30 + sponsorCoinsEarned + stadiumWinBonus;

  const ntBonusMultiplier = mode === 'national' ? 1.5 : 1.0;
  const earnedXp = Math.round(((won ? 120 : draw ? 65 : 35) + userGoals * 30) * ntBonusMultiplier);
  const totalXp = prev.xp + earnedXp;
  const nextLevel = 1 + Math.floor(totalXp / 200);

  let nextProgLevel: ProgressionLevel = prev.progressionLevel ?? 1;
  let nextStreak = prev.consecutiveLevelWins ?? 0;
  let nextPendingLevelUp: PendingLevelUpNotice | null = prev.pendingLevelUp;
  let nextBonusOvr = prev.bonusOvrPoints ?? 0;
  const newTrophies: TrophyItem[] = [...prev.trophies];
  const nextMedals = { ...(prev.medals ?? { gold: 0, silver: 0, bronze: 0 }) };

  if (won) {
    if (nextProgLevel < 5) {
      nextStreak += 1;
      if (nextStreak >= 3) {
        nextProgLevel = (nextProgLevel + 1) as ProgressionLevel;
        nextStreak = 0;
        const newSpec = PROGRESSION_TIERS[nextProgLevel];
        nextBonusOvr += newSpec.levelUpOvr;
        nextPendingLevelUp = {
          newLevel: nextProgLevel,
          titleAr: `صعدت إلى ${newSpec.nameAr}!`,
          rewardDescAr: `+${newSpec.levelUpOvr} OVR مكافأة الصعود · تحديات أقوى وجوائز أكبر!`,
        };
      }
    } else {
      // Level 5 Champion win streak
      nextStreak += 1;
      if (nextStreak >= 3) {
        nextStreak = 0;
        nextBonusOvr += 2;
        newTrophies.push({
          id: `tr_lv5_${Date.now()}`,
          shelf: 'league',
          titleAr: 'كأس القمة — قاهر الكبار',
          titleEn: 'Giants Conqueror Trophy',
          wonDate: `موسم ${prev.season}`,
          opponentAr: 'عمالقة الدوري',
          scoreLine: `${redScore} - ${blueScore}`,
        });
        nextPendingLevelUp = {
          newLevel: 5,
          titleAr: 'أنهيت المستوى ٥ الأسطوري!',
          rewardDescAr: '+2 OVR + كأس قاهر الكبار + خبر عاجل عالمي!',
        };
      }
    }
  } else if (lost) {
    // Losing resets streak to 0/3 but NEVER demotes level!
    nextStreak = 0;
  }

  // Consume store match buffs (Energy drink / 3-Day Camp / Vitamin)
  const nextStoreBuffs: StoreTrainingBuffs = {
    ...prev.storeBuffs,
    energyDrinkActive: false,
    camp3dMatchesLeft: Math.max(0, prev.storeBuffs.camp3dMatchesLeft - 1),
    vitaminMatchesLeft: Math.max(0, prev.storeBuffs.vitaminMatchesLeft - 1),
  };

  // Fatigue, Natural Fitness (+1 per match played) & Real 5% Injury Chance (1-10 matches!)
  let nextConsecutive = prev.consecutiveMatchesPlayed + 1;
  let nextTired = prev.isTired;
  let nextInjuredLeft = Math.max(0, prev.injuredMatchesLeft - 1);
  let nextInjuryNameAr: string | null = nextInjuredLeft > 0 ? (prev.injuryNameAr ?? 'شد عضلي') : null;
  let nextInjurySeverity: 'none' | 'light' | 'medium' | 'severe' = nextInjuredLeft > 0 ? (prev.injurySeverity ?? 'light') : 'none';
  let nextFitnessPct = Math.min(100, Math.max(30, (prev.fitnessPct ?? 85) + 1));
  const vitaminProtects = prev.storeBuffs.vitaminMatchesLeft > 0;
  const playedAsInjuredBench = prev.injuredMatchesLeft > 0;

  if (!playedAsInjuredBench && !vitaminProtects && Math.random() < 0.05) {
    const roll = Math.random();
    if (roll < 0.6) {
      nextInjuredLeft = 1;
      nextInjuryNameAr = 'شد عضلي';
      nextInjurySeverity = 'light';
    } else if (roll < 0.9) {
      nextInjuredLeft = 3;
      nextInjuryNameAr = 'التواء كاحل';
      nextInjurySeverity = 'medium';
    } else {
      nextInjuredLeft = 10;
      nextInjuryNameAr = 'قطع في الأربطة';
      nextInjurySeverity = 'severe';
    }
    nextTired = false;
    nextConsecutive = 0;
  } else if (nextConsecutive >= 5 && !vitaminProtects) {
    nextTired = true;
    nextFitnessPct = Math.max(45, nextFitnessPct - 6);
  }
  const nextConsecutiveBench = playedAsInjuredBench ? (prev.consecutiveBenchMatches ?? 0) + 1 : 0;
  if (nextConsecutiveBench >= 3) {
    nextFitnessPct = Math.max(35, nextFitnessPct - 5);
  }
  const nextOnlinePts = prev.onlinePoints ?? 0;
  const nextOnlineRank = getOnlineRankInfo(nextOnlinePts).tier;

  // Youth Academy weekly generation (every 3 matches)
  const nextInfra = { ...prev.clubInfra };
  if (nextInfra.youthAcademyOwned) {
    nextInfra.youthAcademyCounter += 1;
    if (nextInfra.youthAcademyCounter >= 3 && !nextInfra.pendingYouthOffer) {
      nextInfra.youthAcademyCounter = 0;
      nextInfra.pendingYouthOffer = generateRandomYouthOffer();
    }
  }

  const nextBenchedLeft = Math.max(0, prev.benchedMatchesLeft - 1);
  const nextOfferSelfRem = Math.max(0, prev.offerSelfMatchesRemaining - 1);

  const clubsMap = new Map<string, LeagueClub>(prev.clubs.map((c) => [c.id, { ...c }]));
  const myClub = clubsMap.get(prev.currentClubId);
  const oppClub = clubsMap.get(opponentClubId);
  let nextFixtures = prev.fixtures;
  let nextRound = prev.currentRound;
  let nextLeagueMatches = prev.leagueMatchesInSeason ?? 0;
  let nextPendingSeasonEnd: SeasonEndSummary | null = prev.pendingSeasonEnd;
  let nextLeaguesWon = prev.leaguesWon;
  let nextCupsWon = prev.cupsWon;
  let nextAfricaWon = prev.africaCupsWon;
  let nextCupState = prev.egyptCup;
  const nextNtState = { ...prev.nationalTeam };
  let nextCafState = prev.cafChampions;
  let nextCwcState = prev.clubWorldCup;
  let extraRewardCoins = 0;

  const activeImportant = getImportantMatchStatus(prev);
  let importantMatchResult: ImportantMatchPostResult | null = null;
  if (activeImportant) {
    if (won) {
      extraRewardCoins += activeImportant.bonusCoins;
      importantMatchResult = {
        won: true,
        reason: activeImportant.reason,
        normalCoins: earnedCoins,
        bonusCoins: activeImportant.bonusCoins,
        totalCoins: earnedCoins + activeImportant.bonusCoins,
      };
    } else {
      importantMatchResult = {
        won: false,
        reason: activeImportant.reason,
        normalCoins: earnedCoins,
        bonusCoins: 0,
        totalCoins: earnedCoins,
      };
    }
  }

  let nextMatchesSinceOffer = (prev.matchesSinceLastOffer ?? 0) + 1;
  let nextClubOffer = prev.pendingClubOffer;
  let forceSuperstar = false;
  let newPendingBallonDor: BallonDorSummary | null = prev.pendingBallonDor;
  const nextSeasonGoals = prev.seasonGoals + userGoals;
  const nextSeasonAssists = prev.seasonAssists + userAssists;
  const nextSeasonRatingSum = prev.seasonRatingSum + userRating;
  const nextSeasonMatches = prev.seasonMatchesCount + 1;
  const careerStarsNow = getPlayerStars(getUserOvr(prev));

  const buildDirectClubOffer = (targetId: string, dailySalary: number, labelAr: string): ActiveClubOffer | null => {
    const club = prev.clubs.find((c) => c.id === targetId);
    if (!club) return null;
    const sorted = getSortedStandings(prev.clubs);
    const rank = sorted.findIndex((c) => c.id === club.id) + 1;
    return {
      id: `club_offer_milestone_${targetId}_${Date.now()}`,
      clubId: club.id,
      clubNameAr: club.nameAr,
      clubNameEn: club.nameEn,
      shortAr: club.shortAr,
      ovr: club.ovr,
      rank,
      stadiumNameAr: club.stadiumAr,
      kit: club.kit,
      dailySalary,
      monthlySalary: dailySalary * 30,
      playsInAfrica: rank <= 2 || targetId === 'club_ahly' || targetId === 'club_zamalek' || targetId === 'club_pyramids',
      rankDescriptionAr: labelAr,
      orderTier: targetId === 'club_ahly' ? 'giants' : 'pyramids',
    };
  };

  if (!nextClubOffer && nextSeasonGoals >= 20 && careerStarsNow >= 5 && prev.currentClubId !== 'club_ahly') {
    nextClubOffer = buildDirectClubOffer(
      'club_ahly',
      1500,
      'عرض الحلم من النادي الأهلي! وصلت إلى ٢٠ هدف و٥ نجوم!'
    );
    nextMatchesSinceOffer = 0;
  } else if (
    !nextClubOffer &&
    nextSeasonGoals >= 10 &&
    careerStarsNow >= 4 &&
    prev.currentClubId !== 'club_ahly' &&
    prev.currentClubId !== 'club_zamalek' &&
    prev.currentClubId !== 'club_pyramids'
  ) {
    const targetBig = Math.random() > 0.5 ? 'club_zamalek' : 'club_pyramids';
    nextClubOffer = buildDirectClubOffer(
      targetBig,
      850,
      `عرض انتقال كبير من ${targetBig === 'club_zamalek' ? 'الزمالك' : 'بيراميدز'} بعد تألقك (+١٠ أهداف و٤ نجوم)!`
    );
    nextMatchesSinceOffer = 0;
  } else if (nextMatchesSinceOffer >= 3 && !nextClubOffer) {
    nextClubOffer = generateClubOffer(prev);
    nextMatchesSinceOffer = 0;
  }

  const oppNameAr = extraSummary?.opponentNameOverride ?? oppClub?.nameAr ?? prev.egyptCup.nextOpponentNameAr ?? 'الخصم';

  if (mode === 'league') {
    nextLeagueMatches += 1;
    if (myClub) {
      myClub.played += 1;
      myClub.gf += redScore;
      myClub.ga += blueScore;
      if (won) {
        myClub.won += 1;
        myClub.pts += 3;
      } else if (draw) {
        myClub.drawn += 1;
        myClub.pts += 1;
      } else {
        myClub.lost += 1;
      }
    }
    if (oppClub) {
      oppClub.played += 1;
      oppClub.gf += blueScore;
      oppClub.ga += redScore;
      if (blueScore > redScore) {
        oppClub.won += 1;
        oppClub.pts += 3;
      } else if (draw) {
        oppClub.drawn += 1;
        oppClub.pts += 1;
      } else {
        oppClub.lost += 1;
      }
    }

    nextFixtures = prev.fixtures.map((f) => {
      if (f.round !== prev.currentRound || f.played) return f;
      if (
        (f.homeClubId === prev.currentClubId && f.awayClubId === opponentClubId) ||
        (f.awayClubId === prev.currentClubId && f.homeClubId === opponentClubId)
      ) {
        const hIsMe = f.homeClubId === prev.currentClubId;
        return { ...f, played: true, homeScore: hIsMe ? redScore : blueScore, awayScore: hIsMe ? blueScore : redScore };
      }
      const hc = clubsMap.get(f.homeClubId);
      const ac = clubsMap.get(f.awayClubId);
      if (!hc || !ac) return f;
      const diff = (hc.ovr - ac.ovr) * 0.05;
      const hg = Math.max(0, Math.round(1.1 + diff + (Math.random() - 0.35) * 1.6));
      const ag = Math.max(0, Math.round(1.0 - diff + (Math.random() - 0.35) * 1.6));
      hc.played += 1;
      ac.played += 1;
      hc.gf += hg;
      hc.ga += ag;
      ac.gf += ag;
      ac.ga += hg;
      if (hg > ag) {
        hc.won += 1;
        hc.pts += 3;
        ac.lost += 1;
      } else if (ag > hg) {
        ac.won += 1;
        ac.pts += 3;
        hc.lost += 1;
      } else {
        hc.drawn += 1;
        ac.drawn += 1;
        hc.pts += 1;
        ac.pts += 1;
      }
      return { ...f, played: true, homeScore: hg, awayScore: ag };
    });

    // End of 32-match season check!
    if (nextLeagueMatches >= SEASON_LEAGUE_MATCHES) {
      const sorted = getSortedStandings(Array.from(clubsMap.values()));
      const finalRank = sorted.findIndex((c) => c.id === prev.currentClubId) + 1;
      const myPts = sorted.find((c) => c.id === prev.currentClubId)?.pts ?? 0;

      let medalAwarded: SeasonEndSummary['medalAwarded'] = 'none';
      let coinsAward = 0;
      let ovrAward = 0;
      let fansAward = 0;
      let qualifiedCafCl = false;
      let qualifiedConfed = false;
      let qualifiedEgyptCupFinal = false;

      if (finalRank === 1) {
        medalAwarded = 'gold';
        nextMedals.gold += 1;
        coinsAward = 20000;
        ovrAward = 3;
        fansAward = 100;
        forceSuperstar = true;
        qualifiedCafCl = true;
        qualifiedEgyptCupFinal = true;
        nextLeaguesWon += 1;
        newTrophies.push({
          id: `tr_league_s${prev.season}`,
          shelf: 'league',
          titleAr: `درع الدوري المصري الممتاز (موسم ${prev.season})`,
          titleEn: `Egyptian Premier League (Season ${prev.season})`,
          wonDate: `موسم ${prev.season}`,
          opponentAr: sorted[1]?.nameAr ?? 'النادي الأهلي',
          scoreLine: `${myPts} نقطة`,
        });
      } else if (finalRank === 2) {
        medalAwarded = 'silver';
        nextMedals.silver += 1;
        coinsAward = 10000;
        ovrAward = 1;
        fansAward = 50;
        qualifiedCafCl = true;
      } else if (finalRank === 3) {
        medalAwarded = 'bronze';
        nextMedals.bronze += 1;
        coinsAward = 5000;
        ovrAward = 1;
        fansAward = 20;
        qualifiedConfed = true;
      }

      extraRewardCoins += coinsAward;
      nextBonusOvr += ovrAward;
      nextPendingSeasonEnd = {
        season: prev.season,
        finalRank,
        points: myPts,
        medalAwarded,
        coinsEarned: coinsAward,
        ovrBonusEarned: ovrAward,
        fansBonus: fansAward,
        qualifiedCafCl,
        qualifiedConfed,
        qualifiedEgyptCupFinal,
      };

      const avgRating = nextSeasonMatches > 0 ? nextSeasonRatingSum / nextSeasonMatches : 7.0;
      const topRank = Math.max(1, 5 - Math.floor((nextSeasonGoals + nextSeasonAssists) / 5));
      const wonBallonDor = topRank <= 3 && avgRating >= 7.5;
      if (wonBallonDor) {
        extraRewardCoins += 10000;
        newTrophies.push({
          id: `tr_ballon_s${prev.season}`,
          shelf: 'ballondor',
          titleAr: `الكورة الذهبية (موسم ${prev.season})`,
          titleEn: `Golden Ball (Season ${prev.season})`,
          wonDate: `موسم ${prev.season}`,
          opponentAr: 'أفضل لاعب في الموسم',
          scoreLine: `${nextSeasonGoals} هدف`,
        });
      }
      newPendingBallonDor = {
        season: prev.season,
        won: wonBallonDor,
        rank: topRank,
        goals: nextSeasonGoals,
        assists: nextSeasonAssists,
        avgRating,
        seen: false,
      };
    } else {
      nextRound = Math.min(34, prev.currentRound + 1);
    }
  } else if (mode === 'cup') {
    nextCupState = advanceCupRound(prev.egyptCup, prev.currentClubId, won, redScore, blueScore, Array.from(clubsMap.values()));
    if (nextCupState.round === 'WON') {
      nextCupsWon += 1;
      nextMedals.gold += 1;
      extraRewardCoins += 3000;
      newTrophies.push({
        id: `tr_cup_s${prev.season}_${Date.now()}`,
        shelf: 'cup',
        titleAr: `بطل كأس مصر (موسم ${prev.season})`,
        titleEn: `Egypt Cup Champion (Season ${prev.season})`,
        wonDate: `موسم ${prev.season}`,
        opponentAr: oppNameAr,
        scoreLine: `${redScore} - ${blueScore}`,
      });
    }
  } else if (mode === 'caf') {
    const res = advanceCafTournament(prev.cafChampions, redScore, blueScore);
    nextCafState = res.nextCaf;
    extraRewardCoins += res.extraCoins;
    nextBonusOvr += res.extraOvr;
    if (res.goldMedal) nextMedals.gold += 1;
    if (res.silverMedal) nextMedals.silver += 1;
    if (res.newTrophy) newTrophies.push(res.newTrophy);
    if (res.unlockCwc) {
      nextAfricaWon += 1;
      nextCwcState = buildInitialCwcState(prev.season, true, myClub);
      nextCwcState.titlesWon = prev.clubWorldCup.titlesWon;
    }
  } else if (mode === 'cwc') {
    const res = advanceCwcTournament(prev.clubWorldCup, redScore, blueScore);
    nextCwcState = res.nextCwc;
    extraRewardCoins += res.extraCoins;
    nextBonusOvr += res.extraOvr;
    if (res.goldMedal) nextMedals.gold += 1;
    if (res.silverMedal) nextMedals.silver += 1;
    if (res.newTrophy) newTrophies.push(res.newTrophy);
    if (res.legendUnlocked) forceSuperstar = true;
  } else if (mode === 'national') {
    nextNtState.caps += 1;
    nextNtState.goals += userGoals;
    if (won) {
      if (nextNtState.stageMatchIndex >= 2) {
        if (nextNtState.tournament === 'afcon') {
          nextAfricaWon += 1;
          nextMedals.gold += 1;
          extraRewardCoins += 4000;
          newTrophies.push({
            id: `tr_afcon_s${prev.season}_${Date.now()}`,
            shelf: 'africa',
            titleAr: `كأس أمم أفريقيا (موسم ${prev.season})`,
            titleEn: `Africa Cup of Nations`,
            wonDate: `موسم ${prev.season}`,
            opponentAr: oppNameAr,
            scoreLine: `${redScore} - ${blueScore}`,
          });
          nextNtState.tournament = 'qualifiers';
          nextNtState.stageMatchIndex = 0;
        } else if (nextNtState.tournament === 'qualifiers') {
          nextNtState.tournament = 'worldcup';
          nextNtState.stageMatchIndex = 0;
        } else if (nextNtState.tournament === 'worldcup') {
          nextMedals.gold += 1;
          extraRewardCoins += 8000;
          newTrophies.push({
            id: `tr_wc_s${prev.season}_${Date.now()}`,
            shelf: 'africa',
            titleAr: 'بطولة العالم — منتخب مصر',
            titleEn: 'World Champions — Egypt',
            wonDate: `موسم ${prev.season}`,
            opponentAr: oppNameAr,
            scoreLine: `${redScore} - ${blueScore}`,
          });
          nextNtState.tournament = 'completed';
          nextNtState.stageMatchIndex = 0;
        }
      } else {
        nextNtState.stageMatchIndex += 1;
      }
    }
    if (nextNtState.tournament !== 'none' && nextNtState.tournament !== 'completed') {
      const oppSpec = NATIONAL_TEAM_OPPONENTS[nextNtState.tournament][nextNtState.stageMatchIndex];
      nextNtState.nextOpponentNameAr = oppSpec.nameAr;
      nextNtState.nextOpponentOvr = oppSpec.ovr;
    }
  }

  // Update Top Scorers table
  const scorers = prev.scorers.map((s) => ({ ...s }));
  const userIdx = scorers.findIndex((s) => s.id === 'sc_user');
  const myClubName = myClub?.nameAr ?? 'نادي الناشئين';
  if (userIdx >= 0) {
    scorers[userIdx].goals += userGoals;
    scorers[userIdx].assists += userAssists;
    scorers[userIdx].clubId = prev.currentClubId;
    scorers[userIdx].clubNameAr = myClubName;
  } else {
    scorers.push({
      id: 'sc_user',
      nameAr: prev.player.name || 'نجم مصر',
      clubId: prev.currentClubId,
      clubNameAr: myClubName,
      goals: userGoals,
      assists: userAssists,
    });
  }

  const totalGoals = prev.userTotalGoals + userGoals;
  const computedFame = computeFameAndFollowers(totalGoals, nextLeaguesWon, nextCupsWon, nextAfricaWon);
  const fameTier: FameTier = forceSuperstar ? 'superstar' : computedFame.tier;
  const followers = forceSuperstar ? Math.max(2500000, computedFame.followers) : computedFame.followers;

  const tasks = prev.tasks.map((t) => {
    if (t.id === 'win_1' && won) return { ...t, progress: Math.min(t.target, t.progress + 1) };
    if (t.id === 'score_2') return { ...t, progress: Math.min(t.target, t.progress + redScore) };
    if (t.id === 'play_3') return { ...t, progress: Math.min(t.target, t.progress + 1) };
    return t;
  });

  const attrs = computePlayerAttributes(
    prev.player,
    prev.skillLevels,
    prev.equippedBootId,
    nextLevel,
    prev.trainingStats,
    nextStoreBuffs,
    prev.equippedKitId,
    nextBonusOvr
  );
  if (!nextNtState.invited && attrs.ovr >= 75) {
    nextNtState.invited = true;
    nextNtState.tournament = 'afcon';
    nextNtState.stageMatchIndex = 0;
    nextNtState.nextOpponentNameAr = NATIONAL_TEAM_OPPONENTS.afcon[0].nameAr;
    nextNtState.nextOpponentOvr = NATIONAL_TEAM_OPPONENTS.afcon[0].ovr;
  }

  const matchesPlayedTotal = prev.matchesPlayed + 1;
  const cupUnlockedNow = matchesPlayedTotal >= 3 && nextCupState.round !== 'ELIMINATED' && nextCupState.round !== 'WON';
  const nextIsCupWeek = mode === 'league' ? cupUnlockedNow : false;

  const scoutedNow = isImportantScoutMatch(prev, opponentClubId, mode);
  const scoutOffer =
    scoutedNow && (userRating >= 8.0 || userGoals >= 1 || userAssists >= 1)
      ? {
          coachNameAr: 'كارلو أنشيلوتي',
          clubId: 'eu_real_madrid',
          clubNameAr: 'ريال مدريد',
          feeCoins: 5000000,
        }
      : null;

  const summary: MatchFinishSummary = {
    redScore,
    blueScore,
    userGoals,
    userAssists,
    userRating,
    askedSub,
    coachSubbedUser,
    yellowCardsUser: extraSummary?.yellowCardsUser ?? 0,
    redCardsUser: extraSummary?.redCardsUser ?? 0,
    isCleanSheet: blueScore === 0,
  };
  const morningNews = generateMorningNewsArticle(prev, oppNameAr, summary, mode);

  const achievements = prev.achievements.map((a) => {
    if (a.id === 'ach_first_goal' && totalGoals >= 1) return { ...a, unlocked: true };
    if (a.id === 'ach_hattrick' && userGoals >= 3) return { ...a, unlocked: true };
    if (a.id === 'ach_top_scorer' && totalGoals >= 10) return { ...a, unlocked: true };
    if (a.id === 'ach_cup_win' && nextCupsWon >= 1) return { ...a, unlocked: true };
    if (a.id === 'ach_league_win' && nextLeaguesWon >= 1) return { ...a, unlocked: true };
    if (a.id === 'ach_lambo' && prev.ownedCarIds.includes('lamborghini')) return { ...a, unlocked: true };
    return a;
  });

  const nextDraftState = syncSquadUserStats({
    ...prev,
    coins: prev.coins + earnedCoins + extraRewardCoins,
    xp: totalXp,
    level: nextLevel,
    bonusOvrPoints: nextBonusOvr,
    progressionLevel: nextProgLevel,
    consecutiveLevelWins: nextStreak,
    pendingLevelUp: nextPendingLevelUp,
    medals: nextMedals,
    leagueMatchesInSeason: nextLeagueMatches,
    pendingSeasonEnd: nextPendingSeasonEnd,
    currentRound: nextRound,
    matchesPlayed: matchesPlayedTotal,
    matchesWon: prev.matchesWon + (won ? 1 : 0),
    userTotalGoals: totalGoals,
    userTotalAssists: prev.userTotalAssists + userAssists,
    seasonGoals: nextSeasonGoals,
    seasonAssists: nextSeasonAssists,
    seasonRatingSum: nextSeasonRatingSum,
    seasonMatchesCount: nextSeasonMatches,
    hatTricksCount: prev.hatTricksCount + (userGoals >= 3 ? 1 : 0),
    consecutiveMatchesPlayed: nextConsecutive,
    isTired: nextTired,
    injuredMatchesLeft: nextInjuredLeft,
    injuryNameAr: nextInjuryNameAr,
    injurySeverity: nextInjurySeverity,
    fitnessPct: nextFitnessPct,
    lastMatchRating: userRating,
    consecutiveBenchMatches: nextConsecutiveBench,
    onlinePoints: nextOnlinePts,
    onlineRankTier: nextOnlineRank,
    benchedMatchesLeft: nextBenchedLeft,
    fameTier,
    followersCount: followers,
    fansLove: forceSuperstar ? 100 : Math.min(100, Math.max(10, prev.fansLove + (won ? 3 : -1) + userGoals * 2)),
    coachTrust: Math.min(100, Math.max(10, prev.coachTrust + (won ? 3 : -2) - (askedSub ? 4 : 0))),
    refereeStrictNextMatch: false,
    isCupWeekNext: nextIsCupWeek,
    weatherSeason: getSeasonalWeather(nextRound),
    leaguesWon: nextLeaguesWon,
    cupsWon: nextCupsWon,
    africaCupsWon: nextAfricaWon,
    egyptCup: nextCupState,
    nationalTeam: nextNtState,
    cafChampions: nextCafState,
    clubWorldCup: nextCwcState,
    activeSponsor: nextSponsor,
    storeBuffs: nextStoreBuffs,
    clubInfra: nextInfra,
    agentUnlocked: attrs.ovr >= 70,
    offerSelfMatchesRemaining: nextOfferSelfRem,
    lastScoutMatchNumber: scoutedNow ? prev.matchesPlayed : prev.lastScoutMatchNumber,
    trophies: newTrophies,
    newsHistory: [morningNews, ...prev.newsHistory].slice(0, 6),
    achievements,
    pendingBallonDor: newPendingBallonDor,
    pendingPostMatch: {
      matchMode: mode,
      redScore,
      blueScore,
      opponentNameAr: oppNameAr,
      userGoals,
      userAssists,
      userRating,
      askedSub,
      coachSubbedUser,
      scoutOffer,
      pressQuestionsCompleted: false,
      morningNewsId: morningNews.id,
      importantMatchResult,
    },
    pendingClubOffer: nextClubOffer,
    matchesSinceLastOffer: nextMatchesSinceOffer,
    clubs: Array.from(clubsMap.values()),
    fixtures: nextFixtures,
    scorers,
    tasks,
  });

  nextDraftState.activeTransfers = generateTransferOffersForWindow(nextDraftState);

  if (prev.offerSelfPendingClubId && nextOfferSelfRem === 0) {
    const targetClub = nextDraftState.clubs.find((c) => c.id === prev.offerSelfPendingClubId);
    if (targetClub && attrs.ovr >= targetClub.ovr - 3) {
      nextDraftState.activeTransfers = [
        {
          id: `tr_self_${Date.now()}`,
          clubId: targetClub.id,
          clubNameAr: targetClub.nameAr,
          clubNameEn: targetClub.nameEn,
          kit: targetClub.kit,
          ovr: targetClub.ovr,
          salaryCoins: 420 + (targetClub.ovr - 65) * 40,
          roleLabelAr: attrs.ovr >= targetClub.ovr ? 'أساسي' : 'احتياط',
          roleLabelEn: attrs.ovr >= targetClub.ovr ? 'Starter' : 'Bench',
          transferFeeCoins: 400000,
          negotiatedBoostApplied: false,
          windowLabel: 'طلب شخصي',
        },
        ...nextDraftState.activeTransfers,
      ];
      nextDraftState.coachMessages = [
        {
          id: `msg_self_${Date.now()}`,
          dateLabel: `جولة ${nextRound}`,
          senderAr: targetClub.nameAr,
          titleAr: `موافقة مبدئية من ${targetClub.nameAr}!`,
          bodyAr: `وافق ${targetClub.nameAr} على ضمك — راجع شاشة الانتقالات لقبول العرض الرسمي.`,
          read: false,
        },
        ...nextDraftState.coachMessages.slice(0, 7),
      ];
    } else if (targetClub) {
      nextDraftState.coachMessages = [
        {
          id: `msg_self_rej_${Date.now()}`,
          dateLabel: `جولة ${nextRound}`,
          senderAr: targetClub.nameAr,
          titleAr: `رد ${targetClub.nameAr}`,
          bodyAr: `نعتذر حالياً، نحتاج إلى OVR ${targetClub.ovr - 2}+ للتعاقد معك.`,
          read: false,
        },
        ...nextDraftState.coachMessages.slice(0, 7),
      ];
    }
    nextDraftState.offerSelfPendingClubId = null;
  }

  // Recalculate true club ratings from squad OVRs (user growth raises their club rating!)
  const prevClubRating = computeClubRating(prev, prev.currentClubId);
  let finalState: CareerState = {
    ...nextDraftState,
    previousUserClubRating: prevClubRating,
    clubs: nextDraftState.clubs.map((c) => ({
      ...c,
      ovr: computeClubRating(nextDraftState, c.id),
    })),
  };

  // Run AI Coach transfer window automatically in January / July transfer windows
  finalState = runCoachTransferWindow(finalState, finalState.currentRound);

  // Market Value (€), Stars, Power Points, Special Boost & Man of the Match Scene!
  const prevValue = prev.marketValueEur ?? 500000;
  const userIsMotm =
    extraSummary?.motmIsUser !== undefined
      ? extraSummary.motmIsUser
      : userGoals >= 2 || (userGoals >= 1 && won && userRating >= 8.2);
  let valueDelta = 0;
  if (won) valueDelta += 50000;
  if (lost) valueDelta -= 20000;
  valueDelta += userGoals * 100000;
  valueDelta += userAssists * 50000;
  if ((extraSummary?.redCardsUser ?? 0) > 0) valueDelta -= 100000;
  if (userIsMotm) valueDelta += 200000;
  const prevNoGoal = prev.matchesWithoutGoal ?? 0;
  const nextNoGoal = userGoals > 0 ? 0 : prevNoGoal + 1;
  if (nextNoGoal > 0 && nextNoGoal % 5 === 0) valueDelta -= 50000;
  if (nextLeaguesWon > prev.leaguesWon) valueDelta += 1000000;

  const nextValue = Math.max(100000, prevValue + valueDelta);
  const nextValueHistory = [...(prev.marketValueHistory ?? [prevValue]), nextValue].slice(-12);

  const earnedPowerPts = userIsMotm ? 2 : userRating >= 6.8 || won || userGoals > 0 ? 1 : 0;
  const nextMatchesCount = finalState.matchesPlayed;
  const nextSpecialBoost =
    nextMatchesCount > 0 && nextMatchesCount % 5 === 0
      ? {
          labelAr: nextMatchesCount % 10 === 0 ? 'حذاء ذهبي (+3 تسديد)' : 'تدريب خاص (+3 سرعة)',
          stat: (nextMatchesCount % 10 === 0 ? 'sho' : 'pac') as 'sho' | 'pac',
          amount: 3,
        }
      : null;

  const prevOvrForStars = getUserOvr(prev);
  const newOvrForStars = getUserOvr(finalState);
  const prevStars = prev.previousStars ?? getPlayerStars(prevOvrForStars);
  const newStars = getPlayerStars(newOvrForStars);

  const sponsorLabel = prev.activeSponsor?.nameAr ?? 'PEPSI';
  const motmName = extraSummary?.motmNameAr ?? (userIsMotm ? (prev.player.name || 'نجم مصر') : 'نجم المنافس');
  const motmClubId = userIsMotm ? prev.currentClubId : opponentClubId;
  const motmClubName =
    extraSummary?.motmClubNameAr ??
    (userIsMotm ? (myClub?.nameAr ?? 'فريقك') : oppNameAr);

  finalState = {
    ...finalState,
    marketValueEur: nextValue,
    marketValueHistory: nextValueHistory,
    lastMarketValueDelta: valueDelta,
    powerPoints: (prev.powerPoints ?? 0) + earnedPowerPts,
    powerUpgrades: prev.powerUpgrades ?? { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 },
    starProgress: (prev.starProgress ?? 0) + (userIsMotm ? 1 : 0),
    previousStars: newStars,
    starCelebrationPending: newStars > prevStars ? newStars : prev.starCelebrationPending,
    matchesWithoutGoal: nextNoGoal,
    specialBoostNextMatch: nextSpecialBoost,
    pendingMotm: {
      nameAr: motmName,
      clubNameAr: motmClubName,
      clubId: motmClubId,
      playerNumber: extraSummary?.motmPlayerNumber ?? (userIsMotm ? prev.player.jerseyNumber : 10),
      isUser: userIsMotm,
      goals: extraSummary?.motmGoals ?? userGoals,
      assists: extraSummary?.motmAssists ?? userAssists,
      rating: extraSummary?.motmRating ?? Math.round(userRating * 10) / 10,
      points: extraSummary?.motmPoints ?? userGoals * 10 + userAssists * 7,
      sponsorName: sponsorLabel.toUpperCase(),
      valueDeltaEur: valueDelta,
      powerPointsEarned: earnedPowerPts,
      coinsEarned: userIsMotm ? 500 : 0,
      starGain: userIsMotm ? 1 : 0,
      upgradedHint: nextSpecialBoost?.labelAr,
    },
    coins: finalState.coins + (userIsMotm ? 500 : 0),
  };

  saveCareerState(finalState);
  return finalState;
}
