import {
  BuildingId,
  CatCoatPattern,
  CatEarStyle,
  CatEyeStyle,
  CatFaceMarking,
  CatFurFluff,
  CatGender,
  CatHabitId,
  CatHeadwear,
  CatModelDocument,
  CatMorphParams,
  CatNeckAccessory,
  CatPersonality,
  CatPlanetRecord,
  CatPresetId,
  CatProfile,
  CatTailStyle,
  DecorationId,
  LightingMoodId,
  PlanetDesign,
  PlanetModelDocument,
  PlanetThemeId,
  TimeOfDayId,
} from '../types/catPlanet';
import {
  ALL_BUILDINGS,
  ALL_DECORATIONS,
  ALL_LIGHTING,
  ALL_TIMES,
  CAT_PRESETS,
  FUR_COLOR_SWATCHES,
  PLANET_THEMES,
} from '../data/presets';
import {
  BENCH_DIR,
  BUILDING_DIR,
  CAT_DIR,
  PLANET_BASE_RADIUS,
  POND_DIR,
  terrainRadiusAt,
  waterLevelRadius,
} from '../three/webglUtils';

export const EYE_COLOR_SWATCHES = [
  '#D69A32', // Warm Amber
  '#6EB37E', // Emerald Green
  '#5EA8E6', // Sky Sapphire
  '#C98A54', // Copper Honey
  '#8FA4B8', // Misty Silver
  '#52A8A8', // Jade Teal
  '#C98CA7', // Rose Quartz
];

export const NOSE_COLOR_SWATCHES = [
  '#E0989D', // Sakura Pink
  '#C27C74', // Warm Terracotta
  '#5A453F', // Cocoa Bean
  '#35373E', // Charcoal Slate
];

export const COLLAR_COLOR_SWATCHES = [
  '#9C3E36', // Classic Crimson
  '#3A5F7D', // Slate Navy
  '#4E7358', // Pine Moss
  '#C7944C', // Antique Ochre
  '#8C6074', // Dusty Plum
  '#D9B8B0', // Soft Rose
  '#DDD6C7', // Cream Linen
];

export const ALL_HABITS: CatHabitId[] = [
  'sunbeams',
  'cardboard-boxes',
  'window-watching',
  'kneading',
  'rainy-naps',
  'midnight-zoomies',
  'warm-keyboards',
  'dust-motes',
];

const VALID_PRESETS = new Set<string>(CAT_PRESETS.map((p) => p.id));
const VALID_THEMES = new Set<string>(PLANET_THEMES.map((t) => t.id));
const VALID_BUILDINGS = new Set<string>(ALL_BUILDINGS);
const VALID_DECORATIONS = new Set<string>(ALL_DECORATIONS);
const VALID_LIGHTING = new Set<string>(ALL_LIGHTING);
const VALID_TIMES = new Set<string>(ALL_TIMES);
const VALID_EARS = new Set<string>(['pointed', 'rounded', 'folded']);
const VALID_TAILS = new Set<string>(['curved', 'fluffy', 'bobtail']);
const VALID_COAT_PATTERNS = new Set<string>([
  'preset',
  'solid',
  'tabby',
  'bicolor',
  'calico',
  'pointed',
]);
const VALID_FUR_FLUFF = new Set<string>(['short', 'plush', 'long']);
const VALID_FACE_MARKINGS = new Set<string>([
  'none',
  'blaze',
  'forehead-m',
  'beauty-mark',
  'cheeks-blush',
]);
const VALID_EYE_STYLES = new Set<string>(['round', 'almond', 'sleepy', 'starry']);
const VALID_HEADWEAR = new Set<string>(['none', 'flower', 'beret', 'crown', 'leaf', 'halo']);
const VALID_NECK_ACCESSORIES = new Set<string>(['collar', 'scarf', 'bowtie', 'none']);
const VALID_HABITS = new Set<string>(ALL_HABITS);
const VALID_GENDERS = new Set<string>(['boy', 'girl', 'unspecified']);
const VALID_PERSONALITIES = new Set<string>([
  'gentle',
  'curious',
  'sleepy',
  'playful',
  'noble',
  'shy',
]);

function isSafeHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function getDefaultCatMorph(presetId: CatPresetId): CatMorphParams {
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];
  return {
    chubbiness: presetId === 'gray-white' || presetId === 'white-fluffy' ? 1.08 : 1.0,
    earScale: 1.0,
    earStyle: presetId === 'gray-white' ? 'rounded' : 'pointed',
    tailStyle:
      presetId === 'white-fluffy' || presetId === 'ragdoll' ? 'fluffy' : 'curved',
    coatPattern: 'preset',
    furFluff:
      presetId === 'white-fluffy' || presetId === 'ragdoll'
        ? 'long'
        : presetId === 'gray-white'
          ? 'plush'
          : 'short',
    faceMarking: presetId === 'orange-tabby' ? 'forehead-m' : 'none',
    pawSocks:
      presetId === 'orange-tabby' ||
      presetId === 'gray-white' ||
      presetId === 'black-white',
    eyeStyle: presetId === 'ragdoll' ? 'starry' : 'round',
    leftEyeColor: preset.eyeColor,
    rightEyeColor: preset.eyeColor,
    noseColor: preset.noseColor,
    headwear: 'none',
    neckAccessory: 'collar',
    collarColor: '#9C3E36',
    hasBell: true,
  };
}

export function resolveCatMorph(
  presetId: CatPresetId,
  partial?: Partial<CatMorphParams>
): CatMorphParams {
  const base = getDefaultCatMorph(presetId);
  if (!partial) return base;

  // Backward compatibility: older v1.0 models used collarColor === 'none' to hide collar
  const inferredNeckAccessory: CatNeckAccessory = VALID_NECK_ACCESSORIES.has(
    String(partial.neckAccessory)
  )
    ? (partial.neckAccessory as CatNeckAccessory)
    : partial.collarColor === 'none'
      ? 'none'
      : base.neckAccessory;

  const safeCollarColor = isSafeHexColor(partial.collarColor)
    ? partial.collarColor
    : base.collarColor;

  return {
    chubbiness:
      typeof partial.chubbiness === 'number' && Number.isFinite(partial.chubbiness)
        ? clamp(partial.chubbiness, 0.85, 1.22)
        : base.chubbiness,
    earScale:
      typeof partial.earScale === 'number' && Number.isFinite(partial.earScale)
        ? clamp(partial.earScale, 0.84, 1.24)
        : base.earScale,
    earStyle: VALID_EARS.has(String(partial.earStyle))
      ? (partial.earStyle as CatEarStyle)
      : base.earStyle,
    tailStyle: VALID_TAILS.has(String(partial.tailStyle))
      ? (partial.tailStyle as CatTailStyle)
      : base.tailStyle,
    coatPattern: VALID_COAT_PATTERNS.has(String(partial.coatPattern))
      ? (partial.coatPattern as CatCoatPattern)
      : base.coatPattern,
    furFluff: VALID_FUR_FLUFF.has(String(partial.furFluff))
      ? (partial.furFluff as CatFurFluff)
      : base.furFluff,
    faceMarking: VALID_FACE_MARKINGS.has(String(partial.faceMarking))
      ? (partial.faceMarking as CatFaceMarking)
      : base.faceMarking,
    pawSocks: typeof partial.pawSocks === 'boolean' ? partial.pawSocks : base.pawSocks,
    eyeStyle: VALID_EYE_STYLES.has(String(partial.eyeStyle))
      ? (partial.eyeStyle as CatEyeStyle)
      : base.eyeStyle,
    leftEyeColor: isSafeHexColor(partial.leftEyeColor)
      ? partial.leftEyeColor
      : base.leftEyeColor,
    rightEyeColor: isSafeHexColor(partial.rightEyeColor)
      ? partial.rightEyeColor
      : base.rightEyeColor,
    noseColor: isSafeHexColor(partial.noseColor) ? partial.noseColor : base.noseColor,
    headwear: VALID_HEADWEAR.has(String(partial.headwear))
      ? (partial.headwear as CatHeadwear)
      : base.headwear,
    neckAccessory: inferredNeckAccessory,
    collarColor: safeCollarColor,
    hasBell: typeof partial.hasBell === 'boolean' ? partial.hasBell : base.hasBell,
  };
}

/**
 * Generates a curated, aesthetically harmonious random cat appearance.
 */
export function generateHarmoniousCatLook(): {
  presetId: CatPresetId;
  furColor: string;
  morph: CatMorphParams;
} {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const preset = pick(CAT_PRESETS);
  const furColor = Math.random() > 0.45 ? preset.primaryColor : pick(FUR_COLOR_SWATCHES);
  const eyeA = pick(EYE_COLOR_SWATCHES);
  const isOddEye = Math.random() < 0.25;
  const eyeB = isOddEye ? pick(EYE_COLOR_SWATCHES) : eyeA;

  const morph: CatMorphParams = {
    chubbiness: Math.round((0.92 + Math.random() * 0.24) * 100) / 100,
    earScale: Math.round((0.92 + Math.random() * 0.22) * 100) / 100,
    earStyle: pick(['pointed', 'rounded', 'folded'] as const),
    tailStyle: pick(['curved', 'fluffy', 'bobtail'] as const),
    coatPattern: pick(['preset', 'solid', 'tabby', 'bicolor', 'calico', 'pointed'] as const),
    furFluff: pick(['short', 'plush', 'long'] as const),
    faceMarking: pick(['none', 'blaze', 'forehead-m', 'beauty-mark', 'cheeks-blush'] as const),
    pawSocks: Math.random() > 0.38,
    eyeStyle: pick(['round', 'almond', 'sleepy', 'starry'] as const),
    leftEyeColor: eyeA,
    rightEyeColor: eyeB,
    noseColor: pick(NOSE_COLOR_SWATCHES),
    headwear: pick(['none', 'none', 'flower', 'beret', 'crown', 'leaf', 'halo'] as const),
    neckAccessory: pick(['collar', 'scarf', 'bowtie', 'none'] as const),
    collarColor: pick(COLLAR_COLOR_SWATCHES),
    hasBell: Math.random() > 0.3,
  };

  return { presetId: preset.id, furColor, morph };
}

function sanitizeCatPayload(raw: Record<string, unknown>): CatProfile | null {
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 32) : '';
  if (!name) return null;

  const presetId: CatPresetId = VALID_PRESETS.has(String(raw.presetId))
    ? (raw.presetId as CatPresetId)
    : 'orange-tabby';
  const preset = CAT_PRESETS.find((p) => p.id === presetId) ?? CAT_PRESETS[0];

  const photo =
    typeof raw.photoDataUrl === 'string' &&
    raw.photoDataUrl.startsWith('data:image/') &&
    raw.photoDataUrl.length < 400_000
      ? raw.photoDataUrl
      : undefined;

  const favoriteThings = Array.isArray(raw.favoriteThings)
    ? (raw.favoriteThings
        .filter((h) => VALID_HABITS.has(String(h)))
        .slice(0, 3) as CatHabitId[])
    : undefined;

  return {
    id: `cat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: raw.type === 'virtual' ? 'virtual' : 'real',
    name,
    nickname:
      typeof raw.nickname === 'string' && raw.nickname.trim()
        ? raw.nickname.trim().slice(0, 24)
        : undefined,
    breed: typeof raw.breed === 'string' ? raw.breed.trim().slice(0, 48) : '',
    gender: VALID_GENDERS.has(String(raw.gender))
      ? (raw.gender as CatGender)
      : 'unspecified',
    birthday: typeof raw.birthday === 'string' ? raw.birthday.slice(0, 16) : '',
    personality: VALID_PERSONALITIES.has(String(raw.personality))
      ? (raw.personality as CatPersonality)
      : 'gentle',
    favoriteThings: favoriteThings && favoriteThings.length > 0 ? favoriteThings : undefined,
    furColor: isSafeHexColor(raw.furColor) ? raw.furColor : preset.primaryColor,
    description:
      typeof raw.description === 'string' ? raw.description.trim().slice(0, 240) : '',
    photoDataUrl: photo,
    presetId,
    model: resolveCatMorph(
      presetId,
      raw.model && typeof raw.model === 'object'
        ? (raw.model as Partial<CatMorphParams>)
        : undefined
    ),
  };
}

function sanitizeDesignPayload(raw: Record<string, unknown>): PlanetDesign {
  const theme: PlanetThemeId = VALID_THEMES.has(String(raw.theme))
    ? (raw.theme as PlanetThemeId)
    : 'forest';
  const themeDef = PLANET_THEMES.find((t) => t.id === theme) ?? PLANET_THEMES[0];

  const decorations: DecorationId[] = Array.isArray(raw.decorations)
    ? (raw.decorations.filter((d) => VALID_DECORATIONS.has(String(d))) as DecorationId[])
    : [...themeDef.defaultDecorations];

  const seed =
    typeof raw.seed === 'number' && Number.isFinite(raw.seed)
      ? Math.round(clamp(raw.seed, 1, 99999))
      : 101;

  return {
    theme,
    terrainColor: isSafeHexColor(raw.terrainColor)
      ? raw.terrainColor
      : themeDef.defaultTerrainColor,
    lightingMood: VALID_LIGHTING.has(String(raw.lightingMood))
      ? (raw.lightingMood as LightingMoodId)
      : themeDef.defaultLighting,
    timeOfDay: VALID_TIMES.has(String(raw.timeOfDay))
      ? (raw.timeOfDay as TimeOfDayId)
      : themeDef.defaultTime,
    building: VALID_BUILDINGS.has(String(raw.building))
      ? (raw.building as BuildingId)
      : themeDef.defaultBuilding,
    decorations,
    seed,
  };
}

export function buildCatModelDocument(cat: CatProfile): CatModelDocument {
  const { id: _omitId, ...rest } = cat;
  return {
    schema: 'cat-planet/cat-model',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    cat: {
      ...rest,
      model: resolveCatMorph(cat.presetId, cat.model),
    },
  };
}

export function buildPlanetModelDocument(planet: CatPlanetRecord): PlanetModelDocument {
  const { id: _omitId, ...catRest } = planet.cat;
  const { theme, seed, building } = planet.design;
  const round3 = (n: number) => Math.round(n * 1000) / 1000;
  const vecTuple = (v: { x: number; y: number; z: number }): [number, number, number] => [
    round3(v.x),
    round3(v.y),
    round3(v.z),
  ];

  const landmarks: PlanetModelDocument['planet']['sceneGraph']['landmarks'] = [
    {
      id: 'hero-cat',
      kind: 'cat',
      assetRef: `cat:${planet.cat.presetId}`,
      sphericalDir: vecTuple(CAT_DIR),
      surfaceRadius: round3(terrainRadiusAt(CAT_DIR, theme, seed) - 0.015),
      yaw: -0.35,
    },
    {
      id: 'main-sanctuary',
      kind: 'building',
      assetRef: `building:${building}`,
      sphericalDir: vecTuple(BUILDING_DIR),
      surfaceRadius: round3(terrainRadiusAt(BUILDING_DIR, theme, seed) - 0.035),
      yaw: 0.42,
    },
    {
      id: 'water-basin',
      kind: 'water',
      assetRef: `water:${theme}`,
      sphericalDir: vecTuple(POND_DIR),
      surfaceRadius: round3(waterLevelRadius(theme)),
      yaw: 0,
    },
  ];

  if (planet.design.decorations.includes('bench')) {
    landmarks.push({
      id: 'garden-bench',
      kind: 'bench',
      assetRef: 'decor:bench',
      sphericalDir: vecTuple(BENCH_DIR),
      surfaceRadius: round3(terrainRadiusAt(BENCH_DIR, theme, seed) - 0.01),
      yaw: -0.8,
    });
  }

  return {
    schema: 'cat-planet/planet-model',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    planet: {
      planetName: planet.planetName,
      planetNameZh: planet.planetNameZh,
      creatorName: planet.creatorName,
      createdAt: planet.createdAt,
      cat: {
        ...catRest,
        model: resolveCatMorph(planet.cat.presetId, planet.cat.model),
      },
      design: planet.design,
      sceneGraph: {
        baseRadius: PLANET_BASE_RADIUS,
        waterLevel: round3(waterLevelRadius(theme)),
        landmarks,
      },
    },
  };
}

function triggerJsonDownload(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeSlug(str: string, fallback: string): string {
  const s = str
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return s || fallback;
}

export function downloadCatModelJson(cat: CatProfile): void {
  const doc = buildCatModelDocument(cat);
  triggerJsonDownload(doc, `${safeSlug(cat.name, 'cat')}.cat.json`);
}

export function downloadPlanetModelJson(planet: CatPlanetRecord): void {
  const doc = buildPlanetModelDocument(planet);
  triggerJsonDownload(doc, `${safeSlug(planet.planetName, 'planet')}.planet.json`);
}

export type ModelImportResult =
  | { kind: 'planet'; planet: CatPlanetRecord }
  | { kind: 'cat'; cat: CatProfile }
  | { kind: 'error'; reason: 'invalid-json' | 'unsupported-schema' };

/**
 * Parses and strictly validates an uploaded `.planet.json` or `.cat.json` file.
 */
export function parseStructuredModelFile(
  rawText: string,
  fallbackCreator: string
): ModelImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { kind: 'error', reason: 'invalid-json' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { kind: 'error', reason: 'unsupported-schema' };
  }

  const obj = parsed as Record<string, unknown>;

  // Planet Model Document
  if (
    obj.schema === 'cat-planet/planet-model' &&
    obj.planet &&
    typeof obj.planet === 'object'
  ) {
    const p = obj.planet as Record<string, unknown>;
    if (!p.cat || typeof p.cat !== 'object' || !p.design || typeof p.design !== 'object') {
      return { kind: 'error', reason: 'unsupported-schema' };
    }
    const cat = sanitizeCatPayload(p.cat as Record<string, unknown>);
    if (!cat) return { kind: 'error', reason: 'unsupported-schema' };
    const design = sanitizeDesignPayload(p.design as Record<string, unknown>);
    const planetName =
      typeof p.planetName === 'string' && p.planetName.trim()
        ? p.planetName.trim().slice(0, 40)
        : `${cat.name}’s Planet`;

    return {
      kind: 'planet',
      planet: {
        id: `planet-${Date.now()}`,
        planetName,
        planetNameZh:
          typeof p.planetNameZh === 'string' ? p.planetNameZh.slice(0, 40) : undefined,
        creatorName:
          typeof p.creatorName === 'string' && p.creatorName.trim()
            ? p.creatorName.trim().slice(0, 32)
            : fallbackCreator,
        createdAt:
          typeof p.createdAt === 'string' && p.createdAt.trim()
            ? p.createdAt.slice(0, 16)
            : new Date().toISOString().slice(0, 10),
        likes: 1,
        isCommunity: false,
        cat,
        design,
      },
    };
  }

  // Cat Model Document
  if (obj.schema === 'cat-planet/cat-model' && obj.cat && typeof obj.cat === 'object') {
    const cat = sanitizeCatPayload(obj.cat as Record<string, unknown>);
    if (!cat) return { kind: 'error', reason: 'unsupported-schema' };
    return { kind: 'cat', cat };
  }

  return { kind: 'error', reason: 'unsupported-schema' };
}
