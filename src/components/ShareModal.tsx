import { useState } from 'react';
import { Camera, Check, Copy, X } from 'lucide-react';
import { CatPlanetRecord, Language } from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';
import { buildShareUrl } from '../utils/storage';

interface ShareModalProps {
  planet: CatPlanetRecord;
  language: Language;
  onDownloadSnapshot: () => void;
  onClose: () => void;
}

export function ShareModal({
  planet,
  language,
  onDownloadSnapshot,
  onClose,
}: ShareModalProps) {
  const t = getTranslations(language);
  const [copied, setCopied] = useState(false);

  const displayPlanetName =
    language === 'zh' && planet.planetNameZh
      ? planet.planetNameZh
      : planet.planetName;
  const shareUrl = buildShareUrl(planet);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary input
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0E1422] border border-white/[0.1] rounded-xl p-6 md:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-modal-title"
              className="font-editorial text-3xl font-semibold text-[#F5F0E6]"
            >
              {t.shareDialog.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#A6AEC0]">
              {t.shareDialog.subtitle.replace('{planet}', displayPlanetName)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.shareDialog.close}
            className="p-2 rounded-md text-[#9BA3B4] hover:text-[#F5F0E6] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Planet Summary */}
        <div className="mt-5 p-4 rounded-lg bg-[#080C15] border border-white/[0.07] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-editorial text-xl font-semibold text-[#F5F0E6] truncate">
              {displayPlanetName}
            </div>
            <div className="mt-0.5 text-xs text-[#9BA3B4]">
              {planet.cat.name} · {t.themes[planet.design.theme].name} · {planet.createdAt}
            </div>
          </div>
          <div
            className="w-10 h-10 rounded-full shrink-0 border border-white/15"
            style={{ backgroundColor: planet.design.terrainColor }}
          />
        </div>

        {/* Shareable URL Box */}
        <div className="mt-4 flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Share URL"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-[#080C15] border border-white/[0.1] text-xs text-[#C8CDD8] font-mono truncate focus:outline-none focus:border-[#E2B46D]/70"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E2B46D] hover:bg-[#EBBE78] text-[#0B0E17] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.shareDialog.copied : t.shareDialog.copyLink}</span>
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onDownloadSnapshot();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.12] hover:border-[#E2B46D]/60 text-xs font-medium text-[#E5DFD3] transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#E2B46D]" />
            <span>{t.shareDialog.downloadCard}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#A6AEC0] hover:text-[#F5F0E6] cursor-pointer"
          >
            {t.shareDialog.close}
          </button>
        </div>
      </div>
    </div>
  );
}
