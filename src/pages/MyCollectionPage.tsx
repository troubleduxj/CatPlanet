import { useState } from 'react';
import { Compass, Plus, Upload } from 'lucide-react';
import { CatPlanetRecord, CatProfile, Language } from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';
import { PlanetCard } from '../components/PlanetCard';
import { ModelTransferModal } from '../components/ModelTransferModal';

interface MyCollectionPageProps {
  language: Language;
  creatorName: string;
  userPlanets: CatPlanetRecord[];
  likedPlanets: CatPlanetRecord[];
  likedIds: string[];
  onOpenPlanet: (planet: CatPlanetRecord) => void;
  onEditPlanet: (planet: CatPlanetRecord) => void;
  onDeletePlanet: (planetId: string) => void;
  onToggleLike: (planetId: string) => void;
  onImportPlanet: (planet: CatPlanetRecord) => void;
  onImportCat: (cat: CatProfile) => void;
  onStartCreate: () => void;
  onOpenExplore: () => void;
}

export function MyCollectionPage({
  language,
  creatorName,
  userPlanets,
  likedPlanets,
  likedIds,
  onOpenPlanet,
  onEditPlanet,
  onDeletePlanet,
  onToggleLike,
  onImportPlanet,
  onImportCat,
  onStartCreate,
  onOpenExplore,
}: MyCollectionPageProps) {
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState<'mine' | 'liked'>('mine');
  const [pendingDelete, setPendingDelete] = useState<CatPlanetRecord | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const uniqueCatCount = new Set(userPlanets.map((p) => p.cat.id)).size;

  return (
    <div className="min-h-screen pt-24 pb-24 bg-[#07090F] text-[#F2EDE4]">
      <div className="max-w-[1380px] mx-auto px-5 md:px-8">
        {/* Header & Primary Action */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/[0.07]">
          <div>
            <h1 className="font-editorial text-4xl md:text-5xl font-semibold text-[#F8F3EA]">
              {t.collection.title}
            </h1>
            <p className="mt-2 text-sm md:text-base text-[#9BA3B4]">
              {t.collection.subtitle}
            </p>
            <div className="mt-3 flex items-center gap-2.5 text-xs text-[#A6AEC0] tabular-nums">
              <span className="text-[#E5DFD3] font-medium">
                {t.collection.planetsCount.replace('{count}', String(userPlanets.length))}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.collection.catsCount.replace('{count}', String(uniqueCatCount))}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center p-1 rounded-lg bg-[#0D121F] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setActiveTab('mine')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'mine'
                    ? 'bg-[#192339] text-[#F5F0E6]'
                    : 'text-[#9BA3B4] hover:text-[#F5F0E6]'
                }`}
              >
                {t.collection.tabMyPlanets}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('liked')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'liked'
                    ? 'bg-[#192339] text-[#F5F0E6]'
                    : 'text-[#9BA3B4] hover:text-[#F5F0E6]'
                }`}
              >
                {t.collection.tabLiked} ({likedPlanets.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#11182A] hover:bg-[#19233B] border border-white/[0.1] text-[#E5DFD3] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#E2B46D]" />
              <span>{t.models.importButton}</span>
            </button>

            <button
              type="button"
              onClick={onStartCreate}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.collection.newPlanet}</span>
            </button>
          </div>
        </div>

        {/* MY PLANETS TAB */}
        {activeTab === 'mine' && (
          <>
            {userPlanets.length > 0 ? (
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {userPlanets.map((planet) => (
                  <PlanetCard
                    key={planet.id}
                    planet={planet}
                    language={language}
                    liked={likedIds.includes(planet.id)}
                    onOpen={onOpenPlanet}
                    onEdit={onEditPlanet}
                    onDelete={(p) => setPendingDelete(p)}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-14 py-24 px-6 rounded-xl bg-[#0C111E] border border-white/[0.07] text-center max-w-xl mx-auto">
                <h2 className="font-editorial text-3xl font-semibold text-[#F5F0E6]">
                  {t.collection.emptyTitle}
                </h2>
                <p className="mt-2.5 text-sm text-[#9BA3B4]">{t.collection.emptyDesc}</p>
                <button
                  type="button"
                  onClick={onStartCreate}
                  className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] text-[#0A0D16] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.collection.newPlanet}</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* SAVED FAVORITES TAB */}
        {activeTab === 'liked' && (
          <>
            {likedPlanets.length > 0 ? (
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {likedPlanets.map((planet) => (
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
              <div className="mt-14 py-24 px-6 rounded-xl bg-[#0C111E] border border-white/[0.07] text-center max-w-xl mx-auto">
                <h2 className="font-editorial text-3xl font-semibold text-[#F5F0E6]">
                  {t.collection.emptyLikedTitle}
                </h2>
                <p className="mt-2.5 text-sm text-[#9BA3B4]">
                  {t.collection.emptyLikedDesc}
                </p>
                <button
                  type="button"
                  onClick={onOpenExplore}
                  className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/[0.14] hover:border-[#E2B46D]/60 text-sm font-medium text-[#F5F0E6] transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#E2B46D]" />
                  <span>{t.collection.goExplore}</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* CLEAN DELETE CONFIRMATION DIALOG (No window.confirm) */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-[#0E1422] border border-white/[0.1] rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-editorial text-2xl font-semibold text-[#F5F0E6]">
              {pendingDelete.planetName}
            </h3>
            <p className="mt-2 text-sm text-[#A6AEC0]">{t.collection.confirmDelete}</p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#A6AEC0] hover:text-[#F5F0E6] cursor-pointer"
              >
                {t.studio.cancelEdit}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePlanet(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#C95252] hover:bg-[#D96262] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {t.collection.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STRUCTURED MODEL IMPORT MODAL */}
      {showImportModal && (
        <ModelTransferModal
          mode="import"
          language={language}
          creatorName={creatorName}
          onImportPlanet={onImportPlanet}
          onImportCat={onImportCat}
          onClose={() => setShowImportModal(false)}
        />
      )}
    </div>
  );
}
