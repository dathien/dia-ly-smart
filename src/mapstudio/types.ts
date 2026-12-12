import { GradeLevel } from '../core/types';
import { AtlasScope, MapModeId } from '../data/vietnamMapData';

export type MapStudioSectionId =
  | 'hub'
  | 'atlat-vietnam'
  | 'atlat-world'
  | 'physical-maps'
  | 'socioecon-maps'
  | 'terrain-3d'
  | 'lesson-maps'
  | 'gis-practice'
  | 'blank-maps'
  | 'map-challenges'
  | 'map-authoring'
  | 'my-maps'
  | 'export-scorm';

export type MapDisplayMode = '2d' | '3d' | 'split';

export type MapLearningMode = 'explore' | 'practice' | 'challenge' | 'design';

export interface DataCitationRecord {
  id: string;
  name: string;
  source: string;
  year: string;
  scope: string;
  crs: string;
  license: string;
  updatedAt: string;
  verificationStatus: 'Đã kiểm duyệt' | 'Đang đối chiếu nguồn' | 'Dữ liệu SGK 2018';
}

export interface GeoMapLibraryItem {
  id: string;
  title: string;
  grade: GradeLevel;
  chapterGroup: string;
  lessonRef: string;
  category: 'natural' | 'socioecon' | 'terrain' | 'vietnam' | 'world' | 'region' | 'maritime';
  atlasScope: AtlasScope;
  mapMode: MapModeId;
  focusCountryId?: string;
  compareCountryId?: string;
  focusRegionId?: string;
  enabledLayers: string[];
  center: [number, number];
  zoom: number;
  pitch: number;
  supports3D: boolean;
  dataEraType: 'sgk' | 'current-2026' | 'statistical' | 'historical';
  summary: string;
  keyObservations: string[];
  discoveryQuestion: string;
  citation: {
    source: string;
    year: string;
    unit: string;
    crs: string;
    license: string;
  };
  stats?: {
    label: string;
    value: string;
    unit: string;
    year: string;
    source: string;
  }[];
}

export interface GeoCustomDrawing {
  id: string;
  kind: 'point' | 'line' | 'polygon' | 'arrow' | 'zone' | 'note';
  label: string;
  color: string;
  coordinates: { lat: number; lon: number }[];
  note?: string;
}

export interface AuthoringFeatureItem {
  id: string;
  kind: 'point' | 'line' | 'polygon' | 'label' | 'symbol';
  title: string;
  symbolType:
    | 'city'
    | 'peak'
    | 'port'
    | 'industry'
    | 'agriculture'
    | 'mineral'
    | 'heritage'
    | 'island'
    | 'wind'
    | 'river'
    | 'custom';
  color: string;
  size: number;
  /** Used when baseMethod is 'verified-map' or 'gis-upload' (WGS84 lon/lat) */
  coords?: [number, number][];
  /** Used when baseMethod is 'textbook-image' (relative % 0..100 — never fake lon/lat!) */
  relativePoints?: { xPct: number; yPct: number }[];
  content: {
    description: string;
    naturalTraits?: string;
    socioEconTraits?: string;
    curriculumLink?: string;
    imageDataUrl?: string;
    imageCaption?: string;
    audioDataUrl?: string;
    audioName?: string;
    formulaText?: string;
    dataTableText?: string;
    question?: string;
    questionType?: 'find-location' | 'fill-name' | 'true-false' | 'short-answer' | 'mcq';
    options?: string[];
    answer?: string;
    solution?: string;
    points?: number;
    source?: string;
    dataYear?: string;
  };
}

export interface GeorefControlPoint {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  lon: number;
  lat: number;
}

export interface MapAuthoringProject {
  id: string;
  title: string;
  grade: GradeLevel;
  textbookSeries: string;
  chapter: string;
  lesson: string;
  objectives: string;
  requiredOutcomes: string;
  description: string;
  folder: string;
  favorite: boolean;
  baseMethod: 'verified-map' | 'gis-upload' | 'textbook-image';
  baseAtlasScope: AtlasScope;
  baseMapMode: MapModeId;
  baseCountryId?: string;
  baseEnabledLayers: string[];
  baseImageDataUrl?: string;
  baseImageName?: string;
  importedGeoJsonStr?: string;
  importedDocSummary?: string;
  georefPoints: GeorefControlPoint[];
  georefRmseKm?: number;
  features: AuthoringFeatureItem[];
  activityConfig: {
    type:
      | 'free-explore'
      | 'guided-tour'
      | 'find-place'
      | 'drag-drop'
      | 'fill-blank'
      | 'draw-route'
      | 'blank-map'
      | 'true-false'
      | 'short-answer'
      | 'mcq'
      | 'gis-practice';
    totalPoints: number;
    timeLimitMinutes: number;
    maxAttempts: number;
    passingScorePct: number;
    graded: boolean;
  };
  checklist: {
    placeNamesVerified: boolean;
    coordsVerified: boolean;
    sovereigntyVerified: boolean;
    sourcesCited: boolean;
    answersChecked: boolean;
    offlineChecked: boolean;
  };
  reviewStatus: 'Bản nháp' | 'Đã kiểm duyệt';
  createdAt: string;
  updatedAt: string;
}

export interface MapLearningLogRecord {
  id?: number;
  mapId: string;
  mapTitle: string;
  grade?: GradeLevel;
  mode: 'explore' | 'practice' | 'blank-map' | 'game' | 'authoring-preview';
  activityType: string;
  score?: number;
  maxScore?: number;
  correctCount?: number;
  wrongCount?: number;
  discoveredPlaces?: string[];
  wrongItems?: string[];
  durationSeconds: number;
  completedAt: string;
}

export interface BlankMapTargetItem {
  id: string;
  name: string;
  aliases: string[];
  lat: number;
  lon: number;
  hint: string;
  category: string;
  points: number;
}

export interface BlankMapPreset {
  id: string;
  title: string;
  grade: GradeLevel;
  lessonRef: string;
  atlasScope: AtlasScope;
  focusCountryId?: string;
  center: [number, number];
  zoom: number;
  hiddenLayersDefault: string[];
  toleranceKm: number;
  source: string;
  targets: BlankMapTargetItem[];
}

export type MapGameMechanic =
  | 'map-click'
  | 'drag-drop-label'
  | 'match-pairs'
  | 'fill-blank'
  | 'region-classify'
  | 'vector-direction'
  | 'coordinate-pin'
  | 'map-puzzle'
  | 'timed-click'
  | 'composite';

export interface MapGameQuestion {
  id: string;
  prompt: string;
  targetName: string;
  aliases?: string[];
  lat?: number;
  lon?: number;
  toleranceKm?: number;
  category?: string;
  directionExpected?: string;
  directionChoices?: string[];
  pairLabel?: string;
  explanation: string;
  source: string;
}

export interface MapGameDefinition {
  id: string;
  number: number;
  title: string;
  grade: GradeLevel | '10-12';
  mechanic: MapGameMechanic;
  atlasScope: AtlasScope;
  center: [number, number];
  zoom: number;
  timeLimitSec?: number;
  objective: string;
  instruction: string;
  source: string;
  questions: MapGameQuestion[];
}
