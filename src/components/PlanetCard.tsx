import { useEffect, useState } from 'react';
import { Heart, Pencil, Trash2 } from 'lucide-react';
import { CatPlanetRecord, Language } from '../types/catPlanet';
import { THEME_THUMBNAILS } from '../data/presets';
import { getTranslations } from '../i18n/translations';

interface PlanetCardProps {
  planet: CatPlanetRecord;
  language: Language;
  liked: boolean;
  onOpen: (planet: CatPlanetRecord) => void;
  onToggleLike?: (planetId: string) => void;
  onEdit?: (planet: CatPlanetRecord) => void;
  onDelete?: (planet: CatPlanetRecord) => void;
}

export function PlanetCard({
  planet,
  language,
  liked,
  onOpen,
  onToggleLike,
  onEdit,
  onDelete,
}: PlanetCardProps) {
  const t = getTranslations(language);
  const themeThumb = THEME_THUMBNAILS[planet.design.theme];
  const primarySrc =
    planet.thumbnailUrl && !planet.thumbnailUrl.startsWith('/src/assets/')
      ? planet.thumbnailUrl
      : themeThumb;

  const [activeSrc, setActiveSrc] = useState(primarySrc);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setActiveSrc(primarySrc);
    setImgError(false);
  }, [primarySrc]);

  const displayPlanetName =
    language === 'zh' && planet.planetNameZh
      ? planet.planetNameZh
      : planet.planetName;
  const themeLabel = t.themes[planet.design.theme].short;
  const likeCount = planet.likes + (liked ? 1 : 0);

  return (
    <article className="group flex flex-col bg-[#0D121F] border border-white/[0.07] rounded-xl overflow-hidden transition-colors duration-200 hover:border-[#E2B46D]/35">
      {/* Clickable Thumbnail Frame */}
      <button
        type="button"
        onClick={() => onOpen(planet)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#080B14] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E2B46D]/70"
      >
        {!imgError ? (
          <img
            src={activeSrc}
            alt={`${displayPlanetName} — ${planet.cat.name}`}
            referrerPolicy="no-referrer"
            onError={() => {
              if (activeSrc !== themeThumb) {
                setActiveSrc(themeThumb);
              } else {
                setImgError(true);
              }
            }}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#131B2E] to-[#080B14] p-6 text-center">
            <div
              className="w-16 h-16 rounded-full mb-3 border border-white/15"
              style={{ backgroundColor: planet.design.terrainColor }}
            />
            <span className="font-editorial text-xl text-[#F2EDE4]">
              {displayPlanetName}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0D121F] via-[#0D121F]/40 to-transparent"
        />
      </button>

      {/* Editorial Card Body — zero pills, clean unboxed metadata */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onOpen(planet)}
            className="block text-left cursor-pointer group/title focus-visible:outline-none"
          >
            <h3 className="font-editorial text-[24px] leading-tight font-semibold text-[#F5F0E6] group-hover/title:text-[#E2B46D] transition-colors">
              {displayPlanetName}
            </h3>
          </button>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9BA3B4]">
            <span className="text-[#DDD6C8] font-medium">{planet.cat.name}</span>
            <span aria-hidden="true">·</span>
            <span>{themeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t.planetView.byCreator} {planet.creatorName}
            </span>
          </div>
        </div>

        {/* Footer Actions Row */}
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(planet)}
            className="text-xs font-medium text-[#E2B46D] hover:text-[#F2C98A] transition-colors whitespace-nowrap cursor-pointer"
          >
            {onEdit ? t.collection.open3d : t.explore.visitPlanet} →
          </button>

          <div className="flex items-center gap-1.5">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(planet)}
                title={t.collection.edit}
                aria-label={t.collection.edit}
                className="p-2 rounded-md text-[#9BA3B4] hover:text-[#F5F0E6] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(planet)}
                title={t.collection.delete}
                aria-label={t.collection.delete}
                className="p-2 rounded-md text-[#9BA3B4] hover:text-[#E87A7A] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onToggleLike && (
              <button
                type="button"
                onClick={() => onToggleLike(planet.id)}
                aria-pressed={liked}
                aria-label="Like planet"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs tabular-nums transition-colors cursor-pointer ${
                  liked
                    ? 'text-[#E8848A] bg-[#E8848A]/10'
                    : 'text-[#9BA3B4] hover:text-[#F5F0E6] hover:bg-white/[0.05]'
                }`}
              >
                <Heart
                  className="w-3.5 h-3.5"
                  fill={liked ? 'currentColor' : 'none'}
                />
                <span>{likeCount}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
