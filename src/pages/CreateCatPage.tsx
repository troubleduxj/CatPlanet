import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Cat,
  ImagePlus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CatGender,
  CatPersonality,
  CatPresetId,
  CatProfile,
  CatType,
  Language,
} from '../types/catPlanet';
import { CAT_PRESETS, FUR_COLOR_SWATCHES } from '../data/presets';
import { getTranslations } from '../i18n/translations';
import { compressImageFile } from '../utils/storage';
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

export function CreateCatPage({
  language,
  initialCat,
  onComplete,
  onCancel,
}: CreateCatPageProps) {
  const t = getTranslations(language);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [catType, setCatType] = useState<CatType>(initialCat?.type ?? 'real');
  const [name, setName] = useState(initialCat?.name ?? '');
  const [breed, setBreed] = useState(initialCat?.breed ?? '');
  const [gender, setGender] = useState<CatGender>(initialCat?.gender ?? 'unspecified');
  const [birthday, setBirthday] = useState(initialCat?.birthday ?? '');
  const [personality, setPersonality] = useState<CatPersonality>(
    initialCat?.personality ?? 'gentle'
  );
  const [furColor, setFurColor] = useState(initialCat?.furColor ?? FUR_COLOR_SWATCHES[0]);
  const [description, setDescription] = useState(initialCat?.description ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(
    initialCat?.photoDataUrl
  );
  const [presetId, setPresetId] = useState<CatPresetId>(
    initialCat?.presetId ?? 'orange-tabby'
  );
  const [nameError, setNameError] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const stepLabels = [
    t.create.steps.type,
    t.create.steps.info,
    t.create.steps.photo,
    t.create.steps.appearance,
  ];

  const handleFileSelected = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageFile(file, 520);
      setPhotoDataUrl(compressed);
    } catch {
      // ignore invalid file
    }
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
      const finalCat: CatProfile = {
        id: initialCat?.id ?? `cat-${Date.now()}`,
        type: catType,
        name: name.trim() || (language === 'zh' ? '小星' : 'Mochi'),
        breed: breed.trim(),
        gender,
        birthday,
        personality,
        furColor,
        description: description.trim(),
        photoDataUrl,
        presetId,
      };
      onComplete(finalCat);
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
                    if (num <= step || (num === 3 && name.trim())) {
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
                <span className="block text-xs font-medium text-[#C8CDD8] mb-2">
                  {t.create.genderLabel}
                </span>
                <div className="grid grid-cols-3 gap-2">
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
                        furColor === hex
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

        {/* STEP 4: CHOOSE A CAT APPEARANCE + LIVE 3D TURNTABLE */}
        {step === 4 && (
          <div>
            <h2 className="font-editorial text-2xl md:text-3xl font-medium text-[#F5F0E6]">
              {t.create.step4Heading}
            </h2>
            <p className="mt-1.5 text-sm text-[#9BA3B4] mb-7">{t.create.step4Desc}</p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              {/* 6 Crafted Preset Cards */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      }}
                      className={`p-4 rounded-xl border text-left flex items-center gap-4 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#121A2D] border-[#E2B46D]'
                          : 'bg-[#0C111E] border-white/[0.08] hover:border-white/[0.2]'
                      }`}
                    >
                      <CatPresetEmblem presetId={preset.id} className="w-14 h-14 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-editorial text-xl font-semibold text-[#F5F0E6] truncate">
                          {meta.name}
                        </div>
                        <div className="mt-0.5 text-xs text-[#9BA3B4] line-clamp-2">
                          {meta.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Live 3D Cat Preview Turntable */}
              <div className="lg:col-span-5 flex flex-col rounded-xl overflow-hidden border border-white/[0.09] bg-[#0B101C] min-h-[340px]">
                <div className="flex-1 relative min-h-[290px]">
                  <CatTurntableViewport
                    presetId={presetId}
                    furColor={furColor}
                    className="w-full h-full"
                  />
                </div>
                <div className="px-4 py-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#9BA3B4]">
                  <span className="text-[#F5F0E6] font-medium">
                    {name || t.catPresets[presetId].name}
                  </span>
                  <span>{t.create.livePreviewLabel}</span>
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
