import { useState } from 'react';
import { Menu, User, X } from 'lucide-react';
import { Language, PageId, UserProfile } from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';

interface TopNavProps {
  activePage: PageId;
  language: Language;
  profile: UserProfile;
  onNavigate: (page: PageId) => void;
  onToggleLanguage: (lang: Language) => void;
  onOpenProfile: () => void;
}

export function TopNav({
  activePage,
  language,
  profile,
  onNavigate,
  onToggleLanguage,
  onOpenProfile,
}: TopNavProps) {
  const t = getTranslations(language);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'create', label: t.nav.create },
    { id: 'explore', label: t.nav.explore },
    { id: 'collection', label: t.nav.collection },
  ];

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#07090F]/92 border-b border-white/[0.08]">
      <div className="max-w-[1380px] mx-auto h-full px-5 md:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Clean single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="font-editorial text-2xl font-semibold tracking-[0.02em] text-[#F5F0E6] hover:text-[#E2B46D] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B46D]/60 rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive =
              activePage === item.id ||
              (item.id === 'create' && activePage === 'studio');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B46D]/60 rounded ${
                  isActive
                    ? 'text-[#F5F0E6]'
                    : 'text-[#A6AEC0] hover:text-[#F5F0E6]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#E2B46D]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch & Profile */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language selector"
            className="flex items-center bg-[#121826] border border-white/[0.08] rounded-md p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en'
                  ? 'bg-[#E2B46D] text-[#0B0E17] font-semibold'
                  : 'text-[#A6AEC0] hover:text-[#F5F0E6]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('zh')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'zh'
                  ? 'bg-[#E2B46D] text-[#0B0E17] font-semibold'
                  : 'text-[#A6AEC0] hover:text-[#F5F0E6]'
              }`}
            >
              中文
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={t.nav.profile}
            title={profile.displayName}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md border border-white/[0.1] bg-[#0F1522] hover:border-[#E2B46D]/50 text-xs font-medium text-[#E5DFD3] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B46D]/60"
          >
            <User className="w-3.5 h-3.5 text-[#E2B46D]" />
            <span className="max-w-[96px] truncate">{profile.displayName}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-md text-[#D4D8E2] hover:bg-white/[0.06] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0A0E19] border-b border-white/[0.08] px-5 py-4 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive =
              activePage === item.id ||
              (item.id === 'create' && activePage === 'studio');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#172033] text-[#E2B46D]'
                    : 'text-[#C8CDD8] hover:bg-white/[0.04]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenProfile();
            }}
            className="w-full text-left px-3 py-3 rounded-md text-sm font-medium text-[#C8CDD8] hover:bg-white/[0.04] flex items-center gap-2 cursor-pointer"
          >
            <User className="w-4 h-4 text-[#E2B46D]" />
            <span>{profile.displayName}</span>
          </button>
        </div>
      )}
    </header>
  );
}
