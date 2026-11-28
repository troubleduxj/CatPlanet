import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { Language, UserProfile } from '../types/catPlanet';
import { getTranslations } from '../i18n/translations';

interface ProfileModalProps {
  profile: UserProfile;
  language: Language;
  planetsCount: number;
  onSave: (profile: UserProfile) => void;
  onToggleLanguage: (lang: Language) => void;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  language,
  planetsCount,
  onSave,
  onToggleLanguage,
  onClose,
}: ProfileModalProps) {
  const t = getTranslations(language);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [savedToast, setSavedToast] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...profile,
      displayName: displayName.trim() || 'Stargazer',
      bio: bio.trim(),
    });
    setSavedToast(true);
    window.setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 650);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0E1422] border border-white/[0.1] rounded-xl p-6 md:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="profile-modal-title"
              className="font-editorial text-3xl font-semibold text-[#F5F0E6]"
            >
              {t.profileModal.title}
            </h2>
            <p className="mt-1 text-xs text-[#9BA3B4]">{t.profileModal.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.profileModal.close}
            className="p-2 rounded-md text-[#9BA3B4] hover:text-[#F5F0E6] hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 pb-4 border-b border-white/[0.07] flex items-center gap-3 text-xs text-[#9BA3B4]">
          <span className="tabular-nums text-[#E5DFD3] font-medium">
            {t.collection.planetsCount.replace('{count}', String(planetsCount))}
          </span>
          <span aria-hidden="true">·</span>
          <span>{profile.joinedAt}</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="keeper-name"
              className="block text-xs font-medium text-[#C8CDD8] mb-1.5"
            >
              {t.profileModal.nameLabel}
            </label>
            <input
              id="keeper-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={32}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080C15] border border-white/[0.1] text-sm text-[#F5F0E6] focus:outline-none focus:border-[#E2B46D]/70"
            />
          </div>

          <div>
            <label
              htmlFor="keeper-bio"
              className="block text-xs font-medium text-[#C8CDD8] mb-1.5"
            >
              {t.profileModal.bioLabel}
            </label>
            <textarea
              id="keeper-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t.profileModal.bioPlaceholder}
              maxLength={140}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080C15] border border-white/[0.1] text-sm text-[#F5F0E6] placeholder:text-[#636C7E] focus:outline-none focus:border-[#E2B46D]/70 resize-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#C8CDD8] mb-1.5">
              {t.profileModal.languageLabel}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                    : 'bg-[#080C15] border-white/[0.08] text-[#9BA3B4] hover:text-[#F5F0E6]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('zh')}
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  language === 'zh'
                    ? 'bg-[#E2B46D]/15 border-[#E2B46D] text-[#F5F0E6]'
                    : 'bg-[#080C15] border-white/[0.08] text-[#9BA3B4] hover:text-[#F5F0E6]'
                }`}
              >
                简体中文
              </button>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#A6AEC0] hover:text-[#F5F0E6] cursor-pointer"
            >
              {t.profileModal.close}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#E2B46D] hover:bg-[#EBBE78] text-[#0B0E17] text-xs font-semibold transition-colors cursor-pointer"
            >
              {savedToast && <Check className="w-3.5 h-3.5" />}
              <span>{savedToast ? t.profileModal.saved : t.profileModal.save}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
