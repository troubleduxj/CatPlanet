import {
  CatPlanetRecord,
  Language,
  UserProfile,
} from '../types/catPlanet';
import { STARTER_USER_PLANET, THEME_THUMBNAILS } from '../data/presets';

const KEYS = {
  PLANETS: 'cat_planet_user_planets_v1',
  LIKED: 'cat_planet_liked_ids_v1',
  PROFILE: 'cat_planet_user_profile_v1',
  LANG: 'cat_planet_language_v1',
} as const;

function normalizePlanetThumbnail(planet: CatPlanetRecord): CatPlanetRecord {
  if (
    planet.thumbnailUrl &&
    planet.thumbnailUrl.startsWith('/src/assets/')
  ) {
    return {
      ...planet,
      thumbnailUrl: THEME_THUMBNAILS[planet.design?.theme ?? 'forest'],
    };
  }
  return planet;
}

export function loadUserPlanets(): CatPlanetRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.PLANETS);
    if (!raw) {
      localStorage.setItem(KEYS.PLANETS, JSON.stringify([STARTER_USER_PLANET]));
      return [STARTER_USER_PLANET];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map(normalizePlanetThumbnail)
      : [STARTER_USER_PLANET];
  } catch {
    return [STARTER_USER_PLANET];
  }
}

export function saveUserPlanets(planets: CatPlanetRecord[]): void {
  try {
    localStorage.setItem(KEYS.PLANETS, JSON.stringify(planets));
  } catch {
    // If quota exceeded (e.g. large base64 photo), strip largest thumbnails and retry
    try {
      const compact = planets.map((p) => ({
        ...p,
        thumbnailUrl: p.thumbnailUrl?.startsWith('data:') ? undefined : p.thumbnailUrl,
      }));
      localStorage.setItem(KEYS.PLANETS, JSON.stringify(compact));
    } catch {
      // ignore
    }
  }
}

export function loadLikedIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.LIKED);
    if (!raw) return ['comm-sakura-2'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLikedIds(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.LIKED, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (raw) {
      return JSON.parse(raw) as UserProfile;
    }
  } catch {
    // fallback
  }
  return {
    displayName: 'Stargazer',
    bio: 'Keeper of quiet miniature worlds.',
    joinedAt: '2026-11-01',
  };
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadLanguage(): Language {
  try {
    const raw = localStorage.getItem(KEYS.LANG);
    if (raw === 'en' || raw === 'zh') return raw;
  } catch {
    // ignore
  }
  return 'en';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(KEYS.LANG, lang);
  } catch {
    // ignore
  }
}

export function buildShareUrl(planet: CatPlanetRecord): string {
  // Encode compact share payload (omit large photoDataUrl to keep URL clean & valid)
  const payload = {
    n: planet.planetName,
    c: planet.creatorName,
    d: planet.createdAt,
    cat: {
      type: planet.cat.type,
      name: planet.cat.name,
      nickname: planet.cat.nickname,
      breed: planet.cat.breed,
      gender: planet.cat.gender,
      birthday: planet.cat.birthday,
      personality: planet.cat.personality,
      favoriteThings: planet.cat.favoriteThings,
      furColor: planet.cat.furColor,
      description: planet.cat.description,
      presetId: planet.cat.presetId,
      model: planet.cat.model,
    },
    design: planet.design,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const encoded = btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#share=${encoded}`;
}

export function decodeSharedPlanetFromHash(hash: string): CatPlanetRecord | null {
  if (!hash || !hash.startsWith('#share=')) return null;
  try {
    let encoded = hash.slice('#share='.length).replace(/-/g, '+').replace(/_/g, '/');
    while (encoded.length % 4) encoded += '=';
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    if (!data?.n || !data?.cat?.name || !data?.design?.theme) return null;
    return {
      id: `shared-${Date.now()}`,
      planetName: String(data.n),
      creatorName: String(data.c || 'Cat Lover'),
      createdAt: String(data.d || new Date().toISOString().slice(0, 10)),
      likes: 1,
      isCommunity: false,
      cat: {
        id: `shared-cat-${Date.now()}`,
        type: data.cat.type === 'virtual' ? 'virtual' : 'real',
        name: String(data.cat.name),
        nickname:
          typeof data.cat.nickname === 'string' ? data.cat.nickname : undefined,
        breed: String(data.cat.breed || ''),
        gender: data.cat.gender || 'unspecified',
        birthday: String(data.cat.birthday || ''),
        personality: data.cat.personality || 'gentle',
        favoriteThings: Array.isArray(data.cat.favoriteThings)
          ? data.cat.favoriteThings
          : undefined,
        furColor: String(data.cat.furColor || '#D98642'),
        description: String(data.cat.description || ''),
        presetId: data.cat.presetId || 'orange-tabby',
        model: data.cat.model && typeof data.cat.model === 'object' ? data.cat.model : undefined,
      },
      design: {
        theme: data.design.theme,
        terrainColor: data.design.terrainColor || '#4A7845',
        lightingMood: data.design.lightingMood || 'warm-golden',
        timeOfDay: data.design.timeOfDay || 'sunset',
        building: data.design.building || 'cottage',
        decorations: Array.isArray(data.design.decorations) ? data.design.decorations : [],
        seed: typeof data.design.seed === 'number' ? data.design.seed : 101,
      },
    };
  } catch {
    return null;
  }
}

export function compressImageFile(file: File, maxSize = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
