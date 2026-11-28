import {
  BuildingId,
  CatPlanetRecord,
  CatPresetId,
  DecorationId,
  LightingMoodId,
  PlanetThemeId,
  TimeOfDayId,
} from '../types/catPlanet';

import forestDioramaImg from '../assets/images/planet_forest_diorama_1795836344796.jpg';
import sakuraDioramaImg from '../assets/images/planet_sakura_diorama_1795836346162.jpg';
import oceanDioramaImg from '../assets/images/planet_ocean_diorama_1795836347885.jpg';
import snowDioramaImg from '../assets/images/planet_snow_diorama_1795836349423.jpg';
import galaxyDioramaImg from '../assets/images/planet_galaxy_diorama_1795836350266.jpg';
import dreamDioramaImg from '../assets/images/planet_dream_diorama_1795836352019.jpg';

export const THEME_THUMBNAILS: Record<PlanetThemeId, string> = {
  forest: forestDioramaImg,
  sakura: sakuraDioramaImg,
  ocean: oceanDioramaImg,
  snow: snowDioramaImg,
  galaxy: galaxyDioramaImg,
  dream: dreamDioramaImg,
};

export interface ThemeDefaults {
  id: PlanetThemeId;
  defaultTerrainColor: string;
  terrainPalette: string[];
  defaultLighting: LightingMoodId;
  defaultTime: TimeOfDayId;
  defaultBuilding: BuildingId;
  defaultDecorations: DecorationId[];
  accentHex: string;
}

export const PLANET_THEMES: ThemeDefaults[] = [
  {
    id: 'forest',
    defaultTerrainColor: '#4A7845',
    terrainPalette: ['#4A7845', '#5C8A4B', '#3B6644', '#6D8C4E', '#7D7A48', '#4F6E52'],
    defaultLighting: 'warm-golden',
    defaultTime: 'sunset',
    defaultBuilding: 'cottage',
    defaultDecorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
    accentHex: '#7EA96B',
  },
  {
    id: 'ocean',
    defaultTerrainColor: '#D6BE92',
    terrainPalette: ['#D6BE92', '#C7B083', '#6E9A68', '#89A978', '#E0CEAA', '#7A967D'],
    defaultLighting: 'warm-golden',
    defaultTime: 'day',
    defaultBuilding: 'lighthouse',
    defaultDecorations: ['flowers', 'lanterns', 'bridge', 'bench'],
    accentHex: '#5CA9B5',
  },
  {
    id: 'sakura',
    defaultTerrainColor: '#5B7E52',
    terrainPalette: ['#5B7E52', '#6C8A5C', '#7C8565', '#4E6E4A', '#9A8478', '#758E68'],
    defaultLighting: 'rose-twilight',
    defaultTime: 'sunset',
    defaultBuilding: 'pavilion',
    defaultDecorations: ['flowers', 'lanterns', 'bridge', 'fireflies'],
    accentHex: '#E5A3B3',
  },
  {
    id: 'snow',
    defaultTerrainColor: '#DCE6F2',
    terrainPalette: ['#DCE6F2', '#CEDCEB', '#E8EFF7', '#B8CADF', '#D2D8E6', '#C6D4D8'],
    defaultLighting: 'soft-moonlight',
    defaultTime: 'night',
    defaultBuilding: 'cottage',
    defaultDecorations: ['lanterns', 'fireflies', 'bench'],
    accentHex: '#A7C7E7',
  },
  {
    id: 'galaxy',
    defaultTerrainColor: '#3B4866',
    terrainPalette: ['#3B4866', '#4B4F78', '#2E3D59', '#4A5B6E', '#56496B', '#394D5C'],
    defaultLighting: 'crisp-aurora',
    defaultTime: 'night',
    defaultBuilding: 'observatory',
    defaultDecorations: ['ring', 'lanterns', 'fireflies'],
    accentHex: '#9BA8D9',
  },
  {
    id: 'dream',
    defaultTerrainColor: '#768B56',
    terrainPalette: ['#768B56', '#8A9860', '#7D7B96', '#9B8F63', '#6A8363', '#8E8470'],
    defaultLighting: 'warm-golden',
    defaultTime: 'dawn',
    defaultBuilding: 'greenhouse',
    defaultDecorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
    accentHex: '#D8B77C',
  },
];

export const CAT_PRESETS: Array<{
  id: CatPresetId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  noseColor: string;
}> = [
  {
    id: 'orange-tabby',
    primaryColor: '#D98642',
    secondaryColor: '#F3DFC5',
    accentColor: '#A85822',
    eyeColor: '#D69A32',
    noseColor: '#D98982',
  },
  {
    id: 'gray-white',
    primaryColor: '#8B929B',
    secondaryColor: '#F2EFEA',
    accentColor: '#616873',
    eyeColor: '#C99B3B',
    noseColor: '#C9959A',
  },
  {
    id: 'black-white',
    primaryColor: '#25272D',
    secondaryColor: '#F3F1EC',
    accentColor: '#15171B',
    eyeColor: '#6EB37E',
    noseColor: '#B87E84',
  },
  {
    id: 'white-fluffy',
    primaryColor: '#F4F0E8',
    secondaryColor: '#FFFFFF',
    accentColor: '#DDD5C7',
    eyeColor: '#6AA7D9',
    noseColor: '#DF9EA2',
  },
  {
    id: 'calico',
    primaryColor: '#F2EBE0',
    secondaryColor: '#D97B38',
    accentColor: '#2D2B2E',
    eyeColor: '#B89444',
    noseColor: '#D98E8E',
  },
  {
    id: 'ragdoll',
    primaryColor: '#EFE8DC',
    secondaryColor: '#5A4A42',
    accentColor: '#7D6A5F',
    eyeColor: '#5EA8E6',
    noseColor: '#8C6C66',
  },
];

export const FUR_COLOR_SWATCHES = [
  '#D98642',
  '#F4F0E8',
  '#8B929B',
  '#262930',
  '#C99E72',
  '#7A5944',
];

export const ALL_BUILDINGS: BuildingId[] = [
  'cottage',
  'pavilion',
  'lighthouse',
  'observatory',
  'greenhouse',
];

export const ALL_DECORATIONS: DecorationId[] = [
  'flowers',
  'lanterns',
  'bridge',
  'ring',
  'fireflies',
  'bench',
];

export const ALL_LIGHTING: LightingMoodId[] = [
  'warm-golden',
  'soft-moonlight',
  'rose-twilight',
  'crisp-aurora',
];

export const ALL_TIMES: TimeOfDayId[] = ['dawn', 'day', 'sunset', 'night'];

export const HERO_SHOWCASE_PLANET: CatPlanetRecord = {
  id: 'hero-mochi-forest',
  planetName: 'Mossy Hollow',
  planetNameZh: '青苔微谷',
  creatorName: 'Cat Planet Studio',
  createdAt: '2026-10-14',
  likes: 412,
  isCommunity: true,
  thumbnailUrl: THEME_THUMBNAILS.forest,
  cat: {
    id: 'cat-hero-mochi',
    type: 'real',
    name: 'Mochi',
    breed: 'Orange Tabby',
    gender: 'boy',
    birthday: '2022-04-12',
    personality: 'gentle',
    furColor: '#D98642',
    description:
      'A sun-chasing ginger tabby who loves pine-scented breezes and quiet afternoons beside the pond.',
    presetId: 'orange-tabby',
  },
  design: {
    theme: 'forest',
    terrainColor: '#4A7845',
    lightingMood: 'warm-golden',
    timeOfDay: 'sunset',
    building: 'cottage',
    decorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
    seed: 101,
  },
};

export const COMMUNITY_PLANETS: CatPlanetRecord[] = [
  {
    id: 'comm-forest-1',
    planetName: 'Whispering Pine',
    planetNameZh: '松风低语',
    creatorName: 'Clara Lin',
    createdAt: '2026-10-18',
    likes: 328,
    isCommunity: true,
    thumbnailUrl: THEME_THUMBNAILS.forest,
    cat: {
      id: 'cat-c1',
      type: 'real',
      name: 'Cinnamon',
      breed: 'Domestic Shorthair',
      gender: 'boy',
      birthday: '2021-09-03',
      personality: 'gentle',
      furColor: '#D98642',
      description:
        'Cinnamon sleeps on warm wool sweaters and watches fireflies gather outside the cabin window.',
      presetId: 'orange-tabby',
    },
    design: {
      theme: 'forest',
      terrainColor: '#4A7845',
      lightingMood: 'warm-golden',
      timeOfDay: 'sunset',
      building: 'cottage',
      decorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
      seed: 204,
    },
  },
  {
    id: 'comm-sakura-2',
    planetName: 'Petal Pond',
    planetNameZh: '落樱静池',
    creatorName: 'Kenji Sato',
    createdAt: '2026-10-22',
    likes: 491,
    isCommunity: true,
    thumbnailUrl: THEME_THUMBNAILS.sakura,
    cat: {
      id: 'cat-c2',
      type: 'real',
      name: 'Yuki',
      breed: 'Seal Bicolor Ragdoll',
      gender: 'girl',
      birthday: '2023-03-28',
      personality: 'noble',
      furColor: '#EFE8DC',
      description:
        'Yuki listens to rain over the tea house eaves and delicately taps drifting sakura petals.',
      presetId: 'ragdoll',
    },
    design: {
      theme: 'sakura',
      terrainColor: '#5B7E52',
      lightingMood: 'rose-twilight',
      timeOfDay: 'sunset',
      building: 'pavilion',
      decorations: ['flowers', 'lanterns', 'bridge', 'fireflies'],
      seed: 318,
    },
  },
  {
    id: 'comm-ocean-3',
    planetName: 'Azure Cove',
    planetNameZh: '碧汐海湾',
    creatorName: 'Elena Vance',
    createdAt: '2026-11-01',
    likes: 274,
    isCommunity: true,
    thumbnailUrl: THEME_THUMBNAILS.ocean,
    cat: {
      id: 'cat-c3',
      type: 'real',
      name: 'Pebble',
      breed: 'British Shorthair',
      gender: 'boy',
      birthday: '2020-07-15',
      personality: 'curious',
      furColor: '#8B929B',
      description:
        'Pebble counts tiny ripples along the sandy bay while the coastal lighthouse keeps watch.',
      presetId: 'gray-white',
    },
    design: {
      theme: 'ocean',
      terrainColor: '#D6BE92',
      lightingMood: 'warm-golden',
      timeOfDay: 'day',
      building: 'lighthouse',
      decorations: ['flowers', 'lanterns', 'bridge', 'bench'],
      seed: 412,
    },
  },
  {
    id: 'comm-snow-4',
    planetName: 'Hearthfrost Ridge',
    planetNameZh: '雪炉松岭',
    creatorName: 'Soren Lindqvist',
    createdAt: '2026-11-06',
    likes: 365,
    isCommunity: true,
    thumbnailUrl: THEME_THUMBNAILS.snow,
    cat: {
      id: 'cat-c4',
      type: 'real',
      name: 'Figaro',
      breed: 'Tuxedo Shorthair',
      gender: 'boy',
      birthday: '2019-12-11',
      personality: 'sleepy',
      furColor: '#25272D',
      description:
        'Figaro leaves neat pawprints beside glowing lanterns before curling up by the hearth.',
      presetId: 'black-white',
    },
    design: {
      theme: 'snow',
      terrainColor: '#DCE6F2',
      lightingMood: 'soft-moonlight',
      timeOfDay: 'night',
      building: 'cottage',
      decorations: ['lanterns', 'fireflies', 'bench'],
      seed: 527,
    },
  },
  {
    id: 'comm-galaxy-5',
    planetName: 'Kepler’s Ring',
    planetNameZh: '星环观象台',
    creatorName: 'Mei Chen',
    createdAt: '2026-11-12',
    likes: 418,
    isCommunity: true,
    thumbnailUrl: THEME_THUMBNAILS.galaxy,
    cat: {
      id: 'cat-c5',
      type: 'virtual',
      name: 'Solstice',
      breed: 'Calico',
      gender: 'girl',
      birthday: '2024-06-21',
      personality: 'curious',
      furColor: '#F2EBE0',
      description:
        'A stargazing calico who charts quiet constellations from her brass observatory hilltop.',
      presetId: 'calico',
    },
    design: {
      theme: 'galaxy',
      terrainColor: '#3B4866',
      lightingMood: 'crisp-aurora',
      timeOfDay: 'night',
      building: 'observatory',
      decorations: ['ring', 'lanterns', 'fireflies'],
      seed: 639,
    },
  },
  {
    id: 'comm-dream-6',
    planetName: 'Golden Conservatory',
    planetNameZh: '金柳花房',
    creatorName: 'Hana Moreau',
    createdAt: '2026-11-19',
    likes: 389,
    isCommunity: true,
    thumbnailUrl: THEME_THUMBNAILS.dream,
    cat: {
      id: 'cat-c6',
      type: 'real',
      name: 'Cloud',
      breed: 'Turkish Angora',
      gender: 'girl',
      birthday: '2022-05-09',
      personality: 'shy',
      furColor: '#F4F0E8',
      description:
        'Cloud naps beneath golden weeping willows surrounded by lavender and drifting warm motes.',
      presetId: 'white-fluffy',
    },
    design: {
      theme: 'dream',
      terrainColor: '#768B56',
      lightingMood: 'warm-golden',
      timeOfDay: 'dawn',
      building: 'greenhouse',
      decorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
      seed: 751,
    },
  },
];

export const STARTER_USER_PLANET: CatPlanetRecord = {
  id: 'user-starter-1',
  planetName: 'Mochi’s Mossy Haven',
  planetNameZh: '麻薯的青苔小筑',
  creatorName: 'Stargazer',
  createdAt: '2026-11-24',
  likes: 18,
  isCommunity: false,
  thumbnailUrl: THEME_THUMBNAILS.forest,
  cat: {
    id: 'cat-starter-mochi',
    type: 'real',
    name: 'Mochi',
    breed: 'Orange Tabby',
    gender: 'boy',
    birthday: '2022-04-12',
    personality: 'gentle',
    furColor: '#D98642',
    description:
      'Loves golden afternoon light, rustling pine needles, and quiet naps beside the glowing cottage.',
    presetId: 'orange-tabby',
  },
  design: {
    theme: 'forest',
    terrainColor: '#4A7845',
    lightingMood: 'warm-golden',
    timeOfDay: 'sunset',
    building: 'cottage',
    decorations: ['flowers', 'lanterns', 'fireflies', 'bench'],
    seed: 108,
  },
};

export function getThemeDefaults(themeId: PlanetThemeId): ThemeDefaults {
  return PLANET_THEMES.find((t) => t.id === themeId) ?? PLANET_THEMES[0];
}
