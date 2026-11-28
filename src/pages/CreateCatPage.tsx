import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Cat,
  Check,
  FileJson,
  ImagePlus,
  Link2,
  Loader2,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CatCoatPattern,
  CatEarStyle,
  CatEyeStyle,
  CatFaceMarking,
  CatFurFluff,
  CatGender,
  CatHabitId,
  CatHeadwear,
  CatMorphParams,
  CatNeckAccessory,
  CatPersonality,
  CatPresetId,
  CatProfile,
  CatTailStyle,
  CatType,
  Language,
} from '../types/catPlanet';
import { CAT_PRESETS, FUR_COLOR_SWATCHES } from '../data/presets';
import { getTranslations } from '../i18n/translations';
import { compressImageFile } from '../utils/storage';
import {
  ALL_HABITS,
  COLLAR_COLOR_SWATCHES,
  downloadCatModelJson,
  EYE_COLOR_SWATCHES,
  generateHarmoniousCatLook,
  getDefaultCatMorph,
  NOSE_COLOR_SWATCHES,
  parseStructuredModelFile,
  resolveCatMorph,
} from '../utils/modelSerializer';
import { exportCatToGlb } from '../three/glbExporter';
import { CatPresetEmblem } from '../components/CatPresetEmblem';
import { CatTurntableViewport } from '../components/CatTurntableViewport';

interface CreateCatPageProps {
  language: Language;
  initialCat?: CatProfile | null;
  onComplete: (cat: CatProfile) => void;
  onCancel: () => void;
}

const PERSONALITIES: CatPersonality[] = [
  'gentle',
  'curious',
  'sleepy',
  'playful',
  'noble',
  'shy',
];

type AtelierTab = 'coat' | 'body' | 'eyes' | 'accessories';

export function CreateCatPage({
  language,
  initialCat,
  onComplete,
  onCancel,
}: CreateCatPageProps) {
  const t = getTranslations(language);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const catModelInputRef = useRef<HTMLInputElement | null>(null);

  const initialPreset: CatPresetId = initialCat?.presetId ?? 'orange-tabby';
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [catType, setCatType] = useState<CatType>(initialCat?.type ?? 'real');
  const [name, setName] = useState(initialCat?.name ?? '');
  const [nickname, setNickname] = useState(initialCat?.nickname ?? '');
  const [breed, setBreed] = useState(initialCat?.breed ?? '');
  const [gender, setGender] = useState<CatGender>(initialCat?.gender ?? 'unspecified');
  const [birthday, setBirthday] = useState(initialCat?.birthday ?? '');
  const [personality, setPersonality] = useState<CatPersonality>(
    initialCat?.personality ?? 'gentle'
  );
  const [favoriteThings, setFavoriteThings] = useState<CatHabitId[]>(
    initialCat?.favoriteThings ?? []
  );
  const [furColor, setFurColor] = useState(initialCat?.furColor ?? FUR_COLOR_SWATCHES[0]);
  const [description, setDescription] = useState(initialCat?.description ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(
    initialCat?.photoDataUrl
  );
  const [presetId, setPresetId] = useState<CatPresetId>(initialPreset);
  const [catMorph, setCatMorph] = useState<CatMorphParams>(() =>
    resolveCatMorph(initialPreset, initialCat?.model)
  );
  const [atelierTab, setAtelierTab] = useState<AtelierTab>('coat');
  const [exportingGlb, setExportingGlb] = useState(false);
  const [modelFeedback, setModelFeedback] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [nameError, setNameError] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const stepLabels = [
    t.create.steps.type,
    t.create.steps.info,
    t.create.steps.photo,
    t.create.steps.appearance,
  ];

  const handleToggleHabit = (habit: CatHabitId) => {
    setFavoriteThings((prev) => {
      if (prev.includes(habit)) {
        return prev.filter((item) => item !== habit);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), habit];
      }
      return [...prev, habit];
    });
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageFile(file, 520);
      setPhotoDataUrl(compressed);
    } catch {
      // ignore invalid file
    }
  };

  const buildDraftCat = (): CatProfile => ({
    id: initialCat?.id ?? `cat-${Date.now()}`,
    type: catType,
    name: name.trim() || (language === 'zh' ? '小星' : 'Mochi'),
    nickname: nickname.trim() || undefined,
    breed: breed.trim(),
    gender,
    birthday,
    personality,
    favoriteThings: favoriteThings.length > 0 ? favoriteThings : undefined,
    furColor,
    description: description.trim(),
    photoDataUrl,
    presetId,
    model: catMorph,
  });

  const handleImportCatModel = async (file: File | undefined) => {
    if (!file) return;
    setModelError(null);
    setModelFeedback(null);
    try {
      const text = await file.text();
      const parsed = parseStructuredModelFile(text, 'Stargazer');
      if (parsed.kind === 'error') {
        setModelError(
          parsed.reason === 'invalid-json'
            ? t.models.invalidJson
            : t.models.unsupportedSchema
        );
        return;
      }
      const importedCat = parsed.kind === 'cat' ? parsed.cat : parsed.planet.cat;
      setCatType(importedCat.type);
      setName(importedCat.name);
      setNickname(importedCat.nickname ?? '');
      setBreed(importedCat.breed);
      setGender(importedCat.gender);
      setBirthday(importedCat.birthday);
      setPersonality(importedCat.personality);
      setFavoriteThings(importedCat.favoriteThings ?? []);
      setFurColor(importedCat.furColor);
      setDescription(importedCat.description);
      if (importedCat.photoDataUrl) {
        setPhotoDataUrl(importedCat.photoDataUrl);
      }
      setPresetId(importedCat.presetId);
      setCatMorph(resolveCatMorph(importedCat.presetId, importedCat.model));
      const msg = t.catMorph.catImported.replace('{name}', importedCat.name);
      setModelFeedback(msg);
      window.setTimeout(() => {
        setModelFeedback((curr) => (curr === msg ? null : curr));
      }, 3000);
    } catch {
      setModelError(t.models.invalidJson);
    }
  };

  const handleExportCatGlb = async () => {
    if (exportingGlb) return;
    setExportingGlb(true);
    setModelError(null);
    try {
      await exportCatToGlb(buildDraftCat());
    } finally {
      setExportingGlb(false);
    }
  };

  const handleInspireMe = () => {
    const look = generateHarmoniousCatLook();
    setPresetId(look.presetId);
    setFurColor(look.furColor);
    setCatMorph(look.morph);
  };

  const handleNext = () => {
    if (step === 2 && !name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    } else {
      onComplete(buildDraftCat());
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
    } else {
      onCancel();
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-20 bg-[#07090F] text-[#F2EDE4]">
      <div className="max-w-5xl mx-auto px-5 md:px-8">
        {/* Header & Quiet Step Progress */}
        <div className="mb-10">
          <div className="text-xs text-[#9BA3B4]">
            {t.create.stepOf
              .replace('{current}', String(step))
              .replace('{total}', '4')}
          </div>
          <h1 className="mt-1.5 font-editorial text-4xl md:text-5xl font-semibold text-[#F8F3EA]">
            {t.create.title}
          </h1>
          <p className="mt-2 text-sm text-[#9BA3B4]">{t.create.subtitle}</p>

          {/* Horizontal 4-Step Editorial Progress */}
          <div className="mt-8 grid grid-cols-4 gap-3">
            {stepLabels.map((label, index) => {
              const num = (index + 1) as 1 | 2 | 3 | 4;
              const isCurrent = step === num;
              const isDone = step > num;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (num <= step || (num >= 3 && name.trim())) {
                      setStep(num);
                    }
                  }}
                  className="text-left group cursor-pointer focus-visible:outline-none"
                >
                  <div
                    className={`h-[2px] w-full transition-colors ${
                      isCurrent
                        ? 'bg-[#E2B46D]'
                        : isDone
                          ? 'bg-[#E2B46D]/55'
                          : 'bg-white/[0.1]'
                    }`}
                  />
                  <div className="mt-2.5 flex items-center gap-2 text-xs">
                    <span
                      className={`tabular-nums ${
                        isCurrent || isDone ? 'text-[#E2B46D]' : 'text-[#6D7688]'
                      }`}
                    >
                      0{num}
                    </span>
                    <span
                      className={`truncate ${
                        isCurrent
                          ? 'text-[#F5F0E6] font-medium'
                          : 'text-[#8C95A6] group-hover:text-[#D4D8E2]'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 1: CHOOSE CAT TYPE */}
        {step === 1 && (
          <div className="mt-6">
            <h2 className="font-editorial text-2xl md:text-3xl font-medium text-[#F5F0E6] mb-6">
              {t.create.step1Heading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                type="button"
                onClick={() => setCatType('real')}
                className={`p-8 rounded-xl border text-left transition-colors cursor-pointer ${
                  catType === 'real'
                    ? 'bg-[#111829] border-[#E2B46D]'
                    : 'bg-[#0C111E] border-white/[0.08] hover:border-white/[0.22]'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#E2B46D]/12 flex items-center justify-center text-[#E2B46D] mb-6">
                  <Cat className="w-5 h-5" />
                </div>
                <div className="font-editorial text-3xl font-semibold text-[#F5F0E6]">
                  {t.create.realCatTitle}
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9BA3B4]">
                  {t.create.realCatDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setCatType('virtual')}
                className={`p-8 rounded-xl border text-left transition-colors cursor-pointer ${
                  catType === 'virtual'
                    ? 'bg-[#111829] border-[#E2B46D]'
                    : 'bg-[#0C111E] border-white/[0.08] hover:border-white/[0.22]'
                }`}
              >
                <div className="w-11 h-11 rounded-lg bg-[#E2B46D]/12 flex items-center justify-center text-[#E2B46D] mb-6">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="font-editorial text-3xl font-semibold text-[#F5F0E6]">
                  {t.create.virtualCatTitle}
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9BA3B4]">
                  {t.create.virtualCatDesc}
                </p>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CAT INFORMATION */}
        {step === 2 && (
          <div className="bg-[#0C111E] border border-white/[0.08] rounded-xl p-6 md:p-9">
            <h2 className="font-editorial text-2xl md:text-3xl font-medium text-[#F5F0E6] mb-6">
              {t.create.step2Heading}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="cat-name"
                  className="block text-xs font-medium text-[#C8CDD8] mb-2"
                >
                  {t.create.catNameLabel} *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError(false);
                  }}
                  placeholder={t.create.catNamePlaceholder}
                  maxLength={32}
                  className={`w-full px-4 py-3 rounded-lg bg-[#070B14] border text-sm text-[#F5F0E6] placeholder:text-[#5F687A] focus:outline-none ${
                    nameError
                      ? 'border-[#E87A7A]'
                      : 'border-white/[0.1] focus:border-[#E2B46D]/70'
                  }`}
                />
                {nameError && (
                  <p className="mt-1.5 text-xs text-[#E87A7A]">{t.create.nameRequired}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cat-nickname"
                  className="block text-xs font-medium text-[#C8CDD8] mb-2"
                >
                  {t.create.nicknameLabel}
                </label>
                <input
                  id="cat-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={t.create.nicknamePlaceholder}
                  maxLength={24}
                  className="w-full px-4 py-3 rounded-lg bg-[#070B14] border border-white/[0.1] text-sm text-[#F5F0E6] placeholder:text-[#5F687A] focus:outline-none focus:border-[#E2B46D]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-breed"
                  className="block text-xs font-medium text-[#C8CDD8] mb-2"
                >
                  {t.create.breedLabel}
                </label>
                <input
                  id="cat-breed"
                  type="text"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  placeholder={t.create.breedPlaceholder}
                  maxLength={48}
                  className="w-full px-4 py-3 rounded-lg bg-[#070B14] border border-white/[0.1] text-sm text-[#F5F0E6] placeholder:text-[#5F687A] focus:outline-none focus:border-[#E2B46D]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-birthday"
                  className="block text-xs font-medium text-[#C8CDD8] mb-2"
                >
                  {t.create.birthdayLabel}
                </label>
                <input
                  id="cat-birthday"
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#070B14] border border-white/[0.1] text-sm text-[#F5F0E6] focus:outline-none focus:border-[#E2B46D]/70 [color-scheme:dark]"
                />
              </div>

              <div className="md:col-span-2">
                <span className="block text-xs font-medium text-[#C8CDD8] mb-2">
                  {t.create.genderLabel}
                </span>
                <div className="grid grid-cols-3 gap-2 max-w-md">
                  {(
                    [
                      ['boy', t.create.genderBoy],
                      ['girl', t.create.genderGirl],
                      ['unspecified', t.create.genderUnspecified],
                    ] as Array<[CatGender, string]>
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setGender(val)}
                      className={`py-2.5 px-2 rounded-lg border text-xs font-medium transition-colors truncate cursor-pointer ${
                        gender === val
                          ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                          : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <span className="block text-xs font-medium text-[#C8CDD8] mb-2.5">
                  {t.create.personalityLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {PERSONALITIES.map((trait) => (
                    <button
                      key={trait}
                      type="button"
                      onClick={() => setPersonality(trait)}
                      className={`px-4 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        personality === trait
                          ? 'bg-[#E2B46D] border-[#E2B46D] text-[#0A0D16] font-semibold'
                          : 'bg-[#070B14] border-white/[0.09] text-[#B8C0D0] hover:border-white/[0.22]'
                      }`}
                    >
                      {t.personalities[trait]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-medium text-[#C8CDD8]">
                    {t.create.habitsLabel}
                  </span>
                  <span className="text-[11px] text-[#7E8799] tabular-nums">
                    {favoriteThings.length} / 3
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_HABITS.map((habit) => {
                    const selected = favoriteThings.includes(habit);
                    return (
                      <button
                        key={habit}
                        type="button"
                        onClick={() => handleToggleHabit(habit)}
                        className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                            : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6] hover:border-white/[0.2]'
                        }`}
                      >
                        {t.habits[habit]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-2">
                <span className="block text-xs font-medium text-[#C8CDD8] mb-2.5">
                  {t.create.furColorLabel}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {FUR_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setFurColor(hex)}
                      aria-label={hex}
                      className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer ${
                        furColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#E2B46D] scale-110'
                          : 'border-white/15 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="cat-description"
                  className="block text-xs font-medium text-[#C8CDD8] mb-2"
                >
                  {t.create.descriptionLabel}
                </label>
                <textarea
                  id="cat-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.create.descriptionPlaceholder}
                  maxLength={240}
                  className="w-full px-4 py-3 rounded-lg bg-[#070B14] border border-white/[0.1] text-sm text-[#F5F0E6] placeholder:text-[#5F687A] focus:outline-none focus:border-[#E2B46D]/70 resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: UPLOAD CAT PHOTO */}
        {step === 3 && (
          <div className="bg-[#0C111E] border border-white/[0.08] rounded-xl p-6 md:p-9">
            <h2 className="font-editorial text-2xl md:text-3xl font-medium text-[#F5F0E6]">
              {t.create.step3Heading}
            </h2>
            <p className="mt-2 text-sm text-[#9BA3B4] max-w-xl">{t.create.step3Desc}</p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />

            {!photoDataUrl ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className={`mt-7 border border-dashed rounded-xl py-16 px-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  isDraggingFile
                    ? 'border-[#E2B46D] bg-[#E2B46D]/8'
                    : 'border-white/[0.18] bg-[#080C15] hover:border-[#E2B46D]/55'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-[#141C2E] flex items-center justify-center text-[#E2B46D] mb-4">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <div className="text-sm font-medium text-[#F5F0E6]">
                  {t.create.uploadPrompt}
                </div>
                <div className="mt-1.5 text-xs text-[#7E8799]">{t.create.uploadHint}</div>
              </div>
            ) : (
              <div className="mt-7 flex flex-col sm:flex-row items-center gap-7 p-6 rounded-xl bg-[#080C15] border border-white/[0.08]">
                <img
                  src={photoDataUrl}
                  alt={name || 'Cat portrait'}
                  className="w-44 h-44 rounded-xl object-cover border border-white/[0.12] shrink-0"
                />
                <div className="flex flex-col gap-3">
                  <div className="font-editorial text-2xl font-semibold text-[#F5F0E6]">
                    {name || 'Your Cat'}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-lg bg-[#161F33] hover:bg-[#1E2942] border border-white/[0.1] text-xs font-medium text-[#F5F0E6] cursor-pointer"
                    >
                      {t.create.changePhoto}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl(undefined)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/[0.1] hover:border-[#E87A7A]/50 text-xs font-medium text-[#B8C0D0] hover:text-[#E87A7A] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.create.removePhoto}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <p className="mt-5 text-xs text-[#7E8799]">{t.create.skipPhotoNote}</p>
          </div>
        )}

        {/* STEP 4: 3D CAT ATELIER + LIVE 3D TURNTABLE */}
        {step === 4 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-editorial text-2xl md:text-3xl font-medium text-[#F5F0E6]">
                  {t.create.step4Heading}
                </h2>
                <p className="mt-1.5 text-sm text-[#9BA3B4]">{t.create.step4Desc}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleInspireMe}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121A2C] hover:bg-[#1A253D] border border-white/[0.1] text-xs font-medium text-[#E2B46D] transition-colors cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{t.catMorph.inspireMe}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const preset =
                      CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
                    setFurColor(preset.primaryColor);
                    setCatMorph(getDefaultCatMorph(presetId));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/[0.1] hover:border-white/[0.24] text-xs font-medium text-[#A6AEC0] hover:text-[#F5F0E6] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.catMorph.resetMorph}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left Column: Starting Presets + 4-Tab 3D Cat Atelier */}
              <div className="lg:col-span-7 space-y-5">
                {/* 6 Starting Preset Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {CAT_PRESETS.map((preset) => {
                    const selected = presetId === preset.id;
                    const meta = t.catPresets[preset.id];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setPresetId(preset.id);
                          setFurColor(preset.primaryColor);
                          setCatMorph(getDefaultCatMorph(preset.id));
                        }}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#121A2D] border-[#E2B46D]'
                            : 'bg-[#0C111E] border-white/[0.08] hover:border-white/[0.2]'
                        }`}
                      >
                        <CatPresetEmblem
                          presetId={preset.id}
                          className="w-11 h-11 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-editorial text-lg font-semibold text-[#F5F0E6] truncate">
                            {meta.name}
                          </div>
                          <div className="text-[11px] text-[#8E97A8] truncate">
                            {meta.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 4-Tab 3D Cat Atelier */}
                <div className="rounded-xl bg-[#0C111E] border border-white/[0.08] overflow-hidden">
                  <div className="px-5 pt-4 pb-3 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#E2B46D]" />
                      <span className="text-sm font-medium text-[#F5F0E6]">
                        {t.catMorph.toggleTitle}
                      </span>
                    </div>

                    <div
                      role="tablist"
                      aria-label={t.catMorph.toggleTitle}
                      className="flex items-center gap-1 overflow-x-auto"
                    >
                      {(
                        [
                          ['coat', t.catMorph.tabs.coat],
                          ['body', t.catMorph.tabs.body],
                          ['eyes', t.catMorph.tabs.eyes],
                          ['accessories', t.catMorph.tabs.accessories],
                        ] as Array<[AtelierTab, string]>
                      ).map(([tabId, tabLabel]) => {
                        const active = atelierTab === tabId;
                        return (
                          <button
                            key={tabId}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setAtelierTab(tabId)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-[#E2B46D] text-[#0A0D16] font-semibold'
                                : 'text-[#9BA3B4] hover:text-[#F5F0E6] hover:bg-white/[0.05]'
                            }`}
                          >
                            {tabLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-5 space-y-5">
                    {/* TAB 1: COAT & MARKINGS */}
                    {atelierTab === 'coat' && (
                      <>
                        {/* Coat Shade Swatches + Custom Color Picker */}
                        <div>
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2.5">
                            {t.catMorph.coatColor}
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            {FUR_COLOR_SWATCHES.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                onClick={() => setFurColor(hex)}
                                aria-label={hex}
                                className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                                  furColor.toLowerCase() === hex.toLowerCase()
                                    ? 'border-[#E2B46D] scale-110'
                                    : 'border-white/15 hover:scale-105'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                            <label className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full border border-white/[0.14] bg-[#070B14] text-[11px] text-[#B4BCCB] hover:border-[#E2B46D]/60 cursor-pointer">
                              <input
                                type="color"
                                value={furColor}
                                onChange={(e) => setFurColor(e.target.value)}
                                className="w-4 h-4 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                              />
                              <span>{t.catMorph.customColor}</span>
                            </label>
                          </div>
                        </div>

                        {/* Coat Pattern */}
                        <div>
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                            {t.catMorph.coatPattern}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {(
                              [
                                ['preset', t.catMorph.patternPreset],
                                ['solid', t.catMorph.patternSolid],
                                ['tabby', t.catMorph.patternTabby],
                                ['bicolor', t.catMorph.patternBicolor],
                                ['calico', t.catMorph.patternCalico],
                                ['pointed', t.catMorph.patternPointed],
                              ] as Array<[CatCoatPattern, string]>
                            ).map(([val, lbl]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, coatPattern: val }))
                                }
                                className={`py-2 px-1.5 rounded-lg border text-[11px] font-medium transition-colors truncate cursor-pointer ${
                                  catMorph.coatPattern === val
                                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                    : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Fur Fluffiness + White Socks */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                              {t.catMorph.furFluff}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  ['short', t.catMorph.fluffShort],
                                  ['plush', t.catMorph.fluffPlush],
                                  ['long', t.catMorph.fluffLong],
                                ] as Array<[CatFurFluff, string]>
                              ).map(([val, lbl]) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() =>
                                    setCatMorph((prev) => ({ ...prev, furFluff: val }))
                                  }
                                  className={`py-2 px-1.5 rounded-lg border text-[11px] font-medium transition-colors truncate cursor-pointer ${
                                    catMorph.furFluff === val
                                      ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                      : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                              {t.catMorph.pawSocks}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setCatMorph((prev) => ({
                                  ...prev,
                                  pawSocks: !prev.pawSocks,
                                }))
                              }
                              aria-pressed={catMorph.pawSocks}
                              className={`w-full py-2 px-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                catMorph.pawSocks
                                  ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                  : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                              }`}
                            >
                              <span className="text-[11px] truncate">
                                {t.catMorph.pawSocksDesc}
                              </span>
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                                  catMorph.pawSocks
                                    ? 'bg-[#E2B46D] text-[#0A0D16]'
                                    : 'border border-white/25'
                                }`}
                              >
                                {catMorph.pawSocks && <Check className="w-3 h-3" />}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Face Marking */}
                        <div>
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                            {t.catMorph.faceMarking}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                            {(
                              [
                                ['none', t.catMorph.markingNone],
                                ['blaze', t.catMorph.markingBlaze],
                                ['forehead-m', t.catMorph.markingForeheadM],
                                ['beauty-mark', t.catMorph.markingBeautyMark],
                                ['cheeks-blush', t.catMorph.markingBlush],
                              ] as Array<[CatFaceMarking, string]>
                            ).map(([val, lbl]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, faceMarking: val }))
                                }
                                className={`py-2 px-1.5 rounded-lg border text-[11px] font-medium transition-colors truncate cursor-pointer ${
                                  catMorph.faceMarking === val
                                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                    : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* TAB 2: BODY, EARS & TAIL */}
                    {atelierTab === 'body' && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <div>
                            <div className="flex items-center justify-between text-xs mb-2">
                              <span className="font-medium text-[#C8CDD8]">
                                {t.catMorph.chubbiness}
                              </span>
                              <span className="text-[#9BA3B4] tabular-nums">
                                {Math.round(catMorph.chubbiness * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.85}
                              max={1.22}
                              step={0.01}
                              value={catMorph.chubbiness}
                              onChange={(e) =>
                                setCatMorph((prev) => ({
                                  ...prev,
                                  chubbiness: parseFloat(e.target.value),
                                }))
                              }
                              className="w-full accent-[#E2B46D] cursor-pointer"
                            />
                            <div className="flex justify-between text-[11px] text-[#7E8799] mt-1">
                              <span>{t.catMorph.slender}</span>
                              <span>{t.catMorph.plump}</span>
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between text-xs mb-2">
                              <span className="font-medium text-[#C8CDD8]">
                                {t.catMorph.earScale}
                              </span>
                              <span className="text-[#9BA3B4] tabular-nums">
                                {Math.round(catMorph.earScale * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.84}
                              max={1.24}
                              step={0.01}
                              value={catMorph.earScale}
                              onChange={(e) =>
                                setCatMorph((prev) => ({
                                  ...prev,
                                  earScale: parseFloat(e.target.value),
                                }))
                              }
                              className="w-full accent-[#E2B46D] cursor-pointer"
                            />
                            <div className="flex justify-between text-[11px] text-[#7E8799] mt-1">
                              <span>{t.catMorph.earSmall}</span>
                              <span>{t.catMorph.earLarge}</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                              {t.catMorph.earStyle}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  ['pointed', t.catMorph.earPointed],
                                  ['rounded', t.catMorph.earRounded],
                                  ['folded', t.catMorph.earFolded],
                                ] as Array<[CatEarStyle, string]>
                              ).map(([val, lbl]) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() =>
                                    setCatMorph((prev) => ({ ...prev, earStyle: val }))
                                  }
                                  className={`py-2.5 px-1.5 rounded-lg border text-[11px] font-medium transition-colors truncate cursor-pointer ${
                                    catMorph.earStyle === val
                                      ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                      : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                              {t.catMorph.tailStyle}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  ['curved', t.catMorph.tailCurved],
                                  ['fluffy', t.catMorph.tailFluffy],
                                  ['bobtail', t.catMorph.tailBobtail],
                                ] as Array<[CatTailStyle, string]>
                              ).map(([val, lbl]) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() =>
                                    setCatMorph((prev) => ({ ...prev, tailStyle: val }))
                                  }
                                  className={`py-2.5 px-1.5 rounded-lg border text-[11px] font-medium transition-colors truncate cursor-pointer ${
                                    catMorph.tailStyle === val
                                      ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                      : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {/* TAB 3: EYES & EXPRESSION */}
                    {atelierTab === 'eyes' && (
                      <>
                        <div>
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                            {t.catMorph.eyeStyle}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {(
                              [
                                ['round', t.catMorph.eyeRound],
                                ['almond', t.catMorph.eyeAlmond],
                                ['sleepy', t.catMorph.eyeSleepy],
                                ['starry', t.catMorph.eyeStarry],
                              ] as Array<[CatEyeStyle, string]>
                            ).map(([val, lbl]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, eyeStyle: val }))
                                }
                                className={`py-2.5 px-2 rounded-lg border text-xs font-medium transition-colors truncate cursor-pointer ${
                                  catMorph.eyeStyle === val
                                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                    : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#C8CDD8]">
                              {t.catMorph.leftEye}
                            </span>
                            {catMorph.leftEyeColor.toLowerCase() !==
                              catMorph.rightEyeColor.toLowerCase() && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({
                                    ...prev,
                                    rightEyeColor: prev.leftEyeColor,
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[11px] text-[#E2B46D] hover:underline cursor-pointer"
                              >
                                <Link2 className="w-3 h-3" />
                                <span>{t.catMorph.syncEyes}</span>
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            {EYE_COLOR_SWATCHES.map((hex) => (
                              <button
                                key={`L-${hex}`}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, leftEyeColor: hex }))
                                }
                                aria-label={`${t.catMorph.leftEye} ${hex}`}
                                className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                                  catMorph.leftEyeColor.toLowerCase() === hex.toLowerCase()
                                    ? 'border-[#E2B46D] scale-110'
                                    : 'border-white/15 hover:scale-105'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>

                          <div>
                            <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                              {t.catMorph.rightEye}
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              {EYE_COLOR_SWATCHES.map((hex) => (
                                <button
                                  key={`R-${hex}`}
                                  type="button"
                                  onClick={() =>
                                    setCatMorph((prev) => ({ ...prev, rightEyeColor: hex }))
                                  }
                                  aria-label={`${t.catMorph.rightEye} ${hex}`}
                                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                                    catMorph.rightEyeColor.toLowerCase() === hex.toLowerCase()
                                      ? 'border-[#E2B46D] scale-110'
                                      : 'border-white/15 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-white/[0.06]">
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                            {t.catMorph.noseColor}
                          </div>
                          <div className="flex items-center gap-2.5">
                            {NOSE_COLOR_SWATCHES.map((hex) => (
                              <button
                                key={`N-${hex}`}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, noseColor: hex }))
                                }
                                aria-label={`${t.catMorph.noseColor} ${hex}`}
                                className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                                  catMorph.noseColor.toLowerCase() === hex.toLowerCase()
                                    ? 'border-[#E2B46D] scale-110'
                                    : 'border-white/15 hover:scale-105'
                                }`}
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* TAB 4: HEADWEAR & NECK ACCESSORIES */}
                    {atelierTab === 'accessories' && (
                      <>
                        <div>
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                            {t.catMorph.headwear}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {(
                              [
                                ['none', t.catMorph.headNone],
                                ['flower', t.catMorph.headFlower],
                                ['beret', t.catMorph.headBeret],
                                ['crown', t.catMorph.headCrown],
                                ['leaf', t.catMorph.headLeaf],
                                ['halo', t.catMorph.headHalo],
                              ] as Array<[CatHeadwear, string]>
                            ).map(([val, lbl]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, headwear: val }))
                                }
                                className={`py-2 px-1.5 rounded-lg border text-[11px] font-medium transition-colors truncate cursor-pointer ${
                                  catMorph.headwear === val
                                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                    : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                            {t.catMorph.neckAccessory}
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {(
                              [
                                ['collar', t.catMorph.neckCollar],
                                ['scarf', t.catMorph.neckScarf],
                                ['bowtie', t.catMorph.neckBowtie],
                                ['none', t.catMorph.neckNone],
                              ] as Array<[CatNeckAccessory, string]>
                            ).map(([val, lbl]) => (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setCatMorph((prev) => ({ ...prev, neckAccessory: val }))
                                }
                                className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors truncate cursor-pointer ${
                                  catMorph.neckAccessory === val
                                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                                    : 'bg-[#070B14] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/[0.06]">
                          <div>
                            <div className="text-xs font-medium text-[#C8CDD8] mb-2">
                              {t.catMorph.collarColor}
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              {COLLAR_COLOR_SWATCHES.map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() =>
                                    setCatMorph((prev) => ({ ...prev, collarColor: hex }))
                                  }
                                  aria-label={hex}
                                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                                    catMorph.collarColor.toLowerCase() === hex.toLowerCase()
                                      ? 'border-[#E2B46D] scale-110'
                                      : 'border-white/15 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>

                          {catMorph.neckAccessory === 'collar' && (
                            <label className="inline-flex items-center gap-2 text-xs text-[#C8CDD8] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={catMorph.hasBell}
                                onChange={(e) =>
                                  setCatMorph((prev) => ({
                                    ...prev,
                                    hasBell: e.target.checked,
                                  }))
                                }
                                className="accent-[#E2B46D] w-3.5 h-3.5 cursor-pointer"
                              />
                              <span>{t.catMorph.hasBell}</span>
                            </label>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Sticky Live 3D Cat Preview Turntable + Structured Cat Model Actions */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col rounded-xl overflow-hidden border border-white/[0.09] bg-[#0B101C]">
                <div className="relative h-[340px] sm:h-[380px]">
                  <CatTurntableViewport
                    presetId={presetId}
                    furColor={furColor}
                    morph={catMorph}
                    className="w-full h-full"
                  />
                </div>
                <div className="px-4 py-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#9BA3B4]">
                  <span className="text-[#F5F0E6] font-medium truncate">
                    {name || t.catPresets[presetId].name}
                    {nickname ? ` · ${nickname}` : ''}
                  </span>
                  <span className="shrink-0">{t.create.livePreviewLabel}</span>
                </div>

                {/* Structured Cat Blueprint Import / Export Footer */}
                <div className="px-4 py-3 border-t border-white/[0.07] bg-[#080C15] space-y-2.5">
                  <input
                    ref={catModelInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      handleImportCatModel(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => catModelInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#11182A] hover:bg-[#19233B] border border-white/[0.09] text-[11px] font-medium text-[#E5DFD3] transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#E2B46D]" />
                      <span>{t.catMorph.importCatJson}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadCatModelJson(buildDraftCat())}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#11182A] hover:bg-[#19233B] border border-white/[0.09] text-[11px] font-medium text-[#E5DFD3] transition-colors cursor-pointer"
                    >
                      <FileJson className="w-3.5 h-3.5 text-[#E2B46D]" />
                      <span>{t.catMorph.exportCatJson}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportCatGlb}
                      disabled={exportingGlb}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#11182A] hover:bg-[#19233B] disabled:opacity-60 border border-white/[0.09] text-[11px] font-medium text-[#E5DFD3] transition-colors cursor-pointer"
                    >
                      {exportingGlb ? (
                        <Loader2 className="w-3.5 h-3.5 text-[#E2B46D] animate-spin" />
                      ) : (
                        <Box className="w-3.5 h-3.5 text-[#E2B46D]" />
                      )}
                      <span>
                        {exportingGlb ? t.models.exporting : t.catMorph.exportCatGlb}
                      </span>
                    </button>
                  </div>

                  {modelFeedback && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#E2B46D]">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{modelFeedback}</span>
                    </div>
                  )}
                  {modelError && (
                    <div className="text-[11px] text-[#E87A7A]">{modelError}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FOOTER NAVIGATION BUTTONS */}
        <div className="mt-10 pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/[0.12] hover:border-white/[0.25] text-sm font-medium text-[#D4D8E2] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.create.back}</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>{step === 4 ? t.create.enterStudio : t.create.continue}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
