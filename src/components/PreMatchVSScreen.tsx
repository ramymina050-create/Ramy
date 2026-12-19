import React from 'react';
import { CloudFog, CloudRain, Play, Sun, X } from 'lucide-react';
import {
  computeClubRating,
  EUROPE_CLUBS_SEED,
  getClubCaptain,
  getSeasonalWeather,
  getUserOvr,
  STORE_STADIUMS,
} from '../game/careerStore';
import { CareerState, PostMatchMode } from '../game/careerTypes';
import { ClubBadge, PremierLeagueBadge } from '../game/clubBadges';
import { PlayerPreview3D } from './PlayerPreview3D';

interface PreMatchVSScreenProps {
  career: CareerState;
  opponentClubId: string;
  matchMode: PostMatchMode;
  opponentNameOverride?: string;
  opponentOvrOverride?: number;
  onStartMatch: () => void;
  onCancel: () => void;
}

const WEATHER_LABEL_AR: Record<'sunny' | 'rain' | 'fog', string> = {
  sunny: 'اليوم: مشمس',
  rain: 'اليوم: ممطر',
  fog: 'اليوم: غائم',
};

const ROLE_AR: Record<string, string> = {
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

export const PreMatchVSScreen: React.FC<PreMatchVSScreenProps> = ({
  career,
  opponentClubId,
  matchMode,
  opponentNameOverride,
  opponentOvrOverride,
  onStartMatch,
  onCancel,
}) => {
  const myClub =
    career.clubs.find((c) => c.id === career.currentClubId) ??
    EUROPE_CLUBS_SEED.find((c) => c.id === career.currentClubId) ??
    career.clubs[0];
  const oppClub =
    career.clubs.find((c) => c.id === opponentClubId) ??
    EUROPE_CLUBS_SEED.find((c) => c.id === opponentClubId) ??
    career.clubs[1];

  const myClubRating = computeClubRating(career, myClub.id);
  const oppClubRating = opponentOvrOverride ?? computeClubRating(career, oppClub.id);
  const userOvr = getUserOvr(career);
  const oppCap = getClubCaptain(oppClub.id, career);
  const weather = getSeasonalWeather(career.currentRound);
  const stadium = STORE_STADIUMS.find((s) => s.id === career.equippedStadiumId) ?? STORE_STADIUMS[0];

  const competitionLabel =
    matchMode === 'cup'
      ? `كأس مصر - ${career.egyptCup.round}`
      : matchMode === 'national'
      ? 'تصفيات المنتخب المصري'
      : matchMode === 'caf'
      ? 'دوري أبطال أفريقيا'
      : matchMode === 'cwc'
      ? 'كأس العالم للأندية'
      : `الدوري المصري الممتاز - الجولة ${career.currentRound}`;

  const WeatherIcon = weather === 'rain' ? CloudRain : weather === 'fog' ? CloudFog : Sun;

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-neutral-950 text-white">
      {/* Split Landscape Diagonal Background colored by each club! */}
      <div className="pointer-events-none absolute inset-0 flex">
        {/* RIGHT HALF (User club color in RTL = first flex child) */}
        <div
          className="relative flex-1 overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${myClub.kit.primaryHex} 0%, #090d16 92%)`,
          }}
        >
          {/* BIG Semi-Transparent Club Logo behind User Captain */}
          <div className="absolute -right-8 top-1/2 -translate-y-1/2 opacity-20">
            <ClubBadge
              clubId={myClub.id}
              clubName={myClub.nameAr}
              primaryHex={myClub.kit.primaryHex}
              trimHex={myClub.kit.trimHex}
              size={300}
            />
          </div>
        </div>
        {/* LEFT HALF (Opponent club color) */}
        <div
          className="relative flex-1 overflow-hidden"
          style={{
            background: `linear-gradient(225deg, ${oppClub.kit.primaryHex} 0%, #090d16 92%)`,
          }}
        >
          <div className="absolute -left-8 top-1/2 -translate-y-1/2 opacity-20">
            <ClubBadge
              clubId={oppClub.id}
              clubName={opponentNameOverride ?? oppClub.nameAr}
              primaryHex={oppClub.kit.primaryHex}
              trimHex={oppClub.kit.trimHex}
              size={300}
            />
          </div>
        </div>
      </div>

      {/* Subtle Dark Vignette for crystal clear text contrast */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/65" />

      {/* TOP BAR: Premier League Badge + Round + Close */}
      <div className="relative z-10 flex items-center justify-between px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-black/50 text-white hover:bg-black/75"
          aria-label="رجوع"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/60 bg-gradient-to-r from-emerald-950/95 via-emerald-900/95 to-emerald-950/95 px-4 py-1.5 shadow-xl">
          <PremierLeagueBadge size={34} />
          <div className="text-center">
            <div className="font-display text-sm font-black text-amber-300 sm:text-base">
              {competitionLabel}
            </div>
          </div>
        </div>

        <div className="w-9" />
      </div>

      {/* MAIN FACE-OFF: RIGHT = User Captain, CENTER = VS + Info + Play, LEFT = Opponent Captain */}
      <div className="relative z-10 grid min-h-0 flex-1 grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 pb-4 sm:gap-4 sm:px-8">
        {/* RIGHT: User Captain */}
        <div className="flex h-full flex-col items-center justify-center gap-2">
          <div className="relative h-44 w-40 sm:h-60 sm:w-52">
            <PlayerPreview3D
              player={career.player}
              kit={myClub.kit}
              bootId={career.equippedBootId}
              clubTag={myClub.shortAr}
              sponsorLabel={career.activeSponsor?.brandCode ?? 'etisalat'}
              className="h-full w-full"
            />
            {/* Yellow Captain Armband Badge */}
            <div className="absolute right-2 top-3 flex items-center gap-1 rounded-md border border-neutral-900 bg-amber-400 px-2 py-0.5 text-[11px] font-black text-neutral-950 shadow-lg">
              <span>C</span>
              <span>الكابتن</span>
            </div>
            <div className="font-mono-num absolute bottom-2 left-2 rounded-lg border border-amber-300 bg-black/85 px-2.5 py-0.5 text-lg font-black text-amber-300 shadow">
              {userOvr}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 rounded-2xl border border-white/15 bg-black/70 px-4 py-2 text-center shadow-2xl">
            <div className="flex items-center gap-2">
              <ClubBadge
                clubId={myClub.id}
                clubName={myClub.nameAr}
                primaryHex={myClub.kit.primaryHex}
                trimHex={myClub.kit.trimHex}
                size={28}
              />
              <span className="font-display text-base font-black text-white sm:text-lg">
                {career.player.name || 'نجم مصر'}
              </span>
            </div>
            <div className="text-xs font-black text-amber-300">
              {career.player.name || 'نجم مصر'} - الكابتن - OVR {userOvr} - {myClub.nameAr} - تقييم النادي {myClubRating}
            </div>
          </div>
        </div>

        {/* CENTER: Gold VS + Match Info */}
        <div className="flex flex-col items-center justify-center gap-3 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-400 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 text-2xl font-black text-neutral-950 shadow-[0_0_32px_rgba(251,191,36,0.65)] sm:h-20 sm:w-20 sm:text-3xl">
            VS
          </div>

          <div className="space-y-1 rounded-2xl border border-white/15 bg-black/75 px-4 py-2.5 text-[11px] font-bold text-neutral-200 shadow-xl">
            <div className="text-amber-300">{oppClub.stadiumAr || stadium.nameAr}</div>
            <div className="text-neutral-200">الساعة 8 مساء</div>
            <div className="flex items-center justify-center gap-1.5">
              <WeatherIcon className="h-3.5 w-3.5 text-amber-300" />
              <span>{WEATHER_LABEL_AR[weather]}</span>
            </div>
          </div>
        </div>

        {/* LEFT: Real Opponent Captain */}
        <div className="flex h-full flex-col items-center justify-center gap-2">
          <div className="relative flex h-44 w-40 items-center justify-center sm:h-60 sm:w-52">
            {/* Authentic Club Crest + Stylized Captain Jersey Showcase */}
            <div
              className="flex h-36 w-32 flex-col items-center justify-center rounded-3xl border-4 border-white/30 shadow-2xl sm:h-48 sm:w-40"
              style={{
                background: `linear-gradient(180deg, ${oppClub.kit.primaryHex} 0%, ${oppClub.kit.shortsHex || '#111827'} 100%)`,
              }}
            >
              <ClubBadge
                clubId={oppClub.id}
                clubName={opponentNameOverride ?? oppClub.nameAr}
                primaryHex={oppClub.kit.primaryHex}
                trimHex={oppClub.kit.trimHex}
                size={84}
              />
              <span className="font-mono-num mt-1 text-2xl font-black text-white drop-shadow">
                #{oppCap.number}
              </span>
            </div>
            {/* Yellow Captain Armband Badge */}
            <div className="absolute right-2 top-3 flex items-center gap-1 rounded-md border border-neutral-900 bg-amber-400 px-2 py-0.5 text-[11px] font-black text-neutral-950 shadow-lg">
              <span>C</span>
              <span>الكابتن</span>
            </div>
            <div className="font-mono-num absolute bottom-2 left-2 rounded-lg border border-amber-300 bg-black/85 px-2.5 py-0.5 text-lg font-black text-amber-300 shadow">
              {oppCap.ovr}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 rounded-2xl border border-white/15 bg-black/70 px-4 py-2 text-center shadow-2xl">
            <div className="flex items-center gap-2">
              <ClubBadge
                clubId={oppClub.id}
                clubName={opponentNameOverride ?? oppClub.nameAr}
                primaryHex={oppClub.kit.primaryHex}
                trimHex={oppClub.kit.trimHex}
                size={28}
              />
              <span className="font-display text-base font-black text-white sm:text-lg">
                {oppCap.nameAr}
              </span>
            </div>
            <div className="text-xs font-black text-amber-300">
              {oppCap.nameAr} - الكابتن - OVR {oppCap.ovr} - {opponentNameOverride ?? oppClub.nameAr} - تقييم النادي {oppClubRating}
            </div>
            <div className="text-[11px] font-bold text-neutral-300">
              {ROLE_AR[oppCap.role] ?? oppCap.role}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM CENTER: Big Glowing Green Start Match Button (320px x 80px) */}
      <div className="relative z-20 flex shrink-0 items-center justify-center pb-4 pt-1">
        <button
          type="button"
          onClick={onStartMatch}
          className="flex h-[72px] w-[300px] items-center justify-center gap-3 rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-700 text-white shadow-[0_0_36px_rgba(16,185,129,0.75)] transition-transform hover:scale-[1.03] active:scale-95 sm:h-[80px] sm:w-[320px]"
        >
          <span className="font-display text-2xl font-black tracking-wide sm:text-3xl">
            ابدأ الماتش
          </span>
          <Play className="h-7 w-7 fill-white" />
        </button>
      </div>
    </div>
  );
};
