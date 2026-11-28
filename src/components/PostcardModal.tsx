import { useEffect, useState } from 'react';
import { Camera, Check, Download, X } from 'lucide-react';
import { CatPlanetRecord, Language } from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';
import {
  PostcardAspect,
  PostcardPaperStyle,
  renderPostcardDataUrl,
} from '../utils/postcardRenderer';

interface PostcardModalProps {
  planet: CatPlanetRecord;
  language: Language;
  snapshotDataUrl: string;
  onDownloadRawSnapshot: () => void;
  onClose: () => void;
}

export function PostcardModal({
  planet,
  language,
  snapshotDataUrl,
  onDownloadRawSnapshot,
  onClose,
}: PostcardModalProps) {
  const t = getTranslations(language);

  const defaultMessage =
    planet.cat.description?.trim() ||
    (language === 'zh'
      ? `愿 ${planet.cat.name} 在这座小小星球上，永远拥有温柔的风与微光。`
      : `May ${planet.cat.name} always have warm sunbeams and quiet starlight in this little universe.`);

  const [aspect, setAspect] = useState<PostcardAspect>('landscape');
  const [paperStyle, setPaperStyle] = useState<PostcardPaperStyle>('cosmic');
  const [message, setMessage] = useState(defaultMessage);
  const [showDate, setShowDate] = useState(true);
  const [showCatPhoto, setShowCatPhoto] = useState(Boolean(planet.cat.photoDataUrl));
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      renderPostcardDataUrl(snapshotDataUrl, planet, language, {
        aspect,
        paperStyle,
        message,
        showDate,
        showCatPhoto,
      })
        .then((url) => {
          if (!cancelled) setPreviewUrl(url);
        })
        .catch(() => {});
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [snapshotDataUrl, planet, language, aspect, paperStyle, message, showDate, showCatPhoto]);

  const handleDownloadPostcard = () => {
    if (!previewUrl) return;
    const safeName = planet.planetName
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const link = document.createElement('a');
    link.download = `${safeName || 'cat-planet'}-postcard-${aspect}.png`;
    link.href = previewUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="postcard-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#0E1422] border border-white/[0.1] rounded-xl p-5 md:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <h2
              id="postcard-modal-title"
              className="font-editorial text-3xl font-semibold text-[#F5F0E6]"
            >
              {t.postcard.title}
            </h2>
            <p className="mt-1 text-xs text-[#9BA3B4]">{t.postcard.subtitle}</p>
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

        {/* Two-column Postcard Preview + Editor */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Rendered Canvas Preview */}
          <div className="lg:col-span-7 rounded-xl bg-[#070A12] border border-white/[0.07] p-4 flex items-center justify-center min-h-[300px]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={planet.planetName}
                className={`rounded-lg shadow-2xl object-contain ${
                  aspect === 'portrait' ? 'max-h-[420px] w-auto' : 'w-full max-h-[380px]'
                }`}
              />
            ) : (
              <div className="text-xs text-[#8D96A8]">{t.postcard.rendering}</div>
            )}
          </div>

          {/* Postcard Controls */}
          <div className="lg:col-span-5 space-y-5">
            {/* Format / Ratio */}
            <div>
              <span className="block text-xs font-medium text-[#C8CDD8] mb-2">
                {t.postcard.formatLabel}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAspect('landscape')}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    aspect === 'landscape'
                      ? 'bg-[#E2B46D]/16 border-[#E2B46D] text-[#F5F0E6]'
                      : 'bg-[#080C15] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                  }`}
                >
                  {t.postcard.landscape}
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('portrait')}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    aspect === 'portrait'
                      ? 'bg-[#E2B46D]/16 border-[#E2B46D] text-[#F5F0E6]'
                      : 'bg-[#080C15] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                  }`}
                >
                  {t.postcard.portrait}
                </button>
              </div>
            </div>

            {/* Paper Style */}
            <div>
              <span className="block text-xs font-medium text-[#C8CDD8] mb-2">
                {t.postcard.styleLabel}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaperStyle('cosmic')}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                    paperStyle === 'cosmic'
                      ? 'bg-[#E2B46D]/16 border-[#E2B46D] text-[#F5F0E6]'
                      : 'bg-[#080C15] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-[#0B101C] border border-white/30" />
                  <span>{t.postcard.styleCosmic}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaperStyle('ivory')}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                    paperStyle === 'ivory'
                      ? 'bg-[#E2B46D]/16 border-[#E2B46D] text-[#F5F0E6]'
                      : 'bg-[#080C15] border-white/[0.09] text-[#9BA3B4] hover:text-[#F5F0E6]'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-[#F4EFE6] border border-black/20" />
                  <span>{t.postcard.styleIvory}</span>
                </button>
              </div>
            </div>

            {/* Blessing / Note Input */}
            <div>
              <label
                htmlFor="postcard-message"
                className="block text-xs font-medium text-[#C8CDD8] mb-2"
              >
                {t.postcard.messageLabel}
              </label>
              <textarea
                id="postcard-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={140}
                placeholder={t.postcard.messagePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080C15] border border-white/[0.1] text-xs leading-relaxed text-[#F5F0E6] placeholder:text-[#5F687A] focus:outline-none focus:border-[#E2B46D]/70 resize-none"
              />
            </div>

            {/* Subtle Display Toggles */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#C8CDD8]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDate}
                  onChange={(e) => setShowDate(e.target.checked)}
                  className="accent-[#E2B46D] rounded"
                />
                <span>{t.postcard.showDate}</span>
              </label>

              {planet.cat.photoDataUrl && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCatPhoto}
                    onChange={(e) => setShowCatPhoto(e.target.checked)}
                    className="accent-[#E2B46D] rounded"
                  />
                  <span>{t.postcard.showPhoto}</span>
                </label>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={handleDownloadPostcard}
                disabled={!previewUrl}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#E2B46D] hover:bg-[#ECBF79] disabled:opacity-50 text-[#0A0D16] text-xs font-semibold transition-colors cursor-pointer"
              >
                {downloaded ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {downloaded ? t.postcard.downloaded : t.postcard.downloadPostcard}
                </span>
              </button>

              <button
                type="button"
                onClick={onDownloadRawSnapshot}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#141C2E] hover:bg-[#1B263D] border border-white/[0.08] text-xs font-medium text-[#D4D8E2] transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#E2B46D]" />
                <span>{t.postcard.downloadRaw}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
