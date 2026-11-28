import { useEffect, useMemo, useState } from 'react';
import {
  CatPlanetRecord,
  CatProfile,
  Language,
  PageId,
  PlanetDesign,
  UserProfile,
} from './types/catPlanet';
import { COMMUNITY_PLANETS, HERO_SHOWCASE_PLANET } from './data/presets';
import {
  decodeSharedPlanetFromHash,
  loadLanguage,
  loadLikedIds,
  loadUserPlanets,
  loadUserProfile,
  saveLanguage,
  saveLikedIds,
  saveUserPlanets,
  saveUserProfile,
} from './utils/storage';
import { getTranslations } from './i18n/translations';
import { TopNav } from './components/TopNav';
import { ProfileModal } from './components/ProfileModal';
import { LandingPage } from './pages/LandingPage';
import { CreateCatPage } from './pages/CreateCatPage';
import { PlanetStudioPage } from './pages/PlanetStudioPage';
import { MyCatPlanetPage } from './pages/MyCatPlanetPage';
import { ExplorePage } from './pages/ExplorePage';
import { MyCollectionPage } from './pages/MyCollectionPage';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());
  const [userPlanets, setUserPlanets] = useState<CatPlanetRecord[]>(() =>
    loadUserPlanets()
  );
  const [likedIds, setLikedIds] = useState<string[]>(() => loadLikedIds());

  const [page, setPage] = useState<PageId>('home');
  const [previousPage, setPreviousPage] = useState<PageId>('home');
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Active creation / studio / viewing state
  const [draftCat, setDraftCat] = useState<CatProfile | null>(null);
  const [editingPlanet, setEditingPlanet] = useState<CatPlanetRecord | null>(null);
  const [activePlanet, setActivePlanet] = useState<CatPlanetRecord>(
    HERO_SHOWCASE_PLANET
  );
  const [viewingSharedLink, setViewingSharedLink] = useState(false);
  const [globalToast, setGlobalToast] = useState<string | null>(null);

  const showGlobalToast = (msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => {
      setGlobalToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const t = getTranslations(language);

  // Sync HTML lang attribute
  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  }, [language]);

  // Decode shared planet URL on initial load or hash change
  useEffect(() => {
    const checkHash = () => {
      const shared = decodeSharedPlanetFromHash(window.location.hash);
      if (shared) {
        setActivePlanet(shared);
        setViewingSharedLink(true);
        setPreviousPage('home');
        setPage('planet');
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const handleToggleLanguage = (nextLang: Language) => {
    setLanguage(nextLang);
    saveLanguage(nextLang);
  };

  const handleSaveProfile = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    saveUserProfile(nextProfile);
  };

  const handleNavigate = (target: PageId) => {
    if (window.location.hash.startsWith('#share=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setViewingSharedLink(false);
    if (target === 'create') {
      setDraftCat(null);
      setEditingPlanet(null);
    }
    setPreviousPage(page);
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLike = (planetId: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(planetId)
        ? prev.filter((id) => id !== planetId)
        : [...prev, planetId];
      saveLikedIds(next);
      return next;
    });
  };

  const handleOpenPlanet = (planet: CatPlanetRecord) => {
    setPreviousPage(page);
    setActivePlanet(planet);
    setViewingSharedLink(false);
    setPage('planet');
    window.scrollTo({ top: 0 });
  };

  const handleCatCreated = (cat: CatProfile) => {
    setDraftCat(cat);
    setEditingPlanet(null);
    setPage('studio');
    window.scrollTo({ top: 0 });
  };

  const handleEditPlanet = (planet: CatPlanetRecord) => {
    const owned = userPlanets.some((p) => p.id === planet.id);
    setDraftCat(planet.cat);
    setEditingPlanet(owned ? planet : null);
    setPreviousPage(page);
    setPage('studio');
    window.scrollTo({ top: 0 });
  };

  const handleSavePlanet = (record: CatPlanetRecord) => {
    setUserPlanets((prev) => {
      const existsIdx = prev.findIndex((p) => p.id === record.id);
      const next =
        existsIdx >= 0
          ? prev.map((p, i) => (i === existsIdx ? record : p))
          : [record, ...prev];
      saveUserPlanets(next);
      return next;
    });
    setActivePlanet(record);
    setEditingPlanet(null);
    setViewingSharedLink(false);
    setPreviousPage('collection');
    setPage('planet');
    window.scrollTo({ top: 0 });
  };

  const handleSaveCopyToCollection = (planet: CatPlanetRecord) => {
    const copy: CatPlanetRecord = {
      ...planet,
      id: `planet-${Date.now()}`,
      creatorName: profile.displayName,
      createdAt: new Date().toISOString().slice(0, 10),
      isCommunity: false,
      cat: {
        ...planet.cat,
        id: `cat-${Date.now()}`,
      },
    };
    setUserPlanets((prev) => {
      const next = [copy, ...prev];
      saveUserPlanets(next);
      return next;
    });
  };

  const handleDeletePlanet = (planetId: string) => {
    setUserPlanets((prev) => {
      const next = prev.filter((p) => p.id !== planetId);
      saveUserPlanets(next);
      return next;
    });
  };

  const handleImportPlanet = (imported: CatPlanetRecord) => {
    setUserPlanets((prev) => {
      const next = [imported, ...prev];
      saveUserPlanets(next);
      return next;
    });
    setActivePlanet(imported);
    setViewingSharedLink(false);
    setPreviousPage('collection');
    setPage('planet');
    window.scrollTo({ top: 0 });
    showGlobalToast(
      t.models.importedPlanetToast.replace('{name}', imported.planetName)
    );
  };

  const handleImportCat = (importedCat: CatProfile) => {
    setDraftCat(importedCat);
    setEditingPlanet(null);
    setViewingSharedLink(false);
    setPreviousPage(page);
    setPage('studio');
    window.scrollTo({ top: 0 });
    showGlobalToast(t.models.importedCatToast.replace('{name}', importedCat.name));
  };

  // Combine user planets and community planets cleanly for Explore
  const allExplorePlanets = useMemo(() => {
    const communityIds = new Set(COMMUNITY_PLANETS.map((p) => p.id));
    const userCreatedOnly = userPlanets.filter((p) => !communityIds.has(p.id));
    return [...COMMUNITY_PLANETS, ...userCreatedOnly];
  }, [userPlanets]);

  const likedPlanets = useMemo(() => {
    return allExplorePlanets.filter((p) => likedIds.includes(p.id));
  }, [allExplorePlanets, likedIds]);

  const activePlanetIsOwned = userPlanets.some((p) => p.id === activePlanet.id);

  // Studio fallback cat if navigated directly
  const studioCat: CatProfile = draftCat ?? activePlanet.cat;
  const studioInitialDesign: PlanetDesign | undefined = editingPlanet
    ? editingPlanet.design
    : draftCat && activePlanet.cat.id === draftCat.id
      ? activePlanet.design
      : undefined;

  return (
    <div className="min-h-screen bg-[#07090F] text-[#F2EDE4]">
      <TopNav
        activePage={page}
        language={language}
        profile={profile}
        onNavigate={handleNavigate}
        onToggleLanguage={handleToggleLanguage}
        onOpenProfile={() => setShowProfileModal(true)}
      />

      <main>
        {page === 'home' && (
          <LandingPage
            language={language}
            likedIds={likedIds}
            onStartCreate={() => handleNavigate('create')}
            onOpenExplore={() => handleNavigate('explore')}
            onOpenPlanet={handleOpenPlanet}
            onToggleLike={handleToggleLike}
          />
        )}

        {page === 'create' && (
          <CreateCatPage
            language={language}
            initialCat={draftCat}
            onComplete={handleCatCreated}
            onCancel={() => handleNavigate('home')}
          />
        )}

        {page === 'studio' && (
          <PlanetStudioPage
            language={language}
            cat={studioCat}
            initialDesign={studioInitialDesign}
            initialPlanetName={editingPlanet?.planetName}
            editingPlanetId={editingPlanet?.id}
            creatorName={profile.displayName}
            onSave={handleSavePlanet}
            onCancel={() =>
              handleNavigate(editingPlanet ? 'collection' : 'create')
            }
          />
        )}

        {page === 'planet' && (
          <MyCatPlanetPage
            planet={activePlanet}
            language={language}
            creatorName={profile.displayName}
            isOwned={activePlanetIsOwned}
            isSharedLink={viewingSharedLink}
            onEditPlanet={handleEditPlanet}
            onSaveCopy={handleSaveCopyToCollection}
            onImportPlanet={handleImportPlanet}
            onImportCat={handleImportCat}
            onBack={() =>
              handleNavigate(
                previousPage === 'explore' ? 'explore' : 'collection'
              )
            }
            backLabel={
              previousPage === 'explore'
                ? t.planetView.backToExplore
                : t.planetView.backToCollection
            }
          />
        )}

        {page === 'explore' && (
          <ExplorePage
            language={language}
            planets={allExplorePlanets}
            likedIds={likedIds}
            onOpenPlanet={handleOpenPlanet}
            onToggleLike={handleToggleLike}
            onStartCreate={() => handleNavigate('create')}
          />
        )}

        {page === 'collection' && (
          <MyCollectionPage
            language={language}
            creatorName={profile.displayName}
            userPlanets={userPlanets}
            likedPlanets={likedPlanets}
            likedIds={likedIds}
            onOpenPlanet={handleOpenPlanet}
            onEditPlanet={handleEditPlanet}
            onDeletePlanet={handleDeletePlanet}
            onToggleLike={handleToggleLike}
            onImportPlanet={handleImportPlanet}
            onImportCat={handleImportCat}
            onStartCreate={() => handleNavigate('create')}
            onOpenExplore={() => handleNavigate('explore')}
          />
        )}
      </main>

      {globalToast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#121A2C] border border-[#E2B46D]/50 text-xs font-medium text-[#F5F0E6]"
        >
          {globalToast}
        </div>
      )}

      {showProfileModal && (
        <ProfileModal
          profile={profile}
          language={language}
          planetsCount={userPlanets.length}
          onSave={handleSaveProfile}
          onToggleLanguage={handleToggleLanguage}
          onClose={() => setShowProfileModal(false)}
        />
      )}
    </div>
  );
}
