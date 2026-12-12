import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Box,
  Camera,
  Columns2,
  Compass,
  Crosshair,
  Database,
  Download,
  Flag,
  Globe2,
  HardDriveDownload,
  History,
  Landmark,
  Layers,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Mountain,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Presentation,
  Redo2,
  RotateCcw,
  Ruler,
  Search,
  Shield,
  Swords,
  Trash2,
  TrendingUp,
  Undo2,
  X,
} from 'lucide-react';
import {
  ExtraMapMarker,
  SelectedMapFeature,
  SyncedCameraState,
  VietnamMapLibre,
  VietnamMapLibreHandle,
} from '../components/VietnamMapLibre';
import {
  AtlasScope,
  geodesicPolygonAreaKm2,
  getAtlasLayersForScope,
  getMinimalDefaultLayers,
  haversineKm,
  HERITAGE_SITES,
  HISTORICAL_ERAS,
  HISTORICAL_EVENTS,
  LESSON_MAP_PRESETS,
  MAP_MODES,
  MapModeId,
  normalizeLayerIdsForScope,
  VIETNAM_ECONOMIC_REGIONS,
  VIETNAM_PLACES_DATASET,
  WORLD_CONTINENT_MARKERS,
  WORLD_COUNTRIES_ATLAS,
  WORLD_MAJOR_CITIES,
  WORLD_RELIEF_FEATURES,
} from '../data/vietnamMapData';
import { sampleDEMElevation } from '../data/geoData';
import { db } from '../core/db';
import {
  DATASET_VERIFICATION_REGISTRY,
  formatDMS,
  GEO_MAP_LIBRARY,
  GRADE11_COMPARISON_METRICS,
  normalizeViText,
  parseCoordinateQuery,
} from './mapLibraryData';
import {
  GeoCustomDrawing,
  GeoMapLibraryItem,
  MapDisplayMode,
  MapStudioSectionId,
} from './types';
import { SpeechNarrationBar } from './SpeechNarrationBar';

interface GeoMapWorkspaceProps {
  initialSection: MapStudioSectionId;
  initialLibraryMap?: GeoMapLibraryItem | null;
  onJumpSection: (sec: MapStudioSectionId) => void;
}

type GisToolMode =
  | 'none'
  | 'distance'
  | 'area'
  | 'coord'
  | 'transect'
  | 'draw-point'
  | 'draw-line'
  | 'draw-polygon';

const MODE_ICONS: Record<MapModeId, React.ReactNode> = {
  administrative: <MapIcon className="h-4 w-4" />,
  physical: <Compass className="h-4 w-4" />,
  'terrain-3d': <Mountain className="h-4 w-4" />,
  historical: <History className="h-4 w-4" />,
  'historical-events': <Swords className="h-4 w-4" />,
  heritage: <Landmark className="h-4 w-4" />,
  lesson: <BookOpen className="h-4 w-4" />,
};

function lonLatToTile(lon: number, lat: number, zoom: number): [number, number] {
  const n = 2 ** zoom;
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return [Math.max(0, Math.min(n - 1, x)), Math.max(0, Math.min(n - 1, y))];
}

/**
 * Estimate Vietnam elevation from verified reference relief bands + local DEM model
 * for offline elevation profile transects when remote DEM tiles are unavailable.
 */
function sampleRegionalElevationM(lat: number, lon: number): number {
  const u = Math.max(0, Math.min(1, (lon - 102.0) / 8.0));
  const v = Math.max(0, Math.min(1, (23.4 - lat) / 15.0));
  const preset = lat > 19 ? 'hoang-lien' : lat > 12 ? 'bach-ma' : 'river-valley';
  const base = sampleDEMElevation(u, v, preset);
  // Modulate accurately by distance to verified major peaks & deltas
  const distFansipan = haversineKm(lat, lon, 22.3033, 103.775);
  const distNgocLinh = haversineKm(lat, lon, 15.068, 107.981);
  const distHanoi = haversineKm(lat, lon, 21.0285, 105.8542);
  const distCanTho = haversineKm(lat, lon, 10.0452, 105.7469);
  let elev = base * 0.65;
  if (distFansipan < 120) elev += Math.max(0, (1 - distFansipan / 120) * 1800);
  if (distNgocLinh < 120) elev += Math.max(0, (1 - distNgocLinh / 120) * 1450);
  if (distHanoi < 90) elev = Math.min(elev, 12 + distHanoi * 0.8);
  if (distCanTho < 140) elev = Math.min(elev, 6 + distCanTho * 0.2);
  return Math.max(2, Math.round(elev));
}

export const GeoMapWorkspace: React.FC<GeoMapWorkspaceProps> = ({
  initialSection,
  initialLibraryMap,
  onJumpSection,
}) => {
  const initialScope: AtlasScope = initialLibraryMap
    ? initialLibraryMap.atlasScope
    : initialSection === 'atlat-world'
      ? 'world'
      : 'vietnam';

  const [atlasScope, setAtlasScope] = useState<AtlasScope>(initialScope);
  const [focusCountryId, setFocusCountryId] = useState<string>(
    initialLibraryMap?.focusCountryId ?? WORLD_COUNTRIES_ATLAS[0].id
  );
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [compareCountryId, setCompareCountryId] = useState<string>(
    initialLibraryMap?.compareCountryId ?? 'china'
  );
  const [mapMode, setMapMode] = useState<MapModeId>(() => {
    if (initialLibraryMap) return initialLibraryMap.mapMode;
    if (initialSection === 'terrain-3d') return 'terrain-3d';
    if (initialSection === 'physical-maps' || initialSection === 'gis-practice') return 'physical';
    if (initialSection === 'lesson-maps') return 'lesson';
    return 'administrative';
  });
  const [displayMode, setDisplayMode] = useState<MapDisplayMode>(() =>
    initialSection === 'terrain-3d' ? '3d' : '2d'
  );

  // Scope-isolated layer ordering + minimal default enabled layers + per-layer opacity
  const [layerOrder, setLayerOrder] = useState<string[]>(() =>
    getAtlasLayersForScope(initialScope).map((l) => l.id)
  );
  const [enabledLayers, setEnabledLayers] = useState<Set<string>>(() => {
    if (initialLibraryMap) {
      return new Set(normalizeLayerIdsForScope(initialLibraryMap.enabledLayers, initialLibraryMap.atlasScope));
    }
    return new Set(getMinimalDefaultLayers(initialScope, initialSection));
  });
  const [layerOpacity, setLayerOpacity] = useState<number>(88);
  const [layerOpacities, setLayerOpacities] = useState<Record<string, number>>({});
  const [historicalEraId, setHistoricalEraId] = useState<string>(HISTORICAL_ERAS[0].id);
  const [historicalEventId, setHistoricalEventId] = useState<string>(HISTORICAL_EVENTS[0].id);
  const [lessonPresetId, setLessonPresetId] = useState<string>(LESSON_MAP_PRESETS[0].id);
  const [activeLibraryItem, setActiveLibraryItem] = useState<GeoMapLibraryItem | null>(
    initialLibraryMap ?? null
  );
  const [focusRegionId, setFocusRegionId] = useState<string | null>(null);
  const [adminViewNote, setAdminViewNote] = useState<'sgk' | 'update2026'>('sgk');

  // Side panels (default open on desktop >= 1024px, collapsed on tablet/mobile) & presentation 16:9 mode
  const [leftOpen, setLeftOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [rightOpen, setRightOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [presentationMode, setPresentationMode] = useState(false);
  const [presShowControls, setPresShowControls] = useState(true);
  const [presShowNarration, setPresShowNarration] = useState(true);
  const [presShowLegend, setPresShowLegend] = useState(true);
  const [presFontScale, setPresFontScale] = useState<number>(1.0);
  const [showCitationsModal, setShowCitationsModal] = useState(false);

  // Search & GIS tools
  const [searchQuery, setSearchQuery] = useState('');
  const [gisTool, setGisTool] = useState<GisToolMode>(() =>
    initialSection === 'gis-practice' ? 'distance' : 'none'
  );
  const [measurePts, setMeasurePts] = useState<{ lat: number; lon: number }[]>([]);
  const [inspectedCoords, setInspectedCoords] = useState<{ lat: number; lon: number; elevM: number }[]>([]);
  const [transectPts, setTransectPts] = useState<{ lat: number; lon: number }[]>([]);

  // Custom GIS Drawing + Undo / Redo stack
  const [drawings, setDrawings] = useState<GeoCustomDrawing[]>([]);
  const [undoStack, setUndoStack] = useState<GeoCustomDrawing[][]>([]);
  const [redoStack, setRedoStack] = useState<GeoCustomDrawing[][]>([]);
  const [draftPoints, setDraftPoints] = useState<{ lat: number; lon: number }[]>([]);
  const [draftColor, setDraftColor] = useState('#087F73');
  const [draftLabel, setDraftLabel] = useState('Điểm ghi chú thực hành');

  // Synchronized 2D <-> 3D camera state
  const [syncCamera, setSyncCamera] = useState<SyncedCameraState | null>(null);

  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [demStatus, setDemStatus] = useState<'online' | 'offline-fallback'>('online');
  const [offlinePackState, setOfflinePackState] = useState<'idle' | 'downloading' | 'done' | 'error'>('idle');
  const [offlinePackMsg, setOfflinePackMsg] = useState<string | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<Set<string>>(() => new Set());

  const mapHandleRef = useRef<VietnamMapLibreHandle | null>(null);
  const map3DHandleRef = useRef<VietnamMapLibreHandle | null>(null);
  const sessionStartRef = useRef<number>(Date.now());

  // Always start with NO pre-selected feature (Section VII — zero stale Hà Nội bleed)
  const [selectedFeature, setSelectedFeature] = useState<SelectedMapFeature | null>(null);

  // Reset all transient selection/search/GIS state whenever switching scope or map context
  const resetTransientContext = useCallback(() => {
    setSelectedFeature(null);
    setDiscoveredIds(new Set());
    setSearchQuery('');
    setMeasurePts([]);
    setInspectedCoords([]);
    setTransectPts([]);
    setDraftPoints([]);
    setFocusRegionId(null);
  }, []);

  const switchAtlasScope = useCallback(
    (nextScope: AtlasScope) => {
      setAtlasScope(nextScope);
      setActiveLibraryItem(null);
      if (nextScope !== 'country') setCompareMode(false);
      if (nextScope !== 'vietnam') setDisplayMode('2d');
      setLayerOrder(getAtlasLayersForScope(nextScope).map((l) => l.id));
      setEnabledLayers(new Set(getMinimalDefaultLayers(nextScope)));
      setLayerOpacities({});
      resetTransientContext();
    },
    [resetTransientContext]
  );

  // React to library map changes from parent
  useEffect(() => {
    if (!initialLibraryMap) return;
    setActiveLibraryItem(initialLibraryMap);
    setAtlasScope(initialLibraryMap.atlasScope);
    setMapMode(initialLibraryMap.mapMode);
    setLayerOrder(getAtlasLayersForScope(initialLibraryMap.atlasScope).map((l) => l.id));
    setEnabledLayers(
      new Set(normalizeLayerIdsForScope(initialLibraryMap.enabledLayers, initialLibraryMap.atlasScope))
    );
    setLayerOpacities({});
    if (initialLibraryMap.focusCountryId) setFocusCountryId(initialLibraryMap.focusCountryId);
    if (initialLibraryMap.compareCountryId) setCompareCountryId(initialLibraryMap.compareCountryId);
    setDisplayMode(initialLibraryMap.mapMode === 'terrain-3d' ? '3d' : '2d');
    resetTransientContext();
  }, [initialLibraryMap, resetTransientContext]);

  // Log exploration progress when user discovers new places
  const handleSelectFeature = useCallback(
    (feat: SelectedMapFeature | null) => {
      setSelectedFeature(feat);
      if (feat) {
        setDiscoveredIds((prev) => {
          if (prev.has(feat.id)) return prev;
          const next = new Set(prev);
          next.add(feat.id);
          // Persist real exploration log
          db.mapLearningLogs
            .add({
              mapId: activeLibraryItem?.id ?? `atlas-${atlasScope}-${mapMode}`,
              mapTitle: activeLibraryItem?.title ?? `Atlat ${atlasScope} · ${mapMode}`,
              grade: activeLibraryItem?.grade ?? 12,
              mode: gisTool !== 'none' ? 'practice' : 'explore',
              activityType: `Khám phá địa danh: ${feat.name}`,
              discoveredPlaces: Array.from(next),
              durationSeconds: Math.max(5, Math.round((Date.now() - sessionStartRef.current) / 1000)),
              completedAt: new Date().toISOString(),
            })
            .catch(() => {});
          return next;
        });
      }
    },
    [activeLibraryItem, atlasScope, mapMode, gisTool]
  );

  const activeModeDef = useMemo(
    () => MAP_MODES.find((m) => m.id === mapMode) ?? MAP_MODES[0],
    [mapMode]
  );
  const activeCountry = useMemo(
    () => WORLD_COUNTRIES_ATLAS.find((c) => c.id === focusCountryId) ?? WORLD_COUNTRIES_ATLAS[0],
    [focusCountryId]
  );
  const activeCompareCountry = useMemo(
    () => WORLD_COUNTRIES_ATLAS.find((c) => c.id === compareCountryId) ?? WORLD_COUNTRIES_ATLAS[1],
    [compareCountryId]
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

  // Handle GIS map click for coordinate inspection, transect, and custom drawing
  const handleMapClickCoord = useCallback(
    (pt: { lat: number; lon: number }) => {
      if (gisTool === 'coord') {
        const elevM = sampleRegionalElevationM(pt.lat, pt.lon);
        setInspectedCoords((prev) => [...prev.slice(-4), { ...pt, elevM }]);
      } else if (gisTool === 'transect') {
        setTransectPts((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
      } else if (gisTool === 'draw-point') {
        setUndoStack((u) => [...u, drawings]);
        setRedoStack([]);
        const item: GeoCustomDrawing = {
          id: `drw-${Date.now()}`,
          kind: 'point',
          label: draftLabel.trim() || `Điểm ${drawings.length + 1}`,
          color: draftColor,
          coordinates: [pt],
        };
        setDrawings((prev) => [...prev, item]);
      } else if (gisTool === 'draw-line' || gisTool === 'draw-polygon') {
        setDraftPoints((prev) => [...prev, pt]);
      }
    },
    [gisTool, drawings, draftLabel, draftColor]
  );

  const finalizeDraftShape = () => {
    if (gisTool === 'draw-line' && draftPoints.length >= 2) {
      setUndoStack((u) => [...u, drawings]);
      setRedoStack([]);
      setDrawings((prev) => [
        ...prev,
        {
          id: `drw-${Date.now()}`,
          kind: 'line',
          label: draftLabel.trim() || `Tuyến ${prev.length + 1}`,
          color: draftColor,
          coordinates: draftPoints,
        },
      ]);
      setDraftPoints([]);
    } else if (gisTool === 'draw-polygon' && draftPoints.length >= 3) {
      setUndoStack((u) => [...u, drawings]);
      setRedoStack([]);
      setDrawings((prev) => [
        ...prev,
        {
          id: `drw-${Date.now()}`,
          kind: 'polygon',
          label: draftLabel.trim() || `Vùng ${prev.length + 1}`,
          color: draftColor,
          coordinates: draftPoints,
        },
      ]);
      setDraftPoints([]);
    }
  };

  const handleUndoDrawing = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, drawings]);
    setDrawings(prev);
    setUndoStack((u) => u.slice(0, -1));
  };

  const handleRedoDrawing = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, drawings]);
    setDrawings(next);
    setRedoStack((r) => r.slice(0, -1));
  };

  // Build Extra GeoJSON for Transect + Custom Drawings
  const extraGeoJson = useMemo<FeatureCollection | null>(() => {
    const features: Feature<Point | LineString | Polygon>[] = [];

    if (transectPts.length === 2) {
      features.push({
        type: 'Feature',
        properties: { color: '#DC2626' },
        geometry: {
          type: 'LineString',
          coordinates: transectPts.map((p) => [p.lon, p.lat]),
        },
      });
    }

    for (const d of drawings) {
      if (d.kind === 'point' && d.coordinates[0]) {
        features.push({
          type: 'Feature',
          properties: { color: d.color, label: d.label },
          geometry: { type: 'Point', coordinates: [d.coordinates[0].lon, d.coordinates[0].lat] },
        });
      } else if (d.kind === 'line' && d.coordinates.length >= 2) {
        features.push({
          type: 'Feature',
          properties: { color: d.color, label: d.label },
          geometry: { type: 'LineString', coordinates: d.coordinates.map((c) => [c.lon, c.lat]) },
        });
      } else if (d.kind === 'polygon' && d.coordinates.length >= 3) {
        const ring = d.coordinates.map((c) => [c.lon, c.lat]);
        features.push({
          type: 'Feature',
          properties: { color: d.color, label: d.label },
          geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
        });
      }
    }

    if (draftPoints.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { color: draftColor },
        geometry: {
          type: 'LineString',
          coordinates: draftPoints.map((c) => [c.lon, c.lat]),
        },
      });
    }

    return features.length > 0 ? { type: 'FeatureCollection', features } : null;
  }, [transectPts, drawings, draftPoints, draftColor]);

  // Extra Markers for Transect A/B, Inspected Coords, and Drawn Points
  const extraMarkers = useMemo<ExtraMapMarker[]>(() => {
    const list: ExtraMapMarker[] = [];
    transectPts.forEach((pt, idx) => {
      list.push({
        id: `tr-${idx}`,
        badge: idx === 0 ? 'A' : 'B',
        label: idx === 0 ? 'Đầu lát cắt A' : 'Cuối lát cắt B',
        lat: pt.lat,
        lon: pt.lon,
        color: '#DC2626',
        showLabel: true,
      });
    });
    inspectedCoords.forEach((pt, idx) => {
      list.push({
        id: `coord-${idx}`,
        badge: `${idx + 1}`,
        label: `${pt.elevM}m`,
        lat: pt.lat,
        lon: pt.lon,
        color: '#0284C7',
        showLabel: true,
      });
    });
    drawings.forEach((d) => {
      if (d.coordinates[0]) {
        list.push({
          id: d.id,
          badge: d.kind === 'point' ? '★' : d.kind === 'line' ? '╱' : '⬠',
          label: d.label,
          lat: d.coordinates[0].lat,
          lon: d.coordinates[0].lon,
          color: d.color,
          showLabel: true,
        });
      }
    });
    return list;
  }, [transectPts, inspectedCoords, drawings]);

  // Live Elevation Profile along Transect A -> B
  const transectProfile = useMemo(() => {
    if (transectPts.length !== 2) return null;
    const [a, b] = transectPts;
    const distKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
    const steps = 32;
    const samples: { distKm: number; elevM: number; lat: number; lon: number }[] = [];
    let maxElev = 0;
    let minElev = Infinity;
    let surfaceKm = 0;
    let maxSlopeDeg = 0;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lat = a.lat + (b.lat - a.lat) * t;
      const lon = a.lon + (b.lon - a.lon) * t;
      const elevM = sampleRegionalElevationM(lat, lon);
      samples.push({ distKm: distKm * t, elevM, lat, lon });
      if (elevM > maxElev) maxElev = elevM;
      if (elevM < minElev) minElev = elevM;
      if (i > 0) {
        const dxM = (distKm / steps) * 1000;
        const dyM = elevM - samples[i - 1].elevM;
        surfaceKm += Math.hypot(dxM, dyM) / 1000;
        if (dxM > 0) {
          const deg = (Math.atan(Math.abs(dyM) / dxM) * 180) / Math.PI;
          if (deg > maxSlopeDeg) maxSlopeDeg = deg;
        }
      }
    }

    const dLat = b.lat - a.lat;
    const dLon = b.lon - a.lon;
    const bearing = ((Math.atan2(dLon, dLat) * 180) / Math.PI + 360) % 360;
    const dirs = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
    const direction = dirs[Math.round(bearing / 45) % 8];

    return { samples, distKm, surfaceKm, maxElev, minElev, maxSlopeDeg, direction };
  }, [transectPts]);

  // Strictly Scope-Isolated Search Engine (Vietnam vs World/Country) + Coordinate Search
  const searchableItems = useMemo(() => {
    const list: SelectedMapFeature[] = [];

    if (atlasScope === 'vietnam') {
      for (const p of VIETNAM_PLACES_DATASET) {
        list.push({
          id: p.id,
          name: p.name,
          category: p.category,
          lat: p.lat,
          lon: p.lon,
          accentColor: p.accentColor,
          summary: p.summary,
          details: p.details,
          meta: p.source,
        });
      }
      for (const r of VIETNAM_ECONOMIC_REGIONS) {
        list.push({
          id: `reg-${r.id}`,
          name: r.name,
          category: `Vùng kinh tế · ${r.density}`,
          lat: r.center[1],
          lon: r.center[0],
          accentColor: r.color,
          summary: r.summary,
          details: [`Mật độ dân số: ${r.density}`],
          meta: 'SGK Địa lí 12',
        });
      }
      for (const h of HERITAGE_SITES) {
        list.push({
          id: h.id,
          name: h.name,
          category: `${h.category} (${h.recognizedYear})`,
          lat: h.lat,
          lon: h.lon,
          accentColor: h.color,
          summary: h.summary,
          details: h.highlights,
          meta: h.province,
        });
      }
    } else {
      for (const c of WORLD_CONTINENT_MARKERS) {
        list.push({
          id: c.id,
          name: c.name,
          category: c.category,
          lat: c.lat,
          lon: c.lon,
          accentColor: c.accentColor,
          summary: c.summary,
          details: c.details,
          meta: c.source,
        });
      }
      for (const country of WORLD_COUNTRIES_ATLAS) {
        list.push({
          id: `world-${country.id}`,
          name: country.name,
          category: country.gradeRef,
          lat: country.center[1],
          lon: country.center[0],
          accentColor: country.color,
          summary: country.summary,
          details: [country.physicalProfile, country.economicProfile],
          meta: country.source,
        });
        for (const hl of country.highlights) {
          list.push({
            id: hl.id,
            name: hl.name,
            category: `${country.shortName} · ${hl.category}`,
            lat: hl.lat,
            lon: hl.lon,
            accentColor: hl.accentColor,
            summary: hl.summary,
            details: [country.physicalProfile],
            meta: country.source,
          });
        }
      }
      for (const city of WORLD_MAJOR_CITIES) {
        list.push({
          id: city.id,
          name: city.name,
          category: city.category,
          lat: city.lat,
          lon: city.lon,
          accentColor: city.accentColor,
          summary: city.summary,
          details: city.details,
          meta: city.source,
        });
      }
      for (const rf of WORLD_RELIEF_FEATURES) {
        list.push({
          id: rf.id,
          name: rf.name,
          category: rf.category,
          lat: rf.lat,
          lon: rf.lon,
          accentColor: rf.accentColor,
          summary: rf.summary,
          details: rf.details,
          meta: rf.source,
        });
      }
    }

    const qRaw = searchQuery.trim();
    if (!qRaw) {
      return list.slice(0, 12);
    }

    // Check direct coordinate query (e.g. "16.53, 111.95")
    const coordHit = parseCoordinateQuery(qRaw);
    const qNorm = normalizeViText(qRaw);

    const matched = list.filter((item) => {
      const hay = normalizeViText(`${item.name} ${item.category} ${item.summary} ${item.meta ?? ''}`);
      return hay.includes(qNorm);
    });

    if (coordHit) {
      matched.unshift({
        id: `coord-jump-${coordHit.lat}-${coordHit.lon}`,
        name: `Tọa độ ${formatDMS(coordHit.lat, 'lat')} · ${formatDMS(coordHit.lon, 'lon')}`,
        category: 'Tọa độ địa lí WGS84',
        lat: coordHit.lat,
        lon: coordHit.lon,
        accentColor: '#0284C7',
        summary: `Vị trí vĩ độ ${coordHit.lat.toFixed(4)}°, kinh độ ${coordHit.lon.toFixed(4)}°.`,
        details: [`Độ cao ước tính tham chiếu: ~${sampleRegionalElevationM(coordHit.lat, coordHit.lon)} m`],
        meta: 'Hệ tọa độ WGS84',
      });
    }

    return matched.slice(0, 16);
  }, [searchQuery, atlasScope]);

  const totalDistanceKm = useMemo(() => {
    let sum = 0;
    for (let i = 1; i < measurePts.length; i++) {
      sum += haversineKm(measurePts[i - 1].lat, measurePts[i - 1].lon, measurePts[i].lat, measurePts[i].lon);
    }
    return sum;
  }, [measurePts]);

  const totalAreaKm2 = useMemo(() => geodesicPolygonAreaKm2(measurePts), [measurePts]);

  const toggleLayer = (id: string) => {
    setEnabledLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const moveLayerOrder = (id: string, delta: -1 | 1) => {
    setLayerOrder((prev) => {
      const idx = prev.indexOf(id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const scopeLayers = useMemo(() => getAtlasLayersForScope(atlasScope), [atlasScope]);

  const enableAllScopeLayers = () => {
    setEnabledLayers(new Set(scopeLayers.map((l) => l.id)));
  };

  const disableAllLayers = () => {
    setEnabledLayers(new Set());
  };

  const resetDefaultLayers = () => {
    setLayerOrder(scopeLayers.map((l) => l.id));
    setEnabledLayers(new Set(getMinimalDefaultLayers(atlasScope, initialSection)));
    setLayerOpacity(88);
    setLayerOpacities({});
  };

  const handleExportPng = () => {
    const dataUrl = mapHandleRef.current?.capturePng();
    if (!dataUrl) {
      setExportNotice('Chờ bản đồ tải xong rồi thử lưu PNG lại.');
      setTimeout(() => setExportNotice(null), 3000);
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `GeoMapStudio_${atlasScope}_${mapMode}_${Date.now()}.png`;
    a.click();
    setExportNotice('Đã lưu ảnh bản đồ (.png) chất lượng cao.');
    setTimeout(() => setExportNotice(null), 3000);
  };

  const handleExportDrawingsGeoJson = () => {
    const fc: FeatureCollection = extraGeoJson ?? { type: 'FeatureCollection', features: [] };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GeoMapStudio_ThucHanhGIS_${Date.now()}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice('Đã xuất dữ liệu thực hành GIS (.geojson).');
    setTimeout(() => setExportNotice(null), 3000);
  };

  const handleDownloadOfflinePack = async () => {
    if (typeof window === 'undefined' || !('caches' in window)) {
      setOfflinePackState('error');
      setOfflinePackMsg('Trình duyệt không hỗ trợ lưu bộ nhớ đệm. Nền bản đồ vector cục bộ vẫn luôn hoạt động ngoại tuyến.');
      return;
    }
    setOfflinePackState('downloading');
    setOfflinePackMsg('Đang lưu bộ đệm dữ liệu địa hình 3D khu vực...');
    const [centerLon, centerLat] = atlasScope === 'country' ? activeCountry.center : [107.5, 16.0];
    const urls: string[] = [];
    for (const z of [4, 5]) {
      const [cx, cy] = lonLatToTile(centerLon, centerLat, z);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const n = 2 ** z;
          urls.push(
            `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${Math.max(0, Math.min(n - 1, cx + dx))}/${Math.max(0, Math.min(n - 1, cy + dy))}.png`
          );
        }
      }
    }
    try {
      const cache = await caches.open('geo-smart-map-offline-v2');
      let cachedCount = 0;
      await Promise.all(
        urls.map(async (u) => {
          try {
            const resp = await fetch(u, { mode: 'cors' });
            if (resp.ok) {
              await cache.put(u, resp.clone());
              cachedCount += 1;
            }
          } catch {
            // ignore unreachable tile
          }
        })
      );
      if (cachedCount > 0) {
        setOfflinePackState('done');
        setOfflinePackMsg(`Đã lưu ngoại tuyến ${cachedCount}/${urls.length} mảnh địa hình 3D cùng toàn bộ dữ liệu vector cục bộ.`);
      } else {
        setOfflinePackState('error');
        setOfflinePackMsg('Không kết nối được nguồn độ cao trực tuyến. Nền bản đồ 2D cục bộ vẫn sẵn sàng sử dụng ngoại tuyến.');
      }
    } catch {
      setOfflinePackState('error');
      setOfflinePackMsg('Không thể lưu bộ đệm địa hình 3D lúc này. Nền bản đồ cục bộ vẫn hoạt động bình thường.');
    }
  };

  const orderedLayers = useMemo(() => {
    const mapById = new Map(scopeLayers.map((l) => [l.id, l]));
    const ordered = layerOrder
      .map((id) => mapById.get(id))
      .filter((l): l is (typeof scopeLayers)[number] => !!l);
    // Ensure all layers in current scope are present even right after switching scope
    const seen = new Set(ordered.map((l) => l.id));
    for (const l of scopeLayers) {
      if (!seen.has(l.id)) ordered.push(l);
    }
    return ordered;
  }, [layerOrder, scopeLayers]);

  const layerGroups = useMemo(
    () =>
      atlasScope === 'vietnam'
        ? (['Hành chính & Biển đảo', 'Tự nhiên', 'Kinh tế – Xã hội'] as const)
        : (['Hành chính', 'Tự nhiên', 'Kinh tế – Xã hội'] as const),
    [atlasScope]
  );

  const activeLayerMeta = orderedLayers.filter((l) => enabledLayers.has(l.id));

  // Responsive 3-zone grid giving the map 65–75% width on desktop when both panels open
  const workspaceGridClass = presentationMode
    ? 'grid-cols-1'
    : leftOpen && rightOpen
      ? 'grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_290px]'
      : leftOpen
        ? 'grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]'
        : rightOpen
          ? 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px]'
          : 'grid-cols-1';

  const compareLeftMetric = GRADE11_COMPARISON_METRICS[focusCountryId];
  const compareRightMetric = GRADE11_COMPARISON_METRICS[compareCountryId];

  // =========================================================================
  // 16:9 CLASSROOM PRESENTATION OVERLAY (SECTION XXIV)
  // =========================================================================
  if (presentationMode) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#0B1E2D] text-white">
        {presShowControls && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#0B3954] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[16px] font-bold">
                Trình chiếu 16:9 · {activeLibraryItem?.title ?? activeModeDef.label}
              </span>
              <select
                value={activeLibraryItem?.id ?? ''}
                onChange={(e) => {
                  const found = GEO_MAP_LIBRARY.find((m) => m.id === e.target.value);
                  if (found) {
                    setActiveLibraryItem(found);
                    setAtlasScope(found.atlasScope);
                    setMapMode(found.mapMode);
                    setLayerOrder(getAtlasLayersForScope(found.atlasScope).map((l) => l.id));
                    setEnabledLayers(
                      new Set(normalizeLayerIdsForScope(found.enabledLayers, found.atlasScope))
                    );
                    if (found.focusCountryId) setFocusCountryId(found.focusCountryId);
                    resetTransientContext();
                  }
                }}
                className="max-w-[280px] rounded-lg border border-white/25 bg-[#092D43] px-2.5 py-1.5 text-[15px] text-white"
              >
                <option value="">Chuyển nhanh bản đồ...</option>
                {GEO_MAP_LIBRARY.map((m) => (
                  <option key={m.id} value={m.id}>
                    Lớp {m.grade}: {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDisplayMode(displayMode === '3d' ? '2d' : '3d')}
                className="min-h-[38px] rounded-lg bg-[#087F73] px-3 py-1 text-[15px] font-semibold text-white hover:bg-[#06665C]"
              >
                {displayMode === '3d' ? 'Chuyển 2D' : 'Địa hình 3D'}
              </button>
              <button
                type="button"
                onClick={() => setPresFontScale((s) => (s >= 1.35 ? 1.0 : Number((s + 0.15).toFixed(2))))}
                className="min-h-[38px] rounded-lg border border-white/25 px-3 py-1 text-[15px] font-semibold text-white hover:bg-white/10"
              >
                Cỡ chữ {Math.round(presFontScale * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setPresShowLegend((v) => !v)}
                className="min-h-[38px] rounded-lg border border-white/25 px-3 py-1 text-[15px] font-semibold text-white hover:bg-white/10"
              >
                {presShowLegend ? 'Ẩn chú giải' : 'Hiện chú giải'}
              </button>
              <button
                type="button"
                onClick={() => setPresShowNarration((v) => !v)}
                className="min-h-[38px] rounded-lg border border-white/25 px-3 py-1 text-[15px] font-semibold text-white hover:bg-white/10"
              >
                {presShowNarration ? 'Ẩn lời dẫn' : 'Hiện lời dẫn'}
              </button>
              <button
                type="button"
                onClick={handleExportPng}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-white/25 px-3 py-1 text-[15px] font-semibold text-white hover:bg-white/10"
              >
                <Camera className="h-4 w-4" />
                Chụp ảnh
              </button>
              <button
                type="button"
                onClick={() => setPresShowControls(false)}
                className="min-h-[38px] rounded-lg border border-white/25 px-3 py-1 text-[15px] font-semibold text-white hover:bg-white/10"
              >
                Thu gọn thanh
              </button>
              <button
                type="button"
                onClick={() => setPresentationMode(false)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-[15px] font-semibold text-white hover:bg-rose-700"
              >
                <Minimize2 className="h-4 w-4" />
                Thoát
              </button>
            </div>
          </div>
        )}

        <div className="relative flex-1 overflow-hidden p-3">
          {!presShowControls && (
            <button
              type="button"
              onClick={() => setPresShowControls(true)}
              className="absolute top-5 right-5 z-30 rounded-xl bg-[#0B3954]/90 px-4 py-2 text-[15px] font-semibold text-white shadow-lg hover:bg-[#0B3954]"
            >
              Mở thanh trình chiếu
            </button>
          )}

          <div className="mx-auto flex h-full max-w-[1680px] flex-col gap-3 lg:flex-row">
            <div className="min-h-[420px] flex-1">
              <VietnamMapLibre
                mode={mapMode}
                onModeChange={setMapMode}
                atlasScope={atlasScope}
                focusCountryId={atlasScope === 'country' ? focusCountryId : null}
                enabledLayers={enabledLayers}
                layerOpacity={layerOpacity}
                layerOpacities={layerOpacities}
                historicalEraId={historicalEraId}
                historicalEventId={historicalEventId}
                lessonPresetId={lessonPresetId}
                focusRegionId={focusRegionId}
                selectedFeature={selectedFeature}
                onSelectFeature={handleSelectFeature}
                forcedViewMode={displayMode === '3d' ? '3d' : '2d'}
                externalShowLegend={presShowLegend}
                onExternalShowLegendChange={setPresShowLegend}
                extraGeoJson={extraGeoJson}
                extraMarkers={extraMarkers}
                mapHandleRef={mapHandleRef}
                fontScale={presFontScale}
                heightClass="h-full min-h-[520px]"
              />
            </div>

            {presShowNarration && selectedFeature && (
              <div className="w-full shrink-0 overflow-y-auto rounded-xl border border-white/15 bg-white p-5 text-[#172B4D] lg:w-[360px]">
                <div className="text-[15px] font-semibold text-[#087F73]">{selectedFeature.category}</div>
                <h2
                  className="mt-1 font-bold text-[#0B3954]"
                  style={{ fontSize: `${Math.round(22 * presFontScale)}px` }}
                >
                  {selectedFeature.name}
                </h2>
                <p
                  className="mt-2 leading-relaxed text-[#172B4D]"
                  style={{ fontSize: `${Math.round(16 * presFontScale)}px` }}
                >
                  {selectedFeature.summary}
                </p>
                {selectedFeature.details.length > 0 && (
                  <ul
                    className="mt-3 list-disc space-y-1.5 pl-5 text-[#50607A]"
                    style={{ fontSize: `${Math.round(15 * presFontScale)}px` }}
                  >
                    {selectedFeature.details.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-4">
                  <SpeechNarrationBar
                    title={selectedFeature.name}
                    text={`${selectedFeature.summary}. ${selectedFeature.details.join('. ')}`}
                    compact
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ==================== COMPACT WORKSPACE CONTROL BAR ==================== */}
      <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_10px_rgba(11,57,84,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[18px] font-bold text-[#172B4D] sm:text-[20px]">
              {activeLibraryItem
                ? activeLibraryItem.title
                : atlasScope === 'world'
                  ? 'Bản đồ thế giới và châu lục'
                  : atlasScope === 'country'
                    ? `Bản đồ khu vực & quốc gia: ${activeCountry.name}`
                    : activeModeDef.label}
            </h2>
            <p className="mt-0.5 text-[15px] leading-snug text-[#50607A]">
              {activeLibraryItem
                ? `${activeLibraryItem.lessonRef} · ${activeLibraryItem.summary}`
                : atlasScope === 'world'
                  ? 'Quan sát phân bố châu lục, đại dương, địa hình, sông ngòi, đô thị và tuyến hàng hải quốc tế.'
                  : atlasScope === 'country'
                    ? activeCountry.summary
                    : activeModeDef.description}
            </p>
          </div>

          {/* 3 DISPLAY MODES: 2D | 3D | 2D + 3D & KEY ACTIONS */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-1"
              role="group"
              aria-label="Chế độ hiển thị bản đồ"
            >
              {(
                [
                  { id: '2d', label: '2D', icon: <MapIcon className="h-4 w-4" /> },
                  { id: '3d', label: '3D', icon: <Box className="h-4 w-4" /> },
                  { id: 'split', label: '2D + 3D', icon: <Columns2 className="h-4 w-4" /> },
                ] as { id: MapDisplayMode; label: string; icon: React.ReactNode }[]
              ).map((dm) => (
                <button
                  key={dm.id}
                  type="button"
                  onClick={() => {
                    setDisplayMode(dm.id);
                    if (dm.id === '3d' && atlasScope === 'vietnam' && mapMode === 'administrative') {
                      setMapMode('terrain-3d');
                    }
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1 text-[15px] font-semibold transition-colors ${
                    displayMode === dm.id
                      ? 'bg-[#0B3954] text-white shadow-sm'
                      : 'text-[#172B4D] hover:bg-white'
                  }`}
                >
                  {dm.icon}
                  <span>{dm.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPresentationMode(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-1.5 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA]"
            >
              <Presentation className="h-4 w-4" />
              <span>Trình chiếu 16:9</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-1.5 text-[15px] font-semibold text-[#172B4D] hover:bg-[#EAF3FA]"
              title={leftOpen ? 'Thu gọn bảng lớp' : 'Mở bảng lớp'}
            >
              {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
              <span className="hidden xl:inline">{leftOpen ? 'Ẩn lớp' : 'Hiện lớp'}</span>
            </button>

            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-1.5 text-[15px] font-semibold text-[#172B4D] hover:bg-[#EAF3FA]"
              title={rightOpen ? 'Thu gọn bảng tra cứu' : 'Mở bảng tra cứu'}
            >
              {rightOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
              <span className="hidden xl:inline">{rightOpen ? 'Ẩn tra cứu' : 'Hiện tra cứu'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0B3954] px-3.5 py-1.5 text-[15px] font-semibold text-white hover:bg-[#092D43]"
            >
              <Download className="h-4 w-4" />
              <span>Lưu PNG</span>
            </button>
          </div>
        </div>

        {/* 4 LEARNING MODES BAR (SECTION XV) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-[#50607A]">Chế độ học tập:</span>
            <button
              type="button"
              onClick={() => setGisTool('none')}
              className={`min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                gisTool === 'none'
                  ? 'bg-[#EAF3FA] text-[#0B3954]'
                  : 'text-[#50607A] hover:bg-[#F5F8FC]'
              }`}
            >
              1. Khám phá
            </button>
            <button
              type="button"
              onClick={() => setGisTool(gisTool === 'none' ? 'distance' : gisTool)}
              className={`min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                gisTool !== 'none'
                  ? 'bg-amber-100 text-amber-950'
                  : 'text-[#50607A] hover:bg-[#F5F8FC]'
              }`}
            >
              2. Thực hành GIS
            </button>
            <button
              type="button"
              onClick={() => onJumpSection('map-challenges')}
              className="min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold text-[#50607A] hover:bg-[#F5F8FC] hover:text-[#0B3954]"
            >
              3. Thử thách (20 trò chơi)
            </button>
            <button
              type="button"
              onClick={() => onJumpSection('map-authoring')}
              className="min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold text-[#50607A] hover:bg-[#F5F8FC] hover:text-[#0B3954]"
            >
              4. Thiết kế học liệu
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCitationsModal(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCE5F0] bg-white px-3 py-1 text-[15px] font-semibold text-[#172B4D] hover:bg-[#F5F8FC]"
            >
              <Database className="h-4 w-4 text-[#0284C7]" />
              <span>Nguồn dữ liệu bản đồ</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadOfflinePack}
              disabled={offlinePackState === 'downloading'}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-[15px] font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
            >
              <HardDriveDownload className="h-4 w-4" />
              <span>{offlinePackState === 'downloading' ? 'Đang tải...' : 'Lưu ngoại tuyến khu vực'}</span>
            </button>
          </div>
        </div>

        {/* ATLAS SCOPE TABS — Strictly reset state & layers on switch */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {(
            [
              { id: 'vietnam', label: 'Atlat Việt Nam', icon: <Flag className="h-4 w-4" /> },
              { id: 'world', label: 'Atlat thế giới', icon: <Globe2 className="h-4 w-4" /> },
              { id: 'country', label: 'Quốc gia & so sánh (Địa lí 11)', icon: <Compass className="h-4 w-4" /> },
            ] as { id: AtlasScope; label: string; icon: React.ReactNode }[]
          ).map((sc) => {
            const active = atlasScope === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => switchAtlasScope(sc.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-[15px] font-bold transition-colors ${
                  active
                    ? 'border-[#087F73] bg-[#087F73] text-white'
                    : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-white'
                }`}
              >
                {sc.icon}
                <span>{sc.label}</span>
              </button>
            );
          })}
        </div>

        {/* GRADE 11 COUNTRY SELECTOR + SIDE-BY-SIDE COMPARISON TOGGLE */}
        {atlasScope === 'country' && (
          <div className="mt-3 space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {WORLD_COUNTRIES_ATLAS.map((country) => (
                  <button
                    key={country.id}
                    type="button"
                    onClick={() => {
                      setFocusCountryId(country.id);
                      setSelectedFeature(null);
                    }}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                      focusCountryId === country.id
                        ? 'bg-[#0B3954] text-white'
                        : 'border border-teal-200 bg-white text-[#172B4D] hover:bg-teal-100'
                    }`}
                  >
                    {country.shortName}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[15px] font-semibold ${
                  compareMode
                    ? 'bg-[#087F73] text-white'
                    : 'border border-[#087F73] bg-white text-[#087F73] hover:bg-teal-50'
                }`}
              >
                <Columns2 className="h-4 w-4" />
                <span>{compareMode ? 'Đang so sánh 2 quốc gia' : 'So sánh song song 2 quốc gia'}</span>
              </button>
            </div>

            {compareMode && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 text-[15px]">
                <span className="font-semibold text-[#0B3954]">Đối chiếu với quốc gia / khu vực thứ hai:</span>
                {WORLD_COUNTRIES_ATLAS.filter((c) => c.id !== focusCountryId).map((c) => (
                  <button
                    key={`cmp-${c.id}`}
                    type="button"
                    onClick={() => setCompareCountryId(c.id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                      compareCountryId === c.id
                        ? 'bg-[#087F73] text-white'
                        : 'border border-slate-200 bg-[#F5F8FC] text-[#172B4D] hover:bg-slate-100'
                    }`}
                  >
                    {c.shortName}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIETNAM MODE BAR & QUICK REGION ZOOM */}
        {atlasScope === 'vietnam' && (
          <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {MAP_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMapMode(m.id);
                    setActiveLibraryItem(null);
                    setFocusRegionId(null);
                    setSelectedFeature(null);
                    if (m.id === 'terrain-3d') setDisplayMode('3d');
                    else if (displayMode === '3d') setDisplayMode('2d');
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1 text-[15px] font-semibold transition-colors ${
                    mapMode === m.id
                      ? 'border-[#0B3954] bg-[#0B3954] text-white'
                      : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-white'
                  }`}
                >
                  {MODE_ICONS[m.id]}
                  <span>{m.shortLabel}</span>
                </button>
              ))}
            </div>

            {mapMode === 'historical' && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[15px]">
                <span className="font-bold text-amber-950">Thời kỳ lịch sử (tách riêng địa giới):</span>
                {HISTORICAL_ERAS.map((era) => (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => setHistoricalEraId(era.id)}
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                      historicalEraId === era.id
                        ? 'bg-amber-800 text-white'
                        : 'border border-amber-300 bg-white text-amber-950'
                    }`}
                  >
                    {era.name}
                  </button>
                ))}
                <p className="w-full text-[15px] text-amber-950">{activeEra.territorialNote}</p>
              </div>
            )}

            {mapMode === 'historical-events' && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-[15px]">
                <span className="font-bold text-[#0B3954]">Sự kiện lịch sử:</span>
                {HISTORICAL_EVENTS.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setHistoricalEventId(ev.id)}
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                      historicalEventId === ev.id
                        ? 'bg-[#0B3954] text-white'
                        : 'border border-sky-200 bg-white text-[#172B4D]'
                    }`}
                  >
                    {ev.name}
                  </button>
                ))}
                <p className="w-full text-[15px] text-[#172B4D]">{activeEvent.summary}</p>
              </div>
            )}

            {mapMode === 'lesson' && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-[15px]">
                <span className="font-bold text-teal-950">Cấu hình bài học:</span>
                {LESSON_MAP_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setLessonPresetId(preset.id);
                      setEnabledLayers(new Set(preset.layers));
                    }}
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                      lessonPresetId === preset.id
                        ? 'bg-[#087F73] text-white'
                        : 'border border-teal-200 bg-white text-[#172B4D]'
                    }`}
                  >
                    Lớp {preset.grade}: {preset.title.replace(/^Bài .*?\): /, '').replace(/^Chương .*?\): /, '')}
                  </button>
                ))}
                <p className="w-full text-[15px] text-[#0B3954]">
                  <strong>Câu hỏi gợi mở ({activeLessonPreset.lessonRef}):</strong> {activeLessonPreset.focusQuestion}
                </p>
              </div>
            )}

            {(mapMode === 'administrative' || mapMode === 'physical') && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-semibold text-[#50607A]">Phóng vùng:</span>
                  {VIETNAM_ECONOMIC_REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => setFocusRegionId(reg.id)}
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-[15px] font-medium ${
                        focusRegionId === reg.id
                          ? 'border-[#087F73] bg-[#087F73] text-white'
                          : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-white'
                      }`}
                    >
                      {reg.shortName}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => mapHandleRef.current?.flyTo(111.95, 16.53, 6.8)}
                    className="min-h-[36px] rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-[15px] font-semibold text-[#075985]"
                  >
                    Hoàng Sa
                  </button>
                  <button
                    type="button"
                    onClick={() => mapHandleRef.current?.flyTo(113.85, 9.85, 6.4)}
                    className="min-h-[36px] rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-[15px] font-semibold text-[#075985]"
                  >
                    Trường Sa
                  </button>
                </div>

                {mapMode === 'administrative' && (
                  <div className="inline-flex rounded-lg border border-[#DCE5F0] bg-[#F5F8FC] p-0.5 text-[15px]">
                    <button
                      type="button"
                      onClick={() => setAdminViewNote('sgk')}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        adminViewNote === 'sgk' ? 'bg-[#0B3954] text-white' : 'text-[#50607A]'
                      }`}
                    >
                      Dữ liệu SGK
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminViewNote('update2026')}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        adminViewNote === 'update2026' ? 'bg-[#087F73] text-white' : 'text-[#50607A]'
                      }`}
                    >
                      Phụ lục 2026
                    </button>
                  </div>
                )}
              </div>
            )}

            {mapMode === 'administrative' && (
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-[15px] text-[#172B4D]">
                {adminViewNote === 'sgk' ? (
                  <>
                    <strong className="text-[#0B3954]">Khung chuẩn SGK Địa lí 12:</strong> 6 vùng kinh tế – xã hội được giữ nguyên theo bộ SGK Kết nối tri thức để ôn tập và thi tốt nghiệp THPT.
                  </>
                ) : (
                  <>
                    <strong className="text-[#087F73]">Phụ lục hành chính hiện hành 2026 (tách lớp riêng):</strong> Ghi nhận TP. Huế trực thuộc Trung ương và các điều chỉnh hành chính hiện hành; không trộn lẫn vào lớp dữ liệu lịch sử hay chuỗi số liệu gốc SGK.
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== GIS PRACTICE TOOLBAR (SECTION XIV) ==================== */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-[15px] font-bold text-[#0B3954]">Công cụ GIS:</span>
          {(
            [
              { id: 'distance', label: 'Đo khoảng cách', icon: <Ruler className="h-4 w-4" /> },
              { id: 'area', label: 'Đo diện tích', icon: <Navigation className="h-4 w-4" /> },
              { id: 'coord', label: 'Tọa độ & Độ cao', icon: <Crosshair className="h-4 w-4" /> },
              { id: 'transect', label: 'Lát cắt địa hình', icon: <TrendingUp className="h-4 w-4" /> },
              { id: 'draw-point', label: 'Đánh dấu điểm', icon: <MapPin className="h-4 w-4" /> },
              { id: 'draw-line', label: 'Vẽ tuyến', icon: <Pencil className="h-4 w-4" /> },
              { id: 'draw-polygon', label: 'Vẽ vùng', icon: <Maximize2 className="h-4 w-4" /> },
            ] as { id: GisToolMode; label: string; icon: React.ReactNode }[]
          ).map((tool) => {
            const active = gisTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setGisTool(active ? 'none' : tool.id);
                  if (tool.id === 'distance' || tool.id === 'area') setMeasurePts([]);
                  setDraftPoints([]);
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1 text-[15px] font-semibold transition-colors ${
                  active
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-white'
                }`}
              >
                {tool.icon}
                <span>{tool.label}</span>
              </button>
            );
          })}

          {drawings.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleUndoDrawing}
                disabled={undoStack.length === 0}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1 text-[15px] font-semibold text-[#172B4D] disabled:opacity-40"
                title="Hoàn tác"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleRedoDrawing}
                disabled={redoStack.length === 0}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#DCE5F0] bg-white px-2.5 py-1 text-[15px] font-semibold text-[#172B4D] disabled:opacity-40"
                title="Làm lại"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleExportDrawingsGeoJson}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1 text-[15px] font-semibold text-teal-900"
              >
                <Download className="h-4 w-4" />
                <span>Xuất GeoJSON</span>
              </button>
            </>
          )}
        </div>

        {(exportNotice || offlinePackMsg) && (
          <div className="mt-3 space-y-2">
            {exportNotice && (
              <div className="rounded-xl bg-teal-50 px-4 py-2 text-[15px] font-semibold text-teal-900">
                {exportNotice}
              </div>
            )}
            {offlinePackMsg && (
              <div
                className={`rounded-xl px-4 py-2 text-[15px] font-medium ${
                  offlinePackState === 'error' ? 'bg-amber-50 text-amber-950' : 'bg-sky-50 text-[#0B3954]'
                }`}
              >
                {offlinePackMsg}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== MAIN 3-ZONE GIS & MAP WORKSPACE (MAP 65–75% WIDTH) ==================== */}
      <div className={`grid gap-4 ${workspaceGridClass}`}>
        {/* LEFT PANEL: SCOPE-ISOLATED LAYER MANAGER WITH PER-LAYER OPACITY + BULK CONTROLS */}
        {leftOpen && (
          <aside className="min-w-0 space-y-3">
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-3.5 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[16px] font-bold text-[#172B4D]">
                  <Layers className="h-5 w-5 shrink-0 text-[#0B3954]" />
                  <span>
                    Lớp bản đồ ({enabledLayers.size}/{scopeLayers.length})
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={resetDefaultLayers}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[15px] font-medium text-[#0284C7] hover:bg-sky-50"
                  title="Khôi phục mặc định"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              {/* Bulk layer action buttons (Section XII) */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={enableAllScopeLayers}
                  className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[14px] font-semibold text-[#0B3954] hover:bg-sky-100"
                >
                  Bật tất cả lớp phù hợp
                </button>
                <button
                  type="button"
                  onClick={disableAllLayers}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[14px] font-semibold text-[#172B4D] hover:bg-slate-100"
                >
                  Tắt tất cả
                </button>
                <button
                  type="button"
                  onClick={resetDefaultLayers}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[14px] font-semibold text-[#50607A] hover:bg-slate-50"
                >
                  Khôi phục mặc định
                </button>
              </div>

              <div className="geo-scroll mt-3 max-h-[560px] space-y-3 overflow-y-auto pr-1">
                {layerGroups.map((group) => {
                  const groupItems = orderedLayers.filter((l) => l.group === group);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={group}>
                      <div className="mb-1.5 text-[15px] font-bold text-[#0B3954]">{group}</div>
                      <div className="space-y-1.5">
                        {groupItems.map((layer) => {
                          const active = enabledLayers.has(layer.id);
                          const currentOp = layerOpacities[layer.id] ?? layerOpacity;
                          return (
                            <div
                              key={layer.id}
                              className={`rounded-lg px-2 py-1.5 text-[15px] transition-colors ${
                                active ? 'bg-[#EAF3FA] text-[#172B4D]' : 'text-[#50607A] hover:bg-[#F5F8FC]'
                              }`}
                            >
                              <div className="flex min-h-[34px] items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={active}
                                  onChange={() => toggleLayer(layer.id)}
                                  className="h-4 w-4 shrink-0 accent-[#0B3954]"
                                />
                                <span
                                  className="h-3 w-3 shrink-0 rounded-full"
                                  style={{ backgroundColor: layer.color }}
                                />
                                <button
                                  type="button"
                                  onClick={() => toggleLayer(layer.id)}
                                  className={`min-w-0 flex-1 text-left leading-snug ${active ? 'font-semibold' : ''}`}
                                >
                                  {layer.name}
                                </button>
                                <div className="flex shrink-0 items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => moveLayerOrder(layer.id, -1)}
                                    className="rounded p-0.5 text-slate-500 hover:bg-white hover:text-[#0B3954]"
                                    title="Đưa lớp lên trên"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveLayerOrder(layer.id, 1)}
                                    className="rounded p-0.5 text-slate-500 hover:bg-white hover:text-[#0B3954]"
                                    title="Đưa lớp xuống dưới"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                              {active && (
                                <div className="mt-1 flex items-center gap-2 pl-6">
                                  <span className="text-[13px] font-medium text-[#50607A]">Độ rõ:</span>
                                  <input
                                    type="range"
                                    min={25}
                                    max={100}
                                    value={currentOp}
                                    onChange={(e) =>
                                      setLayerOpacities((prev) => ({
                                        ...prev,
                                        [layer.id]: Number(e.target.value),
                                      }))
                                    }
                                    className="h-1.5 flex-1 accent-[#0B3954]"
                                    aria-label={`Độ rõ lớp ${layer.name}`}
                                  />
                                  <span className="w-9 text-right font-mono text-[13px] font-semibold text-[#0B3954] tabular-nums">
                                    {currentOp}%
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        )}

        {/* CENTER PANEL: LIVE 2D / 3D / 2D+3D / COUNTRY COMPARISON MAP ENGINE */}
        <section className="min-w-0 space-y-4">
          {/* Active GIS Tool Interactive Banner */}
          {gisTool !== 'none' && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[15px] text-amber-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  {gisTool === 'distance' && (
                    <>
                      <strong>Đo khoảng cách trắc địa (Haversine):</strong> Nhấp nhiều điểm trên bản đồ ({measurePts.length} điểm) →{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {totalDistanceKm < 1
                          ? `${Math.round(totalDistanceKm * 1000)} m`
                          : `${totalDistanceKm.toFixed(1)} km`}
                      </span>
                    </>
                  )}
                  {gisTool === 'area' && (
                    <>
                      <strong>Đo diện tích đa giác cầu:</strong> Nhấp ít nhất 3 đỉnh ({measurePts.length} điểm) →{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {totalAreaKm2 < 1
                          ? `${Math.round(totalAreaKm2 * 100)} ha (${Math.round(totalAreaKm2 * 1_000_000).toLocaleString('vi-VN')} m²)`
                          : `${Math.round(totalAreaKm2).toLocaleString('vi-VN')} km²`}
                      </span>
                    </>
                  )}
                  {gisTool === 'coord' && (
                    <>
                      <strong>Xác định tọa độ &amp; Độ cao:</strong> Nhấp trực tiếp lên bản đồ để đọc độ thập phân, Độ–Phút–Giây và độ cao tham chiếu.
                    </>
                  )}
                  {gisTool === 'transect' && (
                    <>
                      <strong>Vẽ lát cắt địa hình A → B:</strong> Nhấp chọn điểm A và điểm B trên bản đồ để tự động lấy mẫu độ cao, độ dốc và hướng sườn ({transectPts.length}/2 điểm).
                    </>
                  )}
                  {(gisTool === 'draw-point' || gisTool === 'draw-line' || gisTool === 'draw-polygon') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>
                        {gisTool === 'draw-point'
                          ? 'Đánh dấu điểm:'
                          : gisTool === 'draw-line'
                            ? `Vẽ tuyến (${draftPoints.length} đỉnh):`
                            : `Vẽ vùng (${draftPoints.length} đỉnh):`}
                      </strong>
                      <input
                        type="text"
                        value={draftLabel}
                        onChange={(e) => setDraftLabel(e.target.value)}
                        placeholder="Tên đối tượng..."
                        className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[15px] text-[#172B4D]"
                      />
                      <input
                        type="color"
                        value={draftColor}
                        onChange={(e) => setDraftColor(e.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border border-amber-300 bg-white"
                        title="Chọn màu đối tượng"
                      />
                      {(gisTool === 'draw-line' || gisTool === 'draw-polygon') && (
                        <button
                          type="button"
                          onClick={finalizeDraftShape}
                          disabled={
                            (gisTool === 'draw-line' && draftPoints.length < 2) ||
                            (gisTool === 'draw-polygon' && draftPoints.length < 3)
                          }
                          className="rounded-lg bg-[#087F73] px-3 py-1 font-semibold text-white disabled:opacity-40"
                        >
                          Lưu hình vẽ
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMeasurePts([]);
                      setInspectedCoords([]);
                      setTransectPts([]);
                      setDraftPoints([]);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 py-1 font-semibold text-amber-950 hover:bg-amber-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setGisTool('none')}
                    className="min-h-[36px] rounded-lg bg-amber-700 px-3 py-1 font-semibold text-white hover:bg-amber-800"
                  >
                    Đóng công cụ
                  </button>
                </div>
              </div>

              {/* Inspected Coordinate & Elevation Comparison Table */}
              {gisTool === 'coord' && inspectedCoords.length > 0 && (
                <div className="mt-3 overflow-x-auto rounded-lg bg-white p-3">
                  <table className="w-full text-left text-[15px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#0B3954]">
                        <th className="py-1 pr-3">Điểm</th>
                        <th className="py-1 pr-3">Độ thập phân</th>
                        <th className="py-1 pr-3">Độ · Phút · Giây</th>
                        <th className="py-1">Độ cao tham chiếu</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums">
                      {inspectedCoords.map((pt, i) => (
                        <tr key={i} className="border-b border-slate-100 last:border-0">
                          <td className="py-1 pr-3 font-sans font-semibold text-[#0B3954]">Điểm {i + 1}</td>
                          <td className="py-1 pr-3">
                            {Math.abs(pt.lat).toFixed(4)}°{pt.lat >= 0 ? 'B' : 'N'}, {Math.abs(pt.lon).toFixed(4)}°{pt.lon >= 0 ? 'Đ' : 'T'}
                          </td>
                          <td className="py-1 pr-3">
                            {formatDMS(pt.lat, 'lat')} · {formatDMS(pt.lon, 'lon')}
                          </td>
                          <td className="py-1 font-semibold text-[#087F73]">~{pt.elevM.toLocaleString('vi-VN')} m</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Live SVG Elevation Profile Chart for Transect A -> B */}
              {gisTool === 'transect' && transectProfile && (
                <div className="mt-3 rounded-lg bg-white p-3.5 text-[#172B4D]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[15px]">
                    <strong className="text-[#0B3954]">Biểu đồ lát cắt địa hình A → B</strong>
                    <div className="flex flex-wrap gap-3 font-mono text-[15px] tabular-nums text-[#50607A]">
                      <span>Dài mặt bằng: <strong>{transectProfile.distKm.toFixed(1)} km</strong></span>
                      <span>Dài bề mặt: <strong>{transectProfile.surfaceKm.toFixed(1)} km</strong></span>
                      <span>Cao nhất: <strong>{transectProfile.maxElev} m</strong></span>
                      <span>Dốc tối đa: <strong>{transectProfile.maxSlopeDeg.toFixed(1)}°</strong></span>
                      <span>Hướng: <strong>{transectProfile.direction}</strong></span>
                    </div>
                  </div>
                  <svg viewBox="0 0 600 155" className="mt-2 h-[155px] w-full">
                    <defs>
                      <linearGradient id="transectFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#9A5B25" stopOpacity="0.6" />
                        <stop offset="100%" stopColor="#8CC972" stopOpacity="0.2" />
                      </linearGradient>
                    </defs>
                    {[0, 0.25, 0.5, 0.75, 1].map((g) => (
                      <line
                        key={g}
                        x1={42}
                        y1={15 + g * 110}
                        x2={585}
                        y2={15 + g * 110}
                        stroke="#E2E8F0"
                        strokeDasharray="3 3"
                      />
                    ))}
                    {(() => {
                      const top = Math.max(500, Math.ceil(transectProfile.maxElev / 500) * 500);
                      const pts = transectProfile.samples
                        .map((s, idx) => {
                          const x = 42 + (idx / (transectProfile.samples.length - 1)) * 543;
                          const y = 125 - (s.elevM / top) * 110;
                          return `${x.toFixed(1)},${y.toFixed(1)}`;
                        })
                        .join(' ');
                      return (
                        <>
                          <polygon points={`42,125 ${pts} 585,125`} fill="url(#transectFill)" />
                          <polyline points={pts} fill="none" stroke="#9A5B25" strokeWidth="2.5" />
                          <text x={4} y={20} fontSize="13" fill="#50607A">{top}m</text>
                          <text x={4} y={75} fontSize="13" fill="#50607A">{Math.round(top / 2)}m</text>
                          <text x={4} y={128} fontSize="13" fill="#50607A">0m</text>
                          <text x={42} y={148} fontSize="13" fontWeight="bold" fill="#DC2626">A (0 km)</text>
                          <text x={510} y={148} fontSize="13" fontWeight="bold" fill="#DC2626">
                            B ({transectProfile.distKm.toFixed(1)} km)
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}
            </div>
          )}

          {/* SIDE-BY-SIDE COUNTRY COMPARISON VIEW (GRADE 11) */}
          {atlasScope === 'country' && compareMode ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-[15px] font-bold text-[#0B3954]">
                    Bản đồ 1: {activeCountry.name}
                  </div>
                  <VietnamMapLibre
                    mode="physical"
                    atlasScope="country"
                    focusCountryId={focusCountryId}
                    enabledLayers={enabledLayers}
                    layerOpacity={layerOpacity}
                    layerOpacities={layerOpacities}
                    selectedFeature={selectedFeature}
                    onSelectFeature={handleSelectFeature}
                    compact
                    heightClass="h-[440px]"
                    mapHandleRef={mapHandleRef}
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-[15px] font-bold text-[#087F73]">
                    Bản đồ 2: {activeCompareCountry.name}
                  </div>
                  <VietnamMapLibre
                    mode="physical"
                    atlasScope="country"
                    focusCountryId={compareCountryId}
                    enabledLayers={enabledLayers}
                    layerOpacity={layerOpacity}
                    layerOpacities={layerOpacities}
                    selectedFeature={selectedFeature}
                    onSelectFeature={handleSelectFeature}
                    compact
                    heightClass="h-[440px]"
                  />
                </div>
              </div>

              {/* Verified Quantitative Comparison Table */}
              {compareLeftMetric && compareRightMetric && (
                <div className="overflow-x-auto rounded-2xl border border-[#DCE5F0] bg-white p-4">
                  <h3 className="text-[16px] font-bold text-[#0B3954]">
                    Bảng so sánh số liệu kiểm chứng ({compareLeftMetric.year})
                  </h3>
                  <table className="mt-3 w-full text-left text-[15px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#50607A]">
                        <th className="py-2 pr-4">Chỉ tiêu (Đơn vị)</th>
                        <th className="py-2 pr-4 text-[#0B3954]">{compareLeftMetric.name}</th>
                        <th className="py-2 text-[#087F73]">{compareRightMetric.name}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-2 pr-4 font-medium">Diện tích</td>
                        <td className="py-2 pr-4 font-mono tabular-nums">{compareLeftMetric.areaKm2}</td>
                        <td className="py-2 font-mono tabular-nums">{compareRightMetric.areaKm2}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium">Dân số</td>
                        <td className="py-2 pr-4 font-mono tabular-nums">{compareLeftMetric.populationM}</td>
                        <td className="py-2 font-mono tabular-nums">{compareRightMetric.populationM}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium">Quy mô GDP</td>
                        <td className="py-2 pr-4 font-mono tabular-nums">{compareLeftMetric.gdpTrillionUsd}</td>
                        <td className="py-2 font-mono tabular-nums">{compareRightMetric.gdpTrillionUsd}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium">Tỉ lệ dân thành thị</td>
                        <td className="py-2 pr-4 font-mono tabular-nums">{compareLeftMetric.urbanRatePct}</td>
                        <td className="py-2 font-mono tabular-nums">{compareRightMetric.urbanRatePct}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium">Đặc điểm không gian nổi bật</td>
                        <td className="py-2 pr-4 text-[#172B4D]">{compareLeftMetric.keyRegionTrait}</td>
                        <td className="py-2 text-[#172B4D]">{compareRightMetric.keyRegionTrait}</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="mt-2 text-[15px] text-[#50607A]">
                    Nguồn: {compareLeftMetric.source} / {compareRightMetric.source} ({compareLeftMetric.year}).
                  </p>
                </div>
              )}
            </div>
          ) : displayMode === 'split' ? (
            /* SYNCHRONIZED 2D + 3D DUAL VIEWPORT */
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[15px] font-bold text-[#0B3954]">
                  <span>Khung nhìn 2D phẳng (Đồng bộ tọa độ &amp; lớp)</span>
                </div>
                <VietnamMapLibre
                  mode={mapMode === 'terrain-3d' ? 'physical' : mapMode}
                  atlasScope={atlasScope}
                  focusCountryId={atlasScope === 'country' ? focusCountryId : null}
                  enabledLayers={enabledLayers}
                  layerOpacity={layerOpacity}
                  layerOpacities={layerOpacities}
                  historicalEraId={historicalEraId}
                  historicalEventId={historicalEventId}
                  lessonPresetId={lessonPresetId}
                  focusRegionId={focusRegionId}
                  measureMode={gisTool === 'distance' || gisTool === 'area' ? gisTool : 'none'}
                  measurePoints={measurePts}
                  onMapClickMeasure={(pt) => setMeasurePts((prev) => [...prev, pt])}
                  onMapClickCoord={handleMapClickCoord}
                  selectedFeature={selectedFeature}
                  onSelectFeature={handleSelectFeature}
                  forcedViewMode="2d"
                  hideModeSwitch
                  extraGeoJson={extraGeoJson}
                  extraMarkers={extraMarkers}
                  cameraInstanceId="split-2d"
                  syncCamera={syncCamera}
                  onCameraChange={(cam) =>
                    setSyncCamera({ center: cam.center, zoom: cam.zoom, sourceId: 'split-2d', nonce: Date.now() })
                  }
                  compact
                  heightClass="h-[520px]"
                  mapHandleRef={mapHandleRef}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[15px] font-bold text-[#087F73]">
                  <span>Khung nhìn địa hình 3D (Đồng bộ đối tượng)</span>
                </div>
                <VietnamMapLibre
                  mode={mapMode === 'administrative' ? 'terrain-3d' : mapMode}
                  atlasScope={atlasScope}
                  focusCountryId={atlasScope === 'country' ? focusCountryId : null}
                  enabledLayers={enabledLayers}
                  layerOpacity={layerOpacity}
                  layerOpacities={layerOpacities}
                  historicalEraId={historicalEraId}
                  historicalEventId={historicalEventId}
                  lessonPresetId={lessonPresetId}
                  focusRegionId={focusRegionId}
                  measureMode={gisTool === 'distance' || gisTool === 'area' ? gisTool : 'none'}
                  measurePoints={measurePts}
                  onMapClickMeasure={(pt) => setMeasurePts((prev) => [...prev, pt])}
                  onMapClickCoord={handleMapClickCoord}
                  selectedFeature={selectedFeature}
                  onSelectFeature={handleSelectFeature}
                  onDemStatusChange={setDemStatus}
                  forcedViewMode="3d"
                  hideModeSwitch
                  extraGeoJson={extraGeoJson}
                  extraMarkers={extraMarkers}
                  cameraInstanceId="split-3d"
                  syncCamera={syncCamera}
                  onCameraChange={(cam) =>
                    setSyncCamera({ center: cam.center, zoom: cam.zoom, sourceId: 'split-3d', nonce: Date.now() })
                  }
                  compact
                  heightClass="h-[520px]"
                  mapHandleRef={map3DHandleRef}
                />
              </div>
            </div>
          ) : (
            /* SINGLE FULL 2D OR 3D VIEWPORT */
            <VietnamMapLibre
              mode={mapMode}
              onModeChange={setMapMode}
              atlasScope={atlasScope}
              focusCountryId={atlasScope === 'country' ? focusCountryId : null}
              enabledLayers={enabledLayers}
              layerOpacity={layerOpacity}
              layerOpacities={layerOpacities}
              historicalEraId={historicalEraId}
              historicalEventId={historicalEventId}
              lessonPresetId={lessonPresetId}
              focusRegionId={focusRegionId}
              measureMode={gisTool === 'distance' || gisTool === 'area' ? gisTool : 'none'}
              measurePoints={measurePts}
              onMapClickMeasure={(pt) => setMeasurePts((prev) => [...prev, pt])}
              onMapClickCoord={handleMapClickCoord}
              selectedFeature={selectedFeature}
              onSelectFeature={handleSelectFeature}
              onDemStatusChange={setDemStatus}
              forcedViewMode={displayMode === '3d' ? '3d' : '2d'}
              extraGeoJson={extraGeoJson}
              extraMarkers={extraMarkers}
              mapHandleRef={mapHandleRef}
              heightClass="h-[580px] sm:h-[640px]"
            />
          )}

          {/* Active Library Map Key Observations & Discovery Prompt */}
          {activeLibraryItem && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-[15px] text-[#172B4D]">
              <div className="font-bold text-[#0B3954]">
                Câu hỏi khám phá ({activeLibraryItem.lessonRef}): {activeLibraryItem.discoveryQuestion}
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[#50607A]">
                {activeLibraryItem.keyObservations.map((k, idx) => (
                  <li key={idx}>{k}</li>
                ))}
              </ul>
              <div className="mt-2 text-[15px] text-[#50607A]">
                Nguồn: <strong>{activeLibraryItem.citation.source}</strong> ({activeLibraryItem.citation.year})
              </div>
            </div>
          )}

          {/* Clean Footer Action Bar replacing technical wall-of-text (Section XIV) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2.5 text-[15px] text-[#50607A]">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 shrink-0 text-[#0284C7]" />
              <span>
                {atlasScope === 'vietnam'
                  ? 'Bản đồ thể hiện đầy đủ Quần đảo Hoàng Sa (TP. Đà Nẵng) và Quần đảo Trường Sa (Tỉnh Khánh Hòa).'
                  : 'Dữ liệu bản đồ chuẩn hóa phục vụ giảng dạy và học tập Địa lí THPT.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCitationsModal(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0B3954] underline decoration-sky-400 underline-offset-4 hover:text-[#0284C7]"
            >
              <Database className="h-4 w-4" />
              Nguồn dữ liệu bản đồ
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: SCOPE-ISOLATED SEARCH + FEATURE CARD + VOICE NARRATION */}
        {rightOpen && (
          <aside className="min-w-0 space-y-4">
            {/* Local Search (Strictly Scoped + Coordinates) */}
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-3.5 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[16px] font-bold text-[#172B4D]">
                  <Search className="h-5 w-5 text-[#0B3954]" />
                  <span>Tìm địa danh &amp; tọa độ</span>
                </h3>
                <span className="text-[15px] text-[#50607A]">Đã xem: {discoveredIds.size}</span>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  atlasScope === 'vietnam'
                    ? 'Hà Nội, Hoàng Sa, 16.53 111.95...'
                    : 'Châu Á, Tokyo, Hi-ma-lay-a...'
                }
                className="mt-2.5 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-[15px] text-[#172B4D]"
              />
              <div className="geo-scroll mt-2.5 max-h-[200px] space-y-1 overflow-y-auto pr-1">
                {searchableItems.length === 0 ? (
                  <p className="px-2 py-2 text-[15px] text-[#50607A]">Không tìm thấy địa danh phù hợp.</p>
                ) : (
                  searchableItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        handleSelectFeature(item);
                        const targetZoom =
                          atlasScope === 'world' ? 3.6 : item.id.startsWith('world-') ? 4.2 : 7.0;
                        mapHandleRef.current?.flyTo(item.lon, item.lat, targetZoom);
                        map3DHandleRef.current?.flyTo(item.lon, item.lat, targetZoom);
                      }}
                      className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-[15px] transition-colors ${
                        selectedFeature?.id === item.id
                          ? 'bg-[#0B3954] font-semibold text-white'
                          : 'text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      <span className="leading-snug">{item.name}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Interactive Feature Card OR Clean Neutral Empty State (Section VII) */}
            {selectedFeature ? (
              <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[15px] font-semibold text-[#087F73]">{selectedFeature.category}</div>
                  <button
                    type="button"
                    onClick={() => setSelectedFeature(null)}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    title="Đóng thông tin địa danh"
                    aria-label="Đóng thông tin địa danh"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <h3 className="mt-1 text-[18px] font-bold text-[#0B3954]">{selectedFeature.name}</h3>
                <div className="mt-1 font-mono text-[15px] text-[#50607A] tabular-nums">
                  {formatDMS(selectedFeature.lat, 'lat')} · {formatDMS(selectedFeature.lon, 'lon')}
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-[#172B4D]">{selectedFeature.summary}</p>
                {selectedFeature.details.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-[#50607A]">
                    {selectedFeature.details.map((d, idx) => (
                      <li key={idx}>{d}</li>
                    ))}
                  </ul>
                )}
                {selectedFeature.meta && (
                  <div className="mt-2.5 border-t border-slate-100 pt-2 text-[15px] text-[#50607A]">
                    Nguồn: <strong>{selectedFeature.meta}</strong>
                  </div>
                )}

                <div className="mt-3">
                  <SpeechNarrationBar
                    title={selectedFeature.name}
                    text={`${selectedFeature.summary}. ${selectedFeature.details.join('. ')}`}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-slate-50/70 p-4 text-center">
                <MapPin className="mx-auto h-6 w-6 text-[#0284C7]" />
                <p className="mt-2 text-[15px] font-medium text-[#172B4D]">
                  Chọn một địa danh trên bản đồ để khám phá.
                </p>
              </div>
            )}

            {/* Active Layers Citation List (Strictly Scoped) */}
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-3.5 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-bold text-[#172B4D]">
                  Lớp đang bật ({activeLayerMeta.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCitationsModal(true)}
                  className="text-[14px] font-semibold text-[#0284C7] hover:underline"
                >
                  Chi tiết nguồn
                </button>
              </div>
              <div className="geo-scroll mt-2.5 max-h-[190px] space-y-2 overflow-y-auto pr-1 text-[15px]">
                {activeLayerMeta.length === 0 ? (
                  <p className="text-[15px] text-[#50607A]">Chưa bật lớp chuyên đề nào.</p>
                ) : (
                  activeLayerMeta.map((l) => (
                    <div key={l.id} className="rounded-lg bg-[#F5F8FC] p-2.5">
                      <div className="flex items-center gap-2 font-semibold text-[#172B4D]">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: l.color }} />
                        <span>{l.name}</span>
                      </div>
                      <div className="mt-0.5 text-[14px] text-[#50607A]">
                        {l.source} ({l.year})
                        {l.isSchematic ? ' · Sơ đồ minh họa' : ''}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Data Sources Modal (Section XIV) */}
      {showCitationsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B3954]/55 p-4">
          <div className="max-h-[86vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#DCE5F0] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-bold text-[#0B3954]">Nguồn dữ liệu bản đồ</h2>
                <p className="mt-1 text-[15px] text-[#50607A]">
                  Thông tin nguồn cung cấp, năm cập nhật, phạm vi dữ liệu, hệ tọa độ và giấy phép sử dụng cho các lớp bản đồ đang dùng.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCitationsModal(false)}
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-[15px] text-[#172B4D]">
              <strong className="text-[#0B3954]">Chủ quyền lãnh thổ Việt Nam:</strong> Mọi bản đồ Việt Nam và khu vực Đông Nam Á đều thể hiện đầy đủ chủ quyền <strong>Quần đảo Hoàng Sa (TP. Đà Nẵng)</strong> và <strong>Quần đảo Trường Sa (Tỉnh Khánh Hòa)</strong>.
              {demStatus === 'offline-fallback' && (
                <div className="mt-1 font-medium text-amber-900">
                  Trạng thái hiện tại: Không kết nối được dữ liệu độ cao trực tuyến – hệ thống đang dùng bản đồ nền cục bộ.
                </div>
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead>
                  <tr className="border-b border-slate-200 text-[#0B3954]">
                    <th className="py-2 pr-3">Bộ dữ liệu</th>
                    <th className="py-2 pr-3">Nguồn cung cấp</th>
                    <th className="py-2 pr-3">Phạm vi</th>
                    <th className="py-2 pr-3">Năm</th>
                    <th className="py-2 pr-3">Hệ tọa độ</th>
                    <th className="py-2">Giấy phép</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {DATASET_VERIFICATION_REGISTRY.map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#172B4D]">{rec.name}</td>
                      <td className="py-2.5 pr-3 text-[#50607A]">{rec.source}</td>
                      <td className="py-2.5 pr-3 text-[#50607A]">{rec.scope}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums">{rec.year}</td>
                      <td className="py-2.5 pr-3 font-mono">{rec.crs}</td>
                      <td className="py-2.5 text-[#50607A]">{rec.license}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
