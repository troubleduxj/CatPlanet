import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CameraPresetId,
  CatPlanetRecord,
  CatProfile,
  Language,
} from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';
import { PlanetViewport, PlanetViewportHandle } from '../components/PlanetViewport';
import { ShareModal } from '../components/ShareModal';
import { PostcardModal } from '../components/PostcardModal';
import { ModelTransferModal } from '../components/ModelTransferModal';
import { CatPresetEmblem } from '../components/CatPresetEmblem';
import { PlanetSoundscapeEngine } from '../utils/soundscape';

interface MyCatPlanetPageProps {
  planet: CatPlanetRecord;
  language: Language;
  creatorName: string;
  isOwned: boolean;
  isSharedLink?: boolean;
  onEditPlanet: (planet: CatPlanetRecord) => void;
  onSaveCopy: (planet: CatPlanetRecord) => void;
  onImportPlanet: (planet: CatPlanetRecord) => void;
  onImportCat: (cat: CatProfile) => void;
  onBack: () => void;
  backLabel: string;
}

const CAMERA_PRESETS: CameraPresetId[] = ['overview', 'cat', 'building', 'pond'];

export function MyCatPlanetPage({
  planet,
  language,
  creatorName,
  isOwned,
  isSharedLink = false,
  onEditPlanet,
  onSaveCopy,
  onImportPlanet,
  onImportCat,
  onBack,
  backLabel,
}: MyCatPlanetPageProps) {
  const t = getTranslations(language);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<PlanetViewportHandle | null>(null);
  const soundEngineRef = useRef<PlanetSoundscapeEngine | null>(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>('overview');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showModelModal, setShowModelModal] = useState(false);
  const [postcardSnapshot, setPostcardSnapshot] = useState<string | null>(null);
  const [showCatCard, setShowCatCard] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedToCollection, setCopiedToCollection] = useState(false);

  const displayPlanetName =
    language === 'zh' && planet.planetNameZh
      ? planet.planetNameZh
      : planet.planetName;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  // Lifecycle for procedural ambient soundscape engine
  useEffect(() => {
    const engine = new PlanetSoundscapeEngine();
    soundEngineRef.current = engine;
    return () => {
      engine.dispose();
      soundEngineRef.current = null;
    };
  }, []);

  // Sync theme if planet changes while sound is playing
  useEffect(() => {
    soundEngineRef.current?.setTheme(planet.design.theme);
  }, [planet.design.theme]);

  // Keyboard shortcut 'H' for Zen Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        setHudVisible((v) => !v);
      }
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const handleToggleSound = () => {
    const engine = soundEngineRef.current;
    if (!engine) return;
    if (soundEnabled) {
      engine.stop();
      setSoundEnabled(false);
    } else {
      engine.start(planet.design.theme);
      setSoundEnabled(true);
      showToast(t.soundscape.ambientActive);
    }
  };

  const handleCatClick = () => {
    if (soundEnabled) {
      soundEngineRef.current?.playGentlePurr();
    }
    showToast(t.soundscape.purrToast.replace('{cat}', planet.cat.name));
  };

  const handleSelectCameraPreset = (preset: CameraPresetId) => {
    setActiveCamera(preset);
    if (preset === 'overview') {
      setAutoRotate(true);
    } else {
      setAutoRotate(false);
    }
    viewportRef.current?.setCameraPreset(preset);
  };

  const handleResetView = () => {
    setActiveCamera('overview');
    setAutoRotate(true);
    viewportRef.current?.resetCamera();
  };

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setHudVisible((v) => !v);
    }
  };

  const handleDownloadRawScreenshot = () => {
    const safeName = planet.planetName
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
      .replace(/(^-|-$)/g, '');
    viewportRef.current?.captureScreenshot(`${safeName || 'cat-planet'}.png`);
    showToast(t.planetView.screenshotSaved);
  };

  const handleOpenPostcardStudio = () => {
    const raw = viewportRef.current?.captureRawDataUrl();
    if (raw) {
      setPostcardSnapshot(raw);
    } else {
      handleDownloadRawScreenshot();
    }
  };

  const handleSaveCopy = () => {
    onSaveCopy(planet);
    setCopiedToCollection(true);
    showToast(t.planetView.savedToCollection);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full bg-[#07090F] overflow-hidden select-none ${
        isFullscreen ? 'h-screen pt-0' : 'h-screen pt-16'
      }`}
    >
      {/* FULL-BLEED INTERACTIVE 3D PLANET VIEWPORT */}
      <div className={`absolute inset-0 z-0 ${isFullscreen ? 'top-0' : 'top-16'}`}>
        <PlanetViewport
          ref={viewportRef}
          cat={planet.cat}
          design={planet.design}
          autoRotate={autoRotate}
          cameraDistance={6.65}
          enableZoom
          onCatClick={handleCatClick}
          className="w-full h-full"
        />
      </div>

      {/* TOP-LEFT EDITORIAL IDENTITY LOCKUP (Zero Pill Clutter) */}
      {hudVisible && (
        <div className="relative z-10 pointer-events-none px-5 md:px-8 pt-5 flex items-start justify-between gap-4">
          <div className="pointer-events-auto max-w-md">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A6AEC0] hover:text-[#E2B46D] transition-colors mb-2.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>

            {isSharedLink && (
              <div className="text-xs text-[#E2B46D] mb-1">
                {t.planetView.sharedBanner}
              </div>
            )}

            <h1 className="font-editorial text-4xl md:text-5xl font-semibold leading-[1.06] text-[#F8F3EA]">
              {displayPlanetName}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#B4BCCB]">
              <span className="text-[#F2EDE4] font-medium">{planet.cat.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.themes[planet.design.theme].name}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {t.planetView.createdOn} {planet.createdAt}
              </span>
            </div>

            <div className="mt-3.5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowCatCard((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B101D]/92 border border-white/[0.1] hover:border-[#E2B46D]/55 text-xs font-medium text-[#E5DFD3] transition-colors cursor-pointer"
              >
                {planet.cat.photoDataUrl ? (
                  <img
                    src={planet.cat.photoDataUrl}
                    alt={planet.cat.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <Info className="w-3.5 h-3.5 text-[#E2B46D]" />
                )}
                <span>{t.planetView.catDetails}</span>
              </button>

              {!isOwned && !copiedToCollection && (
                <button
                  type="button"
                  onClick={handleSaveCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B101D]/92 border border-white/[0.1] hover:border-[#E2B46D]/55 text-xs font-medium text-[#E2B46D] transition-colors cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>{t.planetView.saveToCollection}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL CAT PROFILE KEEPSAKE DRAWER */}
      {hudVisible && showCatCard && (
        <div className="fixed top-48 left-5 md:left-8 z-20 w-[min(340px,90vw)] bg-[#0B101D]/95 border border-white/[0.11] rounded-xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {planet.cat.photoDataUrl ? (
                <img
                  src={planet.cat.photoDataUrl}
                  alt={planet.cat.name}
                  className="w-14 h-14 rounded-lg object-cover border border-white/15 shrink-0"
                />
              ) : (
                <CatPresetEmblem presetId={planet.cat.presetId} className="w-14 h-14 shrink-0" />
              )}
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#F5F0E6]">
                  {planet.cat.name}
                  {planet.cat.nickname && (
                    <span className="ml-2 text-sm font-sans font-normal text-[#E2B46D]">
                      “{planet.cat.nickname}”
                    </span>
                  )}
                </h2>
                <div className="text-xs text-[#9BA3B4]">
                  {planet.cat.type === 'real'
                    ? t.planetView.realCatBadge
                    : t.planetView.virtualCatBadge}
                  {planet.cat.breed ? ` · ${planet.cat.breed}` : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCatCard(false)}
              aria-label="Close cat profile"
              className="p-1.5 rounded text-[#8D96A8] hover:text-[#F5F0E6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/[0.07] space-y-2 text-xs text-[#B4BCCB]">
            <div className="flex items-center justify-between">
              <span className="text-[#858E9F]">{t.create.personalityLabel}</span>
              <span className="text-[#F2EDE4]">{t.personalities[planet.cat.personality]}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#858E9F]">{t.studio.buildingLabel}</span>
              <span className="text-[#F2EDE4]">{t.buildings[planet.design.building]}</span>
            </div>
            {planet.cat.birthday && (
              <div className="flex items-center justify-between">
                <span className="text-[#858E9F]">{t.create.birthdayLabel}</span>
                <span className="text-[#F2EDE4] tabular-nums">{planet.cat.birthday}</span>
              </div>
            )}
            {planet.cat.favoriteThings && planet.cat.favoriteThings.length > 0 && (
              <div className="pt-1">
                <div className="text-[#858E9F] mb-1.5">{t.create.habitsLabel}</div>
                <div className="text-[#F2EDE4] leading-relaxed">
                  {planet.cat.favoriteThings
                    .map((h) => t.habits[h])
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            )}
          </div>

          {planet.cat.description && (
            <p className="mt-3.5 pt-3.5 border-t border-white/[0.07] text-xs leading-relaxed text-[#C6C1B8]">
              {planet.cat.description}
            </p>
          )}
        </div>
      )}

      {/* SUBTLE FEEDBACK TOAST */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 right-5 md:right-8 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#121A2C] border border-[#E2B46D]/45 text-xs font-medium text-[#F5F0E6]"
        >
          <Check className="w-3.5 h-3.5 text-[#E2B46D]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setHudVisible((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg bg-[#0B101D]/92 border border-b-0 border-white/[0.1] text-xs font-medium text-[#C8CDD8] hover:text-[#E2B46D] transition-colors cursor-pointer"
        >
          {hudVisible ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{t.planetView.hideHud}</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>{t.planetView.showHud}</span>
            </>
          )}
        </button>

        {hudVisible && (
          <div className="pointer-events-auto w-full bg-[#0B101D]/95 border border-white/[0.1] rounded-xl overflow-hidden">
            {/* Row 1: Cinematic Camera Presets + Ambient Soundscape Toggle */}
            <div className="px-3.5 py-2 border-b border-white/[0.07] flex items-center justify-between gap-2 overflow-x-auto">
              <div
                role="tablist"
                aria-label="Camera angle presets"
                className="flex items-center gap-1"
              >
                {CAMERA_PRESETS.map((preset) => {
                  const active = activeCamera === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectCameraPreset(preset)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#E2B46D] text-[#0A0D16] font-semibold'
                          : 'text-[#A6AEC0] hover:text-[#F5F0E6] hover:bg-white/[0.05]'
                      }`}
                    >
                      {t.cameraPresets[preset]}
                    </button>
                  );
                })}
              </div>

              {/* Ambient Soundscape Toggle */}
              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundEnabled}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  soundEnabled
                    ? 'bg-[#E2B46D]/16 border-[#E2B46D]/60 text-[#E2B46D]'
                    : 'bg-[#101726] border-white/[0.09] text-[#A6AEC0] hover:text-[#F5F0E6]'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>
                  {soundEnabled ? t.soundscape.soundOn : t.soundscape.soundOff}
                </span>
              </button>
            </div>

            {/* Row 2: Camera Fine Controls & Keepsake Actions */}
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => viewportRef.current?.zoomBy(0.85)}
                  title={t.planetView.zoomIn}
                  aria-label={t.planetView.zoomIn}
                  className="p-2 rounded-lg text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => viewportRef.current?.zoomBy(1.16)}
                  title={t.planetView.zoomOut}
                  aria-label={t.planetView.zoomOut}
                  className="p-2 rounded-lg text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title={t.planetView.resetView}
                  aria-label={t.planetView.resetView}
                  className="p-2 rounded-lg text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  aria-pressed={autoRotate}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    autoRotate
                      ? 'bg-[#E2B46D]/16 text-[#E2B46D]'
                      : 'text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06]'
                  }`}
                >
                  {autoRotate ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{t.planetView.autoOrbit}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  title={
                    isFullscreen ? t.planetView.exitFullscreen : t.planetView.fullscreen
                  }
                  aria-label={
                    isFullscreen ? t.planetView.exitFullscreen : t.planetView.fullscreen
                  }
                  className="p-2 rounded-lg text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 ml-auto sm:ml-0">
                <button
                  type="button"
                  onClick={() => setShowModelModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141C2E] hover:bg-[#1B263D] border border-white/[0.08] text-xs font-medium text-[#E5DFD3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5 text-[#E2B46D]" />
                  <span>{t.models.button}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenPostcardStudio}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141C2E] hover:bg-[#1B263D] border border-white/[0.08] text-xs font-medium text-[#E5DFD3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#E2B46D]" />
                  <span>{t.postcard.button}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141C2E] hover:bg-[#1B263D] border border-white/[0.08] text-xs font-medium text-[#E5DFD3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#E2B46D]" />
                  <span>{t.planetView.share}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onEditPlanet(planet)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isOwned ? t.planetView.edit : t.planetView.remix}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SHARE DIALOG */}
      {showShareModal && (
        <ShareModal
          planet={planet}
          language={language}
          onDownloadSnapshot={handleDownloadRawScreenshot}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* STRUCTURED 3D MODELS MODAL */}
      {showModelModal && (
        <ModelTransferModal
          mode="full"
          planet={planet}
          language={language}
          creatorName={creatorName}
          onImportPlanet={onImportPlanet}
          onImportCat={onImportCat}
          onClose={() => setShowModelModal(false)}
        />
      )}

      {/* EDITORIAL POSTCARD STUDIO MODAL */}
      {postcardSnapshot && (
        <PostcardModal
          planet={planet}
          language={language}
          snapshotDataUrl={postcardSnapshot}
          onDownloadRawSnapshot={handleDownloadRawScreenshot}
          onClose={() => setPostcardSnapshot(null)}
        />
      )}
    </div>
  );
}
