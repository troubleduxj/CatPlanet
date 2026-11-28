import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  CatPlanetRecord,
  Language,
  PlanetThemeId,
} from '../types/catPlanet';
import { PLANET_THEMES } from '../data/presets';
import { getTranslations } from '../i18n/translations';
import { PlanetCard } from '../components/PlanetCard';

interface ExplorePageProps {
  language: Language;
  planets: CatPlanetRecord[];
  likedIds: string[];
  onOpenPlanet: (planet: CatPlanetRecord) => void;
  onToggleLike: (planetId: string) => void;
  onStartCreate: () => void;
}

export function ExplorePage({
  language,
  planets,
  likedIds,
  onOpenPlanet,
  onToggleLike,
  onStartCreate,
}: ExplorePageProps) {
  const t = getTranslations(language);
  const [selectedTheme, setSelectedTheme] = useState<'all' | PlanetThemeId>('all');

  const filtered =
    selectedTheme === 'all'
      ? planets
      : planets.filter((p) => p.design.theme === selectedTheme);

  return (
    <div className="min-h-screen pt-24 pb-24 bg-[#07090F] text-[#F2EDE4]">
      <div className="max-w-[1380px] mx-auto px-5 md:px-8">
        {/* Editorial Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.07]">
          <div className="max-w-xl">
            <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#F8F3EA]">
              {t.explore.title}
            </h1>
            <p className="mt-2.5 text-sm md:text-base text-[#9BA3B4]">
              {t.explore.subtitle}
            </p>
          </div>

          {/* Interactive Theme Filter Bar */}
          <div
            role="tablist"
            aria-label="Filter planets by theme"
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0D121F] border border-white/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedTheme === 'all'}
              onClick={() => setSelectedTheme('all')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTheme === 'all'
                  ? 'bg-[#E2B46D] text-[#0A0D16] font-semibold'
                  : 'text-[#9BA3B4] hover:text-[#F5F0E6]'
              }`}
            >
              {t.explore.allThemes}
            </button>
            {PLANET_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                role="tab"
                aria-selected={selectedTheme === theme.id}
                onClick={() => setSelectedTheme(theme.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTheme === theme.id
                    ? 'bg-[#E2B46D] text-[#0A0D16] font-semibold'
                    : 'text-[#9BA3B4] hover:text-[#F5F0E6]'
                }`}
              >
                {t.themes[theme.id].short}
              </button>
            ))}
          </div>
        </div>

        {/* Planet Grid */}
        {filtered.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((planet) => (
              <PlanetCard
                key={planet.id}
                planet={planet}
                language={language}
                liked={likedIds.includes(planet.id)}
                onOpen={onOpenPlanet}
                onToggleLike={onToggleLike}
              />
            ))}
          </div>
        ) : (
          <div className="mt-16 py-20 px-6 rounded-xl bg-[#0C111E] border border-white/[0.07] text-center">
            <p className="text-sm text-[#9BA3B4]">{t.explore.emptyFilter}</p>
            <button
              type="button"
              onClick={onStartCreate}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.explore.createOne}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
