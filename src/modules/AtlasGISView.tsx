import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Download,
  Flag,
  Globe2,
  HardDriveDownload,
  History,
  Landmark,
  Layers,
  Map as MapIcon,
  MapPin,
  Mountain,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Ruler,
  Search,
  Shield,
  Swords,
  Trash2,
} from 'lucide-react';
import { NavIntent } from '../core/types';
import {
  SelectedMapFeature,
  VietnamMapLibre,
  VietnamMapLibreHandle,
} from '../components/VietnamMapLibre';
import {
  ATLAS_LAYERS,
  AtlasScope,
  geodesicPolygonAreaKm2,
  haversineKm,
  HERITAGE_SITES,
  HISTORICAL_ERAS,
  HISTORICAL_EVENTS,
  LESSON_MAP_PRESETS,
  MAP_MODES,
  MapModeId,
  VIETNAM_ECONOMIC_REGIONS,
  VIETNAM_PLACES_DATASET,
  WORLD_CONTINENT_MARKERS,
  WORLD_COUNTRIES_ATLAS,
} from '../data/vietnamMapData';

interface AtlasGISViewProps {
  navIntent?: NavIntent;
}

const MODE_ICONS: Record<MapModeId, React.ReactNode> = {
  administrative: <MapIcon className="h-4 w-4" />,
  physical: <Compass className="h-4 w-4" />,
  'terrain-3d': <Mountain className="h-4 w-4" />,
  historical: <History className="h-4 w-4" />,
  'historical-events': <Swords className="h-4 w-4" />,
  heritage: <Landmark className="h-4 w-4" />,
  lesson: <BookOpen className="h-4 w-4" />,
};

// Slippy tile coordinates helper for real regional DEM offline caching
function lonLatToTile(lon: number, lat: number, zoom: number): [number, number] {
  const n = 2 ** zoom;
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return [Math.max(0, Math.min(n - 1, x)), Math.max(0, Math.min(n - 1, y))];
}

export const AtlasGISView: React.FC<AtlasGISViewProps> = ({ navIntent }) => {
  const [atlasScope, setAtlasScope] = useState<AtlasScope>('vietnam');
  const [focusCountryId, setFocusCountryId] = useState<string>(WORLD_COUNTRIES_ATLAS[0].id);
  const [mapMode, setMapMode] = useState<MapModeId>('administrative');
  const [enabledLayers, setEnabledLayers] = useState<Set<string>>(
    new Set(['vi-tri', 'hanh-chinh', 'bien-dao', 'dia-hinh', 'song-ngoi', 'do-thi', 'giao-thong'])
  );
  const [layerOpacity, setLayerOpacity] = useState<number>(88);
  const [historicalEraId, setHistoricalEraId] = useState<string>(HISTORICAL_ERAS[0].id);
  const [historicalEventId, setHistoricalEventId] = useState<string>(HISTORICAL_EVENTS[0].id);
  const [lessonPresetId, setLessonPresetId] = useState<string>(LESSON_MAP_PRESETS[0].id);
  const [focusRegionId, setFocusRegionId] = useState<string | null>(null);
  const [adminViewNote, setAdminViewNote] = useState<'sgk' | 'update2026'>('sgk');

  // Collapsible Left & Right panels so the MapLibre canvas stays the undisputed focus
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [measureMode, setMeasureMode] = useState<'none' | 'distance' | 'area'>('none');
  const [measurePts, setMeasurePts] = useState<{ lat: number; lon: number }[]>([]);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [demStatus, setDemStatus] = useState<'online' | 'offline-fallback'>('online');
  const [offlinePackState, setOfflinePackState] = useState<'idle' | 'downloading' | 'done' | 'error'>('idle');
  const [offlinePackMsg, setOfflinePackMsg] = useState<string | null>(null);

  const mapHandleRef = useRef<VietnamMapLibreHandle | null>(null);

  const [selectedFeature, setSelectedFeature] = useState<SelectedMapFeature | null>(() => {
    const hn = VIETNAM_PLACES_DATASET[0];
    return {
      id: hn.id,
      name: hn.name,
      category: hn.category,
      lat: hn.lat,
      lon: hn.lon,
      accentColor: hn.accentColor,
      summary: hn.summary,
      details: hn.details,
      meta: hn.source,
    };
  });

  // React to Top Menu navigation intents (Atlat Việt Nam / Thế giới / GIS)
  useEffect(() => {
    if (!navIntent?.atlasScope) return;
    if (navIntent.atlasScope === 'vietnam') {
      setAtlasScope('vietnam');
      setMapMode('administrative');
    } else if (navIntent.atlasScope === 'world') {
      setAtlasScope('world');
      setMapMode('physical');
    } else if (navIntent.atlasScope === 'gis') {
      setAtlasScope('vietnam');
      setMapMode('physical');
      setMeasureMode('distance');
    }
  }, [navIntent?.atlasScope, navIntent?.nonce]);

  const activeModeDef = useMemo(
    () => MAP_MODES.find((m) => m.id === mapMode) ?? MAP_MODES[0],
    [mapMode]
  );

  const activeCountry = useMemo(
    () => WORLD_COUNTRIES_ATLAS.find((c) => c.id === focusCountryId) ?? WORLD_COUNTRIES_ATLAS[0],
    [focusCountryId]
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

  const handleSelectLessonPreset = (presetId: string) => {
    setLessonPresetId(presetId);
    const preset = LESSON_MAP_PRESETS.find((l) => l.id === presetId);
    if (preset) {
      setEnabledLayers(new Set(preset.layers));
      if (preset.scope === 'country' && preset.focusCountryId) {
        setFocusCountryId(preset.focusCountryId);
      }
    }
  };

  const toggleLayer = (id: string) => {
    setEnabledLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Unified searchable places index across Vietnam, World Continents, Grade 11 Countries, Heritage & History
  const searchableItems = useMemo(() => {
    const list: SelectedMapFeature[] = [];

    if (atlasScope === 'world') {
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
      }
    } else if (atlasScope === 'country') {
      for (const h of activeCountry.highlights) {
        list.push({
          id: h.id,
          name: h.name,
          category: `${activeCountry.shortName} · ${h.category}`,
          lat: h.lat,
          lon: h.lon,
          accentColor: h.accentColor,
          summary: h.summary,
          details: [activeCountry.physicalProfile, activeCountry.economicProfile],
          meta: activeCountry.source,
        });
      }
    } else {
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
      if (mapMode === 'heritage') {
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
      }
      if (mapMode === 'historical') {
        for (const p of activeEra.places) {
          list.push({
            id: p.id,
            name: p.name,
            category: `${activeEra.name} · ${p.role}`,
            lat: p.lat,
            lon: p.lon,
            accentColor: '#92400E',
            summary: p.description,
            details: [activeEra.territorialNote],
            meta: activeEra.period,
          });
        }
      }
      if (mapMode === 'historical-events') {
        for (const pt of activeEvent.points) {
          list.push({
            id: pt.id,
            name: pt.name,
            category: `${activeEvent.name} · ${pt.role}`,
            lat: pt.lat,
            lon: pt.lon,
            accentColor: pt.color,
            summary: pt.detail,
            details: [activeEvent.summary],
            meta: activeEvent.year,
          });
        }
      }
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list.slice(0, 12);
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
    );
  }, [searchQuery, atlasScope, activeCountry, mapMode, activeEra, activeEvent]);

  const totalDistanceKm = useMemo(() => {
    let sum = 0;
    for (let i = 1; i < measurePts.length; i++) {
      sum += haversineKm(
        measurePts[i - 1].lat,
        measurePts[i - 1].lon,
        measurePts[i].lat,
        measurePts[i].lon
      );
    }
    return sum;
  }, [measurePts]);

  const totalAreaKm2 = useMemo(() => geodesicPolygonAreaKm2(measurePts), [measurePts]);

  const handleExportPng = () => {
    const dataUrl = mapHandleRef.current?.capturePng();
    if (!dataUrl) {
      setExportNotice('Không thể xuất ảnh ngay lúc này. Vui lòng thử lại sau khi bản đồ tải xong.');
      setTimeout(() => setExportNotice(null), 3000);
      return;
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `BanDo_GeoSmart_${atlasScope}_${mapMode}_${Date.now()}.png`;
    a.click();
    setExportNotice('Đã lưu ảnh bản đồ MapLibre chất lượng cao (.png).');
    setTimeout(() => setExportNotice(null), 3000);
  };

  // Real Regional Offline Map Package Cache (Caches AWS Terrarium DEM tiles around active area)
  const handleDownloadOfflinePack = async () => {
    if (typeof window === 'undefined' || !('caches' in window)) {
      setOfflinePackState('error');
      setOfflinePackMsg('Trình duyệt không hỗ trợ CacheStorage. Nền vector Natural Earth vẫn hoạt động offline mặc định.');
      return;
    }
    setOfflinePackState('downloading');
    setOfflinePackMsg('Đang tải và lưu bộ đệm mảnh DEM khu vực...');

    const [centerLon, centerLat] =
      atlasScope === 'country' ? activeCountry.center : [107.5, 16.0];
    const urls: string[] = [];
    for (const z of [4, 5]) {
      const [cx, cy] = lonLatToTile(centerLon, centerLat, z);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const n = 2 ** z;
          const x = Math.max(0, Math.min(n - 1, cx + dx));
          const y = Math.max(0, Math.min(n - 1, cy + dy));
          urls.push(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);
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
            // Skip unreachable tile cleanly
          }
        })
      );
      if (cachedCount > 0) {
        setOfflinePackState('done');
        setOfflinePackMsg(
          `Đã lưu ngoại tuyến ${cachedCount}/${urls.length} mảnh địa hình DEM 3D cùng 100% dữ liệu vector cục bộ.`
        );
      } else {
        setOfflinePackState('error');
        setOfflinePackMsg(
          'Không thể kết nối máy chủ DEM trực tuyến lúc này. Bản đồ vector 2D cục bộ vẫn luôn sẵn sàng offline.'
        );
      }
    } catch {
      setOfflinePackState('error');
      setOfflinePackMsg('Lưu bộ đệm ngoại tuyến thất bại. Bản đồ vector cục bộ vẫn hoạt động bình thường.');
    }
  };

  const activeLayerMeta = ATLAS_LAYERS.filter((l) => enabledLayers.has(l.id));

  // Responsive center map span when left/right sidebars collapse
  const centerColClass =
    leftOpen && rightOpen
      ? 'lg:col-span-6'
      : leftOpen || rightOpen
        ? 'lg:col-span-9'
        : 'lg:col-span-12';

  return (
    <div className="mx-auto w-full max-w-[1600px] min-w-0 space-y-5 px-3 py-6 sm:px-6 lg:px-8">
      {/* ==================== HEADER, ATLAS SCOPE & MODE SELECTOR ==================== */}
      <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5 shadow-[0_2px_10px_rgba(11,57,84,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-bold text-[#172B4D] sm:text-3xl">
              Hệ thống Atlat GIS & Bản đồ 2D/3D (MapLibre GL JS)
            </h1>
            <p className="mt-1.5 text-[15px] leading-relaxed text-[#50607A]">
              {atlasScope === 'world'
                ? 'Atlat Thế giới & Châu lục trên nền vector chuẩn Natural Earth 1:50m, hệ thống sông lớn và các tuyến hàng hải quốc tế.'
                : atlasScope === 'country'
                  ? `Atlat Quốc gia & Khu vực (${activeCountry.gradeRef}): ${activeCountry.summary}`
                  : activeModeDef.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-2 text-[15px] font-semibold text-[#172B4D] hover:bg-[#EAF3FA]"
              title={leftOpen ? 'Thu gọn bảng 18 lớp GIS' : 'Mở bảng 18 lớp GIS'}
            >
              {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
              <span className="hidden sm:inline">{leftOpen ? 'Ẩn lớp GIS' : 'Hiện lớp GIS'}</span>
            </button>

            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-2 text-[15px] font-semibold text-[#172B4D] hover:bg-[#EAF3FA]"
              title={rightOpen ? 'Thu gọn bảng tra cứu thông tin' : 'Mở bảng tra cứu thông tin'}
            >
              {rightOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
              <span className="hidden sm:inline">{rightOpen ? 'Ẩn thông tin' : 'Hiện thông tin'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMeasureMode(measureMode === 'distance' ? 'none' : 'distance');
                setMeasurePts([]);
              }}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                measureMode === 'distance'
                  ? 'bg-amber-600 text-white'
                  : 'border border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-[#EAF3FA]'
              }`}
            >
              <Ruler className="h-4 w-4" />
              Đo khoảng cách
            </button>

            <button
              type="button"
              onClick={() => {
                setMeasureMode(measureMode === 'area' ? 'none' : 'area');
                setMeasurePts([]);
              }}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                measureMode === 'area'
                  ? 'bg-amber-600 text-white'
                  : 'border border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-[#EAF3FA]'
              }`}
            >
              <Navigation className="h-4 w-4" />
              Đo diện tích
            </button>

            <button
              type="button"
              onClick={handleDownloadOfflinePack}
              disabled={offlinePackState === 'downloading'}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-[15px] font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
            >
              <HardDriveDownload className="h-4 w-4" />
              {offlinePackState === 'downloading' ? 'Đang lưu...' : 'Tải gói offline'}
            </button>

            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0B3954] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092D43]"
            >
              <Download className="h-4 w-4" />
              Lưu PNG
            </button>
          </div>
        </div>

        {/* SHARED ATLAS SCOPE TABS (Việt Nam · Thế giới & Châu lục · Quốc gia ĐL 11) */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"
          role="tablist"
          aria-label="Phạm vi Atlat GIS"
        >
          {(
            [
              { id: 'vietnam', label: 'Atlat Việt Nam (ĐL 12 & Lịch sử)', icon: <Flag className="h-4 w-4" /> },
              { id: 'world', label: 'Atlat Thế giới & Châu lục (ĐL 10)', icon: <Globe2 className="h-4 w-4" /> },
              { id: 'country', label: 'Atlat Quốc gia & Khu vực (ĐL 11)', icon: <Compass className="h-4 w-4" /> },
            ] as { id: AtlasScope; label: string; icon: React.ReactNode }[]
          ).map((sc) => {
            const active = atlasScope === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setAtlasScope(sc.id);
                  setFocusRegionId(null);
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-[15px] font-bold transition-colors ${
                  active
                    ? 'border-[#087F73] bg-[#087F73] text-white shadow-sm'
                    : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:border-[#087F73] hover:bg-white'
                }`}
              >
                {sc.icon}
                <span>{sc.label}</span>
              </button>
            );
          })}
        </div>

        {/* GRADE 11 COUNTRY / REGION SELECTOR BAR */}
        {atlasScope === 'country' && (
          <div className="mt-4 space-y-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
            <div className="flex flex-wrap gap-2">
              {WORLD_COUNTRIES_ATLAS.map((country) => (
                <button
                  key={country.id}
                  type="button"
                  onClick={() => setFocusCountryId(country.id)}
                  className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                    focusCountryId === country.id
                      ? 'bg-[#0B3954] text-white shadow-sm'
                      : 'border border-teal-200 bg-white text-[#172B4D] hover:bg-teal-100'
                  }`}
                >
                  {country.shortName}
                </button>
              ))}
            </div>
            <div className="grid gap-3 rounded-xl bg-white p-3.5 text-[15px] text-[#172B4D] md:grid-cols-2">
              <div>
                <span className="font-bold text-[#0B3954]">Đặc điểm tự nhiên: </span>
                <span>{activeCountry.physicalProfile}</span>
              </div>
              <div>
                <span className="font-bold text-[#087F73]">Đặc điểm kinh tế – không gian: </span>
                <span>{activeCountry.economicProfile}</span>
              </div>
            </div>
          </div>
        )}

        {/* VIETNAM 7 MODE SWITCHER BAR */}
        {atlasScope === 'vietnam' && (
          <>
            <div
              className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3"
              role="tablist"
              aria-label="Chọn chế độ bản đồ Việt Nam"
            >
              {MAP_MODES.map((m) => {
                const active = mapMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMapMode(m.id);
                      setFocusRegionId(null);
                    }}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-[15px] font-semibold transition-colors ${
                      active
                        ? 'border-[#0B3954] bg-[#0B3954] text-white shadow-sm'
                        : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:border-[#0284C7] hover:bg-white'
                    }`}
                  >
                    {MODE_ICONS[m.id]}
                    <span>{m.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {mapMode === 'historical' && (
              <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[15px] font-bold text-amber-950">
                    Chọn thời kỳ lịch sử (dữ liệu lãnh thổ & địa danh riêng biệt theo từng thời kỳ):
                  </div>
                  <span className="font-mono text-[15px] font-semibold text-amber-900">
                    {activeEra.period}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {HISTORICAL_ERAS.map((era) => (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => setHistoricalEraId(era.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                        historicalEraId === era.id
                          ? 'bg-amber-800 text-white'
                          : 'border border-amber-300 bg-white text-amber-950 hover:bg-amber-100'
                      }`}
                    >
                      {era.name}
                    </button>
                  ))}
                </div>
                <div className="grid gap-2 text-[15px] text-amber-950 md:grid-cols-2">
                  <p>
                    <strong>Đặc điểm lãnh thổ thời kỳ:</strong> {activeEra.territorialNote}
                  </p>
                  <p>
                    <strong>Chủ quyền biển đảo:</strong> {activeEra.sovereigntyNote}
                  </p>
                </div>
              </div>
            )}

            {mapMode === 'historical-events' && (
              <div className="mt-4 space-y-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
                <div className="text-[15px] font-bold text-[#0B3954]">
                  Chọn sự kiện lịch sử để phóng tới lược đồ diễn biến tương tác:
                </div>
                <div className="flex flex-wrap gap-2">
                  {HISTORICAL_EVENTS.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setHistoricalEventId(ev.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                        historicalEventId === ev.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-sky-200 bg-white text-[#172B4D] hover:bg-sky-100'
                      }`}
                    >
                      {ev.name}
                    </button>
                  ))}
                </div>
                <p className="text-[15px] text-[#172B4D]">
                  <strong>Diễn biến & Ý nghĩa ({activeEvent.year}):</strong> {activeEvent.summary}{' '}
                  <span className="text-[#087F73]">{activeEvent.significance}</span>
                </p>
              </div>
            )}

            {mapMode === 'lesson' && (
              <div className="mt-4 space-y-3 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                <div className="text-[15px] font-bold text-teal-950">
                  Chọn bài học Địa lí THPT 10 · 11 · 12 để đồng bộ lớp dữ liệu & góc nhìn trọng tâm:
                </div>
                <div className="flex flex-wrap gap-2">
                  {LESSON_MAP_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectLessonPreset(preset.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-left text-[15px] font-semibold transition-colors ${
                        lessonPresetId === preset.id
                          ? 'bg-[#087F73] text-white'
                          : 'border border-teal-200 bg-white text-[#172B4D] hover:bg-teal-100'
                      }`}
                    >
                      Lớp {preset.grade}:{' '}
                      {preset.title.replace(/^Bài .*?\): /, '').replace(/^Chương .*?\): /, '')}
                    </button>
                  ))}
                </div>
                <div className="rounded-lg bg-white p-3 text-[15px] text-[#172B4D]">
                  <p className="font-semibold text-[#0B3954]">
                    Câu hỏi khai thác bản đồ ({activeLessonPreset.lessonRef}): {activeLessonPreset.focusQuestion}
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[#50607A]">
                    {activeLessonPreset.keyTakeaways.map((k, idx) => (
                      <li key={idx}>{k}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {(mapMode === 'administrative' || mapMode === 'physical') && (
              <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-[#50607A]">Phóng nhanh vùng:</span>
                  {VIETNAM_ECONOMIC_REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => setFocusRegionId(reg.id)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1 text-[15px] font-medium transition-colors ${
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
                    onClick={() => {
                      setFocusRegionId(null);
                      mapHandleRef.current?.flyTo(111.95, 16.53, 6.8);
                    }}
                    className="min-h-[38px] rounded-lg border border-sky-300 bg-sky-50 px-3 py-1 text-[15px] font-semibold text-[#075985] hover:bg-sky-100"
                  >
                    Quần đảo Hoàng Sa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusRegionId(null);
                      mapHandleRef.current?.flyTo(113.85, 9.85, 6.4);
                    }}
                    className="min-h-[38px] rounded-lg border border-sky-300 bg-sky-50 px-3 py-1 text-[15px] font-semibold text-[#075985] hover:bg-sky-100"
                  >
                    Quần đảo Trường Sa
                  </button>
                </div>

                {mapMode === 'administrative' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-[15px]">
                    <div className="text-[#172B4D]">
                      {adminViewNote === 'sgk' ? (
                        <>
                          <strong className="text-[#0B3954]">Khung phân vùng chuẩn SGK Địa lí 12:</strong>{' '}
                          6 vùng kinh tế – xã hội (TD&MN Bắc Bộ, ĐB sông Hồng, BTB & DH Nam Trung Bộ, Tây Nguyên, Đông Nam Bộ, ĐB sông Cửu Long).
                        </>
                      ) : (
                        <>
                          <strong className="text-[#087F73]">Phụ lục cập nhật hành chính 2026 (Tách riêng khỏi SGK):</strong>{' '}
                          Lưu ý TP. Huế trực thuộc Trung ương và các điều chỉnh sắp xếp đơn vị hành chính theo nghị quyết hiện hành; chuỗi gốc SGK vẫn được bảo toàn để ôn thi THPT.
                        </>
                      )}
                    </div>
                    <div className="inline-flex rounded-lg border border-[#DCE5F0] bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setAdminViewNote('sgk')}
                        className={`rounded-md px-3 py-1 text-[15px] font-semibold ${
                          adminViewNote === 'sgk' ? 'bg-[#0B3954] text-white' : 'text-[#50607A]'
                        }`}
                      >
                        Chuẩn SGK
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdminViewNote('update2026')}
                        className={`rounded-md px-3 py-1 text-[15px] font-semibold ${
                          adminViewNote === 'update2026' ? 'bg-[#087F73] text-white' : 'text-[#50607A]'
                        }`}
                      >
                        Phụ lục 2026
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {(exportNotice || offlinePackMsg) && (
          <div className="mt-3 space-y-2">
            {exportNotice && (
              <div className="rounded-xl bg-teal-50 px-4 py-2.5 text-[15px] font-semibold text-teal-900">
                {exportNotice}
              </div>
            )}
            {offlinePackMsg && (
              <div
                className={`rounded-xl px-4 py-2.5 text-[15px] font-medium ${
                  offlinePackState === 'error'
                    ? 'bg-amber-50 text-amber-950'
                    : 'bg-sky-50 text-[#0B3954]'
                }`}
              >
                {offlinePackMsg}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== MAIN COLLAPSIBLE 3-COLUMN GIS WORKSPACE ==================== */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT PANEL: 18 GIS LAYERS + OPACITY */}
        {leftOpen && (
          <aside className="min-w-0 space-y-4 lg:col-span-3">
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[16px] font-bold text-[#172B4D]">
                  <Layers className="h-5 w-5 text-[#0B3954]" />
                  18 Lớp GIS ({enabledLayers.size})
                </h2>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                  title="Thu gọn cột lớp GIS"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[15px] font-medium text-[#50607A]">
                  <span>Độ mờ lớp chuyên đề</span>
                  <span className="font-mono font-semibold text-[#0B3954]">{layerOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={100}
                  value={layerOpacity}
                  onChange={(e) => setLayerOpacity(Number(e.target.value))}
                  className="mt-1.5 w-full accent-[#0B3954]"
                />
              </div>

              <div className="geo-scroll mt-4 max-h-[520px] space-y-4 overflow-y-auto pr-1">
                {(['Hành chính & Biển đảo', 'Tự nhiên', 'Kinh tế – Xã hội'] as const).map((group) => (
                  <div key={group}>
                    <div className="mb-1.5 text-[15px] font-bold text-[#0B3954]">{group}</div>
                    <div className="space-y-1">
                      {ATLAS_LAYERS.filter((l) => l.group === group).map((layer) => {
                        const active = enabledLayers.has(layer.id);
                        const isHybridOffline =
                          layer.dataAvailability === 'hybrid-dem' && demStatus === 'offline-fallback';
                        return (
                          <label
                            key={layer.id}
                            className={`flex min-h-[42px] cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-[15px] transition-colors ${
                              active
                                ? 'bg-[#EAF3FA] font-semibold text-[#172B4D]'
                                : 'text-[#50607A] hover:bg-[#F5F8FC]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => toggleLayer(layer.id)}
                              className="mt-1 h-4 w-4 shrink-0 accent-[#0B3954]"
                            />
                            <span
                              className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: layer.color }}
                            />
                            <span className="flex-1 leading-snug">
                              <span className="block">{layer.name}</span>
                              {active && isHybridOffline && (
                                <span className="block text-[15px] font-normal text-amber-800">
                                  Đang dùng lớp phân tầng cục bộ
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* CENTER PANEL: LIVE MAPLIBRE GL JS 2D/3D CANVAS */}
        <section className={`min-w-0 space-y-4 ${centerColClass}`}>
          {measureMode !== 'none' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[15px] text-amber-950">
              <div>
                <strong>
                  {measureMode === 'distance'
                    ? 'Đang đo khoảng cách trắc địa (Haversine):'
                    : 'Đang đo diện tích đa giác cầu:'}
                </strong>{' '}
                Nhấn trực tiếp các điểm trên bản đồ ({measurePts.length} điểm) —{' '}
                <span className="font-mono font-bold">
                  {measureMode === 'distance'
                    ? `${totalDistanceKm.toFixed(1)} km`
                    : `${Math.round(totalAreaKm2).toLocaleString('vi-VN')} km²`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMeasurePts([])}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-400 bg-white px-3 py-1 text-[15px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa điểm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMeasureMode('none');
                    setMeasurePts([]);
                  }}
                  className="min-h-[38px] rounded-lg bg-amber-700 px-3 py-1 text-[15px] font-semibold text-white hover:bg-amber-800"
                >
                  Hoàn tất
                </button>
              </div>
            </div>
          )}

          {/* REAL MAPLIBRE GL JS 2D/3D MAP */}
          <VietnamMapLibre
            mode={mapMode}
            onModeChange={setMapMode}
            atlasScope={atlasScope}
            focusCountryId={atlasScope === 'country' ? focusCountryId : null}
            enabledLayers={enabledLayers}
            layerOpacity={layerOpacity}
            historicalEraId={historicalEraId}
            historicalEventId={historicalEventId}
            lessonPresetId={lessonPresetId}
            focusRegionId={focusRegionId}
            measureMode={measureMode}
            measurePoints={measurePts}
            onMapClickMeasure={(pt) => setMeasurePts((prev) => [...prev, pt])}
            selectedFeature={selectedFeature}
            onSelectFeature={setSelectedFeature}
            onDemStatusChange={setDemStatus}
            mapHandleRef={mapHandleRef}
            heightClass="h-[580px] sm:h-[660px]"
          />

          {/* Sovereignty & Data Source Verification Bar */}
          <div className="flex flex-wrap items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-[15px] text-[#172B4D]">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7]" />
            <div>
              <strong className="text-[#0B3954]">Chuẩn dữ liệu địa lí & Toàn vẹn chủ quyền:</strong>{' '}
              Sử dụng dữ liệu vector chuẩn Natural Earth 1:50m (đóng gói cục bộ hoạt động cả khi offline) qua MapLibre GL JS kết hợp dữ liệu độ cao 3D DEM thực tế (AWS Terrarium), thể hiện đầy đủ <strong>Quần đảo Hoàng Sa (TP. Đà Nẵng)</strong> và <strong>Quần đảo Trường Sa (Tỉnh Khánh Hòa)</strong> của Việt Nam.
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: SEARCH, FEATURE INSPECTOR & ACTIVE LAYER METADATA */}
        {rightOpen && (
          <aside className="min-w-0 space-y-4 lg:col-span-3">
            {/* Place Search */}
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-[16px] font-bold text-[#172B4D]">
                  <Search className="h-5 w-5 text-[#0B3954]" />
                  Tìm kiếm địa danh
                </h2>
                <button
                  type="button"
                  onClick={() => setRightOpen(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                  title="Thu gọn cột thông tin"
                >
                  <PanelRightClose className="h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  atlasScope === 'vietnam'
                    ? 'Hà Nội, Hoàng Sa, Trường Sa, Huế...'
                    : 'Châu Á, Hoa Kỳ, Nhật Bản, EU...'
                }
                className="mt-2.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-[15px] text-[#172B4D]"
              />
              <div className="geo-scroll mt-2.5 max-h-[210px] space-y-1 overflow-y-auto pr-1">
                {searchableItems.length === 0 ? (
                  <p className="px-2 py-2 text-[15px] text-[#50607A]">Không tìm thấy địa danh phù hợp.</p>
                ) : (
                  searchableItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedFeature(item);
                        mapHandleRef.current?.flyTo(
                          item.lon,
                          item.lat,
                          atlasScope === 'vietnam' ? 7.4 : 4.6
                        );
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

            {/* Selected Feature Details Card */}
            {selectedFeature && (
              <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
                <div className="text-[15px] font-semibold text-[#087F73]">{selectedFeature.category}</div>
                <h3 className="mt-1 text-[18px] font-bold text-[#0B3954]">{selectedFeature.name}</h3>
                <div className="mt-1 font-mono text-[15px] text-[#50607A]">
                  Tọa độ: {Math.abs(selectedFeature.lat).toFixed(3)}°{selectedFeature.lat >= 0 ? 'B' : 'N'} ·{' '}
                  {Math.abs(selectedFeature.lon).toFixed(3)}°{selectedFeature.lon >= 0 ? 'Đ' : 'T'}
                </div>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#172B4D]">
                  {selectedFeature.summary}
                </p>
                {selectedFeature.details.length > 0 && (
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[15px] text-[#50607A]">
                    {selectedFeature.details.map((d, idx) => (
                      <li key={idx}>{d}</li>
                    ))}
                  </ul>
                )}
                {selectedFeature.meta && (
                  <div className="mt-3 border-t border-slate-100 pt-2 text-[15px] text-[#50607A]">
                    Nguồn / Địa phương: <strong>{selectedFeature.meta}</strong>
                  </div>
                )}
              </div>
            )}

            {/* Active Layer Citations */}
            <div className="rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.03)]">
              <h3 className="text-[16px] font-bold text-[#172B4D]">
                Nguồn & Trạng thái lớp đang bật ({activeLayerMeta.length})
              </h3>
              <div className="geo-scroll mt-2.5 max-h-[210px] space-y-2 overflow-y-auto pr-1 text-[15px]">
                {activeLayerMeta.map((l) => (
                  <div key={l.id} className="rounded-lg bg-[#F5F8FC] p-2.5">
                    <div className="flex items-center gap-2 font-semibold text-[#172B4D]">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: l.color }} />
                      <span>{l.name}</span>
                    </div>
                    <div className="mt-0.5 text-[#50607A]">
                      {l.source} ({l.year}) · {l.unit}
                    </div>
                    <div className="mt-1 text-[15px] font-medium text-[#087F73]">
                      {l.dataAvailability === 'hybrid-dem'
                        ? demStatus === 'online'
                          ? 'DEM trực tuyến + Vector cục bộ'
                          : 'Dự phòng Vector cục bộ (DEM ngoại tuyến)'
                        : 'Dữ liệu cục bộ chuẩn (Hoạt động offline)'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
