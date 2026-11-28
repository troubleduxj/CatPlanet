import { CatPresetId } from '../types/catPlanet';
import { CAT_PRESETS } from '../data/presets';

interface CatPresetEmblemProps {
  presetId: CatPresetId;
  className?: string;
}

/**
 * Custom editorial feline portrait SVG tailored to each of the 6 preset appearances.
 */
export function CatPresetEmblem({
  presetId,
  className = 'w-14 h-14',
}: CatPresetEmblemProps) {
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
  const earColor =
    presetId === 'ragdoll' || presetId === 'calico'
      ? preset.secondaryColor
      : preset.primaryColor;

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="38" fill="#111726" stroke="rgba(255,255,255,0.09)" />

      {/* Outer Ears */}
      <path d="M18 35 L20 14 L35 25 Z" fill={earColor} />
      <path d="M62 35 L60 14 L45 25 Z" fill={earColor} />
      {/* Inner Ears */}
      <path d="M21 31 L22.5 19 L31 26 Z" fill="#D99B9A" fillOpacity="0.65" />
      <path d="M59 31 L57.5 19 L49 26 Z" fill="#D99B9A" fillOpacity="0.65" />

      {/* Head Base */}
      <ellipse cx="40" cy="45" rx="22" ry="19" fill={preset.primaryColor} />

      {/* Pattern Overlays */}
      {presetId === 'orange-tabby' && (
        <g stroke={preset.accentColor} strokeWidth="2.2" strokeLinecap="round" opacity="0.65">
          <path d="M36 28 L37 35" />
          <path d="M40 27 L40 35" />
          <path d="M44 28 L43 35" />
          <path d="M20 43 L26 44" />
          <path d="M60 43 L54 44" />
        </g>
      )}

      {(presetId === 'gray-white' || presetId === 'black-white') && (
        <path
          d="M27 52 Q40 42 53 52 Q50 64 40 64 Q30 64 27 52 Z"
          fill={preset.secondaryColor}
        />
      )}

      {presetId === 'calico' && (
        <g>
          <path d="M22 33 Q33 27 36 39 Q28 45 20 41 Z" fill={preset.secondaryColor} />
          <path d="M46 31 Q57 32 60 44 Q50 47 45 38 Z" fill={preset.accentColor} />
        </g>
      )}

      {presetId === 'ragdoll' && (
        <ellipse cx="40" cy="46" rx="14" ry="10.5" fill={preset.secondaryColor} opacity="0.88" />
      )}

      {/* Eyes */}
      <circle cx="31.5" cy="44" r="3.4" fill={preset.eyeColor} />
      <circle cx="48.5" cy="44" r="3.4" fill={preset.eyeColor} />
      <circle cx="31.5" cy="44" r="1.7" fill="#10131A" />
      <circle cx="48.5" cy="44" r="1.7" fill="#10131A" />
      <circle cx="32.6" cy="42.8" r="0.95" fill="#FFFFFF" />
      <circle cx="49.6" cy="42.8" r="0.95" fill="#FFFFFF" />

      {/* Nose & Mouth */}
      <path d="M37.5 49.5 L42.5 49.5 L40 52.2 Z" fill={preset.noseColor} />
      <path
        d="M36.5 54 Q40 56.5 43.5 54"
        stroke={presetId === 'black-white' ? '#585E6B' : '#7B675E'}
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
