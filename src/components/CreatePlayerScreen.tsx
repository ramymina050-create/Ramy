import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Dices, Minus, Plus, Settings, Shield } from 'lucide-react';
import {
  computePlayerAttributes,
  EGYPTIAN_CLUBS_SEED,
  HAIR_OPTIONS,
  NATIONALITIES,
  SKIN_TONES,
  STORE_KITS,
} from '../game/careerStore';
import { ClubBadge } from '../game/clubBadges';
import { CareerPosition, CreatedPlayer, LanguageMode } from '../game/careerTypes';
import { PlayerPreview3D } from './PlayerPreview3D';

interface CreatePlayerScreenProps {
  initialPlayer: CreatedPlayer;
  language: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  onComplete: (player: CreatedPlayer, startingClubId: string) => void;
}

const POSITIONS: Array<{
  id: CareerPosition;
  code: string;
  ar: string;
  en: string;
  dotTop: string;
}> = [
  { id: 'FW', code: 'FW', ar: 'مهاجم', en: 'Forward', dotTop: '14%' },
  { id: 'MF', code: 'MF', ar: 'وسط', en: 'Midfielder', dotTop: '44%' },
  { id: 'DF', code: 'DF', ar: 'دفاع', en: 'Defender', dotTop: '72%' },
  { id: 'GK', code: 'GK', ar: 'حارس مرمى', en: 'Goalkeeper', dotTop: '90%' },
];

export const CreatePlayerScreen: React.FC<CreatePlayerScreenProps> = ({
  initialPlayer,
  language,
  onChangeLanguage,
  onComplete,
}) => {
  const STARTER_CLUB_IDS = useMemo(() => ['club_kahraba', 'club_wadi_degla', 'club_mahalla'], []);
  const starterClubs = useMemo(
    () => EGYPTIAN_CLUBS_SEED.filter((c) => STARTER_CLUB_IDS.includes(c.id)),
    [STARTER_CLUB_IDS]
  );
  const [draft, setDraft] = useState<CreatedPlayer>({
    ...initialPlayer,
    age: initialPlayer.age || 17,
    jerseyNumber: 30,
  });
  const [startingClubId, setStartingClubId] = useState<string>('club_kahraba');
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [hairPageOffset, setHairPageOffset] = useState(0);
  const [showQuickSettings, setShowQuickSettings] = useState(false);

  const selectedClub = useMemo(
    () => starterClubs.find((c) => c.id === startingClubId) ?? starterClubs[0] ?? EGYPTIAN_CLUBS_SEED[0],
    [starterClubs, startingClubId]
  );

  const isAr = language === 'ar';
  const attrs = useMemo(() => computePlayerAttributes(draft), [draft]);

  const visibleHairs = useMemo(() => {
    const out = [];
    for (let i = 0; i < 4; i++) {
      out.push(HAIR_OPTIONS[(hairPageOffset + i) % HAIR_OPTIONS.length]);
    }
    return out;
  }, [hairPageOffset]);

  const handleRandomize = () => {
    const randomNamesAr = ['يوسف طارق', 'عمر شريف', 'كريم صلاح', 'آدم مصطفى', 'مصطفى علاء', 'طارق زيزو'];
    const randomNamesEn = ['Youssef Tarek', 'Omar Sherif', 'Karim Salah', 'Adam Mostafa'];
    const nat = NATIONALITIES[Math.floor(Math.random() * NATIONALITIES.length)];
    const pos = POSITIONS[Math.floor(Math.random() * POSITIONS.length)].id;
    const skin = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].hex;
    const hair = HAIR_OPTIONS[Math.floor(Math.random() * HAIR_OPTIONS.length)];

    setDraft({
      name: isAr
        ? randomNamesAr[Math.floor(Math.random() * randomNamesAr.length)]
        : randomNamesEn[Math.floor(Math.random() * randomNamesEn.length)],
      nationalityCode: nat.code,
      nationalityAr: nat.ar,
      nationalityEn: nat.en,
      age: 17,
      preferredFoot: Math.random() > 0.28 ? 'right' : 'left',
      position: pos,
      skinTone: skin,
      hairStyle: hair.id,
      hairColor: hair.color,
      heightCm: 168 + Math.floor(Math.random() * 25),
      jerseyNumber: 30,
    });
  };

  const steps = [
    { id: 1 as const, num: '01', ar: 'المعلومات', en: 'Info' },
    { id: 2 as const, num: '02', ar: 'المركز', en: 'Position' },
    { id: 3 as const, num: '03', ar: 'المظهر', en: 'Look' },
    { id: 4 as const, num: '04', ar: 'التأكيد', en: 'Confirm' },
  ];

  const statRows = [
    { code: 'PAC', ar: 'سرعة', en: 'Pace', val: attrs.pac },
    { code: 'SHO', ar: 'تسديد', en: 'Shooting', val: attrs.sho },
    { code: 'PAS', ar: 'تمرير', en: 'Passing', val: attrs.pas },
    { code: 'DRI', ar: 'مراوغة', en: 'Dribbling', val: attrs.dri },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative flex h-full w-full flex-col overflow-hidden bg-gradient-to-br from-[#0b0e14] via-[#111827] to-[#090c10] text-white"
    >
      {/* Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/55 px-3 py-2 sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-amber-500 shadow">
            <Shield className="h-4 w-4 text-white" />
          </div>
          <div className="font-display text-sm font-black tracking-tight sm:text-base">
            <span className="text-white">{isAr ? 'الدوري المصري ' : 'Egyptian '}</span>
            <span className="text-amber-400">{isAr ? 'العالمي' : 'Global League'}</span>
          </div>
        </div>

        {/* 4 Steps Indicator */}
        <nav className="hidden items-center gap-4 md:flex">
          {steps.map((s) => {
            const active = activeStep === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveStep(s.id)}
                className={`border-b-2 pb-1 text-xs font-extrabold transition-colors ${
                  active ? 'border-red-500 text-white' : 'border-transparent text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <span className="font-mono-num ml-1 text-red-400">{s.num}</span>
                <span>{isAr ? s.ar : s.en}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-white/15 bg-neutral-900 px-2.5 py-1 text-xs font-extrabold text-amber-300">
            {isAr ? 'لاعب جديد' : 'New Player'}
          </span>
          <button
            type="button"
            onClick={() => setShowQuickSettings((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white"
            aria-label="الإعدادات"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Quick Language Sheet */}
      {showQuickSettings && (
        <div className="absolute top-12 left-4 z-40 rounded-xl border border-white/15 bg-neutral-950 p-3 shadow-2xl">
          <div className="mb-2 text-xs font-bold text-neutral-300">{isAr ? 'اللغة' : 'Language'}</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onChangeLanguage('ar');
                setShowQuickSettings(false);
              }}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${isAr ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'}`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeLanguage('en');
                setShowQuickSettings(false);
              }}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${!isAr ? 'bg-red-600 text-white' : 'bg-neutral-800 text-neutral-300'}`}
            >
              English
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Column Content Area */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-2.5 overflow-y-auto p-2.5 sm:gap-3 sm:p-4">
        {/* LEFT COLUMN (Visual Left in LTR / Right in RTL -> use dir-safe order): Live 3D Player Preview */}
        <section className="col-span-12 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-neutral-900/90 to-black/90 md:col-span-4">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <span className="font-display text-xs font-extrabold text-neutral-200">
              {isAr ? 'معاينة اللاعب ثلاثية الأبعاد' : '3D Player Preview'}
            </span>
            <span className="font-mono-num rounded bg-red-600 px-2 py-0.5 text-xs font-black text-white">
              #{draft.jerseyNumber}
            </span>
          </div>
          <div className="relative min-h-[210px] flex-1">
            <PlayerPreview3D
              player={draft}
              kit={selectedClub.kit ?? STORE_KITS[0].kit}
              clubTag={isAr ? selectedClub.shortAr : selectedClub.nameEn}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[10px] font-bold text-neutral-400">
              {isAr ? 'اسحب لليسار أو اليمين للدوران' : 'Drag left or right to rotate'}
            </div>
          </div>
        </section>

        {/* MIDDLE COLUMN: Player Details & Live OVR Stats */}
        <section
          onClick={() => setActiveStep(1)}
          className={`col-span-12 flex flex-col justify-between gap-2.5 rounded-2xl border bg-neutral-900/80 p-3 md:col-span-4 ${
            activeStep === 1 ? 'border-red-500/70' : 'border-white/10'
          }`}
        >
          <div>
            <h2 className="mb-2 font-display text-sm font-black text-white">
              {isAr ? 'بيانات اللاعب' : 'Player Details'}
            </h2>

            {/* Name */}
            <div className="mb-2">
              <label className="mb-1 block text-[11px] font-bold text-neutral-400">
                {isAr ? 'الاسم' : 'Name'}
              </label>
              <input
                type="text"
                maxLength={18}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder={isAr ? 'أدخل اسمك هنا...' : 'Enter your name...'}
                className="w-full rounded-lg border border-white/15 bg-neutral-950 px-3 py-1.5 text-sm font-bold text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
              />
            </div>

            {/* Nationality + Age */}
            <div className="mb-2 grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-neutral-400">
                  {isAr ? 'الجنسية' : 'Nationality'}
                </label>
                <select
                  value={draft.nationalityCode}
                  onChange={(e) => {
                    const found = NATIONALITIES.find((n) => n.code === e.target.value) ?? NATIONALITIES[0];
                    setDraft({
                      ...draft,
                      nationalityCode: found.code,
                      nationalityAr: found.ar,
                      nationalityEn: found.en,
                    });
                  }}
                  className="w-full rounded-lg border border-white/15 bg-neutral-950 px-2 py-1.5 text-xs font-bold text-white focus:border-red-500 focus:outline-none"
                >
                  {NATIONALITIES.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.flag} {isAr ? n.ar : n.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-neutral-400">
                  {isAr ? 'العمر' : 'Age'}
                </label>
                <div className="flex items-center justify-between rounded-lg border border-white/15 bg-neutral-950 px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, age: Math.max(16, draft.age - 1) })}
                    className="flex h-6 w-6 items-center justify-center rounded bg-neutral-800 text-white hover:bg-neutral-700"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-mono-num text-sm font-extrabold text-white">{draft.age}</span>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, age: Math.min(40, draft.age + 1) })}
                    className="flex h-6 w-6 items-center justify-center rounded bg-neutral-800 text-white hover:bg-neutral-700"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Preferred Foot */}
            <div className="mb-2">
              <label className="mb-1 block text-[11px] font-bold text-neutral-400">
                {isAr ? 'القدم المفضلة' : 'Preferred Foot'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, preferredFoot: 'right' })}
                  className={`rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                    draft.preferredFoot === 'right'
                      ? 'bg-red-600 text-white shadow'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {isAr ? 'اليمنى' : 'Right'}
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, preferredFoot: 'left' })}
                  className={`rounded-lg py-1.5 text-xs font-extrabold transition-colors ${
                    draft.preferredFoot === 'left'
                      ? 'bg-red-600 text-white shadow'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {isAr ? 'اليسرى' : 'Left'}
                </button>
              </div>
            </div>

            {/* Starting Club Selector (All 21 Egyptian Premier League clubs) */}
            <div className="mb-2">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-bold text-neutral-400">
                  {isAr ? 'اختر نادي البداية (رحلة الصعود)' : 'Choose Starter Club'}
                </label>
                <span className="font-mono-num text-[10px] font-black text-amber-300">
                  OVR {selectedClub.ovr}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-neutral-950 px-2 py-1">
                <ClubBadge clubId={selectedClub.id} clubName={selectedClub.nameAr} size={26} />
                <select
                  value={startingClubId}
                  onChange={(e) => setStartingClubId(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs font-extrabold text-white focus:outline-none"
                >
                  {starterClubs.map((club) => (
                    <option key={club.id} value={club.id} className="bg-neutral-950 text-white">
                      {isAr ? `${club.nameAr} (${club.ovr})` : `${club.nameEn} (${club.ovr})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* OVR & Live Stat Bars */}
          <div className="rounded-xl border border-white/10 bg-black/55 p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-300">
                {isAr ? 'التقييم الإجمالي' : 'Overall Rating'}
              </span>
              <div className="flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-0.5 shadow">
                <span className="text-[10px] font-bold text-red-100">OVR</span>
                <span className="font-mono-num text-xl font-black text-white">{attrs.ovr}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              {statRows.map((st) => (
                <div key={st.code} className="flex items-center gap-2 text-[11px]">
                  <span className="font-mono-num w-8 font-extrabold text-amber-300">{st.code}</span>
                  <span className="w-12 text-neutral-400">{isAr ? st.ar : st.en}</span>
                  <div dir="ltr" className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-500 to-emerald-400 transition-all"
                      style={{ width: `${st.val}%` }}
                    />
                  </div>
                  <span className="font-mono-num w-6 text-right font-bold text-white">{st.val}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Top Position Picker + Bottom Appearance Picker */}
        <div className="col-span-12 flex flex-col gap-2.5 md:col-span-4">
          {/* Choose Position */}
          <section
            onClick={() => setActiveStep(2)}
            className={`rounded-2xl border bg-neutral-900/80 p-3 ${
              activeStep === 2 ? 'border-red-500/70' : 'border-white/10'
            }`}
          >
            <h2 className="mb-2 font-display text-sm font-black text-white">
              {isAr ? 'اختر المركز' : 'Choose Position'}
            </h2>
            <div className="grid grid-cols-12 gap-2.5">
              {/* Vertical Mini Green Pitch Diagram */}
              <div className="relative col-span-5 h-36 overflow-hidden rounded-xl border border-emerald-400/35 bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-900">
                <div className="absolute inset-2 rounded border border-white/40" />
                <div className="absolute inset-x-2 top-1/2 h-px bg-white/40" />
                <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />
                <div className="absolute left-1/4 right-1/4 bottom-2 h-5 border border-b-0 border-white/45" />
                {POSITIONS.map((pos) => {
                  const selected = draft.position === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, position: pos.id })}
                      style={{ top: pos.dotTop }}
                      className={`absolute left-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[9px] font-black transition-transform ${
                        selected
                          ? 'scale-115 border-white bg-red-600 text-white shadow-lg'
                          : 'border-white/70 bg-neutral-900/85 text-neutral-200 hover:bg-neutral-800'
                      }`}
                    >
                      {pos.code}
                    </button>
                  );
                })}
              </div>

              {/* 4 Position List Buttons */}
              <div className="col-span-7 flex flex-col justify-between gap-1.5">
                {POSITIONS.map((pos) => {
                  const selected = draft.position === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, position: pos.id })}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                        selected
                          ? 'bg-red-600 text-white shadow'
                          : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      }`}
                    >
                      <span>{isAr ? pos.ar : pos.en}</span>
                      <span className="font-mono-num text-[11px] opacity-90">{pos.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Choose Appearance */}
          <section
            onClick={() => setActiveStep(3)}
            className={`flex-1 rounded-2xl border bg-neutral-900/80 p-3 ${
              activeStep === 3 ? 'border-red-500/70' : 'border-white/10'
            }`}
          >
            <h2 className="mb-2 font-display text-sm font-black text-white">
              {isAr ? 'اختر المظهر' : 'Choose Appearance'}
            </h2>

            {/* Skin Color (5 Circles) */}
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-400">
                {isAr ? 'لون البشرة' : 'Skin Tone'}
              </span>
              <div className="flex items-center gap-2">
                {SKIN_TONES.map((s) => {
                  const active = draft.skinTone === s.hex;
                  return (
                    <button
                      key={s.hex}
                      type="button"
                      onClick={() => setDraft({ ...draft, skinTone: s.hex })}
                      style={{ backgroundColor: s.hex }}
                      className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 transition-transform ${
                        active ? 'scale-110 border-red-500' : 'border-white/25'
                      }`}
                      aria-label={s.label}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-red-500 drop-shadow" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hair Style (4 cards + > arrow) */}
            <div className="mb-2.5">
              <div className="mb-1 text-[11px] font-bold text-neutral-400">
                {isAr ? 'تصفيفة الشعر' : 'Hair Style'}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {visibleHairs.map((h) => {
                    const active = draft.hairStyle === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, hairStyle: h.id, hairColor: h.color })}
                        className={`flex flex-col items-center justify-center rounded-lg border py-1.5 text-[10px] font-bold transition-colors ${
                          active
                            ? 'border-red-500 bg-red-600/20 text-white'
                            : 'border-white/10 bg-neutral-950 text-neutral-300 hover:bg-neutral-800'
                        }`}
                      >
                        <div className="mb-0.5 h-3.5 w-3.5 rounded-full border border-white/20" style={{ backgroundColor: h.color }} />
                        <span className="truncate">{isAr ? h.labelAr : h.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setHairPageOffset((p) => (p + 1) % HAIR_OPTIONS.length)}
                  className="flex h-10 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-neutral-800 text-white hover:bg-neutral-700"
                  aria-label="المزيد من القصات"
                >
                  {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Height Slider (160-200 cm) + Jersey Number (1-99) */}
            <div className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-7">
                <div className="mb-0.5 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-neutral-400">{isAr ? 'الطول' : 'Height'}</span>
                  <span className="font-mono-num font-extrabold text-amber-300">
                    {draft.heightCm} {isAr ? 'سم' : 'cm'}
                  </span>
                </div>
                <input
                  dir="ltr"
                  type="range"
                  min={160}
                  max={200}
                  value={draft.heightCm}
                  onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) })}
                  className="h-2 w-full cursor-pointer accent-red-600"
                />
              </div>

              <div className="col-span-5">
                <div className="mb-0.5 text-[11px] font-bold text-neutral-400">
                  {isAr ? 'رقم القميص' : 'Jersey #'}
                </div>
                <div className="flex items-center justify-between rounded-lg border border-white/15 bg-neutral-950 px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, jerseyNumber: Math.max(1, draft.jerseyNumber - 1) })}
                    className="flex h-6 w-6 items-center justify-center rounded bg-neutral-800 text-white hover:bg-neutral-700"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-mono-num text-sm font-black text-white">{draft.jerseyNumber}</span>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, jerseyNumber: Math.min(99, draft.jerseyNumber + 1) })}
                    className="flex h-6 w-6 items-center justify-center rounded bg-neutral-800 text-white hover:bg-neutral-700"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <footer className="flex shrink-0 items-center justify-between border-t border-white/10 bg-black/75 px-3 py-2 sm:px-5">
        <span className="font-mono-num text-[11px] font-semibold text-neutral-400">
          {isAr ? 'إنشاء اللاعب v1.0' : 'Create Your Player v1.0'}
        </span>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRandomize}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-neutral-800 px-3.5 py-1.5 text-xs font-extrabold text-neutral-100 hover:bg-neutral-700 active:scale-95"
          >
            <Dices className="h-4 w-4 text-amber-300" />
            <span>{isAr ? 'عشوائي' : 'Randomize'}</span>
          </button>

          <button
            type="button"
            onClick={() => onComplete(draft, startingClubId)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-5 py-1.5 text-xs font-black text-white shadow-lg hover:bg-red-500 active:scale-95 sm:text-sm"
          >
            <span>{isAr ? 'التالي' : 'Next'}</span>
            {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </footer>
    </div>
  );
};
