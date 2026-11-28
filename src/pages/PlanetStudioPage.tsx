import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BuildingId,
  CatPlanetRecord,
  CatProfile,
  DecorationId,
  Language,
  LightingMoodId,
  PlanetDesign,
  PlanetThemeId,
  TimeOfDayId,
} from '../types/catPlanet';
import {
  ALL_BUILDINGS,
  ALL_DECORATIONS,
  ALL_LIGHTING,
  ALL_TIMES,
  getThemeDefaults,
  PLANET_THEMES,
} from '../data/presets';
import { getTranslations } from '../i18n/translations';
import { PlanetViewport, PlanetViewportHandle } from '../components/PlanetViewport';
import { PlanetSoundscapeEngine } from '../utils/soundscape';

interface PlanetStudioPageProps {
  language: Language;
  cat: CatProfile;
  initialDesign?: PlanetDesign;
  initialPlanetName?: string;
  editingPlanetId?: string;
  creatorName: string;
  onSave: (record: CatPlanetRecord) => void;
  onCancel: () => void;
}

type StudioTab = 'theme' | 'terrain' | 'building' | 'decor';

export function PlanetStudioPage({
  language,
  cat,
  initialDesign,
  initialPlanetName,
  editingPlanetId,
  creatorName,
  onSave,
  onCancel,
}: PlanetStudioPageProps) {
  const t = getTranslations(language);
  const viewportRef = useRef<PlanetViewportHandle | null>(null);

  const defaultPlanetTitle =
    initialPlanetName ||
    (language === 'zh' ? `${cat.name}的微光星球` : `${cat.name}’s Little World`);

  const [planetName, setPlanetName] = useState(defaultPlanetTitle);
  const [design, setDesign] = useState<PlanetDesign>(
    initialDesign ?? {
      theme: 'forest',
      terrainColor: '#4A7845',
      lightingMood: 'warm-golden',
      timeOfDay: 'sunset',
      building: 'cottage',
      decorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
      seed: Math.floor(100 + Math.random() * 899),
    }
  );

  const [activeTab, setActiveTab] = useState<StudioTab>('theme');
  const [dockOpen, setDockOpen] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const soundRef = useRef<PlanetSoundscapeEngine | null>(null);

  useEffect(() => {
    const engine = new PlanetSoundscapeEngine();
    soundRef.current = engine;
    return () => {
      engine.dispose();
      soundRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundRef.current?.setTheme(design.theme);
  }, [design.theme]);

  const handleToggleSound = () => {
    if (!soundRef.current) return;
    if (soundEnabled) {
      soundRef.current.stop();
      setSoundEnabled(false);
    } else {
      soundRef.current.start(design.theme);
      setSoundEnabled(true);
    }
  };

  const currentThemeDefaults = getThemeDefaults(design.theme);

  const handleSelectTheme = (themeId: PlanetThemeId) => {
    const defaults = getThemeDefaults(themeId);
    setDesign((prev) => ({
      ...prev,
      theme: themeId,
      terrainColor: defaults.defaultTerrainColor,
      lightingMood: defaults.defaultLighting,
      timeOfDay: defaults.defaultTime,
      building: defaults.defaultBuilding,
      decorations: [...defaults.defaultDecorations],
    }));
  };

  const handleToggleDecoration = (deco: DecorationId) => {
    setDesign((prev) => {
      const exists = prev.decorations.includes(deco);
      return {
        ...prev,
        decorations: exists
          ? prev.decorations.filter((d) => d !== deco)
          : [...prev.decorations, deco],
      };
    });
  };

  const handleSave = () => {
    const capturedThumb = viewportRef.current?.captureThumbnailDataUrl() ?? undefined;
    const record: CatPlanetRecord = {
      id: editingPlanetId ?? `planet-${Date.now()}`,
      planetName: planetName.trim() || defaultPlanetTitle,
      creatorName,
      createdAt: new Date().toISOString().slice(0, 10),
      likes: 1,
      isCommunity: false,
      thumbnailUrl: capturedThumb,
      cat,
      design,
    };
    onSave(record);
  };

  const tabs: Array<{ id: StudioTab; label: string }> = [
    { id: 'theme', label: t.studio.tabs.theme },
    { id: 'terrain', label: t.studio.tabs.terrain },
    { id: 'building', label: t.studio.tabs.building },
    { id: 'decor', label: t.studio.tabs.decor },
  ];

  return (
    <div className="relative w-full h-screen pt-16 bg-[#07090F] overflow-hidden select-none">
      {/* FULL-VIEWPORT INTERACTIVE 3D SPHERICAL PLANET */}
      <div className="absolute inset-0 top-16 z-0">
        <PlanetViewport
          ref={viewportRef}
          cat={cat}
          design={design}
          autoRotate={autoRotate}
          cameraDistance={6.9}
          enableZoom
          className="w-full h-full"
        />
      </div>

      {/* TOP-LEFT COMPACT PLANET TITLE & CAT IDENTITY BAR */}
      <div className="relative z-10 pointer-events-none px-5 md:px-8 pt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto bg-[#0A0E19]/90 border border-white/[0.09] rounded-xl px-4 py-3 max-w-sm w-full sm:w-auto">
          <div className="text-[11px] text-[#9BA3B4] mb-1">
            {t.studio.title} · {cat.name}
          </div>
          <input
            type="text"
            value={planetName}
            onChange={(e) => setPlanetName(e.target.value)}
            placeholder={t.studio.planetNamePlaceholder}
            maxLength={40}
            aria-label={t.studio.planetNamePlaceholder}
            className="w-full bg-transparent font-editorial text-2xl font-semibold text-[#F8F3EA] placeholder:text-[#636C7E] focus:outline-none border-b border-transparent focus:border-[#E2B46D]/60 pb-0.5"
          />
        </div>

        {/* TOP-RIGHT COMPACT CAMERA + SAVE ACTIONS */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden sm:flex items-center bg-[#0A0E19]/90 border border-white/[0.09] rounded-lg p-1 gap-0.5">
            <button
              type="button"
              onClick={() => viewportRef.current?.zoomBy(0.86)}
              title={t.planetView.zoomIn}
              aria-label={t.planetView.zoomIn}
              className="p-2 rounded text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => viewportRef.current?.zoomBy(1.16)}
              title={t.planetView.zoomOut}
              aria-label={t.planetView.zoomOut}
              className="p-2 rounded text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => viewportRef.current?.resetCamera()}
              title={t.studio.resetCamera}
              aria-label={t.studio.resetCamera}
              className="p-2 rounded text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              title={t.studio.autoRotate}
              aria-label={t.studio.autoRotate}
              className={`p-2 rounded transition-colors cursor-pointer ${
                autoRotate
                  ? 'text-[#E2B46D] bg-[#E2B46D]/12'
                  : 'text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06]'
              }`}
            >
              {autoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              title={soundEnabled ? t.soundscape.soundOn : t.soundscape.soundOff}
              aria-label={soundEnabled ? t.soundscape.soundOn : t.soundscape.soundOff}
              aria-pressed={soundEnabled}
              className={`p-2 rounded transition-colors cursor-pointer ${
                soundEnabled
                  ? 'text-[#E2B46D] bg-[#E2B46D]/12'
                  : 'text-[#C8CDD8] hover:text-[#F5F0E6] hover:bg-white/[0.06]'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2.5 rounded-lg bg-[#0A0E19]/90 border border-white/[0.1] hover:border-white/[0.25] text-xs font-medium text-[#C8CDD8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.studio.cancelEdit}
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{editingPlanetId ? t.studio.updatePlanet : t.studio.savePlanet}</span>
          </button>
        </div>
      </div>

      {/* UNIFIED COLLAPSIBLE BOTTOM STUDIO DOCK (100% Unobstructed Central 3D Planet) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg bg-[#0B101D]/94 border border-b-0 border-white/[0.1] text-xs font-medium text-[#D4D8E2] hover:text-[#E2B46D] transition-colors cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{t.studio.hidePanel}</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>{t.studio.showPanel}</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full bg-[#0B101D]/95 border border-white/[0.1] rounded-xl overflow-hidden">
            {/* Tab Strip */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/[0.07] overflow-x-auto">
              <div className="flex items-center gap-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-[#E2B46D] text-[#0A0D16] font-semibold'
                        : 'text-[#9BA3B4] hover:text-[#F5F0E6] hover:bg-white/[0.05]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Mobile quick camera buttons */}
              <div className="flex sm:hidden items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => viewportRef.current?.resetCamera()}
                  aria-label={t.studio.resetCamera}
                  className="p-1.5 rounded text-[#C8CDD8]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  aria-label={t.studio.autoRotate}
                  className={`p-1.5 rounded ${autoRotate ? 'text-[#E2B46D]' : 'text-[#C8CDD8]'}`}
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Tab Content Panel */}
            <div className="p-4">
              {activeTab === 'theme' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                  {PLANET_THEMES.map((themeItem) => {
                    const selected = design.theme === themeItem.id;
                    const meta = t.themes[themeItem.id];
                    return (
                      <button
                        key={themeItem.id}
                        type="button"
                        onClick={() => handleSelectTheme(themeItem.id)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#172036] border-[#E2B46D]'
                            : 'bg-[#080C15] border-white/[0.07] hover:border-white/[0.2]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                            style={{ backgroundColor: themeItem.accentHex }}
                          />
                          <span className="text-xs font-semibold text-[#F5F0E6] truncate">
                            {meta.short}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-[#8D96A8] line-clamp-2">
                          {meta.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'terrain' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Terrain Color Swatches */}
                  <div>
                    <div className="text-[11px] font-medium text-[#9BA3B4] mb-2.5">
                      {t.studio.terrainColorLabel}
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {currentThemeDefaults.terrainPalette.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            setDesign((prev) => ({ ...prev, terrainColor: hex }))
                          }
                          aria-label={hex}
                          className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                            design.terrainColor === hex
                              ? 'border-[#E2B46D] scale-110'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Environment Lighting Mood */}
                  <div>
                    <div className="text-[11px] font-medium text-[#9BA3B4] mb-2">
                      {t.studio.lightingLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ALL_LIGHTING.map((mood: LightingMoodId) => (
                        <button
                          key={mood}
                          type="button"
                          onClick={() =>
                            setDesign((prev) => ({ ...prev, lightingMood: mood }))
                          }
                          className={`px-2.5 py-2 rounded-md border text-xs transition-colors truncate cursor-pointer ${
                            design.lightingMood === mood
                              ? 'bg-[#E2B46D]/18 border-[#E2B46D] text-[#F5F0E6] font-medium'
                              : 'bg-[#080C15] border-white/[0.08] text-[#9BA3B4] hover:text-[#F5F0E6]'
                          }`}
                        >
                          {t.lighting[mood]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time of Day */}
                  <div>
                    <div className="text-[11px] font-medium text-[#9BA3B4] mb-2">
                      {t.studio.timeOfDayLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ALL_TIMES.map((tod: TimeOfDayId) => (
                        <button
                          key={tod}
                          type="button"
                          onClick={() =>
                            setDesign((prev) => ({ ...prev, timeOfDay: tod }))
                          }
                          className={`px-2.5 py-2 rounded-md border text-xs transition-colors truncate cursor-pointer ${
                            design.timeOfDay === tod
                              ? 'bg-[#E2B46D]/18 border-[#E2B46D] text-[#F5F0E6] font-medium'
                              : 'bg-[#080C15] border-white/[0.08] text-[#9BA3B4] hover:text-[#F5F0E6]'
                          }`}
                        >
                          {t.timeOfDay[tod]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'building' && (
                <div>
                  <div className="text-[11px] font-medium text-[#9BA3B4] mb-2.5">
                    {t.studio.buildingLabel}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {ALL_BUILDINGS.map((bId: BuildingId) => {
                      const selected = design.building === bId;
                      return (
                        <button
                          key={bId}
                          type="button"
                          onClick={() =>
                            setDesign((prev) => ({ ...prev, building: bId }))
                          }
                          className={`px-3.5 py-3 rounded-lg border text-xs font-medium transition-colors text-center truncate cursor-pointer ${
                            selected
                              ? 'bg-[#172036] border-[#E2B46D] text-[#F5F0E6]'
                              : 'bg-[#080C15] border-white/[0.08] text-[#9BA3B4] hover:text-[#F5F0E6] hover:border-white/[0.2]'
                          }`}
                        >
                          {t.buildings[bId]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'decor' && (
                <div>
                  <div className="text-[11px] font-medium text-[#9BA3B4] mb-2.5">
                    {t.studio.decorationsLabel}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                    {ALL_DECORATIONS.map((deco: DecorationId) => {
                      const active = design.decorations.includes(deco);
                      return (
                        <button
                          key={deco}
                          type="button"
                          onClick={() => handleToggleDecoration(deco)}
                          aria-pressed={active}
                          className={`px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors flex items-center justify-center gap-1.5 truncate cursor-pointer ${
                            active
                              ? 'bg-[#172036] border-[#E2B46D] text-[#F5F0E6]'
                              : 'bg-[#080C15] border-white/[0.08] text-[#9BA3B4] hover:text-[#F5F0E6]'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-[#E2B46D] shrink-0" />}
                          <span className="truncate">{t.decorations[deco]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
