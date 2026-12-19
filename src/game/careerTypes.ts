import {
  BootColor,
  CameraMode,
  GoalCelebrationId,
  HairStyle,
  KitColors,
  PlayerRole,
  SkinTone,
  WeatherType,
} from './types';

export type CareerPosition = 'FW' | 'MF' | 'DF' | 'GK';
export type PreferredFoot = 'right' | 'left';
export type FormationId = '4-3-3' | '4-4-2' | '3-5-2';
export type LanguageMode = 'ar' | 'en';
export type StoreTabId = 'boots' | 'kits' | 'training' | 'sponsors' | 'clubs';
export type PlayerRarity = 'bronze' | 'silver' | 'gold' | 'special';

export type FameTier = 'unknown' | 'local' | 'national' | 'superstar';
export type SponsorTier = 'none' | 'small' | 'medium' | 'big';
export type CupRound = 'R32' | 'R16' | 'QF' | 'SF' | 'FINAL' | 'WON' | 'ELIMINATED';
export type NationalTournament = 'none' | 'afcon' | 'qualifiers' | 'worldcup' | 'completed';
export type GraphicsQuality = 'high' | 'low';
export type ControlLayout = 'joystick' | 'dpad';
export type CarId = 'fiat128' | 'verna' | 'bmw' | 'lamborghini';

export interface PlayerAttributes {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  gk: number;
  phy?: number;
  ovr: number;
}

export interface CreatedPlayer {
  name: string;
  nationalityCode: string;
  nationalityAr: string;
  nationalityEn: string;
  age: number;
  preferredFoot: PreferredFoot;
  position: CareerPosition;
  skinTone: SkinTone;
  hairStyle: HairStyle;
  hairColor: string;
  heightCm: number;
  jerseyNumber: number;
}

export interface LeagueClub {
  id: string;
  nameAr: string;
  nameEn: string;
  shortAr: string;
  ovr: number;
  tier: 'youth' | 'second' | 'premier' | 'europe';
  kit: KitColors;
  stadiumAr: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface LeagueFixture {
  id: string;
  round: number;
  homeClubId: string;
  awayClubId: string;
  dateLabel: string;
  stadiumAr: string;
  played: boolean;
  homeScore?: number;
  awayScore?: number;
}

export interface ScorerLeader {
  id: string;
  nameAr: string;
  clubId: string;
  clubNameAr: string;
  goals: number;
  assists: number;
}

export interface SquadMember {
  id: string;
  nameAr: string;
  position: CareerPosition;
  ovr: number;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  rarity: PlayerRarity;
  starter: boolean;
  isUser?: boolean;
}

export interface StorePlayerOffer {
  id: string;
  nameAr: string;
  position: CareerPosition;
  ovr: number;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  rarity: PlayerRarity;
  price: number;
}

export interface StoreKitOffer {
  id: string;
  nameAr: string;
  nameEn: string;
  price: number;
  kit: KitColors;
}

export interface StoreBootOffer {
  id: string;
  nameAr: string;
  nameEn: string;
  bootColor: BootColor;
  boostStat: 'PAC' | 'SHO' | 'DRI';
  boostValue: number;
  price: number;
}

export interface StoreStadiumOffer {
  id: string;
  nameAr: string;
  nameEn: string;
  capacityLabel: string;
  imageKey: 'small' | 'medium' | 'cairo';
  price: number;
}

export interface StoreSkillOffer {
  id: 'speed' | 'shot' | 'dribble';
  nameAr: string;
  nameEn: string;
  statLabel: string;
  maxLevel: number;
  prices: [number, number, number];
}

export interface DailyTask {
  id: 'win_1' | 'score_2' | 'play_3';
  titleAr: string;
  titleEn: string;
  rewardCoins: number;
  target: number;
  progress: number;
  claimed: boolean;
}

export interface CupMatchNode {
  id: string;
  round: Exclude<CupRound, 'WON' | 'ELIMINATED'>;
  homeClubId: string;
  awayClubId: string;
  homeNameAr: string;
  awayNameAr: string;
  homeScore?: number;
  awayScore?: number;
  played: boolean;
  winnerClubId?: string;
}

export interface EgyptCupState {
  season: number;
  round: CupRound;
  matches: CupMatchNode[];
  nextOpponentId: string | null;
  nextOpponentNameAr: string | null;
}

export interface NationalTeamState {
  invited: boolean;
  tournament: NationalTournament;
  stageMatchIndex: number; // 0..2 per tournament
  caps: number;
  goals: number;
  nextOpponentNameAr: string;
  nextOpponentOvr: number;
}

export interface TransferOffer {
  id: string;
  clubId: string;
  clubNameAr: string;
  clubNameEn: string;
  kit: KitColors;
  ovr: number;
  salaryCoins: number;
  roleLabelAr: 'نجم' | 'أساسي' | 'احتياط';
  roleLabelEn: 'Star' | 'Starter' | 'Bench';
  transferFeeCoins: number;
  negotiatedBoostApplied: boolean;
  windowLabel: 'يناير' | 'يوليو' | 'كشاف' | 'طلب شخصي';
}

export interface TrophyItem {
  id: string;
  shelf: 'league' | 'cup' | 'africa' | 'ballondor';
  titleAr: string;
  titleEn: string;
  wonDate: string;
  opponentAr: string;
  scoreLine: string;
}

export interface NewsArticle {
  id: string;
  dateLabel: string;
  headlineAr: string;
  headlineEn: string;
  bodyAr: string;
  bodyEn: string;
  tag: 'hattrick' | 'derby' | 'coach' | 'low' | 'cup' | 'national' | 'normal' | 'transfer';
}

export interface CoachMessage {
  id: string;
  dateLabel: string;
  senderAr: string;
  titleAr: string;
  bodyAr: string;
  read: boolean;
}

export interface AchievementItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  rewardCoins: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface FriendProfile {
  id: string;
  nameAr: string;
  clubNameAr: string;
  ovr: number;
  wins: number;
  goals: number;
  kit: KitColors;
}

export interface CarSpec {
  id: CarId;
  nameAr: string;
  nameEn: string;
  price: number;
  minOvr: number;
  colorHex: string;
  badgeAr: string;
}

export interface BallonDorSummary {
  season: number;
  won: boolean;
  rank: number;
  goals: number;
  assists: number;
  avgRating: number;
  seen: boolean;
}

export type PostMatchMode = 'league' | 'cup' | 'national' | 'online' | 'caf' | 'cwc';

export interface StoreBootItem {
  id: string;
  order: number;
  nameAr: string;
  price: number;
  bootColor: BootColor;
  pacBoost: number;
  shoBoost: number;
  driBoost: number;
  minOvr?: number;
  badgeText: string;
}

export interface StoreKitItem {
  id: string;
  order: number;
  nameAr: string;
  price: number;
  kit: KitColors;
  ovrBonusAll?: number;
  noRainSlip?: boolean;
  slowColdDrain?: boolean;
  isCaptainArmband?: boolean;
  badgeText?: string;
}

export interface StoreTrainingItem {
  id: string;
  order: number;
  nameAr: string;
  descAr: string;
  price: number;
  effectKind:
    | 'energy_drink'
    | 'camp_3d'
    | 'coach_pac'
    | 'coach_sho'
    | 'coach_dri'
    | 'fast_heal'
    | 'full_rest'
    | 'vitamin'
    | 'training_boot'
    | 'golden_ball';
  badgeText?: string;
}

export interface StoreSponsorItem {
  id: string;
  order: number;
  nameAr: string;
  brandCode: string;
  matchesTotal: number;
  coinsPerMatch: number;
  minOvr?: number;
  perksAr: string;
  freeCar?: CarId;
  showJerseyLogo?: boolean;
  showMenuBanner?: boolean;
  showPreMatchAd5s?: boolean;
  showStadiumBoards?: boolean;
}

export interface StoreClubStadiumItem {
  id: string;
  order: number;
  nameAr: string;
  descAr: string;
  price: number;
  effectKind:
    | 'buy_club'
    | 'stad_10k'
    | 'stad_30k'
    | 'stad_75k'
    | 'floodlights'
    | 'jumbotron'
    | 'new_turf'
    | 'dressing_room'
    | 'team_bus'
    | 'youth_academy';
  winBonus?: number;
  badgeText?: string;
}

export interface ActiveSponsorContract {
  sponsorId: string;
  nameAr: string;
  brandCode: string;
  coinsPerMatch: number;
  matchesTotal: number;
  matchesRemaining: number;
  showJerseyLogo?: boolean;
  showMenuBanner?: boolean;
  showPreMatchAd5s?: boolean;
  showStadiumBoards?: boolean;
}

export interface StoreTrainingBuffs {
  energyDrinkActive: boolean;
  camp3dMatchesLeft: number;
  coachPacBought: boolean;
  coachShoBought: boolean;
  coachDriBought: boolean;
  vitaminMatchesLeft: number;
  trainingBootDoubleLeft: number;
  goldenBallActive: boolean;
}

export interface YouthAcademyOffer {
  id: string;
  nameAr: string;
  position: CareerPosition;
  ovr: number;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  sellPrice: number;
}

export interface ClubInfrastructure {
  customClubOwned: boolean;
  customClubName: string;
  stadiumLevel: 'none' | '10k' | '30k' | '75k';
  floodlightsOwned: boolean;
  jumbotronOwned: boolean;
  newTurfOwned: boolean;
  dressingRoomOwned: boolean;
  teamBusOwned: boolean;
  youthAcademyOwned: boolean;
  youthAcademyCounter: number;
  pendingYouthOffer: YouthAcademyOffer | null;
}

export interface MedalTally {
  gold: number;
  silver: number;
  bronze: number;
}

export type ProgressionLevel = 1 | 2 | 3 | 4 | 5;

export interface PendingLevelUpNotice {
  newLevel: ProgressionLevel;
  titleAr: string;
  rewardDescAr: string;
}

export interface SeasonEndSummary {
  season: number;
  finalRank: number;
  points: number;
  medalAwarded: 'gold' | 'silver' | 'bronze' | 'none';
  coinsEarned: number;
  ovrBonusEarned: number;
  fansBonus: number;
  qualifiedCafCl: boolean;
  qualifiedConfed: boolean;
  qualifiedEgyptCupFinal: boolean;
}

export type CafPhase = 'locked' | 'group' | 'qf' | 'sf' | 'final' | 'won' | 'eliminated';

export interface CafGroupTeam {
  id: string;
  nameAr: string;
  ovr: number;
  kit: KitColors;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  pts: number;
}

export interface CafChampionsState {
  season: number;
  unlocked: boolean;
  phase: CafPhase;
  groupTeams: CafGroupTeam[];
  groupMatchIndex: number;
  knockoutOpponentId: string | null;
  knockoutOpponentNameAr: string | null;
  knockoutOpponentOvr: number;
  knockoutLeg: 1 | 2;
  leg1UserGoals: number;
  leg1OppGoals: number;
  titlesWon: number;
}

export type CwcPhase = 'locked' | 'group' | 'qf' | 'sf' | 'final' | 'won' | 'eliminated';

export interface ClubWorldCupState {
  season: number;
  unlocked: boolean;
  phase: CwcPhase;
  groupTeams: CafGroupTeam[];
  groupMatchIndex: number;
  knockoutOpponentId: string | null;
  knockoutOpponentNameAr: string | null;
  knockoutOpponentOvr: number;
  titlesWon: number;
}

export interface ActiveClubOffer {
  id: string;
  clubId: string;
  clubNameAr: string;
  clubNameEn: string;
  shortAr: string;
  ovr: number;
  rank: number;
  stadiumNameAr: string;
  kit: KitColors;
  dailySalary: number;
  monthlySalary: number;
  playsInAfrica: boolean;
  rankDescriptionAr: string;
  orderTier: 'medium' | 'pyramids' | 'giants';
}

export interface ImportantMatchInfo {
  isImportant: boolean;
  reason: 'promote' | 'first_place' | 'africa' | 'semi_final' | 'final' | 'relegation';
  titleAr: string;
  messageAr: string;
  bonusCoins: number;
  lockerRoomShoutAr: string;
}

export interface ImportantMatchPostResult {
  won: boolean;
  reason: 'promote' | 'first_place' | 'africa' | 'semi_final' | 'final' | 'relegation';
  normalCoins: number;
  bonusCoins: number;
  totalCoins: number;
}

export interface PostMatchPendingFlow {
  matchMode: PostMatchMode;
  redScore: number;
  blueScore: number;
  opponentNameAr: string;
  userGoals: number;
  userAssists: number;
  userRating: number;
  askedSub: boolean;
  coachSubbedUser: boolean;
  scoutOffer?: {
    coachNameAr: string;
    clubId: string;
    clubNameAr: string;
    feeCoins: number;
    accepted?: boolean;
  } | null;
  pressQuestionsCompleted: boolean;
  morningNewsId?: string;
  importantMatchResult?: ImportantMatchPostResult | null;
}

export interface CareerState {
  hasCreatedPlayer: boolean;
  player: CreatedPlayer;
  coins: number;
  xp: number;
  level: number;
  bonusOvrPoints: number;
  progressionLevel: ProgressionLevel;
  consecutiveLevelWins: number;
  pendingLevelUp: PendingLevelUpNotice | null;
  medals: MedalTally;
  season: number;
  leagueMatchesInSeason: number;
  pendingSeasonEnd: SeasonEndSummary | null;
  currentClubId: string;
  isEuropeanLeague: boolean;
  currentRound: number;
  matchesPlayed: number;
  matchesWon: number;
  userTotalGoals: number;
  userTotalAssists: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonRatingSum: number;
  seasonMatchesCount: number;
  hatTricksCount: number;

  // Progression & Condition
  consecutiveMatchesPlayed: number;
  isTired: boolean;
  injuredMatchesLeft: number;
  benchedMatchesLeft: number;
  fameTier: FameTier;
  followersCount: number;
  fansLove: number; // 0..100
  coachTrust: number; // 0..100
  refereeStrictNextMatch: boolean;

  // Schedule & Weather
  isCupWeekNext: boolean;
  lastTrainedRound: number;
  trainingStats: { speed: number; shot: number; dribble: number };
  weatherSeason: WeatherType;

  // Unlocks & Championships
  leaguesWon: number;
  cupsWon: number;
  africaCupsWon: number;
  egyptCup: EgyptCupState;
  nationalTeam: NationalTeamState;
  cafChampions: CafChampionsState;
  clubWorldCup: ClubWorldCupState;

  // Store 50 Upgrades, Sponsors, Transfers & Agent
  sponsorTier: SponsorTier;
  activeSponsor: ActiveSponsorContract | null;
  storeBuffs: StoreTrainingBuffs;
  clubInfra: ClubInfrastructure;
  ownedStoreClubItems: string[];
  activeTransfers: TransferOffer[];
  agentUnlocked: boolean;
  offerSelfPendingClubId: string | null;
  offerSelfMatchesRemaining: number;
  lastScoutMatchNumber: number;

  // Customization & Collectibles
  celebrationId: GoalCelebrationId;
  ownedCarIds: CarId[];
  equippedCarId: CarId;
  trophies: TrophyItem[];
  newsHistory: NewsArticle[];
  coachMessages: CoachMessage[];
  achievements: AchievementItem[];
  friends: FriendProfile[];
  onlineRecord: { played: number; won: number; goals: number };
  ballonDorHistory: BallonDorSummary[];
  pendingBallonDor: BallonDorSummary | null;
  pendingPostMatch: PostMatchPendingFlow | null;

  // FIFA-Style Music & Sound Settings
  musicEnabled: boolean;
  musicVolume: 'low' | 'medium' | 'high';
  selectedSongId: number;
  buttonSoundEnabled: boolean;
  buttonSoundVolume: 'low' | 'medium' | 'high';

  // Club Offers System (FIFA Style)
  pendingClubOffer: ActiveClubOffer | null;
  matchesSinceLastOffer: number;
  clubOfferOrderTier: 'medium' | 'pyramids' | 'giants';

  // Real Club Ratings & AI Coach Transfers
  clubBudgets?: Record<string, number>;
  clubSquadPlayers?: Record<string, ClubSquadPlayer[]>;
  clubTransfersLog?: string[];
  previousUserClubRating?: number;
  lastCoachWindowRound?: number;

  // Market Value, Stars, Power Points & MOTM Progression
  marketValueEur?: number;
  marketValueHistory?: number[];
  lastMarketValueDelta?: number;
  powerPoints?: number;
  powerUpgrades?: {
    pac: number;
    sho: number;
    pas: number;
    dri: number;
    def: number;
    phy: number;
  };
  starProgress?: number;
  previousStars?: number;
  starCelebrationPending?: number | null;
  matchesWithoutGoal?: number;
  specialBoostNextMatch?: {
    labelAr: string;
    stat: 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy';
    amount: number;
  } | null;
  pendingMotm?: MotmSummary | null;

  // Fitness, Injury & Coach Decision System
  fitnessPct?: number; // 0..100
  injuryNameAr?: string | null;
  injurySeverity?: 'none' | 'light' | 'medium' | 'severe';
  lastMatchRating?: number;
  consecutiveBenchMatches?: number;
  onlinePoints?: number;
  onlineRankTier?: 'bronze' | 'silver' | 'gold' | 'platinum';

  // Settings & Shop
  formation: FormationId;
  cameraMode: CameraMode;
  muted: boolean;
  language: LanguageMode;
  graphicsQuality: GraphicsQuality;
  controlLayout: ControlLayout;
  vibrationEnabled: boolean;
  equippedKitId: string;
  ownedKitIds: string[];
  equippedBootId: string;
  ownedBootIds: string[];
  equippedStadiumId: string;
  ownedStadiumIds: string[];
  skillLevels: {
    speed: number;
    shot: number;
    dribble: number;
  };
  squad: SquadMember[];
  clubs: LeagueClub[];
  fixtures: LeagueFixture[];
  scorers: ScorerLeader[];
  tasks: DailyTask[];
  lastDailyClaimDate: string | null;
  dailyShopSeedDate: string;
  dailyShopClaimedIds: string[];
}

export interface ClubSquadPlayer {
  id: string;
  nameAr: string;
  number: number;
  role: PlayerRole;
  ovr: number;
  isCaptain?: boolean;
  isBought?: boolean;
}

export interface MotmSummary {
  nameAr: string;
  clubNameAr: string;
  clubId: string;
  playerNumber: number;
  isUser: boolean;
  goals: number;
  assists: number;
  rating: number;
  points: number;
  sponsorName: string;
  valueDeltaEur: number;
  powerPointsEarned: number;
  coinsEarned: number;
  starGain: number;
  upgradedHint?: string;
}

