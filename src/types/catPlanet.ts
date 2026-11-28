export type Language = 'en' | 'zh';

export type PageId =
  | 'home'
  | 'create'
  | 'studio'
  | 'planet'
  | 'explore'
  | 'collection';

export type CatType = 'real' | 'virtual';

export type CatPresetId =
  | 'orange-tabby'
  | 'gray-white'
  | 'black-white'
  | 'white-fluffy'
  | 'calico'
  | 'ragdoll';

export type CatGender = 'boy' | 'girl' | 'unspecified';

export type CatPersonality =
  | 'gentle'
  | 'curious'
  | 'sleepy'
  | 'playful'
  | 'noble'
  | 'shy';

export type PlanetThemeId =
  | 'forest'
  | 'ocean'
  | 'sakura'
  | 'snow'
  | 'galaxy'
  | 'dream';

export type LightingMoodId =
  | 'warm-golden'
  | 'soft-moonlight'
  | 'rose-twilight'
  | 'crisp-aurora';

export type TimeOfDayId = 'dawn' | 'day' | 'sunset' | 'night';

export type BuildingId =
  | 'cottage'
  | 'pavilion'
  | 'lighthouse'
  | 'observatory'
  | 'greenhouse';

export type DecorationId =
  | 'flowers'
  | 'lanterns'
  | 'bridge'
  | 'ring'
  | 'fireflies'
  | 'bench';

export interface CatProfile {
  id: string;
  type: CatType;
  name: string;
  breed: string;
  gender: CatGender;
  birthday: string;
  personality: CatPersonality;
  furColor: string;
  description: string;
  photoDataUrl?: string;
  presetId: CatPresetId;
}

export interface PlanetDesign {
  theme: PlanetThemeId;
  terrainColor: string;
  lightingMood: LightingMoodId;
  timeOfDay: TimeOfDayId;
  building: BuildingId;
  decorations: DecorationId[];
  seed: number;
}

export interface CatPlanetRecord {
  id: string;
  planetName: string;
  planetNameZh?: string;
  creatorName: string;
  createdAt: string;
  likes: number;
  isCommunity?: boolean;
  thumbnailUrl?: string;
  cat: CatProfile;
  design: PlanetDesign;
}

export interface UserProfile {
  displayName: string;
  bio: string;
  joinedAt: string;
}
