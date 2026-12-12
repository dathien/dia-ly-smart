import { create } from 'zustand';

export type ViewMode = '2d' | '3d' | 'split';
export type TectonicType = 'convergent' | 'divergent' | 'transform';
export type WindMode = 'global' | 'monsoon' | 'sea_land' | 'foehn';
export type DisasterType =
  | 'typhoon'
  | 'flood'
  | 'flash_flood'
  | 'landslide'
  | 'salinity'
  | 'drought'
  | 'coastal_erosion'
  | 'urban_flood';
export type EndoExoStage = 'folding' | 'faulting' | 'weathering' | 'erosion_deposition';
export type GraphicsQuality = 'low' | 'standard' | 'high' | 'auto';
export type CameraPreset = 'default' | 'top' | 'side' | 'reset';
export type SpatialPlanMode = 'balanced' | 'port-led' | 'eco-corridor';
export type BeforeAfterMode = 'after' | 'before';
export type CountryPreset = 'usa' | 'china' | 'japan' | 'russia' | 'australia' | 'asean' | 'eu';
export type VietnamRegionPreset = 'tay-bac' | 'dbsh' | 'tay-nguyen' | 'duyen-hai' | 'dnb' | 'dbscl';

const FAV_STORAGE_KEY = 'geosmart_favorite_sims_v1';

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) return ['socio-economic', 'earth-motion', 'vietnam-disasters'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return ['socio-economic', 'earth-motion', 'vietnam-disasters'];
  }
}

export interface SimulationParams {
  activeSimId: string;
  viewMode: ViewMode;
  isPlaying: boolean;
  speed: number;
  time: number;
  dayOfYear: number; // 1..365
  latitude: number; // -90..90
  longitude: number; // -180..180
  altitude: number; // 0..3500 m
  temperature: number; // -20..45 °C
  pressure: number; // 960..1040 hPa
  rainfall: number; // 0..400 mm
  windDirection: number; // 0..360 deg
  windSpeed: number; // 0..180 km/h
  waterLevel: number; // 0..100 %
  slope: number; // 0..60 deg
  vegetation: number; // 0..100 %
  tectonicType: TectonicType;
  cutawayDepth: number; // 0..100 %
  explodedFactor: number; // 0..100 %
  exaggeration: number; // 1..5x
  windMode: WindMode;
  disasterType: DisasterType;
  mitigationOn: boolean;
  lunarPhase: number; // 0..360 deg
  endoExoStage: EndoExoStage;
  selectedObjectId: string | null;
  showLabels: boolean;
  showNarration: boolean;
  showReferenceLines: boolean;
  effectsEnabled: boolean;
  lightingIntensity: number; // 0.7..1.4
  labelScale: number; // 1..1.4
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  splitRatio: number; // 30..70 %
  // New upgraded interactive camera & diorama controls
  cameraPreset: CameraPreset;
  cameraPresetNonce: number;
  autoRotate: boolean;
  showTransportRoutes: boolean;
  spatialPlanMode: SpatialPlanMode;
  beforeAfterMode: BeforeAfterMode;
  countryPreset: CountryPreset;
  vietnamRegionPreset: VietnamRegionPreset;
  favoriteSimIds: string[];
}

interface SimulationStore extends SimulationParams {
  setParam: <K extends keyof SimulationParams>(key: K, value: SimulationParams[K]) => void;
  setActiveSim: (id: string, defaultMode?: ViewMode) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  toggleFavoriteSim: (id: string) => void;
  togglePlay: () => void;
  stepTime: (delta: number) => void;
  resetSim: () => void;
  loadPreset: (preset: Partial<SimulationParams>) => void;
}

const DEFAULT_PARAMS: Omit<SimulationParams, 'favoriteSimIds'> = {
  activeSimId: 'socio-economic',
  viewMode: 'split',
  isPlaying: true,
  speed: 1,
  time: 0,
  dayOfYear: 172,
  latitude: 21.03,
  longitude: 105.85,
  altitude: 500,
  temperature: 28,
  pressure: 1013,
  rainfall: 120,
  windDirection: 135,
  windSpeed: 48,
  waterLevel: 55,
  slope: 24,
  vegetation: 65,
  tectonicType: 'convergent',
  cutawayDepth: 45,
  explodedFactor: 25,
  exaggeration: 2.2,
  windMode: 'global',
  disasterType: 'typhoon',
  mitigationOn: false,
  lunarPhase: 0,
  endoExoStage: 'folding',
  selectedObjectId: null,
  showLabels: true,
  showNarration: true,
  showReferenceLines: true,
  effectsEnabled: true,
  lightingIntensity: 1,
  labelScale: 1,
  graphicsQuality: 'auto',
  reducedMotion: false,
  splitRatio: 50,
  cameraPreset: 'default',
  cameraPresetNonce: 0,
  autoRotate: false,
  showTransportRoutes: true,
  spatialPlanMode: 'balanced',
  beforeAfterMode: 'after',
  countryPreset: 'usa',
  vietnamRegionPreset: 'tay-bac',
};

export const useSimulationStore = create<SimulationStore>((set) => ({
  ...DEFAULT_PARAMS,
  favoriteSimIds: loadFavorites(),
  setParam: (key, value) => set((state) => ({ ...state, [key]: value })),
  setActiveSim: (id, defaultMode) =>
    set((state) => ({
      ...state,
      activeSimId: id,
      viewMode: defaultMode ?? state.viewMode,
      selectedObjectId: null,
      time: 0,
      cameraPreset: 'default',
      cameraPresetNonce: state.cameraPresetNonce + 1,
    })),
  triggerCameraPreset: (preset) =>
    set((state) => ({
      ...state,
      cameraPreset: preset,
      cameraPresetNonce: state.cameraPresetNonce + 1,
      autoRotate: preset === 'reset' ? false : state.autoRotate,
    })),
  toggleFavoriteSim: (id) =>
    set((state) => {
      const exists = state.favoriteSimIds.includes(id);
      const next = exists
        ? state.favoriteSimIds.filter((f) => f !== id)
        : [...state.favoriteSimIds, id];
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { ...state, favoriteSimIds: next };
    }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  stepTime: (delta) =>
    set((state) => ({
      time: (state.time + delta * state.speed) % 10000,
    })),
  resetSim: () =>
    set((state) => ({
      ...DEFAULT_PARAMS,
      activeSimId: state.activeSimId,
      viewMode: state.viewMode,
      graphicsQuality: state.graphicsQuality,
      reducedMotion: state.reducedMotion,
      showLabels: state.showLabels,
      showNarration: state.showNarration,
      showReferenceLines: state.showReferenceLines,
      effectsEnabled: state.effectsEnabled,
      lightingIntensity: state.lightingIntensity,
      labelScale: state.labelScale,
      favoriteSimIds: state.favoriteSimIds,
      cameraPreset: 'default',
      cameraPresetNonce: state.cameraPresetNonce + 1,
    })),
  loadPreset: (preset) => set((state) => ({ ...state, ...preset })),
}));
