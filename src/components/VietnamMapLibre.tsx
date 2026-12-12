import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerCode from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import {
  AlertTriangle,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  GripHorizontal,
  Layers,
  Loader2,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Mountain,
  RefreshCw,
  RotateCcw,
  RotateCw,
  WifiOff,
  X,
} from 'lucide-react';
import { resolveLabelLayout, ManagedLabelInput } from '../core/GlobalLabelManager';
import {
  ATLAS_LAYERS,
  AtlasScope,
  getHighlightedCountriesGeoJSON,
  getNaturalEarthGeoJSON,
  HERITAGE_SITES,
  HISTORICAL_ERAS,
  HISTORICAL_EVENTS,
  LESSON_MAP_PRESETS,
  MAP_MODES,
  MapModeId,
  SOVEREIGN_ARCHIPELAGO_ZONES,
  SOVEREIGN_ISLAND_POINTS,
  VIETNAM_ECONOMIC_REGIONS,
  VIETNAM_HYPSOMETRIC_ZONES,
  VIETNAM_MONSOON_GEOJSON,
  VIETNAM_PLACES_DATASET,
  VIETNAM_RIVERS_GEOJSON,
  VIETNAM_SOIL_ZONES_GEOJSON,
  VIETNAM_THEMATIC_GIS_POINTS,
  VIETNAM_TRANSPORT_GEOJSON,
  WORLD_ATLAS_LAYERS,
  WORLD_CLIMATE_BANDS_GEOJSON,
  WORLD_CONTINENT_MARKERS,
  WORLD_COUNTRIES_ATLAS,
  WORLD_MAJOR_CITIES,
  WORLD_OCEAN_CURRENTS_GEOJSON,
  WORLD_PHYSICAL_RIVERS_GEOJSON,
  WORLD_RELIEF_FEATURES,
  WORLD_TRADE_ROUTES_GEOJSON,
} from '../data/vietnamMapData';

// =========================================================================
// ROCK-SOLID MAPLIBRE WORKER INITIALIZATION (VITE DEV + VERCEL + OFFLINE PWA)
// Importing via `?raw` avoids Vite dev injecting `/@vite/client` into the worker
// (which previously caused `document is not defined` inside Web Workers and
// left the map stuck on the solid blue background).
// =========================================================================
let cachedWorkerBlobUrl: string | null = null;

function ensureMapLibreWorker(): void {
  if (cachedWorkerBlobUrl || typeof window === 'undefined') return;
  const cleanCode = maplibreWorkerCode.replace(/\/\/# sourceMappingURL=.*$/m, '');
  cachedWorkerBlobUrl = URL.createObjectURL(
    new Blob([cleanCode], { type: 'text/javascript' })
  );
  maplibregl.setWorkerUrl(cachedWorkerBlobUrl);
}

export interface SelectedMapFeature {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  accentColor: string;
  summary: string;
  details: string[];
  meta?: string;
}

export interface VietnamMapLibreHandle {
  flyTo: (lon: number, lat: number, zoom?: number, pitch?: number, bearing?: number) => void;
  resetView: () => void;
  capturePng: () => string | null;
}

export interface ExtraMapMarker {
  id: string;
  label?: string;
  badge?: string;
  lat: number;
  lon: number;
  color: string;
  showLabel?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
}

export interface SyncedCameraState {
  center: [number, number];
  zoom: number;
  sourceId: string;
  nonce: number;
}

interface VietnamMapLibreProps {
  mode: MapModeId;
  onModeChange?: (mode: MapModeId) => void;
  atlasScope?: AtlasScope;
  focusCountryId?: string | null;
  enabledLayers: Set<string>;
  layerOpacity?: number;
  layerOpacities?: Record<string, number>;
  historicalEraId?: string;
  historicalEventId?: string;
  lessonPresetId?: string;
  focusRegionId?: string | null;
  measureMode?: 'none' | 'distance' | 'area';
  measurePoints?: { lat: number; lon: number }[];
  onMapClickMeasure?: (pt: { lat: number; lon: number }) => void;
  onMapClickCoord?: (pt: { lat: number; lon: number }) => void;
  selectedFeature?: SelectedMapFeature | null;
  onSelectFeature?: (feat: SelectedMapFeature | null) => void;
  onDemStatusChange?: (status: 'online' | 'offline-fallback') => void;
  compact?: boolean;
  heightClass?: string;
  mapHandleRef?: React.MutableRefObject<VietnamMapLibreHandle | null>;
  forcedViewMode?: '2d' | '3d';
  hideModeSwitch?: boolean;
  hideBuiltInLabels?: boolean;
  hideBuiltInMarkers?: boolean;
  externalShowLegend?: boolean;
  onExternalShowLegendChange?: (visible: boolean) => void;
  hideTopToolbar?: boolean;
  extraMarkers?: ExtraMapMarker[];
  extraGeoJson?: FeatureCollection | null;
  cameraInstanceId?: string;
  syncCamera?: SyncedCameraState | null;
  onCameraChange?: (cam: { center: [number, number]; zoom: number; pitch: number; bearing: number }) => void;
  fontScale?: number;
}

const THEMATIC_POINT_LAYERS = [
  'nhiet-do',
  'luong-mua',
  'khoang-san',
  'sinh-vat',
  'dan-cu',
  'nong-nghiep',
  'cong-nghiep',
  'kinh-te',
];

// Clean WGS84 graticule GeoJSON: global 20° grid + finer 2° grid around Vietnam
function buildGraticuleGeoJSON(): FeatureCollection<LineString> {
  const features: Feature<LineString>[] = [];
  for (let lon = -160; lon <= 180; lon += 20) {
    features.push({
      type: 'Feature',
      properties: { kind: 'global-meridian', value: lon },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, -80],
          [lon, 80],
        ],
      },
    });
  }
  for (let lat = -60; lat <= 80; lat += 20) {
    features.push({
      type: 'Feature',
      properties: { kind: 'global-parallel', value: lat },
      geometry: {
        type: 'LineString',
        coordinates: [
          [-180, lat],
          [180, lat],
        ],
      },
    });
  }
  for (let lon = 98; lon <= 120; lon += 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'vn-meridian', value: lon },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, 4],
          [lon, 26],
        ],
      },
    });
  }
  for (let lat = 6; lat <= 24; lat += 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'vn-parallel', value: lat },
      geometry: {
        type: 'LineString',
        coordinates: [
          [98, lat],
          [120, lat],
        ],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

const GRATICULE_GEOJSON = buildGraticuleGeoJSON();
const EMPTY_FC: FeatureCollection = { type: 'FeatureCollection', features: [] };

export const VietnamMapLibre: React.FC<VietnamMapLibreProps> = ({
  mode,
  onModeChange,
  atlasScope = 'vietnam',
  focusCountryId = null,
  enabledLayers,
  layerOpacity = 85,
  layerOpacities,
  historicalEraId = HISTORICAL_ERAS[0].id,
  historicalEventId = HISTORICAL_EVENTS[0].id,
  lessonPresetId = LESSON_MAP_PRESETS[0].id,
  focusRegionId = null,
  measureMode = 'none',
  measurePoints = [],
  onMapClickMeasure,
  onMapClickCoord,
  selectedFeature = null,
  onSelectFeature,
  onDemStatusChange,
  compact = false,
  heightClass,
  mapHandleRef,
  forcedViewMode,
  hideModeSwitch = false,
  hideBuiltInLabels = false,
  hideBuiltInMarkers = false,
  externalShowLegend,
  onExternalShowLegendChange,
  hideTopToolbar = false,
  extraMarkers = [],
  extraGeoJson = null,
  cameraInstanceId = 'main',
  syncCamera = null,
  onCameraChange,
  fontScale = 1,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const suppressSyncRef = useRef(false);

  const [mapStatus, setMapStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mapErrorMsg, setMapErrorMsg] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [demStatus, setDemStatus] = useState<'online' | 'offline-fallback'>('online');

  const [is3D, setIs3D] = useState(forcedViewMode ? forcedViewMode === '3d' : mode === 'terrain-3d');
  const [exaggeration, setExaggeration] = useState(2.2);
  const [useTopoTiles, setUseTopoTiles] = useState(false);
  const [showLabels, setShowLabels] = useState(!hideBuiltInLabels);
  const [internalShowLegend, setInternalShowLegend] = useState(!compact);
  const [legendCollapsed, setLegendCollapsed] = useState(false);
  const [legendOffset, setLegendOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const showLegend = externalShowLegend !== undefined ? externalShowLegend : internalShowLegend;
  const setShowLegend = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const val = typeof next === 'function' ? next(showLegend) : next;
      if (onExternalShowLegendChange) onExternalShowLegendChange(val);
      else setInternalShowLegend(val);
    },
    [showLegend, onExternalShowLegendChange]
  );

  const [cursorCoord, setCursorCoord] = useState<{ lat: number; lon: number } | null>(null);
  const [viewMeta, setViewMeta] = useState({ zoom: 4.9, pitch: 0, bearing: 0 });
  const [viewportSize, setViewportSize] = useState({ width: 800, height: 560 });
  const [projectionTick, setProjectionTick] = useState(0);

  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;
  const onMapClickMeasureRef = useRef(onMapClickMeasure);
  onMapClickMeasureRef.current = onMapClickMeasure;
  const onMapClickCoordRef = useRef(onMapClickCoord);
  onMapClickCoordRef.current = onMapClickCoord;
  const onCameraChangeRef = useRef(onCameraChange);
  onCameraChangeRef.current = onCameraChange;
  const onDemStatusChangeRef = useRef(onDemStatusChange);
  onDemStatusChangeRef.current = onDemStatusChange;

  const activeModeDef = useMemo(
    () => MAP_MODES.find((m) => m.id === mode) ?? MAP_MODES[0],
    [mode]
  );

  const activeEra = useMemo(
    () => HISTORICAL_ERAS.find((e) => e.id === historicalEraId) ?? HISTORICAL_ERAS[0],
    [historicalEraId]
  );

  const activeEvent = useMemo(
    () => HISTORICAL_EVENTS.find((e) => e.id === historicalEventId) ?? HISTORICAL_EVENTS[0],
    [historicalEventId]
  );

  const activeLessonPreset = useMemo(
    () => LESSON_MAP_PRESETS.find((l) => l.id === lessonPresetId) ?? LESSON_MAP_PRESETS[0],
    [lessonPresetId]
  );

  // Effective scope: lesson presets can also specify 'world' or 'country'
  const effectiveScope: AtlasScope = useMemo(() => {
    if (mode === 'lesson' && atlasScope === 'vietnam') {
      return activeLessonPreset.scope ?? 'vietnam';
    }
    return atlasScope;
  }, [atlasScope, mode, activeLessonPreset]);

  const effectiveCountryId: string | null = useMemo(() => {
    if (focusCountryId) return focusCountryId;
    if (mode === 'lesson' && activeLessonPreset.focusCountryId) {
      return activeLessonPreset.focusCountryId;
    }
    if (effectiveScope === 'country') return WORLD_COUNTRIES_ATLAS[0].id;
    return null;
  }, [focusCountryId, mode, activeLessonPreset, effectiveScope]);

  const activeCountry = useMemo(
    () =>
      effectiveCountryId
        ? WORLD_COUNTRIES_ATLAS.find((c) => c.id === effectiveCountryId) ?? null
        : null,
    [effectiveCountryId]
  );

  // Build active interactive markers/labels list depending on scope + mode + layers
  const activePoints = useMemo(() => {
    const items: {
      id: string;
      name: string;
      shortName: string;
      lat: number;
      lon: number;
      category: string;
      priority: number;
      minZoom: number;
      accentColor: string;
      summary: string;
      details: string[];
      meta?: string;
      badgeKind?: 'sovereign' | 'capital' | 'peak' | 'heritage' | 'event' | 'standard';
    }[] = [];

    // World & Continents Scope — strictly isolated to enabled WORLD_ATLAS_LAYERS
    if (effectiveScope === 'world') {
      if (enabledLayers.has('w-chau-luc')) {
        for (const c of WORLD_CONTINENT_MARKERS) {
          items.push({
            id: c.id,
            name: c.name,
            shortName: c.shortName ?? c.name,
            lat: c.lat,
            lon: c.lon,
            category: c.category,
            priority: c.priority,
            minZoom: 1.0,
            accentColor: c.accentColor,
            summary: c.summary,
            details: c.details,
            meta: c.source,
            badgeKind: c.layer === 'bien-dao' ? 'sovereign' : 'standard',
          });
        }
        items.push({
          id: 'world-vn',
          name: 'Việt Nam (Đông Nam Á)',
          shortName: 'Việt Nam',
          lat: 16.2,
          lon: 107.8,
          category: 'Đông Nam Á · Quốc gia',
          priority: 96,
          minZoom: 1.2,
          accentColor: '#DC2626',
          summary: 'Việt Nam nằm ở rìa phía Đông bán đảo Đông Dương, giáp Biển Đông với hai quần đảo Hoàng Sa và Trường Sa.',
          details: ['Diện tích đất liền ~331 344 km²', 'Đường bờ biển dài 3 260 km'],
          meta: 'Natural Earth 1:50m',
          badgeKind: 'capital',
        });
      }
      if (enabledLayers.has('w-thu-do-do-thi')) {
        for (const city of WORLD_MAJOR_CITIES) {
          items.push({
            id: city.id,
            name: city.name,
            shortName: city.shortName ?? city.name,
            lat: city.lat,
            lon: city.lon,
            category: city.category,
            priority: city.priority,
            minZoom: city.minZoom,
            accentColor: city.accentColor,
            summary: city.summary,
            details: city.details,
            meta: city.source,
            badgeKind: 'capital',
          });
        }
      }
      if (enabledLayers.has('w-dia-hinh')) {
        for (const rf of WORLD_RELIEF_FEATURES) {
          items.push({
            id: rf.id,
            name: rf.name,
            shortName: rf.shortName ?? rf.name,
            lat: rf.lat,
            lon: rf.lon,
            category: rf.category,
            priority: rf.priority,
            minZoom: rf.minZoom,
            accentColor: rf.accentColor,
            summary: rf.summary,
            details: rf.details,
            meta: rf.source,
            badgeKind: 'peak',
          });
        }
      }
      if (enabledLayers.has('w-trung-tam-kt')) {
        for (const country of WORLD_COUNTRIES_ATLAS) {
          items.push({
            id: `world-${country.id}`,
            name: country.name,
            shortName: country.shortName,
            lat: country.center[1],
            lon: country.center[0],
            category: `Trung tâm kinh tế · ${country.gradeRef}`,
            priority: 88,
            minZoom: 1.4,
            accentColor: country.color,
            summary: country.summary,
            details: [country.physicalProfile, country.economicProfile],
            meta: country.source,
            badgeKind: 'standard',
          });
        }
      }
      return items;
    }

    // Specific Country / Region Scope (Grade 11)
    if (effectiveScope === 'country' && activeCountry) {
      for (const h of activeCountry.highlights) {
        items.push({
          id: h.id,
          name: h.name,
          shortName: h.shortName,
          lat: h.lat,
          lon: h.lon,
          category: `${activeCountry.shortName} · ${h.category}`,
          priority: h.priority,
          minZoom: 1.5,
          accentColor: h.accentColor,
          summary: h.summary,
          details: [activeCountry.physicalProfile, activeCountry.economicProfile],
          meta: activeCountry.source,
          badgeKind: h.priority >= 98 ? 'capital' : 'standard',
        });
      }
      // When viewing ASEAN, also display Hoàng Sa & Trường Sa sovereign archipelagos
      if (activeCountry.id === 'asean') {
        for (const sovId of ['hs', 'ts']) {
          const p = VIETNAM_PLACES_DATASET.find((x) => x.id === sovId);
          if (p) {
            items.push({
              id: p.id,
              name: p.name,
              shortName: p.shortName ?? p.name,
              lat: p.lat,
              lon: p.lon,
              category: p.category,
              priority: 97,
              minZoom: 2.5,
              accentColor: p.accentColor,
              summary: p.summary,
              details: p.details,
              meta: p.source,
              badgeKind: 'sovereign',
            });
          }
        }
      }
      return items;
    }

    // Vietnam Historical Era Mode
    if (mode === 'historical') {
      for (const p of activeEra.places) {
        items.push({
          id: p.id,
          name: p.name,
          shortName: p.name,
          lat: p.lat,
          lon: p.lon,
          category: `${activeEra.name} · ${p.role}`,
          priority: p.priority,
          minZoom: 3.0,
          accentColor: p.role.toLowerCase().includes('chủ quyền') ? '#0284C7' : '#92400E',
          summary: p.description,
          details: [activeEra.territorialNote, activeEra.sovereigntyNote],
          meta: activeEra.period,
          badgeKind: p.role.toLowerCase().includes('kinh đô')
            ? 'capital'
            : p.role.toLowerCase().includes('chủ quyền')
              ? 'sovereign'
              : 'standard',
        });
      }
      return items;
    }

    // Vietnam Historical Events Mode
    if (mode === 'historical-events') {
      for (const pt of activeEvent.points) {
        items.push({
          id: pt.id,
          name: pt.name,
          shortName: pt.name,
          lat: pt.lat,
          lon: pt.lon,
          category: `${activeEvent.name} · ${pt.role}`,
          priority: pt.priority,
          minZoom: 3.0,
          accentColor: pt.color,
          summary: pt.detail,
          details: [activeEvent.summary, activeEvent.significance],
          meta: activeEvent.year,
          badgeKind: 'event',
        });
      }
      return items;
    }

    // Vietnam Heritage Mode
    if (mode === 'heritage') {
      for (const h of HERITAGE_SITES) {
        items.push({
          id: h.id,
          name: h.name,
          shortName: h.shortName,
          lat: h.lat,
          lon: h.lon,
          category: `${h.category} (${h.recognizedYear})`,
          priority: h.priority,
          minZoom: h.minZoom,
          accentColor: h.color,
          summary: h.summary,
          details: h.highlights,
          meta: h.province,
          badgeKind: 'heritage',
        });
      }
      for (const sovId of ['hs', 'ts']) {
        const p = VIETNAM_PLACES_DATASET.find((x) => x.id === sovId);
        if (p) {
          items.push({
            id: p.id,
            name: p.name,
            shortName: p.shortName ?? p.name,
            lat: p.lat,
            lon: p.lon,
            category: p.category,
            priority: 97,
            minZoom: 3.0,
            accentColor: p.accentColor,
            summary: p.summary,
            details: p.details,
            meta: p.source,
            badgeKind: 'sovereign',
          });
        }
      }
      return items;
    }

    // Standard Vietnam Geographic Modes: strictly driven by enabledLayers
    for (const p of VIETNAM_PLACES_DATASET) {
      const isSovereign = p.id === 'hs' || p.id === 'ts';
      const layerVisible =
        (isSovereign && (enabledLayers.has('bien-dao') || enabledLayers.has('vi-tri'))) ||
        enabledLayers.has(p.layer) ||
        (mode === 'physical' && enabledLayers.has('dia-hinh') && p.layer === 'dia-hinh') ||
        (mode === 'terrain-3d' && enabledLayers.has('dia-hinh') && p.layer === 'dia-hinh');

      if (!layerVisible) continue;

      const climateNote: string[] = [];
      if (enabledLayers.has('nhiet-do') && p.tempC) climateNote.push(`Nhiệt độ TB năm: ${p.tempC}`);
      if (enabledLayers.has('luong-mua') && p.rainMm) climateNote.push(`Lượng mưa TB năm: ${p.rainMm}`);
      if (enabledLayers.has('dan-cu') && p.densityPerKm2) climateNote.push(`Mật độ dân số: ${p.densityPerKm2}`);
      if (p.elevationM !== undefined) climateNote.push(`Độ cao tham chiếu: ${p.elevationM.toLocaleString('vi-VN')} m`);

      items.push({
        id: p.id,
        name: p.name,
        shortName: p.shortName ?? p.name,
        lat: p.lat,
        lon: p.lon,
        category: p.category,
        priority: p.priority,
        minZoom: p.minZoom,
        accentColor: p.accentColor,
        summary: p.summary,
        details: [...climateNote, ...p.details],
        meta: p.source,
        badgeKind:
          p.id === 'hs' || p.id === 'ts'
            ? 'sovereign'
            : p.id === 'hn'
              ? 'capital'
              : p.layer === 'dia-hinh'
                ? 'peak'
                : 'standard',
      });
    }

    // Add interactive thematic point labels when specific GIS layers are enabled
    for (const feat of VIETNAM_THEMATIC_GIS_POINTS.features) {
      const props = feat.properties as { layer: string; label: string; color: string; radius: number };
      if (!enabledLayers.has(props.layer)) continue;
      const [lon, lat] = feat.geometry.coordinates;
      items.push({
        id: `gis-${props.layer}-${props.label}`,
        name: props.label,
        shortName: props.label,
        lat,
        lon,
        category: `Lớp chuyên đề GIS · ${props.layer}`,
        priority: 76,
        minZoom: 4.5,
        accentColor: props.color,
        summary: `Điểm dữ liệu địa lí chuyên đề thuộc lớp "${props.layer}" trên lãnh thổ Việt Nam.`,
        details: [`Tọa độ WGS84: ${lat.toFixed(2)}°B · ${lon.toFixed(2)}°Đ`],
        meta: 'Atlat GIS Việt Nam (dữ liệu cục bộ chuẩn)',
        badgeKind: 'standard',
      });
    }

    // Add 6 Economic Region labels when hanh-chinh or kinh-te active
    if ((enabledLayers.has('hanh-chinh') || enabledLayers.has('kinh-te')) && mode !== 'terrain-3d') {
      for (const reg of VIETNAM_ECONOMIC_REGIONS) {
        items.push({
          id: `reg-${reg.id}`,
          name: reg.name,
          shortName: reg.shortName,
          lat: reg.center[1],
          lon: reg.center[0],
          category: `Vùng Kinh tế – Xã hội · ${reg.density}`,
          priority: focusRegionId === reg.id ? 99 : 72,
          minZoom: 5.2,
          accentColor: reg.color,
          summary: reg.summary,
          details: [`Mật độ dân số vùng: ${reg.density}`],
          meta: 'SGK Địa lí 12',
          badgeKind: 'standard',
        });
      }
    }

    return items;
  }, [effectiveScope, activeCountry, mode, activeEra, activeEvent, enabledLayers, focusRegionId]);

  // Helper to reset camera view cleanly for current scope & mode
  const resetView = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (effectiveScope === 'world') {
      map.flyTo({ center: [22, 16], zoom: 1.6, pitch: 0, bearing: 0, duration: 750 });
      return;
    }
    if (effectiveScope === 'country' && activeCountry) {
      map.flyTo({
        center: activeCountry.center,
        zoom: activeCountry.zoom,
        pitch: is3D ? 45 : 0,
        bearing: 0,
        duration: 750,
      });
      return;
    }
    if (mode === 'historical') {
      map.flyTo({ center: activeEra.center, zoom: activeEra.zoom, pitch: 0, bearing: 0, duration: 750 });
      return;
    }
    if (mode === 'historical-events') {
      map.flyTo({ center: activeEvent.center, zoom: activeEvent.zoom, pitch: 18, bearing: 0, duration: 750 });
      return;
    }
    if (mode === 'lesson') {
      map.flyTo({
        center: activeLessonPreset.center,
        zoom: activeLessonPreset.zoom,
        pitch: activeLessonPreset.pitch,
        bearing: activeLessonPreset.bearing,
        duration: 750,
      });
      return;
    }

    map.flyTo({
      center: activeModeDef.defaultCenter,
      zoom: activeModeDef.defaultZoom,
      pitch: is3D ? Math.max(48, activeModeDef.defaultPitch) : 0,
      bearing: is3D ? activeModeDef.defaultBearing : 0,
      duration: 750,
    });
  }, [effectiveScope, activeCountry, mode, activeEra, activeEvent, activeLessonPreset, activeModeDef, is3D]);

  // Expose handle methods to parent (search flyTo, reset, PNG export)
  useEffect(() => {
    if (!mapHandleRef) return;
    mapHandleRef.current = {
      flyTo: (lon, lat, zoom = 7.2, pitch, bearing) => {
        const map = mapRef.current;
        if (!map) return;
        map.flyTo({
          center: [lon, lat],
          zoom,
          pitch: pitch ?? (is3D ? 52 : map.getPitch()),
          bearing: bearing ?? map.getBearing(),
          duration: 850,
        });
      },
      resetView,
      capturePng: () => {
        const map = mapRef.current;
        if (!map) return null;
        try {
          return map.getCanvas().toDataURL('image/png');
        } catch {
          return null;
        }
      },
    };
  }, [mapHandleRef, is3D, resetView]);

  // =========================================================================
  // INITIALIZE MAPLIBRE GL JS INSTANCE (WITH RETRY SUPPORT)
  // =========================================================================
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    setMapStatus('loading');
    setMapErrorMsg(null);
    setDemStatus('online');

    ensureMapLibreWorker();
    const ne = getNaturalEarthGeoJSON();
    let map: maplibregl.Map;

    const initCenter: [number, number] =
      effectiveScope === 'world'
        ? [22, 16]
        : effectiveScope === 'country' && activeCountry
          ? activeCountry.center
          : activeModeDef.defaultCenter;

    const initZoom =
      effectiveScope === 'world'
        ? 1.6
        : effectiveScope === 'country' && activeCountry
          ? activeCountry.zoom
          : activeModeDef.defaultZoom;

    try {
      map = new maplibregl.Map({
        container,
        attributionControl: false,
        canvasContextAttributes: { preserveDrawingBuffer: true },
        maxPitch: 75,
        minZoom: 1.0,
        maxZoom: 14,
        center: initCenter,
        zoom: initZoom,
        pitch: effectiveScope === 'vietnam' ? activeModeDef.defaultPitch : 0,
        bearing: effectiveScope === 'vietnam' ? activeModeDef.defaultBearing : 0,
        style: {
          version: 8,
          sources: {
            'ne-neighbors': { type: 'geojson', data: ne.neighbors },
            'ne-vietnam': { type: 'geojson', data: ne.vietnam },
            'ne-borders': { type: 'geojson', data: ne.borders },
            'highlighted-country': { type: 'geojson', data: EMPTY_FC },
            graticule: { type: 'geojson', data: GRATICULE_GEOJSON },
            'world-rivers': { type: 'geojson', data: WORLD_PHYSICAL_RIVERS_GEOJSON },
            'world-trade': { type: 'geojson', data: WORLD_TRADE_ROUTES_GEOJSON },
            'world-climate': { type: 'geojson', data: WORLD_CLIMATE_BANDS_GEOJSON },
            'world-currents': { type: 'geojson', data: WORLD_OCEAN_CURRENTS_GEOJSON },
            'hypsometric-zones': { type: 'geojson', data: VIETNAM_HYPSOMETRIC_ZONES },
            'vn-soils': { type: 'geojson', data: VIETNAM_SOIL_ZONES_GEOJSON },
            'vn-rivers': { type: 'geojson', data: VIETNAM_RIVERS_GEOJSON },
            'vn-transport': { type: 'geojson', data: VIETNAM_TRANSPORT_GEOJSON },
            'vn-monsoon': { type: 'geojson', data: VIETNAM_MONSOON_GEOJSON },
            'vn-thematic-points': { type: 'geojson', data: EMPTY_FC },
            'sovereign-zones': { type: 'geojson', data: SOVEREIGN_ARCHIPELAGO_ZONES },
            'sovereign-islands': { type: 'geojson', data: SOVEREIGN_ISLAND_POINTS },
            'historical-zones': { type: 'geojson', data: EMPTY_FC },
            'historical-lines': { type: 'geojson', data: EMPTY_FC },
            'measure-geo': { type: 'geojson', data: EMPTY_FC },
            'extra-studio-geo': { type: 'geojson', data: EMPTY_FC },
            'terrarium-dem': {
              type: 'raster-dem',
              tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
              encoding: 'terrarium',
              tileSize: 256,
              maxzoom: 14,
            },
            'opentopo-raster': {
              type: 'raster',
              tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              maxzoom: 14,
            },
          },
          layers: [
            {
              id: 'ocean-bg',
              type: 'background',
              paint: { 'background-color': '#C5E4F7' },
            },
            {
              id: 'graticule-lines',
              type: 'line',
              source: 'graticule',
              paint: {
                'line-color': '#7EB9DF',
                'line-width': 0.75,
                'line-dasharray': [3, 4],
                'line-opacity': 0.5,
              },
            },
            {
              id: 'neighbors-fill',
              type: 'fill',
              source: 'ne-neighbors',
              paint: {
                'fill-color': '#EDF2F7',
                'fill-opacity': 0.96,
              },
            },
            {
              id: 'neighbors-outline',
              type: 'line',
              source: 'ne-neighbors',
              paint: {
                'line-color': '#B6C6D8',
                'line-width': 0.9,
              },
            },
            {
              id: 'highlighted-country-fill',
              type: 'fill',
              source: 'highlighted-country',
              paint: {
                'fill-color': '#087F73',
                'fill-opacity': 0.34,
              },
            },
            {
              id: 'highlighted-country-border',
              type: 'line',
              source: 'highlighted-country',
              paint: {
                'line-color': '#0B3954',
                'line-width': 2.4,
              },
            },
            {
              id: 'vietnam-base-fill',
              type: 'fill',
              source: 'ne-vietnam',
              paint: {
                'fill-color': '#E8F0DF',
                'fill-opacity': 0.95,
              },
            },
            {
              id: 'opentopo-layer',
              type: 'raster',
              source: 'opentopo-raster',
              layout: { visibility: 'none' },
              paint: {
                'raster-opacity': 0.78,
                'raster-fade-duration': 200,
              },
            },
            {
              id: 'hypsometric-fill',
              type: 'fill',
              source: 'hypsometric-zones',
              layout: { visibility: 'visible' },
              paint: {
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.44,
              },
            },
            {
              id: 'vn-soils-fill',
              type: 'fill',
              source: 'vn-soils',
              layout: { visibility: 'none' },
              paint: {
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.48,
              },
            },
            {
              id: 'dem-hillshade',
              type: 'hillshade',
              source: 'terrarium-dem',
              layout: { visibility: 'visible' },
              paint: {
                'hillshade-shadow-color': '#2B3A4A',
                'hillshade-highlight-color': '#FFFDF5',
                'hillshade-accent-color': '#7A4F2B',
                'hillshade-exaggeration': 0.55,
              },
            },
            {
              id: 'historical-zones-fill',
              type: 'fill',
              source: 'historical-zones',
              paint: {
                'fill-color': ['get', 'fillColor'],
                'fill-opacity': 0.36,
              },
            },
            {
              id: 'historical-zones-border',
              type: 'line',
              source: 'historical-zones',
              paint: {
                'line-color': ['get', 'borderColor'],
                'line-width': 2.2,
                'line-dasharray': [4, 2],
              },
            },
            {
              id: 'international-borders',
              type: 'line',
              source: 'ne-borders',
              paint: {
                'line-color': '#64748B',
                'line-width': 1.0,
                'line-dasharray': [5, 2, 1.5, 2],
              },
            },
            {
              id: 'vietnam-coast-outline',
              type: 'line',
              source: 'ne-vietnam',
              paint: {
                'line-color': '#0B3954',
                'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1.2, 5, 1.9, 9, 2.8],
              },
            },
            {
              id: 'world-climate-fill',
              type: 'fill',
              source: 'world-climate',
              layout: { visibility: 'none' },
              paint: {
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.16,
              },
            },
            {
              id: 'world-rivers-line',
              type: 'line',
              source: 'world-rivers',
              layout: { visibility: 'none' },
              paint: {
                'line-color': '#0284C7',
                'line-width': 2.2,
                'line-opacity': 0.85,
              },
            },
            {
              id: 'world-currents-warm',
              type: 'line',
              source: 'world-currents',
              filter: ['==', ['get', 'kind'], 'warm'],
              layout: { visibility: 'none' },
              paint: {
                'line-color': '#DC2626',
                'line-width': 2.6,
                'line-opacity': 0.85,
              },
            },
            {
              id: 'world-currents-cold',
              type: 'line',
              source: 'world-currents',
              filter: ['==', ['get', 'kind'], 'cold'],
              layout: { visibility: 'none' },
              paint: {
                'line-color': '#2563EB',
                'line-width': 2.6,
                'line-dasharray': [5, 3],
                'line-opacity': 0.85,
              },
            },
            {
              id: 'world-trade-line',
              type: 'line',
              source: 'world-trade',
              layout: { visibility: 'none' },
              paint: {
                'line-color': '#EA580C',
                'line-width': 2.2,
                'line-dasharray': [6, 4],
                'line-opacity': 0.82,
              },
            },
            {
              id: 'sovereign-zone-fill',
              type: 'fill',
              source: 'sovereign-zones',
              paint: {
                'fill-color': '#0284C7',
                'fill-opacity': 0.09,
              },
            },
            {
              id: 'sovereign-zone-outline',
              type: 'line',
              source: 'sovereign-zones',
              paint: {
                'line-color': '#0369A1',
                'line-width': 1.5,
                'line-dasharray': [4, 3],
              },
            },
            {
              id: 'vn-rivers-line',
              type: 'line',
              source: 'vn-rivers',
              paint: {
                'line-color': '#0284C7',
                'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.7, 8, 3.1],
                'line-opacity': 0.88,
              },
            },
            {
              id: 'vn-transport-highway',
              type: 'line',
              source: 'vn-transport',
              filter: ['==', ['get', 'kind'], 'highway'],
              paint: {
                'line-color': '#DC2626',
                'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.7, 8, 2.9],
                'line-opacity': 0.85,
              },
            },
            {
              id: 'vn-transport-maritime',
              type: 'line',
              source: 'vn-transport',
              filter: ['==', ['get', 'kind'], 'maritime'],
              paint: {
                'line-color': '#0369A1',
                'line-width': 1.7,
                'line-dasharray': [5, 4],
                'line-opacity': 0.8,
              },
            },
            {
              id: 'vn-monsoon-winter',
              type: 'line',
              source: 'vn-monsoon',
              filter: ['==', ['get', 'season'], 'winter'],
              layout: { visibility: 'none' },
              paint: {
                'line-color': '#1D4ED8',
                'line-width': 3.4,
                'line-dasharray': [6, 3],
              },
            },
            {
              id: 'vn-monsoon-summer',
              type: 'line',
              source: 'vn-monsoon',
              filter: ['==', ['get', 'season'], 'summer'],
              layout: { visibility: 'none' },
              paint: {
                'line-color': '#EA580C',
                'line-width': 3.4,
                'line-dasharray': [6, 3],
              },
            },
            {
              id: 'vn-thematic-circles',
              type: 'circle',
              source: 'vn-thematic-points',
              paint: {
                'circle-radius': ['coalesce', ['get', 'radius'], 9],
                'circle-color': ['coalesce', ['get', 'color'], '#087F73'],
                'circle-opacity': 0.62,
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 1.8,
              },
            },
            {
              id: 'historical-lines-solid',
              type: 'line',
              source: 'historical-lines',
              filter: ['!=', ['get', 'dashed'], true],
              paint: {
                'line-color': ['get', 'color'],
                'line-width': 3.2,
                'line-opacity': 0.92,
              },
            },
            {
              id: 'historical-lines-dashed',
              type: 'line',
              source: 'historical-lines',
              filter: ['==', ['get', 'dashed'], true],
              paint: {
                'line-color': ['get', 'color'],
                'line-width': 2.6,
                'line-dasharray': [4, 3],
                'line-opacity': 0.9,
              },
            },
            {
              id: 'sovereign-islands-dots',
              type: 'circle',
              source: 'sovereign-islands',
              paint: {
                'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 3.2, 8, 5.5],
                'circle-color': '#0284C7',
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 1.5,
              },
            },
            {
              id: 'measure-poly-fill',
              type: 'fill',
              source: 'measure-geo',
              filter: ['==', ['geometry-type'], 'Polygon'],
              paint: {
                'fill-color': '#F59E0B',
                'fill-opacity': 0.24,
              },
            },
            {
              id: 'measure-line',
              type: 'line',
              source: 'measure-geo',
              filter: ['in', ['geometry-type'], ['literal', ['LineString', 'Polygon']]],
              paint: {
                'line-color': '#D97706',
                'line-width': 2.8,
                'line-dasharray': [3, 2],
              },
            },
            {
              id: 'measure-points',
              type: 'circle',
              source: 'measure-geo',
              filter: ['==', ['geometry-type'], 'Point'],
              paint: {
                'circle-radius': 5.5,
                'circle-color': '#F59E0B',
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 2,
              },
            },
            {
              id: 'extra-studio-poly-fill',
              type: 'fill',
              source: 'extra-studio-geo',
              filter: ['==', ['geometry-type'], 'Polygon'],
              paint: {
                'fill-color': ['coalesce', ['get', 'color'], '#087F73'],
                'fill-opacity': 0.25,
              },
            },
            {
              id: 'extra-studio-line',
              type: 'line',
              source: 'extra-studio-geo',
              filter: ['in', ['geometry-type'], ['literal', ['LineString', 'MultiLineString', 'Polygon', 'MultiPolygon']]],
              paint: {
                'line-color': ['coalesce', ['get', 'color'], '#0B3954'],
                'line-width': 2.8,
              },
            },
            {
              id: 'extra-studio-point',
              type: 'circle',
              source: 'extra-studio-geo',
              filter: ['==', ['geometry-type'], 'Point'],
              paint: {
                'circle-radius': 6,
                'circle-color': ['coalesce', ['get', 'color'], '#DC2626'],
                'circle-stroke-color': '#FFFFFF',
                'circle-stroke-width': 2,
              },
            },
          ],
        },
      });
    } catch (err) {
      setMapStatus('error');
      setMapErrorMsg(
        err instanceof Error
          ? `Không thể khởi tạo WebGL MapLibre: ${err.message}`
          : 'Trình duyệt không hỗ trợ WebGL cho MapLibre GL JS. Vui lòng bật tăng tốc phần cứng.'
      );
      return;
    }

    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true, showZoom: true, visualizePitch: true }),
      'top-right'
    );
    map.addControl(
      new maplibregl.ScaleControl({ maxWidth: 150, unit: 'metric' }),
      'bottom-left'
    );

    // Smart error handler: distinguish remote DEM/raster offline tile errors
    // from fatal worker/WebGL/style errors.
    map.on('error', (evt: maplibregl.ErrorEvent & { sourceId?: string }) => {
      const msg = evt?.error?.message ?? '';
      const src = evt?.sourceId ?? '';
      const isRemoteTileError =
        src === 'terrarium-dem' ||
        src === 'opentopo-raster' ||
        /elevation-tiles-prod|opentopomap|Failed to fetch|NetworkError|403|404/i.test(msg);

      if (isRemoteTileError) {
        setDemStatus('offline-fallback');
        onDemStatusChangeRef.current?.('offline-fallback');
        return;
      }

      if (/worker|webgl|context|style/i.test(msg)) {
        setMapStatus('error');
        setMapErrorMsg(`Lỗi tải bản đồ MapLibre: ${msg || 'Không thể khởi tạo WebGL Worker.'}`);
      }
    });

    const syncViewport = () => {
      setViewMeta({
        zoom: Number(map.getZoom().toFixed(2)),
        pitch: Math.round(map.getPitch()),
        bearing: Math.round(map.getBearing()),
      });
      setProjectionTick((t) => t + 1);
    };

    const markReady = () => {
      setMapStatus('ready');
      map.resize();
      syncViewport();
    };

    map.on('style.load', markReady);
    map.on('load', markReady);
    map.on('move', syncViewport);
    map.on('moveend', () => {
      if (suppressSyncRef.current) return;
      const c = map.getCenter();
      onCameraChangeRef.current?.({
        center: [c.lng, c.lat],
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
    });
    map.on('zoom', syncViewport);
    map.on('pitch', syncViewport);
    map.on('rotate', syncViewport);

    map.on('mousemove', (e: maplibregl.MapMouseEvent) => {
      setCursorCoord({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    });

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      const pt = { lat: e.lngLat.lat, lon: e.lngLat.lng };
      if (measureModeRef.current !== 'none' && onMapClickMeasureRef.current) {
        onMapClickMeasureRef.current(pt);
      }
      onMapClickCoordRef.current?.(pt);
    });

    let rafId = 0;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setViewportSize({ width: Math.max(240, width), height: Math.max(240, height) });
        map.resize();
        setProjectionTick((t) => t + 1);
      });
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      setMapStatus('loading');
    };
  }, [retryNonce]);

  const mapReady = mapStatus === 'ready';

  // =========================================================================
  // SYNC SCOPE / COUNTRY / MODE CAMERA TRANSITIONS
  // =========================================================================
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (effectiveScope === 'world') {
      setIs3D(false);
      map.flyTo({ center: [22, 16], zoom: 1.6, pitch: 0, bearing: 0, duration: 850 });
      return;
    }

    if (effectiveScope === 'country' && activeCountry) {
      map.flyTo({
        center: activeCountry.center,
        zoom: activeCountry.zoom,
        pitch: is3D ? 45 : 0,
        bearing: 0,
        duration: 850,
      });
      return;
    }

    const should3D = forcedViewMode
      ? forcedViewMode === '3d'
      : mode === 'terrain-3d' || (mode === 'lesson' && activeLessonPreset.enable3D);
    setIs3D(should3D);

    if (mode === 'historical') {
      map.flyTo({ center: activeEra.center, zoom: activeEra.zoom, pitch: 0, bearing: 0, duration: 800 });
    } else if (mode === 'historical-events') {
      map.flyTo({ center: activeEvent.center, zoom: activeEvent.zoom, pitch: 22, bearing: 0, duration: 850 });
    } else if (mode === 'lesson') {
      map.flyTo({
        center: activeLessonPreset.center,
        zoom: activeLessonPreset.zoom,
        pitch: activeLessonPreset.pitch,
        bearing: activeLessonPreset.bearing,
        duration: 850,
      });
    } else {
      map.flyTo({
        center: activeModeDef.defaultCenter,
        zoom: activeModeDef.defaultZoom,
        pitch: activeModeDef.defaultPitch,
        bearing: activeModeDef.defaultBearing,
        duration: 800,
      });
    }
  }, [
    effectiveScope,
    effectiveCountryId,
    mode,
    historicalEraId,
    historicalEventId,
    lessonPresetId,
    mapReady,
  ]);

  // Focus specific Grade 12 region when requested
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !focusRegionId || effectiveScope !== 'vietnam') return;
    const reg = VIETNAM_ECONOMIC_REGIONS.find((r) => r.id === focusRegionId);
    if (reg) {
      map.flyTo({
        center: reg.center,
        zoom: reg.zoom,
        pitch: is3D ? 48 : 0,
        duration: 800,
      });
    }
  }, [focusRegionId, mapReady, is3D, effectiveScope]);

  // =========================================================================
  // SYNC 3D DEM TERRAIN, ALL 18 GIS LAYERS, WORLD/COUNTRY POLYGONS & HISTORICAL
  // =========================================================================
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const defaultOpacity = Math.max(0.15, Math.min(1, layerOpacity / 100));
    const getOp = (layerKey: string) => {
      const val = layerOpacities?.[layerKey];
      return val !== undefined ? Math.max(0.15, Math.min(1, val / 100)) : defaultOpacity;
    };

    // Toggle real 3D Terrain
    try {
      if (is3D) {
        map.setTerrain({ source: 'terrarium-dem', exaggeration });
      } else {
        map.setTerrain(null);
      }
    } catch {
      setDemStatus('offline-fallback');
      onDemStatusChangeRef.current?.('offline-fallback');
    }

    const setVis = (layerId: string, visible: boolean) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
      }
    };

    const isVietnam = effectiveScope === 'vietnam';
    const isWorldOrCountry = !isVietnam;
    const isHistMode = isVietnam && (mode === 'historical' || mode === 'historical-events');
    const showRelief =
      isVietnam &&
      !isHistMode &&
      (mode === 'terrain-3d' || enabledLayers.has('dia-hinh'));

    // Highlighted Country Polygon Source (Grade 11 / Country Atlas)
    const hlSrc = map.getSource('highlighted-country') as maplibregl.GeoJSONSource | undefined;
    if (hlSrc) {
      if (effectiveScope === 'country' && activeCountry) {
        hlSrc.setData(getHighlightedCountriesGeoJSON(activeCountry.isoCodes));
        if (map.getLayer('highlighted-country-fill')) {
          map.setPaintProperty('highlighted-country-fill', 'fill-color', activeCountry.color);
          map.setPaintProperty('highlighted-country-fill', 'fill-opacity', 0.36 * getOp('w-quoc-gia'));
        }
        if (map.getLayer('highlighted-country-border')) {
          map.setPaintProperty('highlighted-country-border', 'line-color', activeCountry.color);
        }
      } else {
        hlSrc.setData(EMPTY_FC);
      }
    }

    // Thematic GIS Point Layer filtering (Vietnam only)
    const activeThematicSet = new Set(THEMATIC_POINT_LAYERS.filter((l) => enabledLayers.has(l)));
    const thematicSrc = map.getSource('vn-thematic-points') as maplibregl.GeoJSONSource | undefined;
    if (thematicSrc) {
      if (isVietnam && !isHistMode && activeThematicSet.size > 0) {
        thematicSrc.setData({
          type: 'FeatureCollection',
          features: VIETNAM_THEMATIC_GIS_POINTS.features.filter((f) =>
            activeThematicSet.has(String((f.properties as { layer?: string })?.layer ?? ''))
          ),
        });
      } else {
        thematicSrc.setData(EMPTY_FC);
      }
    }

    setVis('international-borders', isVietnam || enabledLayers.has('w-quoc-gia'));
    setVis('opentopo-layer', useTopoTiles && !isHistMode);
    setVis('hypsometric-fill', showRelief);
    setVis('vn-soils-fill', isVietnam && !isHistMode && enabledLayers.has('dat'));
    setVis('dem-hillshade', showRelief || (isWorldOrCountry && enabledLayers.has('w-dia-hinh')) || is3D);

    // Strictly isolated World Atlas layers
    setVis('world-climate-fill', isWorldOrCountry && enabledLayers.has('w-doi-thien-nhien'));
    setVis('world-rivers-line', isWorldOrCountry && enabledLayers.has('w-song-ho'));
    setVis('world-currents-warm', isWorldOrCountry && enabledLayers.has('w-dong-bien'));
    setVis('world-currents-cold', isWorldOrCountry && enabledLayers.has('w-dong-bien'));
    setVis('world-trade-line', isWorldOrCountry && enabledLayers.has('w-hang-hai'));

    // Strictly isolated Vietnam layers
    setVis('vn-rivers-line', isVietnam && !isHistMode && enabledLayers.has('song-ngoi'));
    setVis('vn-transport-highway', isVietnam && !isHistMode && enabledLayers.has('giao-thong'));
    setVis('vn-transport-maritime', isVietnam && !isHistMode && (enabledLayers.has('giao-thong') || enabledLayers.has('bien-dao')));
    setVis('vn-monsoon-winter', isVietnam && !isHistMode && enabledLayers.has('khi-hau'));
    setVis('vn-monsoon-summer', isVietnam && !isHistMode && enabledLayers.has('khi-hau'));
    setVis('vn-thematic-circles', isVietnam && !isHistMode && activeThematicSet.size > 0);
    setVis('sovereign-zone-fill', (isVietnam && (enabledLayers.has('bien-dao') || enabledLayers.has('vi-tri') || mode === 'heritage')) || activeCountry?.id === 'asean');
    setVis('sovereign-zone-outline', (isVietnam && (enabledLayers.has('bien-dao') || enabledLayers.has('vi-tri') || mode === 'heritage')) || activeCountry?.id === 'asean');
    setVis('sovereign-islands-dots', (isVietnam && (enabledLayers.has('bien-dao') || enabledLayers.has('vi-tri') || mode === 'heritage')) || activeCountry?.id === 'asean');

    // Mode-appropriate land styling + per-layer opacity (never dims text labels or UI)
    if (map.getLayer('neighbors-fill')) {
      map.setPaintProperty('neighbors-fill', 'fill-color', isWorldOrCountry ? '#E9EFE6' : '#EDF2F7');
      map.setPaintProperty('neighbors-fill', 'fill-opacity', isWorldOrCountry ? Math.max(0.55, getOp('w-quoc-gia')) : 0.96);
    }

    if (map.getLayer('vietnam-base-fill')) {
      const baseFill = isWorldOrCountry
        ? '#D9ECD5'
        : mode === 'physical' || mode === 'terrain-3d'
          ? '#DCEAC8'
          : mode === 'historical'
            ? '#F3F0E6'
            : mode === 'heritage'
              ? '#EEF5EC'
              : enabledLayers.has('dan-cu')
                ? '#FDE4E7'
                : '#E6F1E0';
      map.setPaintProperty('vietnam-base-fill', 'fill-color', baseFill);
      map.setPaintProperty('vietnam-base-fill', 'fill-opacity', isVietnam ? Math.max(0.6, getOp('vi-tri')) : 0.95);
    }

    if (map.getLayer('hypsometric-fill')) {
      map.setPaintProperty('hypsometric-fill', 'fill-opacity', 0.52 * getOp('dia-hinh'));
    }
    if (map.getLayer('vn-soils-fill')) {
      map.setPaintProperty('vn-soils-fill', 'fill-opacity', 0.52 * getOp('dat'));
    }
    if (map.getLayer('vn-rivers-line')) {
      map.setPaintProperty('vn-rivers-line', 'line-opacity', 0.92 * getOp('song-ngoi'));
    }
    if (map.getLayer('vn-transport-highway')) {
      map.setPaintProperty('vn-transport-highway', 'line-opacity', 0.92 * getOp('giao-thong'));
    }
    if (map.getLayer('vn-monsoon-winter')) {
      map.setPaintProperty('vn-monsoon-winter', 'line-opacity', 0.92 * getOp('khi-hau'));
    }
    if (map.getLayer('vn-monsoon-summer')) {
      map.setPaintProperty('vn-monsoon-summer', 'line-opacity', 0.92 * getOp('khi-hau'));
    }
    if (map.getLayer('world-climate-fill')) {
      map.setPaintProperty('world-climate-fill', 'fill-opacity', 0.24 * getOp('w-doi-thien-nhien'));
    }
    if (map.getLayer('world-rivers-line')) {
      map.setPaintProperty('world-rivers-line', 'line-opacity', 0.92 * getOp('w-song-ho'));
    }
    if (map.getLayer('world-currents-warm')) {
      map.setPaintProperty('world-currents-warm', 'line-opacity', 0.9 * getOp('w-dong-bien'));
    }
    if (map.getLayer('world-currents-cold')) {
      map.setPaintProperty('world-currents-cold', 'line-opacity', 0.9 * getOp('w-dong-bien'));
    }
    if (map.getLayer('world-trade-line')) {
      map.setPaintProperty('world-trade-line', 'line-opacity', 0.9 * getOp('w-hang-hai'));
    }

    // Update historical / event GeoJSON sources dynamically
    const histZonesSrc = map.getSource('historical-zones') as maplibregl.GeoJSONSource | undefined;
    const histLinesSrc = map.getSource('historical-lines') as maplibregl.GeoJSONSource | undefined;

    if (isVietnam && mode === 'historical') {
      const zoneFeatures: Feature<Polygon>[] = activeEra.zones.map((z) => ({
        type: 'Feature',
        properties: { id: z.id, label: z.label, fillColor: z.fillColor, borderColor: z.borderColor },
        geometry: { type: 'Polygon', coordinates: [z.coordinates] },
      }));
      histZonesSrc?.setData({ type: 'FeatureCollection', features: zoneFeatures });

      const lineFeatures: Feature<LineString>[] = [];
      if (activeEra.dividingLine) {
        lineFeatures.push({
          type: 'Feature',
          properties: { label: activeEra.dividingLine.label, color: activeEra.dividingLine.color, dashed: true },
          geometry: { type: 'LineString', coordinates: activeEra.dividingLine.coordinates },
        });
      }
      if (activeEra.routes) {
        for (const r of activeEra.routes) {
          lineFeatures.push({
            type: 'Feature',
            properties: { label: r.label, color: r.color, dashed: !!r.dashed },
            geometry: { type: 'LineString', coordinates: r.coordinates },
          });
        }
      }
      histLinesSrc?.setData({ type: 'FeatureCollection', features: lineFeatures });
    } else if (isVietnam && mode === 'historical-events') {
      histZonesSrc?.setData(EMPTY_FC);
      const lineFeatures: Feature<LineString>[] = activeEvent.routes.map((r) => ({
        type: 'Feature',
        properties: { label: r.label, color: r.color, dashed: !!r.dashed },
        geometry: { type: 'LineString', coordinates: r.coordinates },
      }));
      histLinesSrc?.setData({ type: 'FeatureCollection', features: lineFeatures });
    } else {
      histZonesSrc?.setData(EMPTY_FC);
      histLinesSrc?.setData(EMPTY_FC);
    }
  }, [
    mapReady,
    effectiveScope,
    activeCountry,
    mode,
    is3D,
    exaggeration,
    useTopoTiles,
    enabledLayers,
    layerOpacity,
    layerOpacities,
    activeEra,
    activeEvent,
  ]);

  // Sync GIS Measurement Geometry on MapLibre canvas
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('measure-geo') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    const features: Feature<Point | LineString | Polygon>[] = [];
    for (const pt of measurePoints) {
      features.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates: [pt.lon, pt.lat] },
      });
    }
    if (measurePoints.length >= 2) {
      const coords = measurePoints.map((p) => [p.lon, p.lat]);
      if (measureMode === 'area' && measurePoints.length >= 3) {
        features.push({
          type: 'Feature',
          properties: {},
          geometry: { type: 'Polygon', coordinates: [[...coords, coords[0]]] },
        });
      } else {
        features.push({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: coords },
        });
      }
    }
    src.setData({ type: 'FeatureCollection', features });
  }, [measurePoints, measureMode, mapReady]);

  // Sync forcedViewMode (2D vs 3D in synchronized split mode)
  useEffect(() => {
    if (!forcedViewMode) return;
    const next3D = forcedViewMode === '3d';
    setIs3D(next3D);
    const map = mapRef.current;
    if (map && mapReady) {
      map.easeTo({ pitch: next3D ? 55 : 0, bearing: next3D ? -14 : 0, duration: 500 });
    }
  }, [forcedViewMode, mapReady]);

  // Sync hideBuiltInLabels prop
  useEffect(() => {
    setShowLabels(!hideBuiltInLabels);
  }, [hideBuiltInLabels]);

  // Sync extra studio GeoJSON (custom drawings, transects, imported GeoJSON/KML/GPX)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('extra-studio-geo') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    src.setData(extraGeoJson ?? EMPTY_FC);
  }, [extraGeoJson, mapReady]);

  // Apply external synchronized camera updates (2D <-> 3D split sync)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !syncCamera || syncCamera.sourceId === cameraInstanceId) return;
    suppressSyncRef.current = true;
    map.jumpTo({
      center: syncCamera.center,
      zoom: syncCamera.zoom,
    });
    const tid = window.setTimeout(() => {
      suppressSyncRef.current = false;
    }, 60);
    return () => window.clearTimeout(tid);
  }, [syncCamera, cameraInstanceId, mapReady]);

  // Project extra custom markers (Blank maps, Games, Teacher Authoring pins)
  const projectedExtraMarkers = useMemo(() => {
    const map = mapRef.current;
    if (!map || !mapReady || extraMarkers.length === 0) return [];
    return extraMarkers
      .map((em) => {
        const pt = map.project([em.lon, em.lat]);
        const inView =
          pt.x >= -30 &&
          pt.x <= viewportSize.width + 30 &&
          pt.y >= -30 &&
          pt.y <= viewportSize.height + 30;
        return { ...em, sx: pt.x, sy: pt.y, inView };
      })
      .filter((em) => em.inView);
  }, [extraMarkers, mapReady, projectionTick, viewportSize]);

  // =========================================================================
  // COMPUTE ZERO-OVERLAP PROJECTED LABELS WITH PROGRESSIVE ZOOM DENSITY
  // =========================================================================
  const projectedMarkers = useMemo(() => {
    const map = mapRef.current;
    if (!map || !mapReady || hideBuiltInMarkers) return { markers: [], labels: [] };

    const zoom = map.getZoom();
    const visiblePts = activePoints.filter(
      (p) => zoom >= p.minZoom || selectedFeature?.id === p.id
    );

    const markers = visiblePts
      .map((p) => {
        const pt = map.project([p.lon, p.lat]);
        const inView =
          pt.x >= -24 &&
          pt.x <= viewportSize.width + 24 &&
          pt.y >= -24 &&
          pt.y <= viewportSize.height + 24;
        return { ...p, sx: pt.x, sy: pt.y, inView };
      })
      .filter((m) => m.inView);

    const labelInputs: ManagedLabelInput[] = markers.map((m) => ({
      id: m.id,
      text: m.shortName,
      anchorX: m.sx,
      anchorY: m.sy,
      group: m.badgeKind ?? 'standard',
      priority: m.priority,
      isSelected: selectedFeature?.id === m.id,
    }));

    const maxVisible = compact ? 10 : zoom >= 6.5 ? 20 : zoom >= 5.2 ? 14 : 11;
    const resolved = showLabels
      ? resolveLabelLayout(
          labelInputs,
          { width: viewportSize.width, height: viewportSize.height, padding: 14 },
          { maxVisible }
        )
      : [];

    const byId = new Map(markers.map((m) => [m.id, m]));
    const labels = resolved
      .filter((r) => r.visible)
      .map((r) => ({ ...r, data: byId.get(r.id)! }));

    return { markers, labels };
  }, [activePoints, mapReady, projectionTick, viewportSize, selectedFeature, showLabels, compact, hideBuiltInMarkers]);

  // Toggle 2D / 3D smoothly
  const handleToggle3D = () => {
    const map = mapRef.current;
    const next = !is3D;
    setIs3D(next);
    if (map) {
      map.easeTo({
        pitch: next ? 56 : 0,
        bearing: next ? -16 : 0,
        duration: 700,
      });
    }
    if (next && mode !== 'terrain-3d' && onModeChange && effectiveScope === 'vietnam') {
      // Keep user's selected mode while enabling 3D relief
    }
  };

  const handleRotateStep = (deltaDeg: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ bearing: map.getBearing() + deltaDeg, duration: 350 });
  };

  const handlePitchStep = (deltaPitch: number) => {
    const map = mapRef.current;
    if (!map) return;
    const nextPitch = Math.max(0, Math.min(72, map.getPitch() + deltaPitch));
    if (nextPitch > 10 && !is3D) setIs3D(true);
    map.easeTo({ pitch: nextPitch, duration: 350 });
  };

  const handleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    } else {
      el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const containerHeight = heightClass ?? (compact ? 'h-[430px]' : 'h-[580px] sm:h-[640px]');

  const legendTitle =
    effectiveScope === 'world'
      ? 'Atlat Thế giới'
      : effectiveScope === 'country' && activeCountry
        ? activeCountry.shortName
        : activeModeDef.shortLabel;

  return (
    <div
      ref={wrapperRef}
      className={`relative overflow-hidden rounded-xl border border-[#DCE5F0] bg-[#C5E4F7] ${
        isFullscreen ? 'h-screen w-screen rounded-none' : containerHeight
      }`}
    >
      {/* WebGL MapLibre Container */}
      <div
        ref={mapContainerRef}
        className={`h-full w-full ${measureMode !== 'none' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        aria-label="Bản đồ tương tác 2D/3D MapLibre GL JS"
      />

      {/* Loading State Overlay */}
      {mapStatus === 'loading' && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#C5E4F7]/75 backdrop-blur-[1px]">
          <div className="flex items-center gap-3 rounded-xl border border-[#DCE5F0] bg-white px-5 py-3 shadow-md">
            <Loader2 className="h-5 w-5 animate-spin text-[#0B3954]" />
            <span className="text-[15px] font-semibold text-[#172B4D]">
              Đang khởi tạo bản đồ vector MapLibre GL JS...
            </span>
          </div>
        </div>
      )}

      {/* Error + Retry Overlay */}
      {mapStatus === 'error' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/75 p-6 text-center">
          <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 text-[#172B4D] shadow-xl">
            <AlertTriangle className="mx-auto h-9 w-9 text-amber-600" />
            <p className="mt-2 text-[17px] font-bold text-[#0B3954]">Không thể hiển thị bản đồ WebGL</p>
            <p className="mt-2 text-[15px] text-[#50607A]">
              {mapErrorMsg ?? 'Đã xảy ra sự cố khi khởi tạo bộ dựng bản đồ MapLibre GL JS.'}
            </p>
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B3954] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092D43]"
            >
              <RefreshCw className="h-4 w-4" />
              Thử lại
            </button>
          </div>
        </div>
      )}

      {/* ==================== TOP-LEFT INTERACTIVE TOOLBAR ==================== */}
      {!hideTopToolbar && (
        <div className="pointer-events-none absolute top-3 left-3 z-20 flex max-w-[calc(100%-64px)] flex-wrap items-center gap-1.5">
          {/* 2D / 3D Switch */}
          {!hideModeSwitch && (
            <div className="pointer-events-auto inline-flex rounded-xl border border-[#DCE5F0] bg-white/95 p-1 shadow-sm backdrop-blur-sm">
              <button
                type="button"
                onClick={() => {
                  if (is3D) handleToggle3D();
                }}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3 py-1 text-[15px] font-semibold ${
                  !is3D ? 'bg-[#0B3954] text-white' : 'text-[#172B4D] hover:bg-slate-100'
                }`}
              >
                <MapIcon className="h-4 w-4" />
                2D
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!is3D) handleToggle3D();
                }}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3 py-1 text-[15px] font-semibold ${
                  is3D ? 'bg-[#087F73] text-white' : 'text-[#172B4D] hover:bg-slate-100'
                }`}
              >
                <Box className="h-4 w-4" />
                Địa hình 3D
              </button>
            </div>
          )}

          {/* 3D Tilt / Rotate / Elevation Exaggeration controls */}
          {is3D && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
              <button
                type="button"
                onClick={() => handleRotateStep(-25)}
                title="Xoay trái 25°"
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg text-[#172B4D] hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleRotateStep(25)}
                title="Xoay phải 25°"
                className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg text-[#172B4D] hover:bg-slate-100"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handlePitchStep(14)}
                className="rounded-lg bg-[#F5F8FC] px-2.5 py-1 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA]"
              >
                Nghiêng+
              </button>
              <label className="ml-1 flex items-center gap-1.5 text-[15px] font-medium text-[#172B4D]">
                <span>Phóng đại {exaggeration.toFixed(1)}×</span>
                <input
                  type="range"
                  min={1}
                  max={3.5}
                  step={0.1}
                  value={exaggeration}
                  onChange={(e) => setExaggeration(Number(e.target.value))}
                  className="w-16 accent-[#087F73]"
                />
              </label>
            </div>
          )}

          {/* Labels, Legend, Reset, Fullscreen */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {!compact && mode !== 'historical' && mode !== 'historical-events' && is3D && (
              <button
                type="button"
                onClick={() => setUseTopoTiles((v) => !v)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1 text-[15px] font-semibold shadow-sm backdrop-blur-sm ${
                  useTopoTiles
                    ? 'border-[#087F73] bg-[#087F73] text-white'
                    : 'border-[#DCE5F0] bg-white/95 text-[#172B4D] hover:bg-white'
                }`}
                title="Bật/tắt lớp nền địa hình trực tuyến"
              >
                <Mountain className="h-4 w-4" />
                Nền địa hình
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white/95 px-3 py-1 text-[15px] font-semibold text-[#172B4D] shadow-sm backdrop-blur-sm hover:bg-white"
            >
              {showLabels ? <Eye className="h-4 w-4 text-[#0B3954]" /> : <EyeOff className="h-4 w-4 text-slate-500" />}
              Nhãn
            </button>

            <button
              type="button"
              onClick={() => setShowLegend((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1 text-[15px] font-semibold shadow-sm backdrop-blur-sm ${
                showLegend
                  ? 'border-[#0B3954] bg-[#0B3954] text-white'
                  : 'border-[#DCE5F0] bg-white/95 text-[#172B4D] hover:bg-white'
              }`}
            >
              <Layers className="h-4 w-4" />
              Chú giải
            </button>

            <button
              type="button"
              onClick={resetView}
              title="Khôi phục góc nhìn ban đầu"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white/95 px-3 py-1 text-[15px] font-semibold text-[#172B4D] shadow-sm backdrop-blur-sm hover:bg-white"
            >
              <Compass className="h-4 w-4 text-[#0284C7]" />
              Đặt lại
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              title={isFullscreen ? 'Thu nhỏ màn hình' : 'Toàn màn hình'}
              className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#DCE5F0] bg-white/95 px-2.5 py-1 text-[#172B4D] shadow-sm backdrop-blur-sm hover:bg-white"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Honest terrain fallback notice when remote elevation tiles are unavailable */}
          {demStatus === 'offline-fallback' && is3D && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-1 text-[15px] font-medium text-amber-950 shadow-sm">
              <WifiOff className="h-4 w-4 text-amber-700" />
              <span>Không tải được dữ liệu độ cao 3D trực tuyến – đang hiển thị nền bản đồ 2D cục bộ.</span>
            </div>
          )}
        </div>
      )}

      {/* ==================== ZERO-OVERLAP INTERACTIVE MARKERS & LABELS ==================== */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <svg className="absolute inset-0 h-full w-full">
          {projectedMarkers.labels.map(
            (lbl) =>
              lbl.needsLeader && (
                <line
                  key={`ldr-${lbl.id}`}
                  x1={lbl.anchorX}
                  y1={lbl.anchorY}
                  x2={lbl.x + lbl.width / 2}
                  y2={lbl.y + lbl.height / 2}
                  stroke={lbl.data.accentColor}
                  strokeWidth={1.3}
                  strokeDasharray="3 2"
                  opacity={0.75}
                />
              )
          )}
        </svg>

        {projectedMarkers.markers.map((m) => {
          const isSel = selectedFeature?.id === m.id;
          return (
            <button
              key={`dot-${m.id}`}
              type="button"
              onClick={() => {
                onSelectFeature?.({
                  id: m.id,
                  name: m.name,
                  category: m.category,
                  lat: m.lat,
                  lon: m.lon,
                  accentColor: m.accentColor,
                  summary: m.summary,
                  details: m.details,
                  meta: m.meta,
                });
              }}
              style={{
                left: `${m.sx}px`,
                top: `${m.sy}px`,
                backgroundColor: m.accentColor,
              }}
              title={m.name}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition-transform hover:scale-125 ${
                isSel
                  ? 'h-4 w-4 ring-4 ring-sky-400/50'
                  : m.badgeKind === 'capital' || m.badgeKind === 'sovereign'
                    ? 'h-3.5 w-3.5'
                    : 'h-3 w-3'
              }`}
            />
          );
        })}

        {projectedMarkers.labels.map((lbl) => {
          const m = lbl.data;
          const isSel = selectedFeature?.id === m.id;
          const isSovereign = m.badgeKind === 'sovereign';
          return (
            <button
              key={`lbl-${lbl.id}`}
              type="button"
              onClick={() => {
                onSelectFeature?.({
                  id: m.id,
                  name: m.name,
                  category: m.category,
                  lat: m.lat,
                  lon: m.lon,
                  accentColor: m.accentColor,
                  summary: m.summary,
                  details: m.details,
                  meta: m.meta,
                });
              }}
              style={{
                left: `${lbl.x}px`,
                top: `${lbl.y}px`,
                fontSize: `${Math.round(15 * fontScale)}px`,
              }}
              className={`pointer-events-auto absolute whitespace-nowrap rounded-lg border px-2 py-0.5 leading-tight shadow-sm transition-colors ${
                isSel
                  ? 'z-20 border-[#0B3954] bg-[#0B3954] font-bold text-white'
                  : isSovereign
                    ? 'border-[#0284C7] bg-sky-50/95 font-bold text-[#075985] hover:bg-sky-100'
                    : 'border-slate-300/90 bg-white/92 font-semibold text-[#172B4D] hover:border-[#0B3954] hover:bg-white'
              }`}
            >
              {m.badgeKind === 'capital' && <span className="mr-1 text-amber-500">★</span>}
              {m.badgeKind === 'peak' && <span className="mr-1 text-[#9A5B25]">▲</span>}
              {lbl.text}
            </button>
          );
        })}

        {/* Custom Extra Markers (Blank Maps, 20 Map Games, Authoring Studio Pins) */}
        {projectedExtraMarkers.map((em) => (
          <div
            key={`extra-${em.id}`}
            style={{ left: `${em.sx}px`, top: `${em.sy}px` }}
            className="pointer-events-auto absolute z-20 -translate-x-1/2 -translate-y-1/2"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                em.onClick?.();
              }}
              style={{ backgroundColor: em.color }}
              className={`flex h-7 min-w-[28px] items-center justify-center rounded-full border-2 border-white px-1.5 text-[14px] font-bold text-white shadow-md transition-transform hover:scale-110 ${
                em.isSelected ? 'ring-4 ring-amber-400/70' : ''
              }`}
              title={em.label ?? em.badge ?? ''}
            >
              {em.badge ?? '●'}
            </button>
            {em.showLabel && em.label && (
              <div className="pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-slate-300 bg-white/95 px-2 py-0.5 text-[15px] font-semibold text-[#172B4D] shadow-sm">
                {em.label}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ==================== DYNAMIC, DRAGGABLE & COLLAPSIBLE LEGEND PANEL ==================== */}
      {showLegend && (
        <div
          style={{
            transform: `translate(${legendOffset.x}px, ${legendOffset.y}px)`,
          }}
          className="absolute bottom-11 left-3 z-20 w-[300px] max-w-[calc(100%-24px)] rounded-xl border border-[#DCE5F0] bg-white/96 shadow-md backdrop-blur-sm"
        >
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragStateRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: legendOffset.x,
                origY: legendOffset.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragStateRef.current) return;
              const dx = e.clientX - dragStateRef.current.startX;
              const dy = e.clientY - dragStateRef.current.startY;
              const maxX = Math.max(0, viewportSize.width - 330);
              const minY = -Math.max(0, viewportSize.height - 200);
              setLegendOffset({
                x: Math.max(0, Math.min(maxX, dragStateRef.current.origX + dx)),
                y: Math.max(minY, Math.min(20, dragStateRef.current.origY + dy)),
              });
            }}
            onPointerUp={() => {
              dragStateRef.current = null;
            }}
            title="Kéo để di chuyển bảng chú giải"
            className="flex cursor-grab items-center justify-between gap-1.5 rounded-t-xl border-b border-slate-200 bg-slate-50/90 px-3 py-2 active:cursor-grabbing"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <GripHorizontal className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="truncate text-[15px] font-bold text-[#0B3954]">
                Chú giải · {legendTitle}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {(legendOffset.x !== 0 || legendOffset.y !== 0) && (
                <button
                  type="button"
                  onClick={() => setLegendOffset({ x: 0, y: 0 })}
                  className="rounded px-1.5 py-0.5 text-[13px] font-semibold text-sky-800 hover:bg-sky-100"
                  title="Đặt lại vị trí bảng chú giải"
                >
                  Đặt lại
                </button>
              )}
              <button
                type="button"
                onClick={() => setLegendCollapsed((v) => !v)}
                className="rounded p-1 text-slate-600 hover:bg-slate-200"
                aria-label={legendCollapsed ? 'Mở rộng chú giải' : 'Thu gọn chú giải'}
                title={legendCollapsed ? 'Mở rộng' : 'Thu gọn'}
              >
                {legendCollapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setShowLegend(false)}
                className="rounded p-1 text-slate-600 hover:bg-slate-200"
                aria-label="Ẩn chú giải"
                title="Ẩn chú giải"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!legendCollapsed && (
            <div className="geo-scroll max-h-[240px] space-y-1.5 overflow-y-auto p-3 text-[15px] text-[#172B4D]">
              {effectiveScope === 'world' || effectiveScope === 'country' ? (
                <>
                  {effectiveScope === 'country' && activeCountry && (
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-5 shrink-0 rounded-sm border"
                        style={{
                          backgroundColor: `${activeCountry.color}55`,
                          borderColor: activeCountry.color,
                        }}
                      />
                      <span>Lãnh thổ {activeCountry.shortName}</span>
                    </div>
                  )}
                  {WORLD_ATLAS_LAYERS.filter((l) => enabledLayers.has(l.id)).map((l) => (
                    <div key={l.id} className="flex items-center gap-2">
                      {l.id === 'w-song-ho' ? (
                        <span className="h-0.5 w-5 shrink-0 bg-[#0284C7]" />
                      ) : l.id === 'w-hang-hai' ? (
                        <span className="h-0.5 w-5 shrink-0 border-t-2 border-dashed border-[#EA580C]" />
                      ) : l.id === 'w-dong-bien' ? (
                        <span className="inline-flex w-5 shrink-0 flex-col gap-0.5">
                          <span className="h-0.5 w-full bg-[#DC2626]" />
                          <span className="h-0.5 w-full border-t-2 border-dashed border-[#2563EB]" />
                        </span>
                      ) : (
                        <span
                          className="h-3.5 w-5 shrink-0 rounded-sm border border-slate-400/70"
                          style={{ backgroundColor: `${l.color}33`, borderColor: l.color }}
                        />
                      )}
                      <span className="leading-snug">{l.name}</span>
                    </div>
                  ))}
                  {enabledLayers.size === 0 && (
                    <p className="text-[15px] text-slate-600">Chưa bật lớp dữ liệu nào.</p>
                  )}
                </>
              ) : mode === 'historical' ? (
                <>
                  {activeEra.zones.map((z) => (
                    <div key={z.id} className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-5 shrink-0 rounded-sm border"
                        style={{ backgroundColor: `${z.fillColor}55`, borderColor: z.borderColor }}
                      />
                      <span className="leading-snug">{z.label}</span>
                    </div>
                  ))}
                  {activeEra.dividingLine && (
                    <div className="flex items-center gap-2">
                      <span
                        className="h-0.5 w-5 shrink-0 border-t-2 border-dashed"
                        style={{ borderColor: activeEra.dividingLine.color }}
                      />
                      <span className="leading-snug">{activeEra.dividingLine.label}</span>
                    </div>
                  )}
                  {activeEra.routes?.map((r) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <span className="h-1 w-5 shrink-0 rounded" style={{ backgroundColor: r.color }} />
                      <span className="leading-snug">{r.label}</span>
                    </div>
                  ))}
                </>
              ) : mode === 'historical-events' ? (
                <>
                  {activeEvent.routes.map((r) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <span
                        className={`h-1 w-5 shrink-0 ${r.dashed ? 'border-t-2 border-dashed bg-transparent' : 'rounded'}`}
                        style={{
                          backgroundColor: r.dashed ? 'transparent' : r.color,
                          borderColor: r.color,
                        }}
                      />
                      <span className="leading-snug">{r.label}</span>
                    </div>
                  ))}
                </>
              ) : mode === 'heritage' ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#087F73]" />
                    <span>Di sản Thiên nhiên UNESCO</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#B45309]" />
                    <span>Di sản Văn hóa UNESCO</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#7C3AED]" />
                    <span>Di sản Hỗn hợp UNESCO</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#DC2626]" />
                    <span>Di tích Quốc gia Đặc biệt</span>
                  </div>
                </>
              ) : (
                <>
                  {(is3D || mode === 'terrain-3d' || enabledLayers.has('dia-hinh')) && (
                    <div className="space-y-1 pb-1">
                      <div className="font-semibold text-[#0B3954]">Thang màu phân tầng độ cao:</div>
                      <div className="grid grid-cols-2 gap-1 text-[15px]">
                        <span className="flex items-center gap-1.5">
                          <span className="h-3 w-4 rounded-sm bg-[#8CC972]" /> Đồng bằng
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-3 w-4 rounded-sm bg-[#DCEAC8]" /> Đồi thấp
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-3 w-4 rounded-sm bg-[#C88D4B]" /> 500–1 500 m
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-3 w-4 rounded-sm bg-[#8F4D24]" /> &gt;1 500 m
                        </span>
                      </div>
                    </div>
                  )}
                  {ATLAS_LAYERS.filter((l) => enabledLayers.has(l.id) && l.id !== 'dia-hinh').map((l) => (
                    <div key={l.id} className="flex items-center gap-2">
                      {l.id === 'song-ngoi' ? (
                        <span className="h-0.5 w-5 shrink-0 bg-[#0284C7]" />
                      ) : l.id === 'khi-hau' ? (
                        <span className="h-0.5 w-5 shrink-0 border-t-2 border-dashed border-[#1D4ED8]" />
                      ) : l.id === 'giao-thong' ? (
                        <span className="h-0.5 w-5 shrink-0 bg-[#DC2626]" />
                      ) : l.id === 'bien-dao' ? (
                        <span className="h-3.5 w-5 shrink-0 rounded-sm border border-dashed border-[#0369A1] bg-sky-500/15" />
                      ) : (
                        <span
                          className="h-3.5 w-5 shrink-0 rounded-sm border"
                          style={{ backgroundColor: `${l.color}33`, borderColor: l.color }}
                        />
                      )}
                      <span className="leading-snug">{l.name}</span>
                    </div>
                  ))}
                  {enabledLayers.size === 0 && !is3D && (
                    <p className="text-[15px] text-slate-600">Chưa bật lớp dữ liệu nào.</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== SELECTED PLACE FLOATING INFO POPUP (COMPACT/FULLSCREEN) ==================== */}
      {selectedFeature && (compact || isFullscreen) && (
        <div className="absolute right-3 bottom-11 z-20 w-[310px] max-w-[calc(100%-24px)] rounded-xl border border-[#DCE5F0] bg-white/96 p-3.5 shadow-lg backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[15px] font-bold text-[#0B3954]">{selectedFeature.name}</div>
              <div className="text-[15px] font-medium text-[#087F73]">{selectedFeature.category}</div>
            </div>
            <button
              type="button"
              onClick={() => onSelectFeature?.(null)}
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Đóng thông tin"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-[#172B4D]">{selectedFeature.summary}</p>
          <div className="mt-2 font-mono text-[15px] text-[#50607A]">
            {Math.abs(selectedFeature.lat).toFixed(2)}°{selectedFeature.lat >= 0 ? 'B' : 'N'} ·{' '}
            {Math.abs(selectedFeature.lon).toFixed(2)}°{selectedFeature.lon >= 0 ? 'Đ' : 'T'}
          </div>
        </div>
      )}

      {/* ==================== BOTTOM-RIGHT LIVE COORDINATE & VIEW TELEMETRY ==================== */}
      <div className="pointer-events-none absolute right-3 bottom-2.5 z-20 flex flex-wrap items-center gap-2 rounded-lg border border-[#DCE5F0] bg-white/92 px-3 py-1 font-mono text-[15px] text-[#172B4D] shadow-sm backdrop-blur-sm">
        <span>
          {cursorCoord
            ? `${Math.abs(cursorCoord.lat).toFixed(2)}°${cursorCoord.lat >= 0 ? 'B' : 'N'}, ${Math.abs(cursorCoord.lon).toFixed(2)}°${cursorCoord.lon >= 0 ? 'Đ' : 'T'}`
            : effectiveScope === 'world'
              ? 'Thế giới · WGS84'
              : 'Việt Nam · WGS84'}
        </span>
        <span className="text-slate-300">|</span>
        <span>Z {viewMeta.zoom.toFixed(1)}</span>
        {viewMeta.pitch > 0 && (
          <>
            <span className="text-slate-300">|</span>
            <span>Nghiêng {viewMeta.pitch}°</span>
          </>
        )}
      </div>
    </div>
  );
};
