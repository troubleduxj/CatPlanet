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

export type CameraPresetId = 'overview' | 'cat' | 'building' | 'pond';

export type CatEarStyle = 'pointed' | 'rounded' | 'folded';
export type CatTailStyle = 'curved' | 'fluffy' | 'bobtail';
export type CatCoatPattern = 'preset' | 'solid' | 'tabby' | 'bicolor' | 'calico' | 'pointed';
export type CatFurFluff = 'short' | 'plush' | 'long';
export type CatFaceMarking = 'none' | 'blaze' | 'forehead-m' | 'beauty-mark' | 'cheeks-blush';
export type CatEyeStyle = 'round' | 'almond' | 'sleepy' | 'starry';
export type CatHeadwear = 'none' | 'flower' | 'beret' | 'crown' | 'leaf' | 'halo';
export type CatNeckAccessory = 'collar' | 'scarf' | 'bowtie' | 'none';
export type CatHabitId =
  | 'sunbeams'
  | 'cardboard-boxes'
  | 'window-watching'
  | 'kneading'
  | 'rainy-naps'
  | 'midnight-zoomies'
  | 'warm-keyboards'
  | 'dust-motes';

export interface CatMorphParams {
  chubbiness: number; // 0.85 - 1.22
  earScale: number; // 0.84 - 1.24
  earStyle: CatEarStyle;
  tailStyle: CatTailStyle;
  coatPattern: CatCoatPattern;
  furFluff: CatFurFluff;
  faceMarking: CatFaceMarking;
  pawSocks: boolean;
  eyeStyle: CatEyeStyle;
  leftEyeColor: string;
  rightEyeColor: string;
  noseColor: string;
  headwear: CatHeadwear;
  neckAccessory: CatNeckAccessory;
  collarColor: string; // hex or 'none' (shared accent color for collar/scarf/bowtie/beret)
  hasBell: boolean;
}

export interface CatProfile {
  id: string;
  type: CatType;
  name: string;
  nickname?: string;
  breed: string;
  gender: CatGender;
  birthday: string;
  personality: CatPersonality;
  favoriteThings?: CatHabitId[];
  furColor: string;
  description: string;
  photoDataUrl?: string;
  presetId: CatPresetId;
  model?: Partial<CatMorphParams>;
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

export interface PlanetLandmarkNode {
  id: string;
  kind: 'cat' | 'building' | 'water' | 'bench';
  assetRef: string;
  sphericalDir: [number, number, number];
  surfaceRadius: number;
  yaw: number;
}

export interface CatModelDocument {
  schema: 'cat-planet/cat-model';
  version: '1.0';
  exportedAt: string;
  cat: Omit<CatProfile, 'id'> & { model: CatMorphParams };
}

export interface PlanetModelDocument {
  schema: 'cat-planet/planet-model';
  version: '1.0';
  exportedAt: string;
  planet: {
    planetName: string;
    planetNameZh?: string;
    creatorName: string;
    createdAt: string;
    cat: Omit<CatProfile, 'id'> & { model: CatMorphParams };
    design: PlanetDesign;
    sceneGraph: {
      baseRadius: number;
      waterLevel: number;
      landmarks: PlanetLandmarkNode[];
    };
  };
}

export interface UserProfile {
  displayName: string;
  bio: string;
  joinedAt: string;
}
