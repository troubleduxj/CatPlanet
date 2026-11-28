import { ArrowRight, Compass, Move3d } from 'lucide-react';
import { CatPlanetRecord, Language } from '../types/catPlanet';
import { COMMUNITY_PLANETS, HERO_SHOWCASE_PLANET } from '../data/presets';
import { getTranslations } from '../i18n/translations';
import { PlanetViewport } from '../components/PlanetViewport';
import { PlanetCard } from '../components/PlanetCard';

interface LandingPageProps {
  language: Language;
  likedIds: string[];
  onStartCreate: () => void;
  onOpenExplore: () => void;
  onOpenPlanet: (planet: CatPlanetRecord) => void;
  onToggleLike: (planetId: string) => void;
}

export function LandingPage({
  language,
  likedIds,
  onStartCreate,
  onOpenExplore,
  onOpenPlanet,
  onToggleLike,
}: LandingPageProps) {
  const t = getTranslations(language);

  return (
    <div className="min-h-screen bg-[#07090F] text-[#F2EDE4]">
      {/* HERO SECTION: Full-bleed live interactive 3D miniature Cat Planet */}
      <section className="relative min-h-[calc(100vh-4rem)] mt-16 flex items-center overflow-hidden border-b border-white/[0.06]">
        {/* Interactive 3D Planet Background Layer */}
        <div className="absolute inset-0 z-0">
          <PlanetViewport
            cat={HERO_SHOWCASE_PLANET.cat}
            design={HERO_SHOWCASE_PLANET.design}
            autoRotate
            cameraDistance={7.15}
            enableZoom={false}
            heroOffsetRight
            className="w-full h-full"
          />
        </div>

        {/* Measured subtle left readability scrim on desktop, bottom scrim on mobile */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#07090F]/88 via-[#07090F]/45 to-transparent lg:w-[58%] hidden lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] z-[1] bg-gradient-to-t from-[#07090F] via-[#07090F]/75 to-transparent lg:hidden"
        />

        {/* Editorial Hero Content Overlay (pointer-events-none on container so user can drag planet!) */}
        <div className="relative z-10 pointer-events-none max-w-[1380px] w-full mx-auto px-5 md:px-8 py-14 lg:py-24 flex flex-col justify-end lg:justify-center min-h-[calc(100vh-4rem)]">
          <div className="max-w-xl pointer-events-auto">
            <h1 className="font-editorial text-[clamp(2.6rem,5.2vw,4.6rem)] leading-[1.05] font-semibold tracking-[-0.01em] text-[#F8F3EA]">
              {t.hero.headline}
            </h1>

            <p className="mt-5 text-base md:text-lg leading-relaxed text-[#C6C1B8] max-w-md">
              {t.hero.subtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onStartCreate}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B46D]"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenExplore}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#0D1322]/90 hover:bg-[#151D32] border border-white/[0.14] text-[#F2EDE4] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <Compass className="w-4 h-4 text-[#E2B46D]" />
                <span>{t.hero.secondaryCta}</span>
              </button>
            </div>

            <div className="mt-8 flex items-center gap-2 text-xs text-[#8D96A8]">
              <Move3d className="w-3.5 h-3.5 text-[#E2B46D]/80" />
              <span>{t.hero.dragHint}</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED EXAMPLE CAT PLANETS GALLERY */}
      <section className="max-w-[1380px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <h2 className="font-editorial text-3xl md:text-5xl font-semibold text-[#F5F0E6]">
              {t.hero.featuredTitle}
            </h2>
            <p className="mt-3 text-sm md:text-base leading-relaxed text-[#9BA3B4]">
              {t.hero.featuredSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExplore}
            className="self-start md:self-auto inline-flex items-center gap-2 text-sm font-medium text-[#E2B46D] hover:text-[#F2C98A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.hero.viewAllExplore}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {COMMUNITY_PLANETS.map((planet) => (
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
      </section>

      {/* THREE QUIET STEPS EDITORIAL OVERVIEW */}
      <section className="border-t border-white/[0.06] bg-[#090D17]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-20 md:py-24">
          <h2 className="font-editorial text-3xl md:text-4xl font-semibold text-[#F5F0E6] mb-12">
            {t.hero.howTitle}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="pt-6 border-t border-white/[0.08]">
              <div className="text-xs font-medium text-[#E2B46D] tabular-nums">01</div>
              <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#F5F0E6]">
                {t.hero.step1Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#9BA3B4]">
                {t.hero.step1Desc}
              </p>
            </div>

            <div className="pt-6 border-t border-white/[0.08]">
              <div className="text-xs font-medium text-[#E2B46D] tabular-nums">02</div>
              <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#F5F0E6]">
                {t.hero.step2Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#9BA3B4]">
                {t.hero.step2Desc}
              </p>
            </div>

            <div className="pt-6 border-t border-white/[0.08]">
              <div className="text-xs font-medium text-[#E2B46D] tabular-nums">03</div>
              <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#F5F0E6]">
                {t.hero.step3Title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#9BA3B4]">
                {t.hero.step3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET EDITORIAL FOOTER */}
      <footer className="border-t border-white/[0.06] bg-[#07090F]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#7E8799]">
          <div className="flex items-center gap-3">
            <span className="font-editorial text-lg font-semibold text-[#E5DFD3]">
              {t.brand}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.hero.footerTagline}</span>
          </div>
          <button
            type="button"
            onClick={onStartCreate}
            className="text-[#E2B46D] hover:text-[#F2C98A] font-medium transition-colors cursor-pointer"
          >
            {t.hero.primaryCta} →
          </button>
        </div>
      </footer>
    </div>
  );
}
