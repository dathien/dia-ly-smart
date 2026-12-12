import * as topojson from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry, LineString, Point, Polygon } from 'geojson';
import worldCountries50m from 'world-atlas/countries-50m.json';

export type AtlasScope = 'vietnam' | 'world' | 'country';

export type MapModeId =
  | 'administrative'
  | 'physical'
  | 'terrain-3d'
  | 'historical'
  | 'historical-events'
  | 'heritage'
  | 'lesson';

export interface MapModeDefinition {
  id: MapModeId;
  label: string;
  shortLabel: string;
  description: string;
  defaultPitch: number;
  defaultBearing: number;
  enableTerrain3D: boolean;
  defaultCenter: [number, number];
  defaultZoom: number;
}

export const MAP_MODES: MapModeDefinition[] = [
  {
    id: 'administrative',
    label: 'Bản đồ hành chính',
    shortLabel: 'Hành chính',
    description: 'Biên giới quốc gia chuẩn Natural Earth, các trung tâm hành chính, 6 vùng kinh tế và toàn vẹn chủ quyền Quần đảo Hoàng Sa – Trường Sa.',
    defaultPitch: 0,
    defaultBearing: 0,
    enableTerrain3D: false,
    defaultCenter: [108.2, 15.6],
    defaultZoom: 4.85,
  },
  {
    id: 'physical',
    label: 'Bản đồ tự nhiên',
    shortLabel: 'Tự nhiên',
    description: 'Phân tầng độ cao địa hình theo màu sắc kết hợp đổ bóng địa hình, hệ thống sông ngòi, đồng bằng, đồi núi và hoàn lưu gió mùa.',
    defaultPitch: 0,
    defaultBearing: 0,
    enableTerrain3D: false,
    defaultCenter: [108.0, 15.8],
    defaultZoom: 4.95,
  },
  {
    id: 'terrain-3d',
    label: 'Bản đồ địa hình 3D',
    shortLabel: 'Địa hình 3D',
    description: 'Dữ liệu độ cao địa hình thực tế tái hiện khối núi Hoàng Liên Sơn, Trường Sơn, Tây Nguyên cùng đổ bóng địa hình 3D.',
    defaultPitch: 56,
    defaultBearing: -18,
    enableTerrain3D: true,
    defaultCenter: [106.4, 17.5],
    defaultZoom: 5.7,
  },
  {
    id: 'historical',
    label: 'Bản đồ lịch sử theo thời kỳ',
    shortLabel: 'Lịch sử thời kỳ',
    description: 'Dữ liệu lãnh thổ, kinh đô và địa danh riêng biệt theo từng giai đoạn lịch sử Việt Nam — không áp đặt địa giới hiện đại lên quá khứ.',
    defaultPitch: 0,
    defaultBearing: 0,
    enableTerrain3D: false,
    defaultCenter: [107.8, 16.0],
    defaultZoom: 4.9,
  },
  {
    id: 'historical-events',
    label: 'Lược đồ sự kiện lịch sử',
    shortLabel: 'Sự kiện lịch sử',
    description: 'Lược đồ tương tác các sự kiện lịch sử tiêu biểu: Bạch Đằng, Chi Lăng – Xương Giang, Rạch Gầm – Xoài Mút, Điện Biên Phủ, Chiến dịch Hồ Chí Minh.',
    defaultPitch: 18,
    defaultBearing: 0,
    enableTerrain3D: false,
    defaultCenter: [106.8, 16.4],
    defaultZoom: 5.1,
  },
  {
    id: 'heritage',
    label: 'Bản đồ di tích & di sản',
    shortLabel: 'Di tích & Di sản',
    description: 'Hệ thống Di sản Thiên nhiên, Di sản Văn hóa Thế giới UNESCO và Di tích Quốc gia Đặc biệt trên khắp Việt Nam.',
    defaultPitch: 20,
    defaultBearing: 0,
    enableTerrain3D: false,
    defaultCenter: [107.6, 15.8],
    defaultZoom: 5.05,
  },
  {
    id: 'lesson',
    label: 'Bản đồ tương tác theo bài học',
    shortLabel: 'Theo bài học',
    description: 'Cấu hình lớp dữ liệu và góc nhìn trọng tâm đồng bộ trực tiếp với nội dung SGK Địa lí THPT 10 · 11 · 12.',
    defaultPitch: 0,
    defaultBearing: 0,
    enableTerrain3D: false,
    defaultCenter: [108.0, 15.7],
    defaultZoom: 4.9,
  },
];

export interface AtlasLayerMeta {
  id: string;
  name: string;
  group: 'Tự nhiên' | 'Kinh tế – Xã hội' | 'Hành chính & Biển đảo' | 'Hành chính';
  color: string;
  source: string;
  year: string;
  unit: string;
  license: string;
  scope: string;
  resolution?: string;
  isSchematic?: boolean;
  dataAvailability: 'local-verified' | 'hybrid-dem';
}

export const ATLAS_LAYERS: AtlasLayerMeta[] = [
  { id: 'vi-tri', name: 'Vị trí địa lí và phạm vi lãnh thổ', group: 'Hành chính & Biển đảo', color: '#0B3954', source: 'Natural Earth 1:50m + Đối chiếu chủ quyền Việt Nam', year: '2026', unit: 'Hệ tọa độ WGS84', license: 'Public Domain', scope: 'Lãnh thổ Việt Nam & Biển Đông', resolution: 'Tỉ lệ 1:50 000 000', dataAvailability: 'local-verified' },
  { id: 'hanh-chinh', name: 'Địa giới hành chính & 6 vùng kinh tế', group: 'Hành chính & Biển đảo', color: '#1D4ED8', source: 'Khung phân vùng SGK Địa lí 12 (tách riêng phụ lục 2026)', year: '2023–2026', unit: 'Vùng / Tỉnh, thành', license: 'Dữ liệu học tập mở', scope: 'Cả nước Việt Nam', resolution: 'Cấp vùng & đô thị lớn', dataAvailability: 'local-verified' },
  { id: 'bien-dao', name: 'Biển đảo Việt Nam (Hoàng Sa, Trường Sa)', group: 'Hành chính & Biển đảo', color: '#0284C7', source: 'Bộ Ngoại giao & Bộ Tài nguyên và Môi trường Việt Nam', year: '2026', unit: 'Quần đảo, đảo', license: 'Chính thống học tập', scope: 'Biển Đông Việt Nam', resolution: 'Tọa độ chuẩn WGS84', dataAvailability: 'local-verified' },
  { id: 'dia-hinh', name: 'Địa hình và phân tầng độ cao', group: 'Tự nhiên', color: '#9A5B25', source: 'AWS Open Data Terrain Tiles & Natural Earth', year: '2025', unit: 'm so với mực nước biển', license: 'Open Data / Public Domain', scope: 'Toàn lãnh thổ Việt Nam', resolution: 'Độ cao số toàn cầu', dataAvailability: 'hybrid-dem' },
  { id: 'khi-hau', name: 'Khí hậu và hướng gió mùa', group: 'Tự nhiên', color: '#0891B2', source: 'QCVN 02:2022/BXD & Khí tượng thủy văn', year: '2022', unit: 'Hướng gió / Miền khí hậu', license: 'Công bố mở', scope: 'Cả nước Việt Nam', isSchematic: true, dataAvailability: 'local-verified' },
  { id: 'nhiet-do', name: 'Nhiệt độ trung bình năm', group: 'Tự nhiên', color: '#DC2626', source: 'QCVN 02:2022/BXD', year: '2022', unit: '°C', license: 'Công bố mở', scope: 'Trạm khí tượng tiêu biểu', dataAvailability: 'local-verified' },
  { id: 'luong-mua', name: 'Lượng mưa trung bình năm', group: 'Tự nhiên', color: '#2563EB', source: 'QCVN 02:2022/BXD', year: '2022', unit: 'mm/năm', license: 'Công bố mở', scope: 'Trạm khí tượng tiêu biểu', dataAvailability: 'local-verified' },
  { id: 'song-ngoi', name: 'Hệ thống sông ngòi', group: 'Tự nhiên', color: '#0EA5E9', source: 'Cục Quản lí Tài nguyên nước (WGS84)', year: '2024', unit: 'Lưu vực sông', license: 'Dữ liệu học tập mở', scope: '13 tuyến sông chính Việt Nam', dataAvailability: 'local-verified' },
  { id: 'dat', name: 'Các nhóm đất chính', group: 'Tự nhiên', color: '#B45309', source: 'Viện Thổ nhưỡng Nông hóa (SGK ĐL 12)', year: '2023', unit: 'Nhóm đất', license: 'Dữ liệu học tập', scope: 'Feralit, Phù sa, Badan', dataAvailability: 'local-verified' },
  { id: 'sinh-vat', name: 'Sinh vật và Vườn quốc gia', group: 'Tự nhiên', color: '#15803D', source: 'Cục Kiểm lâm (tổng hợp học tập)', year: '2024', unit: 'Vườn quốc gia', license: 'Dữ liệu học tập', scope: 'Các Vườn quốc gia tiêu biểu', dataAvailability: 'local-verified' },
  { id: 'khoang-san', name: 'Khoáng sản chủ yếu', group: 'Tự nhiên', color: '#475569', source: 'Cục Địa chất Việt Nam (SGK ĐL 12)', year: '2023', unit: 'Mỏ / Bể khoáng sản', license: 'Dữ liệu học tập', scope: 'Than, Dầu khí, Bô-xít, Sắt, Apatit', dataAvailability: 'local-verified' },
  { id: 'dan-cu', name: 'Phân bố dân cư', group: 'Kinh tế – Xã hội', color: '#E11D48', source: 'Tổng cục Thống kê Việt Nam (GSO)', year: '2023', unit: 'người/km²', license: 'Công bố thống kê mở', scope: '6 vùng kinh tế – xã hội', dataAvailability: 'local-verified' },
  { id: 'do-thi', name: 'Hệ thống đô thị lớn', group: 'Kinh tế – Xã hội', color: '#7C3AED', source: 'Tổng cục Thống kê (GSO)', year: '2023', unit: 'Đô thị đặc biệt / loại I', license: 'Công bố thống kê mở', scope: 'Các đô thị trung tâm Việt Nam', dataAvailability: 'local-verified' },
  { id: 'nong-nghiep', name: 'Nông nghiệp', group: 'Kinh tế – Xã hội', color: '#16A34A', source: 'Bộ NN&PTNT / GSO', year: '2023', unit: 'Vùng chuyên canh', license: 'Công bố thống kê mở', scope: 'Lúa gạo, Cà phê, Chè, Thủy sản', dataAvailability: 'local-verified' },
  { id: 'cong-nghiep', name: 'Công nghiệp và năng lượng', group: 'Kinh tế – Xã hội', color: '#EA580C', source: 'Bộ Công Thương / GSO', year: '2023', unit: 'Trung tâm CN / Thủy điện', license: 'Công bố thống kê mở', scope: 'Cả nước Việt Nam', dataAvailability: 'local-verified' },
  { id: 'giao-thong', name: 'Giao thông vận tải', group: 'Kinh tế – Xã hội', color: '#334155', source: 'Bộ Giao thông Vận tải (WGS84)', year: '2024', unit: 'Quốc lộ, Cao tốc, Hàng hải', license: 'Dữ liệu học tập', scope: 'Trục Bắc – Nam & Cảng biển', dataAvailability: 'local-verified' },
  { id: 'du-lich', name: 'Dịch vụ và du lịch di sản', group: 'Kinh tế – Xã hội', color: '#D97706', source: 'Cục Du lịch Quốc gia / UNESCO', year: '2024', unit: 'Điểm di sản', license: 'Công bố mở', scope: 'Di sản UNESCO & du lịch', dataAvailability: 'local-verified' },
  { id: 'kinh-te', name: 'Các vùng kinh tế trọng điểm', group: 'Kinh tế – Xã hội', color: '#0F766E', source: 'Quy hoạch tổng thể quốc gia (NQ 81/2023/QH15)', year: '2023', unit: 'Vùng động lực', license: 'Văn bản công khai', scope: 'Phía Bắc, Miền Trung, Phía Nam, ĐBSCL', dataAvailability: 'local-verified' },
];

export const WORLD_ATLAS_LAYERS: AtlasLayerMeta[] = [
  // Hành chính
  { id: 'w-quoc-gia', name: 'Quốc gia và lãnh thổ', group: 'Hành chính', color: '#334155', source: 'Natural Earth Data 1:50m (TopoJSON)', year: '2024', unit: 'Biên giới quốc gia WGS84', license: 'Public Domain (CC0)', scope: 'Toàn cầu', resolution: 'Tỉ lệ 1:50 000 000', dataAvailability: 'local-verified' },
  { id: 'w-chau-luc', name: 'Châu lục và đại dương', group: 'Hành chính', color: '#0B3954', source: 'Natural Earth & Tổ chức Thủy đạc Quốc tế (IHO)', year: '2024', unit: 'triệu km²', license: 'Public Domain', scope: '6 châu lục & các đại dương lớn', dataAvailability: 'local-verified' },
  { id: 'w-thu-do-do-thi', name: 'Thủ đô và các đô thị lớn', group: 'Hành chính', color: '#DC2626', source: 'UN World Urbanization Prospects & World Bank', year: '2023', unit: 'Đô thị / Thủ đô', license: 'CC BY 4.0', scope: 'Các siêu đô thị & thủ đô trọng điểm', dataAvailability: 'local-verified' },
  // Tự nhiên
  { id: 'w-dia-hinh', name: 'Địa hình, núi và cao nguyên lớn', group: 'Tự nhiên', color: '#9A5B25', source: 'Natural Earth & AWS Open Data Terrain Tiles', year: '2025', unit: 'm so với mực nước biển', license: 'Open Data / Public Domain', scope: 'Các dãy núi, cao nguyên, đồng bằng lớn toàn cầu', dataAvailability: 'hybrid-dem' },
  { id: 'w-song-ho', name: 'Hệ thống sông lớn thế giới', group: 'Tự nhiên', color: '#0284C7', source: 'Natural Earth Hydrography (1:50m)', year: '2024', unit: 'Lưu vực sông', license: 'Public Domain', scope: '8 hệ thống sông lớn các châu lục', dataAvailability: 'local-verified' },
  { id: 'w-doi-thien-nhien', name: 'Các đới khí hậu theo vĩ độ (minh họa)', group: 'Tự nhiên', color: '#0D9488', source: 'SGK Địa lí 10 Kết nối tri thức (Sơ đồ phân đới)', year: '2024', unit: 'Đới nhiệt / Vĩ độ', license: 'Dữ liệu học tập mở', scope: 'Đới nóng, Đới ôn hòa, Đới lạnh', isSchematic: true, dataAvailability: 'local-verified' },
  { id: 'w-dong-bien', name: 'Dòng biển chính (sơ đồ minh họa)', group: 'Tự nhiên', color: '#2563EB', source: 'SGK Địa lí 10 Kết nối tri thức (Sơ đồ hải lưu)', year: '2024', unit: 'Dòng biển nóng / lạnh', license: 'Dữ liệu học tập mở', scope: 'Đại Tây Dương & Thái Bình Dương', isSchematic: true, dataAvailability: 'local-verified' },
  // Kinh tế – Xã hội
  { id: 'w-trung-tam-kt', name: 'Các trung tâm kinh tế và khu vực', group: 'Kinh tế – Xã hội', color: '#7C3AED', source: 'World Bank Open Data & SGK Địa lí 11', year: '2023', unit: 'nghìn tỉ USD', license: 'CC BY 4.0', scope: 'Hoa Kỳ, EU, Trung Quốc, Nhật Bản, LB Nga, ASEAN, Ô-xtrây-li-a, Nam Phi', dataAvailability: 'local-verified' },
  { id: 'w-hang-hai', name: 'Các tuyến hàng hải quốc tế', group: 'Kinh tế – Xã hội', color: '#EA580C', source: 'UNCTAD Review of Maritime Transport (tuyến chính)', year: '2023', unit: 'Tuyến vận tải biển', license: 'Dữ liệu học tập mở', scope: 'Á – Âu, Xuyên Thái Bình Dương, Xuyên Đại Tây Dương', isSchematic: true, dataAvailability: 'local-verified' },
];

export const DEFAULT_VIETNAM_LAYERS: string[] = ['vi-tri', 'bien-dao', 'do-thi'];
export const DEFAULT_WORLD_LAYERS: string[] = ['w-quoc-gia', 'w-chau-luc'];
export const DEFAULT_COUNTRY_LAYERS: string[] = ['w-quoc-gia', 'w-thu-do-do-thi'];

export function getAtlasLayersForScope(scope: AtlasScope): AtlasLayerMeta[] {
  return scope === 'vietnam' ? ATLAS_LAYERS : WORLD_ATLAS_LAYERS;
}

export function getMinimalDefaultLayers(scope: AtlasScope, section?: string): string[] {
  if (scope === 'world') return [...DEFAULT_WORLD_LAYERS];
  if (scope === 'country') return [...DEFAULT_COUNTRY_LAYERS];
  if (section === 'physical-maps') return ['vi-tri', 'dia-hinh', 'song-ngoi'];
  if (section === 'socioecon-maps') return ['vi-tri', 'do-thi', 'kinh-te'];
  if (section === 'terrain-3d') return ['vi-tri', 'dia-hinh', 'bien-dao'];
  if (section === 'gis-practice') return ['vi-tri', 'bien-dao', 'do-thi'];
  return [...DEFAULT_VIETNAM_LAYERS];
}

export function normalizeLayerIdsForScope(layerIds: string[], scope: AtlasScope): string[] {
  if (scope === 'vietnam') {
    const valid = new Set(ATLAS_LAYERS.map((l) => l.id));
    const filtered = layerIds.filter((id) => valid.has(id));
    return filtered.length > 0 ? filtered : [...DEFAULT_VIETNAM_LAYERS];
  }
  const vnToWorldMap: Record<string, string> = {
    'vi-tri': 'w-quoc-gia',
    'bien-dao': 'w-chau-luc',
    'do-thi': 'w-thu-do-do-thi',
    'dia-hinh': 'w-dia-hinh',
    'song-ngoi': 'w-song-ho',
    'khi-hau': 'w-doi-thien-nhien',
    'giao-thong': 'w-hang-hai',
    'kinh-te': 'w-trung-tam-kt',
    'cong-nghiep': 'w-trung-tam-kt',
  };
  const validWorld = new Set(WORLD_ATLAS_LAYERS.map((l) => l.id));
  const mapped = new Set<string>(['w-quoc-gia']);
  for (const id of layerIds) {
    if (validWorld.has(id)) mapped.add(id);
    else if (vnToWorldMap[id]) mapped.add(vnToWorldMap[id]);
  }
  return Array.from(mapped);
}

export interface MapFeatureItem {
  id: string;
  name: string;
  shortName?: string;
  lat: number;
  lon: number;
  category: string;
  layer: string;
  priority: number;
  minZoom: number;
  accentColor: string;
  elevationM?: number;
  tempC?: string;
  rainMm?: string;
  densityPerKm2?: string;
  summary: string;
  details: string[];
  source: string;
}

export interface WorldCountryAtlasItem {
  id: string;
  name: string;
  shortName: string;
  type: 'country' | 'region' | 'continent';
  isoCodes: string[];
  center: [number, number];
  zoom: number;
  color: string;
  gradeRef: string;
  summary: string;
  physicalProfile: string;
  economicProfile: string;
  highlights: {
    id: string;
    name: string;
    shortName: string;
    lat: number;
    lon: number;
    category: string;
    priority: number;
    accentColor: string;
    summary: string;
  }[];
  source: string;
}

export interface HistoricalEra {
  id: string;
  name: string;
  period: string;
  capital: string;
  capitalCoord: [number, number];
  summary: string;
  territorialNote: string;
  sovereigntyNote: string;
  center: [number, number];
  zoom: number;
  zones: {
    id: string;
    label: string;
    fillColor: string;
    borderColor: string;
    coordinates: [number, number][];
  }[];
  dividingLine?: {
    label: string;
    color: string;
    coordinates: [number, number][];
  };
  routes?: {
    id: string;
    label: string;
    color: string;
    dashed?: boolean;
    coordinates: [number, number][];
  }[];
  places: {
    id: string;
    name: string;
    role: string;
    lat: number;
    lon: number;
    priority: number;
    description: string;
  }[];
}

export interface HistoricalEvent {
  id: string;
  name: string;
  year: string;
  summary: string;
  significance: string;
  center: [number, number];
  zoom: number;
  routes: {
    id: string;
    label: string;
    color: string;
    dashed?: boolean;
    coordinates: [number, number][];
  }[];
  points: {
    id: string;
    name: string;
    role: string;
    lat: number;
    lon: number;
    color: string;
    priority: number;
    detail: string;
  }[];
}

export interface HeritageSite {
  id: string;
  name: string;
  shortName: string;
  province: string;
  category: 'Di sản Thiên nhiên UNESCO' | 'Di sản Văn hóa UNESCO' | 'Di sản Hỗn hợp UNESCO' | 'Di sản Phi vật thể UNESCO' | 'Di tích Quốc gia Đặc biệt';
  recognizedYear: string;
  lat: number;
  lon: number;
  priority: number;
  minZoom: number;
  color: string;
  summary: string;
  highlights: string[];
}

export interface LessonMapPreset {
  id: string;
  grade: 10 | 11 | 12;
  title: string;
  lessonRef: string;
  scope: AtlasScope;
  focusCountryId?: string;
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  enable3D: boolean;
  layers: string[];
  focusQuestion: string;
  keyTakeaways: string[];
}

// =========================================================================
// 1. REAL AUTHORITATIVE CARTOGRAPHY FROM NATURAL EARTH 1:50m TOPOJSON
//    Zero hand-drawn Vietnam or world borders; 100% locally bundled & offline-ready.
// =========================================================================
let cachedNaturalEarth: {
  allCountries: FeatureCollection;
  vietnam: FeatureCollection;
  neighbors: FeatureCollection;
  borders: FeatureCollection;
} | null = null;

export function getNaturalEarthGeoJSON() {
  if (cachedNaturalEarth) return cachedNaturalEarth;

  const topology = worldCountries50m as unknown as Topology<{
    countries: GeometryCollection<{ name: string }>;
  }>;

  const rawAll = topojson.feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>;
  const normalizedFeatures = rawAll.features.map((f) => ({
    ...f,
    properties: {
      ...f.properties,
      iso3n: String(f.id ?? '').padStart(3, '0'),
    },
  }));

  const vnFeatures = normalizedFeatures.filter((f) => f.properties.iso3n === '704');
  const neighborFeatures = normalizedFeatures.filter((f) => f.properties.iso3n !== '704');

  const borderMesh = topojson.mesh(topology, topology.objects.countries, (a, b) => a !== b);

  cachedNaturalEarth = {
    allCountries: { type: 'FeatureCollection', features: normalizedFeatures },
    vietnam: { type: 'FeatureCollection', features: vnFeatures },
    neighbors: { type: 'FeatureCollection', features: neighborFeatures },
    borders: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { kind: 'international-border' },
          geometry: borderMesh,
        },
      ],
    },
  };

  return cachedNaturalEarth;
}

export function getHighlightedCountriesGeoJSON(isoCodes: string[]): FeatureCollection {
  if (!isoCodes.length) return { type: 'FeatureCollection', features: [] };
  const ne = getNaturalEarthGeoJSON();
  const codeSet = new Set(isoCodes.map((c) => c.padStart(3, '0')));
  return {
    type: 'FeatureCollection',
    features: ne.allCountries.features.filter((f) =>
      codeSet.has(String((f.properties as { iso3n?: string })?.iso3n ?? ''))
    ),
  };
}

// =========================================================================
// 2. SOVEREIGN ARCHIPELAGOS & ISLANDS OF VIETNAM (WGS84 EXACT COORDINATES)
// =========================================================================
export const SOVEREIGN_ARCHIPELAGO_ZONES: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'hoang-sa-zone',
        name: 'Quần đảo Hoàng Sa (TP. Đà Nẵng, Việt Nam)',
        shortName: 'QUẦN ĐẢO HOÀNG SA (VIỆT NAM)',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [111.05, 17.22],
            [112.92, 17.22],
            [112.92, 15.65],
            [111.05, 15.65],
            [111.05, 17.22],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'truong-sa-zone',
        name: 'Quần đảo Trường Sa (Tỉnh Khánh Hòa, Việt Nam)',
        shortName: 'QUẦN ĐẢO TRƯỜNG SA (VIỆT NAM)',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [111.35, 11.78],
            [115.95, 11.78],
            [115.95, 7.35],
            [111.35, 7.35],
            [111.35, 11.78],
          ],
        ],
      },
    },
  ],
};

export const SOVEREIGN_ISLAND_POINTS: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { id: 'hs-phulam', name: 'Đảo Phú Lâm', group: 'Hoàng Sa', admin: 'TP. Đà Nẵng' }, geometry: { type: 'Point', coordinates: [112.339, 16.835] } },
    { type: 'Feature', properties: { id: 'hs-hoangsa', name: 'Đảo Hoàng Sa', group: 'Hoàng Sa', admin: 'TP. Đà Nẵng' }, geometry: { type: 'Point', coordinates: [111.612, 16.535] } },
    { type: 'Feature', properties: { id: 'hs-triton', name: 'Đảo Tri Tôn', group: 'Hoàng Sa', admin: 'TP. Đà Nẵng' }, geometry: { type: 'Point', coordinates: [111.204, 15.783] } },
    { type: 'Feature', properties: { id: 'hs-linhcon', name: 'Đảo Linh Côn', group: 'Hoàng Sa', admin: 'TP. Đà Nẵng' }, geometry: { type: 'Point', coordinates: [112.735, 16.665] } },
    { type: 'Feature', properties: { id: 'hs-quanghoa', name: 'Đảo Quang Hòa', group: 'Hoàng Sa', admin: 'TP. Đà Nẵng' }, geometry: { type: 'Point', coordinates: [111.711, 16.453] } },
    { type: 'Feature', properties: { id: 'hs-huunhat', name: 'Đảo Hữu Nhật', group: 'Hoàng Sa', admin: 'TP. Đà Nẵng' }, geometry: { type: 'Point', coordinates: [111.588, 16.506] } },
    { type: 'Feature', properties: { id: 'ts-truongsal', name: 'Đảo Trường Sa Lớn', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [111.919, 8.644] } },
    { type: 'Feature', properties: { id: 'ts-songtutay', name: 'Đảo Song Tử Tây', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [114.332, 11.429] } },
    { type: 'Feature', properties: { id: 'ts-sinhton', name: 'Đảo Sinh Tồn', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [114.329, 9.885] } },
    { type: 'Feature', properties: { id: 'ts-namyet', name: 'Đảo Nam Yết', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [114.366, 10.179] } },
    { type: 'Feature', properties: { id: 'ts-sonca', name: 'Đảo Sơn Ca', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [114.477, 10.376] } },
    { type: 'Feature', properties: { id: 'ts-phanvinh', name: 'Đảo Phan Vinh', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [113.704, 8.969] } },
    { type: 'Feature', properties: { id: 'ts-anbang', name: 'Đảo An Bang', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [112.905, 7.891] } },
    { type: 'Feature', properties: { id: 'ts-thuyenchai', name: 'Đá Thuyền Chài', group: 'Trường Sa', admin: 'Tỉnh Khánh Hòa' }, geometry: { type: 'Point', coordinates: [113.314, 8.165] } },
    { type: 'Feature', properties: { id: 'isl-blv', name: 'Đảo Bạch Long Vĩ', group: 'Vịnh Bắc Bộ', admin: 'TP. Hải Phòng' }, geometry: { type: 'Point', coordinates: [107.731, 20.132] } },
    { type: 'Feature', properties: { id: 'isl-lyson', name: 'Đảo Lý Sơn', group: 'Biển miền Trung', admin: 'Tỉnh Quảng Ngãi' }, geometry: { type: 'Point', coordinates: [109.118, 15.381] } },
    { type: 'Feature', properties: { id: 'isl-phuquy', name: 'Đảo Phú Quý', group: 'Biển Nam Trung Bộ', admin: 'Tỉnh Bình Thuận' }, geometry: { type: 'Point', coordinates: [108.943, 10.525] } },
    { type: 'Feature', properties: { id: 'isl-condao', name: 'Quần đảo Côn Đảo', group: 'Biển Đông Nam', admin: 'Bà Rịa – Vũng Tàu' }, geometry: { type: 'Point', coordinates: [106.609, 8.685] } },
    { type: 'Feature', properties: { id: 'isl-phuquoc', name: 'Đảo Phú Quốc', group: 'Vịnh Thái Lan', admin: 'Tỉnh Kiên Giang' }, geometry: { type: 'Point', coordinates: [103.984, 10.227] } },
    { type: 'Feature', properties: { id: 'isl-thochu', name: 'Quần đảo Thổ Chu', group: 'Vịnh Thái Lan', admin: 'Tỉnh Kiên Giang' }, geometry: { type: 'Point', coordinates: [103.467, 9.283] } },
  ],
};

// =========================================================================
// 3. VIETNAM HYDROGRAPHY, HYPSOMETRIC BANDS & ALL 18 GIS THEMATIC LAYERS
// =========================================================================
export const VIETNAM_RIVERS_GEOJSON: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { id: 'song-hong', name: 'Sông Hồng' }, geometry: { type: 'LineString', coordinates: [[103.97, 22.5], [104.35, 22.15], [104.88, 21.71], [105.38, 21.31], [105.86, 21.04], [106.15, 20.48], [106.58, 20.27]] } },
    { type: 'Feature', properties: { id: 'song-da', name: 'Sông Đà' }, geometry: { type: 'LineString', coordinates: [[102.63, 22.41], [103.16, 22.05], [103.95, 21.46], [104.65, 21.15], [105.34, 20.82], [105.41, 21.24]] } },
    { type: 'Feature', properties: { id: 'song-lo', name: 'Sông Lô' }, geometry: { type: 'LineString', coordinates: [[104.98, 22.83], [105.05, 22.35], [105.21, 21.82], [105.41, 21.31]] } },
    { type: 'Feature', properties: { id: 'song-thai-binh', name: 'Sông Thái Bình' }, geometry: { type: 'LineString', coordinates: [[106.31, 21.11], [106.35, 20.94], [106.66, 20.72], [106.75, 20.63]] } },
    { type: 'Feature', properties: { id: 'song-ma', name: 'Sông Mã' }, geometry: { type: 'LineString', coordinates: [[103.75, 21.05], [104.65, 20.55], [105.35, 20.12], [105.89, 19.79]] } },
    { type: 'Feature', properties: { id: 'song-ca', name: 'Sông Cả (Lam)' }, geometry: { type: 'LineString', coordinates: [[104.22, 19.45], [104.88, 19.04], [105.43, 18.74], [105.76, 18.76]] } },
    { type: 'Feature', properties: { id: 'song-gianh', name: 'Sông Gianh' }, geometry: { type: 'LineString', coordinates: [[105.85, 17.88], [106.25, 17.75], [106.49, 17.70]] } },
    { type: 'Feature', properties: { id: 'song-huong', name: 'Sông Hương' }, geometry: { type: 'LineString', coordinates: [[107.42, 16.22], [107.58, 16.46], [107.64, 16.56]] } },
    { type: 'Feature', properties: { id: 'song-thu-bon', name: 'Sông Thu Bồn' }, geometry: { type: 'LineString', coordinates: [[107.78, 15.32], [108.05, 15.72], [108.35, 15.88]] } },
    { type: 'Feature', properties: { id: 'song-ba', name: 'Sông Ba (Đà Rằng)' }, geometry: { type: 'LineString', coordinates: [[108.35, 14.32], [108.58, 13.78], [108.92, 13.15], [109.33, 13.07]] } },
    { type: 'Feature', properties: { id: 'song-dong-nai', name: 'Sông Đồng Nai' }, geometry: { type: 'LineString', coordinates: [[108.38, 12.12], [107.52, 11.45], [107.02, 11.12], [106.82, 10.94], [106.78, 10.65], [106.89, 10.42]] } },
    { type: 'Feature', properties: { id: 'song-tien', name: 'Sông Tiền' }, geometry: { type: 'LineString', coordinates: [[105.17, 10.90], [105.62, 10.46], [106.05, 10.32], [106.45, 10.25], [106.76, 10.18]] } },
    { type: 'Feature', properties: { id: 'song-hau', name: 'Sông Hậu' }, geometry: { type: 'LineString', coordinates: [[105.11, 10.71], [105.43, 10.38], [105.78, 10.04], [106.08, 9.72], [106.24, 9.52]] } },
  ],
};

export const VIETNAM_HYPSOMETRIC_ZONES: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Dãy Hoàng Liên Sơn (>1 500 m)', band: 'high', color: '#8F4D24' }, geometry: { type: 'Polygon', coordinates: [[[103.35, 22.65], [104.25, 22.35], [104.58, 21.62], [103.92, 21.35], [103.12, 21.95], [103.35, 22.65]]] } },
    { type: 'Feature', properties: { name: 'Miền núi Tây Bắc & Đông Bắc (500–1 500 m)', band: 'medium', color: '#C88D4B' }, geometry: { type: 'Polygon', coordinates: [[[102.35, 22.45], [103.7, 22.75], [105.45, 23.15], [106.55, 22.65], [106.85, 21.75], [105.35, 21.55], [104.55, 20.65], [103.35, 20.85], [102.65, 21.65], [102.35, 22.45]]] } },
    { type: 'Feature', properties: { name: 'Dãy Trường Sơn Bắc (500–1 500 m)', band: 'medium', color: '#C88D4B' }, geometry: { type: 'Polygon', coordinates: [[[104.18, 19.65], [105.28, 19.25], [106.25, 17.62], [107.45, 16.18], [107.18, 16.02], [105.78, 17.42], [104.88, 18.52], [103.92, 19.25], [104.18, 19.65]]] } },
    { type: 'Feature', properties: { name: 'Cao nguyên Tây Nguyên & Trường Sơn Nam', band: 'medium', color: '#C88D4B' }, geometry: { type: 'Polygon', coordinates: [[[107.62, 15.25], [108.55, 14.95], [108.85, 12.65], [108.45, 11.45], [107.52, 11.55], [107.38, 12.65], [107.55, 14.35], [107.62, 15.25]]] } },
    { type: 'Feature', properties: { name: 'Khối núi Ngọc Linh (>1 500 m)', band: 'high', color: '#8F4D24' }, geometry: { type: 'Polygon', coordinates: [[[107.75, 15.22], [108.22, 15.12], [108.15, 14.62], [107.72, 14.78], [107.75, 15.22]]] } },
    { type: 'Feature', properties: { name: 'Cao nguyên Lâm Viên – Đà Lạt (>1 500 m)', band: 'high', color: '#8F4D24' }, geometry: { type: 'Polygon', coordinates: [[[108.18, 12.22], [108.72, 12.15], [108.62, 11.72], [108.15, 11.82], [108.18, 12.22]]] } },
    { type: 'Feature', properties: { name: 'Đồng bằng sông Hồng (0–50 m)', band: 'delta', color: '#8CC972' }, geometry: { type: 'Polygon', coordinates: [[[105.45, 21.32], [106.58, 21.12], [106.78, 20.68], [106.28, 20.02], [105.78, 20.18], [105.45, 20.92], [105.45, 21.32]]] } },
    { type: 'Feature', properties: { name: 'Đồng bằng sông Cửu Long (0–20 m)', band: 'delta', color: '#8CC972' }, geometry: { type: 'Polygon', coordinates: [[[104.78, 10.75], [106.48, 10.78], [106.78, 10.18], [106.15, 9.35], [104.82, 8.66], [104.72, 9.65], [104.55, 10.38], [104.78, 10.75]]] } },
  ],
};

// Soil groups GeoJSON (Layer: 'dat')
export const VIETNAM_SOIL_ZONES_GEOJSON: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Đất đỏ badan Tây Nguyên & ĐNB', color: '#A13D2D' }, geometry: { type: 'Polygon', coordinates: [[[107.4, 14.8], [108.5, 14.5], [108.6, 11.5], [106.8, 11.2], [106.9, 12.2], [107.4, 14.8]]] } },
    { type: 'Feature', properties: { name: 'Đất phù sa ĐB sông Hồng', color: '#5F9E4A' }, geometry: { type: 'Polygon', coordinates: [[[105.4, 21.3], [106.6, 21.1], [106.7, 20.3], [105.8, 20.1], [105.4, 21.3]]] } },
    { type: 'Feature', properties: { name: 'Đất phù sa, phèn, mặn ĐBSCL', color: '#4E9A68' }, geometry: { type: 'Polygon', coordinates: [[[104.7, 10.8], [106.6, 10.7], [106.3, 9.4], [104.8, 8.65], [104.6, 10.3], [104.7, 10.8]]] } },
    { type: 'Feature', properties: { name: 'Đất feralit vùng đồi núi Bắc Bộ', color: '#C97B36' }, geometry: { type: 'Polygon', coordinates: [[[102.4, 22.4], [106.5, 22.7], [106.8, 21.5], [104.5, 20.6], [102.8, 21.3], [102.4, 22.4]]] } },
  ],
};

// Thematic GIS Points covering: nhiet-do, luong-mua, khoang-san, sinh-vat, dan-cu, nong-nghiep, cong-nghiep, kinh-te
export const VIETNAM_THEMATIC_GIS_POINTS: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: [
    // Climate stations (nhiet-do & luong-mua) — QCVN 02:2022/BXD
    { type: 'Feature', properties: { layer: 'nhiet-do', label: '23,5°C', color: '#DC2626', radius: 10 }, geometry: { type: 'Point', coordinates: [105.85, 21.03] } },
    { type: 'Feature', properties: { layer: 'nhiet-do', label: '23,2°C', color: '#EA580C', radius: 9 }, geometry: { type: 'Point', coordinates: [103.97, 22.48] } },
    { type: 'Feature', properties: { layer: 'nhiet-do', label: '25,1°C', color: '#DC2626', radius: 11 }, geometry: { type: 'Point', coordinates: [107.59, 16.46] } },
    { type: 'Feature', properties: { layer: 'nhiet-do', label: '18,2°C', color: '#0284C7', radius: 9 }, geometry: { type: 'Point', coordinates: [108.44, 11.94] } },
    { type: 'Feature', properties: { layer: 'nhiet-do', label: '27,6°C', color: '#B91C1C', radius: 12 }, geometry: { type: 'Point', coordinates: [106.70, 10.78] } },
    { type: 'Feature', properties: { layer: 'luong-mua', label: '1 676 mm', color: '#2563EB', radius: 10 }, geometry: { type: 'Point', coordinates: [105.85, 21.03] } },
    { type: 'Feature', properties: { layer: 'luong-mua', label: '2 868 mm', color: '#1D4ED8', radius: 15 }, geometry: { type: 'Point', coordinates: [107.59, 16.46] } },
    { type: 'Feature', properties: { layer: 'luong-mua', label: '2 260 mm', color: '#2563EB', radius: 13 }, geometry: { type: 'Point', coordinates: [108.00, 13.98] } },
    { type: 'Feature', properties: { layer: 'luong-mua', label: '1 931 mm', color: '#3B82F6', radius: 11 }, geometry: { type: 'Point', coordinates: [106.70, 10.78] } },
    { type: 'Feature', properties: { layer: 'luong-mua', label: '2 360 mm', color: '#1D4ED8', radius: 13 }, geometry: { type: 'Point', coordinates: [105.15, 9.18] } },
    // Minerals (khoang-san)
    { type: 'Feature', properties: { layer: 'khoang-san', label: 'Than Quảng Ninh', color: '#334155', radius: 11 }, geometry: { type: 'Point', coordinates: [107.25, 21.02] } },
    { type: 'Feature', properties: { layer: 'khoang-san', label: 'Apatit Lào Cai', color: '#475569', radius: 9 }, geometry: { type: 'Point', coordinates: [104.05, 22.42] } },
    { type: 'Feature', properties: { layer: 'khoang-san', label: 'Sắt Thạch Khê', color: '#64748B', radius: 9 }, geometry: { type: 'Point', coordinates: [105.98, 18.36] } },
    { type: 'Feature', properties: { layer: 'khoang-san', label: 'Bô-xít Tây Nguyên', color: '#9A5B25', radius: 11 }, geometry: { type: 'Point', coordinates: [107.72, 11.98] } },
    { type: 'Feature', properties: { layer: 'khoang-san', label: 'Dầu khí Bể Cửu Long', color: '#0F172A', radius: 12 }, geometry: { type: 'Point', coordinates: [108.05, 9.75] } },
    // National Parks / Biodiversity (sinh-vat)
    { type: 'Feature', properties: { layer: 'sinh-vat', label: 'VQG Hoàng Liên', color: '#15803D', radius: 8 }, geometry: { type: 'Point', coordinates: [103.82, 22.32] } },
    { type: 'Feature', properties: { layer: 'sinh-vat', label: 'VQG Cúc Phương', color: '#15803D', radius: 8 }, geometry: { type: 'Point', coordinates: [105.68, 20.32] } },
    { type: 'Feature', properties: { layer: 'sinh-vat', label: 'VQG Phong Nha – Kẻ Bàng', color: '#15803D', radius: 9 }, geometry: { type: 'Point', coordinates: [106.28, 17.55] } },
    { type: 'Feature', properties: { layer: 'sinh-vat', label: 'VQG Yok Đôn', color: '#15803D', radius: 9 }, geometry: { type: 'Point', coordinates: [107.68, 12.88] } },
    { type: 'Feature', properties: { layer: 'sinh-vat', label: 'VQG Cát Tiên', color: '#15803D', radius: 8 }, geometry: { type: 'Point', coordinates: [107.38, 11.43] } },
    { type: 'Feature', properties: { layer: 'sinh-vat', label: 'VQG U Minh Thượng', color: '#15803D', radius: 8 }, geometry: { type: 'Point', coordinates: [105.09, 9.59] } },
    // Population Density (dan-cu — GSO 2023)
    { type: 'Feature', properties: { layer: 'dan-cu', label: 'ĐBSH: 1 108 ng/km²', color: '#E11D48', radius: 22 }, geometry: { type: 'Point', coordinates: [106.05, 20.75] } },
    { type: 'Feature', properties: { layer: 'dan-cu', label: 'ĐNB: 802 ng/km²', color: '#E11D48', radius: 19 }, geometry: { type: 'Point', coordinates: [106.78, 11.02] } },
    { type: 'Feature', properties: { layer: 'dan-cu', label: 'ĐBSCL: 429 ng/km²', color: '#F43F5E', radius: 15 }, geometry: { type: 'Point', coordinates: [105.65, 9.95] } },
    { type: 'Feature', properties: { layer: 'dan-cu', label: 'BTB & DHMT: 216 ng/km²', color: '#FB7185', radius: 11 }, geometry: { type: 'Point', coordinates: [107.85, 15.85] } },
    { type: 'Feature', properties: { layer: 'dan-cu', label: 'TD&MNBB: 138 ng/km²', color: '#FDA4AF', radius: 9 }, geometry: { type: 'Point', coordinates: [104.8, 22.0] } },
    { type: 'Feature', properties: { layer: 'dan-cu', label: 'Tây Nguyên: 112 ng/km²', color: '#FDA4AF', radius: 8 }, geometry: { type: 'Point', coordinates: [108.05, 13.05] } },
    // Agriculture specialization (nong-nghiep)
    { type: 'Feature', properties: { layer: 'nong-nghiep', label: 'Chè Thái Nguyên – Phú Thọ', color: '#16A34A', radius: 11 }, geometry: { type: 'Point', coordinates: [105.82, 21.59] } },
    { type: 'Feature', properties: { layer: 'nong-nghiep', label: 'Lúa gạo ĐB sông Hồng', color: '#22C55E', radius: 13 }, geometry: { type: 'Point', coordinates: [106.28, 20.45] } },
    { type: 'Feature', properties: { layer: 'nong-nghiep', label: 'Cà phê – Hồ tiêu Tây Nguyên', color: '#15803D', radius: 14 }, geometry: { type: 'Point', coordinates: [108.04, 12.67] } },
    { type: 'Feature', properties: { layer: 'nong-nghiep', label: 'Vựa lúa & Thủy sản ĐBSCL', color: '#16A34A', radius: 16 }, geometry: { type: 'Point', coordinates: [105.55, 10.02] } },
    // Industrial & Energy hubs (cong-nghiep)
    { type: 'Feature', properties: { layer: 'cong-nghiep', label: 'CN Hà Nội – Bắc Ninh – Hải Phòng', color: '#EA580C', radius: 15 }, geometry: { type: 'Point', coordinates: [106.12, 21.12] } },
    { type: 'Feature', properties: { layer: 'cong-nghiep', label: 'Thủy điện Sơn La – Hòa Bình', color: '#F97316', radius: 12 }, geometry: { type: 'Point', coordinates: [104.00, 21.49] } },
    { type: 'Feature', properties: { layer: 'cong-nghiep', label: 'Khu kinh tế Dung Quất – Đà Nẵng', color: '#EA580C', radius: 12 }, geometry: { type: 'Point', coordinates: [108.78, 15.39] } },
    { type: 'Feature', properties: { layer: 'cong-nghiep', label: 'CN TP.HCM – Bình Dương – Đồng Nai', color: '#C2410C', radius: 17 }, geometry: { type: 'Point', coordinates: [106.75, 10.92] } },
    // 4 National Dynamic Economic Regions (kinh-te — NQ 81/2023/QH15)
    { type: 'Feature', properties: { layer: 'kinh-te', label: 'Vùng động lực phía Bắc', color: '#0F766E', radius: 22 }, geometry: { type: 'Point', coordinates: [106.15, 20.95] } },
    { type: 'Feature', properties: { layer: 'kinh-te', label: 'Vùng động lực miền Trung', color: '#0F766E', radius: 18 }, geometry: { type: 'Point', coordinates: [108.25, 15.95] } },
    { type: 'Feature', properties: { layer: 'kinh-te', label: 'Vùng động lực phía Nam', color: '#0F766E', radius: 24 }, geometry: { type: 'Point', coordinates: [106.78, 10.75] } },
    { type: 'Feature', properties: { layer: 'kinh-te', label: 'Vùng động lực ĐBSCL', color: '#0F766E', radius: 17 }, geometry: { type: 'Point', coordinates: [105.72, 10.04] } },
  ],
};

export const VIETNAM_TRANSPORT_GEOJSON: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'ql1a', name: 'Trục Quốc lộ 1A & Cao tốc Bắc – Nam', kind: 'highway' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [106.76, 21.85], [105.85, 21.03], [105.77, 19.80], [105.68, 18.67], [106.62, 17.47],
          [107.59, 16.46], [108.20, 16.05], [109.22, 13.78], [109.19, 12.24], [108.10, 10.93],
          [106.70, 10.78], [105.75, 10.04], [105.15, 9.18], [104.88, 8.65],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { id: 'sea-hp-hs', name: 'Tuyến hàng hải Đà Nẵng – Quần đảo Hoàng Sa', kind: 'maritime' },
      geometry: { type: 'LineString', coordinates: [[108.22, 16.08], [110.15, 16.32], [111.95, 16.55]] },
    },
    {
      type: 'Feature',
      properties: { id: 'sea-cr-ts', name: 'Tuyến hàng hải Cam Ranh – Quần đảo Trường Sa', kind: 'maritime' },
      geometry: { type: 'LineString', coordinates: [[109.22, 11.90], [111.05, 10.45], [111.92, 8.65], [114.32, 9.89]] },
    },
    {
      type: 'Feature',
      properties: { id: 'sea-north-south', name: 'Hành lang hàng hải Hải Phòng – Đà Nẵng – TP.HCM', kind: 'maritime' },
      geometry: { type: 'LineString', coordinates: [[106.75, 20.82], [108.45, 16.12], [109.52, 12.25], [107.05, 10.35]] },
    },
  ],
};

export const VIETNAM_MONSOON_GEOJSON: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { id: 'ne-monsoon-1', name: 'Gió mùa Đông Bắc (Tháng XI – IV)', season: 'winter' }, geometry: { type: 'LineString', coordinates: [[109.8, 22.8], [107.8, 21.1], [106.2, 19.6]] } },
    { type: 'Feature', properties: { id: 'ne-monsoon-2', name: 'Gió mùa Đông Bắc trên Biển Đông', season: 'winter' }, geometry: { type: 'LineString', coordinates: [[113.5, 20.5], [111.2, 18.2], [109.0, 15.8]] } },
    { type: 'Feature', properties: { id: 'sw-monsoon-1', name: 'Gió mùa Tây Nam (Tháng V – X)', season: 'summer' }, geometry: { type: 'LineString', coordinates: [[102.6, 8.2], [105.0, 10.1], [107.6, 12.2]] } },
    { type: 'Feature', properties: { id: 'sw-monsoon-2', name: 'Gió Tây Nam gây hiệu ứng Phơn Trung Bộ', season: 'summer' }, geometry: { type: 'LineString', coordinates: [[104.2, 15.8], [106.4, 17.2], [108.1, 18.4]] } },
  ],
};

// =========================================================================
// 4. WORLD ATLAS: CONTINENTS, OCEANS, RIVERS, TRADE ROUTES & GRADE 11 COUNTRIES
// =========================================================================
export const WORLD_PHYSICAL_RIVERS_GEOJSON: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Sông Mê Kông' }, geometry: { type: 'LineString', coordinates: [[94.5, 33.2], [99.2, 25.0], [100.8, 20.2], [105.8, 15.1], [105.0, 11.5], [106.6, 10.0]] } },
    { type: 'Feature', properties: { name: 'Sông Trường Giang (Dương Tử)' }, geometry: { type: 'LineString', coordinates: [[91.2, 33.4], [99.8, 27.5], [106.5, 29.6], [114.3, 30.6], [121.5, 31.3]] } },
    { type: 'Feature', properties: { name: 'Sông Hoàng Hà' }, geometry: { type: 'LineString', coordinates: [[96.5, 34.8], [103.8, 36.1], [108.5, 40.5], [113.6, 34.9], [119.1, 37.7]] } },
    { type: 'Feature', properties: { name: 'Sông Mi-xi-xi-pi' }, geometry: { type: 'LineString', coordinates: [[-95.2, 47.2], [-93.2, 44.9], [-90.2, 38.6], [-90.1, 35.1], [-89.2, 29.1]] } },
    { type: 'Feature', properties: { name: 'Sông A-ma-dôn' }, geometry: { type: 'LineString', coordinates: [[-73.2, -4.4], [-65.0, -3.5], [-60.0, -3.1], [-54.7, -2.4], [-49.5, -0.2]] } },
    { type: 'Feature', properties: { name: 'Sông Nin' }, geometry: { type: 'LineString', coordinates: [[32.6, 0.4], [32.5, 15.6], [32.8, 24.1], [31.2, 30.0], [31.0, 31.4]] } },
    { type: 'Feature', properties: { name: 'Sông Von-ga' }, geometry: { type: 'LineString', coordinates: [[33.1, 57.2], [44.0, 56.3], [49.1, 55.8], [44.5, 48.7], [48.0, 46.3]] } },
    { type: 'Feature', properties: { name: 'Sông Đa-nuýp' }, geometry: { type: 'LineString', coordinates: [[8.5, 48.0], [16.4, 48.2], [19.0, 47.5], [20.5, 44.8], [29.6, 45.2]] } },
  ],
};

export const WORLD_TRADE_ROUTES_GEOJSON: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Tuyến hàng hải Á – Âu (Biển Đông – Ma-lắc-ca – Xuy-ê)' }, geometry: { type: 'LineString', coordinates: [[121.6, 31.2], [114.2, 22.2], [110.5, 13.0], [103.8, 1.2], [80.0, 5.5], [43.5, 12.6], [32.5, 30.0], [15.0, 36.5], [-5.5, 36.0], [4.0, 51.9]] } },
    { type: 'Feature', properties: { name: 'Tuyến hàng hải Xuyên Thái Bình Dương (Đông Á – Hoa Kỳ)' }, geometry: { type: 'LineString', coordinates: [[139.8, 35.4], [165.0, 41.0], [-160.0, 42.0], [-122.4, 37.8], [-118.2, 33.7]] } },
    { type: 'Feature', properties: { name: 'Tuyến hàng hải Xuyên Đại Tây Dương (EU – Hoa Kỳ)' }, geometry: { type: 'LineString', coordinates: [[4.0, 51.9], [-12.0, 49.0], [-45.0, 44.5], [-74.0, 40.7]] } },
  ],
};

// Schematic global latitude climate belts (SGK Địa lí 10 – Đới nóng / Đới ôn hòa / Đới lạnh)
export const WORLD_CLIMATE_BANDS_GEOJSON: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Đới nóng (23°27′B – 23°27′N)', color: '#F59E0B' }, geometry: { type: 'Polygon', coordinates: [[[-180, -23.45], [180, -23.45], [180, 23.45], [-180, 23.45], [-180, -23.45]]] } },
    { type: 'Feature', properties: { name: 'Đới ôn hòa Bắc (23°27′B – 66°33′B)', color: '#10B981' }, geometry: { type: 'Polygon', coordinates: [[[-180, 23.45], [180, 23.45], [180, 66.55], [-180, 66.55], [-180, 23.45]]] } },
    { type: 'Feature', properties: { name: 'Đới ôn hòa Nam (23°27′N – 66°33′N)', color: '#10B981' }, geometry: { type: 'Polygon', coordinates: [[[-180, -66.55], [180, -66.55], [180, -23.45], [-180, -23.45], [-180, -66.55]]] } },
    { type: 'Feature', properties: { name: 'Đới lạnh Bắc (>66°33′B)', color: '#38BDF8' }, geometry: { type: 'Polygon', coordinates: [[[-180, 66.55], [180, 66.55], [180, 82], [-180, 82], [-180, 66.55]]] } },
  ],
};

// Schematic major warm & cold ocean currents (SGK Địa lí 10)
export const WORLD_OCEAN_CURRENTS_GEOJSON: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Dòng biển nóng Gơn-xtrim (Đại Tây Dương)', kind: 'warm' }, geometry: { type: 'LineString', coordinates: [[-80, 26], [-70, 36], [-45, 45], [-15, 55], [5, 63]] } },
    { type: 'Feature', properties: { name: 'Dòng biển nóng Cư-rô-si-ô (Thái Bình Dương)', kind: 'warm' }, geometry: { type: 'LineString', coordinates: [[124, 18], [130, 28], [142, 36], [162, 41]] } },
    { type: 'Feature', properties: { name: 'Dòng biển lạnh Ca-li-phoóc-ni-a', kind: 'cold' }, geometry: { type: 'LineString', coordinates: [[-132, 46], [-126, 36], [-118, 25]] } },
    { type: 'Feature', properties: { name: 'Dòng biển lạnh Pê-ru (Hăm-bôn)', kind: 'cold' }, geometry: { type: 'LineString', coordinates: [[-76, -42], [-74, -28], [-78, -14], [-84, -4]] } },
  ],
};

// Verified Major World Capitals & Economic Metropolises (Layer: 'w-thu-do-do-thi')
export const WORLD_MAJOR_CITIES: MapFeatureItem[] = [
  { id: 'wc-tokyo', name: 'Tokyo (Thủ đô Nhật Bản)', shortName: 'Tokyo', lat: 35.68, lon: 139.69, category: 'Thủ đô · Siêu đô thị Đông Á', layer: 'w-thu-do-do-thi', priority: 92, minZoom: 1.4, accentColor: '#DC2626', summary: 'Vùng đô thị đông dân nhất thế giới, trung tâm tài chính và công nghệ cao hàng đầu Đông Á.', details: ['Vùng Quan Đông, đảo Hôn-su (Nhật Bản).'], source: 'UN World Urbanization Prospects' },
  { id: 'wc-beijing', name: 'Bắc Kinh (Thủ đô Trung Quốc)', shortName: 'Bắc Kinh', lat: 39.90, lon: 116.40, category: 'Thủ đô · Đô thị lớn Đông Á', layer: 'w-thu-do-do-thi', priority: 90, minZoom: 1.6, accentColor: '#DC2626', summary: 'Thủ đô Cộng hòa Nhân dân Trung Hoa, trung tâm chính trị – văn hóa vùng Đồng bằng Hoa Bắc.', details: ['Dân số vùng đô thị trên 21 triệu người.'], source: 'UN / World Bank 2023' },
  { id: 'wc-nyc', name: 'New York (Hoa Kỳ)', shortName: 'New York', lat: 40.71, lon: -74.01, category: 'Siêu đô thị · Tài chính toàn cầu', layer: 'w-thu-do-do-thi', priority: 92, minZoom: 1.4, accentColor: '#DC2626', summary: 'Trung tâm tài chính, thương mại, cảng biển và trụ sở Liên hợp quốc bên bờ Đại Tây Dương.', details: ['Cực hạt nhân của dải siêu đô thị Đông Bắc Hoa Kỳ.'], source: 'UN / World Bank 2023' },
  { id: 'wc-london', name: 'Luân Đôn (Vương quốc Anh)', shortName: 'Luân Đôn', lat: 51.51, lon: -0.13, category: 'Thủ đô · Kinh tuyến gốc 0°', layer: 'w-thu-do-do-thi', priority: 90, minZoom: 1.6, accentColor: '#DC2626', summary: 'Thủ đô Vương quốc Anh, trung tâm tài chính quốc tế và nơi đi qua kinh tuyến gốc 0° (Greenwich).', details: ['Múi giờ chuẩn UTC+0.'], source: 'UN / Natural Earth' },
  { id: 'wc-moscow', name: 'Mát-xcơ-va (Thủ đô LB Nga)', shortName: 'Mát-xcơ-va', lat: 55.75, lon: 37.62, category: 'Thủ đô · Đô thị lớn châu Âu', layer: 'w-thu-do-do-thi', priority: 89, minZoom: 1.6, accentColor: '#DC2626', summary: 'Thủ đô Liên bang Nga nằm trên Đồng bằng Đông Âu, đầu mối giao thông lớn nhất đất nước.', details: ['Điểm khởi đầu của tuyến đường sắt xuyên Xi-bia.'], source: 'UN / World Bank 2023' },
  { id: 'wc-singapore', name: 'Singapore (Đông Nam Á)', shortName: 'Singapore', lat: 1.35, lon: 103.82, category: 'Quốc đảo · Cảng trung chuyển', layer: 'w-thu-do-do-thi', priority: 89, minZoom: 1.8, accentColor: '#0284C7', summary: 'Trung tâm tài chính và cảng trung chuyển container hàng đầu thế giới bên eo biển Ma-lắc-ca.', details: ['Tỉ lệ đô thị hóa đạt 100%.'], source: 'ASEAN Stats 2023' },
  { id: 'wc-sydney', name: 'Sydney (Ô-xtrây-li-a)', shortName: 'Sydney', lat: -33.87, lon: 151.21, category: 'Đô thị lớn · Châu Đại Dương', layer: 'w-thu-do-do-thi', priority: 88, minZoom: 1.6, accentColor: '#DC2626', summary: 'Thành phố đông dân và trung tâm kinh tế – cảng biển lớn nhất Ô-xtrây-li-a.', details: ['Nằm trên dải duyên hải Đông Nam Ô-xtrây-li-a.'], source: 'UN / World Bank 2023' },
  { id: 'wc-cairo', name: 'Cairo (Ai Cập)', shortName: 'Cairo', lat: 30.04, lon: 31.24, category: 'Thủ đô · Châu thổ sông Nin', layer: 'w-thu-do-do-thi', priority: 87, minZoom: 1.8, accentColor: '#DC2626', summary: 'Siêu đô thị lớn nhất Bắc Phi, nằm ở đỉnh châu thổ sông Nin gần kênh đào Xuy-ê.', details: ['Cửa ngõ nối châu Phi, châu Á và Địa Trung Hải.'], source: 'UN 2023' },
  { id: 'wc-saopaulo', name: 'São Paulo (Bra-xin)', shortName: 'São Paulo', lat: -23.55, lon: -46.63, category: 'Siêu đô thị · Nam Mỹ', layer: 'w-thu-do-do-thi', priority: 87, minZoom: 1.8, accentColor: '#DC2626', summary: 'Trung tâm công nghiệp, tài chính và vùng đô thị đông dân nhất Nam Mỹ.', details: ['Nằm ở vùng Đông Nam Bra-xin.'], source: 'UN / World Bank 2023' },
];

// Verified Major World Mountain Ranges, Plateaus & Plains (Layer: 'w-dia-hinh')
export const WORLD_RELIEF_FEATURES: MapFeatureItem[] = [
  { id: 'wr-himalaya', name: 'Dãy Hi-ma-lay-a & Đỉnh Everest (8 848 m)', shortName: 'Hi-ma-lay-a (8 848m)', lat: 27.99, lon: 86.93, category: 'Hệ thống núi trẻ cao nhất thế giới', layer: 'w-dia-hinh', priority: 93, minZoom: 1.3, accentColor: '#9A5B25', elevationM: 8848, summary: 'Hệ thống núi trẻ đồ sộ nhất Trái Đất hình thành do mảng Ấn Độ – Ô-xtrây-li-a xô húc mảng Á – Âu.', details: ['Đỉnh Everest cao 8 848 m, nằm trên biên giới Nê-pan và Trung Quốc.'], source: 'Natural Earth / SGK Địa lí 10' },
  { id: 'wr-andes', name: 'Dãy núi An-đét (Nam Mỹ)', shortName: 'Dãy An-đét', lat: -22.5, lon: -68.5, category: 'Hệ thống núi trẻ dài nhất đất liền', layer: 'w-dia-hinh', priority: 90, minZoom: 1.5, accentColor: '#9A5B25', elevationM: 6961, summary: 'Kéo dài hơn 7 000 km dọc bờ Tây Nam Mỹ do mảng Na-xca hút chìm dưới mảng Nam Mỹ.', details: ['Đỉnh A-côn-ca-goa cao 6 961 m.'], source: 'Natural Earth / SGK Địa lí 10' },
  { id: 'wr-rockies', name: 'Hệ thống núi Coóc-đi-e – Rốc-ki (Bắc Mỹ)', shortName: 'Dãy Coóc-đi-e', lat: 43.0, lon: -110.0, category: 'Hệ thống núi trẻ miền Tây Bắc Mỹ', layer: 'w-dia-hinh', priority: 89, minZoom: 1.5, accentColor: '#9A5B25', summary: 'Hệ thống núi cao, bồn địa và cao nguyên chạy dọc phía Tây Bắc Mỹ.', details: ['Gắn với vành đai kiến tạo bờ Đông Thái Bình Dương.'], source: 'Natural Earth / SGK Địa lí 11' },
  { id: 'wr-alps', name: 'Dãy núi An-pơ (Châu Âu)', shortName: 'Dãy An-pơ', lat: 46.5, lon: 9.8, category: 'Hệ thống núi trẻ châu Âu', layer: 'w-dia-hinh', priority: 88, minZoom: 1.8, accentColor: '#9A5B25', elevationM: 4808, summary: 'Dãy núi cao nhất Tây – Trung Âu, nguồn cung cấp nước cho nhiều con sông lớn châu Âu.', details: ['Đỉnh Mông Blăng cao 4 808 m.'], source: 'Natural Earth' },
  { id: 'wr-sahara', name: 'Hoang mạc Xa-ha-ra (Bắc Phi)', shortName: 'Xa-ha-ra', lat: 23.0, lon: 12.0, category: 'Hoang mạc nhiệt đới lớn nhất thế giới', layer: 'w-dia-hinh', priority: 89, minZoom: 1.5, accentColor: '#B45309', summary: 'Hoang mạc nóng rộng lớn nhất hành tinh (~9 triệu km²) nằm quanh chí tuyến Bắc.', details: ['Chịu ảnh hưởng mạnh của khối khí chí tuyến khô và dòng biển lạnh Ca-na-ri.'], source: 'Natural Earth / SGK Địa lí 10' },
  { id: 'wr-amazon', name: 'Đồng bằng A-ma-dôn (Nam Mỹ)', shortName: 'ĐB A-ma-dôn', lat: -3.5, lon: -61.0, category: 'Đồng bằng lớn nhất thế giới', layer: 'w-dia-hinh', priority: 89, minZoom: 1.5, accentColor: '#15803D', summary: 'Đồng bằng phù sa rộng lớn nhất thế giới (~5 triệu km²), bao phủ bởi rừng mưa nhiệt đới A-ma-dôn.', details: ['Giữ vai trò điều hòa khí hậu và dự trữ đa dạng sinh học toàn cầu.'], source: 'Natural Earth / SGK Địa lí 10' },
];

export const WORLD_COUNTRIES_ATLAS: WorldCountryAtlasItem[] = [
  {
    id: 'usa',
    name: 'Hợp chúng quốc Hoa Kỳ',
    shortName: 'Hoa Kỳ',
    type: 'country',
    isoCodes: ['840'],
    center: [-98.5, 39.5],
    zoom: 3.3,
    color: '#2563EB',
    gradeRef: 'Địa lí 11 · Bài 18–20',
    summary: 'Nền kinh tế lớn nhất thế giới (GDP >27 nghìn tỉ USD, World Bank 2023), lãnh thổ rộng lớn nằm giữa Đại Tây Dương và Thái Bình Dương.',
    physicalProfile: 'Phân hóa rõ 3 miền địa hình Tây – Trung – Đông: Hệ thống núi trẻ Coóc-đi-e (Rốc-ki) ở phía Tây, Đồng bằng Trung tâm rộng lớn lưu vực Mi-xi-xi-pi ở giữa, dãy núi già A-pa-lát ở phía Đông.',
    economicProfile: 'Nông nghiệp hàng hóa quy mô lớn ở đồng bằng Trung tâm; công nghiệp công nghệ cao (Thung lũng Silicon, Vành đai Mặt Trời) và trung tâm tài chính – cảng biển bờ Đông & bờ Tây.',
    highlights: [
      { id: 'usa-rockies', name: 'Hệ thống núi Coóc-đi-e & Rốc-ki', shortName: 'Dãy Rốc-ki', lat: 41.5, lon: -109.5, category: 'Địa hình miền Tây', priority: 92, accentColor: '#9A5B25', summary: 'Hệ thống núi cao hiểm trở phía Tây xen giữa các bồn địa và cao nguyên khô hạn.' },
      { id: 'usa-plains', name: 'Đồng bằng Trung tâm (Sông Mi-xi-xi-pi)', shortName: 'ĐB Trung tâm', lat: 39.2, lon: -94.6, category: 'Vùng nông nghiệp trọng điểm', priority: 94, accentColor: '#16A34A', summary: 'Vựa ngô, lúa mì và đậu tương hàng đầu thế giới nhờ đất phù sa màu mỡ và cơ giới hóa cao.' },
      { id: 'usa-nyc', name: 'New York & Hành lang Đông Bắc', shortName: 'New York', lat: 40.71, lon: -74.01, category: 'Trung tâm tài chính & đô thị', priority: 98, accentColor: '#DC2626', summary: 'Siêu đô thị tài chính toàn cầu, cửa ngõ giao thương xuyên Đại Tây Dương.' },
      { id: 'usa-silicon', name: 'San Francisco – Thung lũng Silicon', shortName: 'Silicon Valley', lat: 37.38, lon: -122.08, category: 'Công nghệ cao', priority: 96, accentColor: '#7C3AED', summary: 'Trung tâm đổi mới sáng tạo, bán dẫn, phần mềm và hàng không vũ trụ hàng đầu thế giới.' },
    ],
    source: 'Natural Earth 1:50m · World Bank 2023',
  },
  {
    id: 'china',
    name: 'Cộng hòa Nhân dân Trung Hoa',
    shortName: 'Trung Quốc',
    type: 'country',
    isoCodes: ['156'],
    center: [104.2, 35.8],
    zoom: 3.4,
    color: '#DC2626',
    gradeRef: 'Địa lí 11 · Bài 24–26',
    summary: 'Nền kinh tế lớn thứ hai thế giới (GDP ~17,8 nghìn tỉ USD), quốc gia đông dân với sự phân hóa tự nhiên – kinh tế rất rõ giữa miền Tây và miền Đông.',
    physicalProfile: 'Địa hình cao ở phía Tây (Cao nguyên Thanh Tạng >4 000 m, bồn địa Ta-rim), thấp dần về phía Đông (đồng bằng Hoa Bắc, Hoa Trung, Hoa Nam) với hai con sông lớn Trường Giang và Hoàng Hà.',
    economicProfile: 'Dân cư, đô thị và công nghiệp tập trung dày đặc tại miền Đông ven biển (Bắc Kinh, Thượng Hải, Quảng Châu – Thâm Quyến); miền Tây giàu khoáng sản, thủy năng và chăn nuôi gia súc.',
    highlights: [
      { id: 'cn-tibet', name: 'Cao nguyên Thanh Tạng (>4 000 m)', shortName: 'CN Thanh Tạng', lat: 31.8, lon: 88.5, category: 'Bậc địa hình miền Tây', priority: 92, accentColor: '#9A5B25', summary: 'Cao nguyên cao nhất thế giới, nơi bắt nguồn của Hoàng Hà, Trường Giang và Mê Kông.' },
      { id: 'cn-beijing', name: 'Thủ đô Bắc Kinh (ĐB Hoa Bắc)', shortName: 'Bắc Kinh', lat: 39.90, lon: 116.40, category: 'Trung tâm chính trị – đô thị', priority: 98, accentColor: '#DC2626', summary: 'Thủ đô và trung tâm vùng kinh tế Bắc Kinh – Thiên Tân – Hà Bắc.' },
      { id: 'cn-shanghai', name: 'Thượng Hải (Hạ lưu Trường Giang)', shortName: 'Thượng Hải', lat: 31.23, lon: 121.47, category: 'Cảng biển & Tài chính', priority: 99, accentColor: '#0284C7', summary: 'Cảng container bận rộn nhất thế giới, cửa ngõ công nghiệp – tài chính miền Đông.' },
      { id: 'cn-shenzhen', name: 'Thâm Quyến – Quảng Châu (Châu Giang)', shortName: 'Thâm Quyến', lat: 22.54, lon: 114.06, category: 'Công nghệ cao & Chế tạo', priority: 95, accentColor: '#7C3AED', summary: 'Vùng vịnh Lớn dẫn đầu sản xuất điện tử, viễn thông và xuất khẩu công nghệ.' },
    ],
    source: 'Natural Earth 1:50m · World Bank 2023',
  },
  {
    id: 'japan',
    name: 'Nhật Bản',
    shortName: 'Nhật Bản',
    type: 'country',
    isoCodes: ['392'],
    center: [138.2, 36.2],
    zoom: 4.8,
    color: '#087F73',
    gradeRef: 'Địa lí 11 · Bài 21–23',
    summary: 'Quốc đảo ở Đông Á gồm 4 đảo lớn (Hô-cai-đô, Hôn-su, Xi-cô-cư, Kiu-xiu) nằm trên vành đai lửa Thái Bình Dương, cường quốc công nghệ và giao thông.',
    physicalProfile: 'Đồi núi chiếm ~80% diện tích với nhiều núi lửa (đỉnh Phú Sĩ 3 776 m), đồng bằng ven biển nhỏ hẹp (đồng bằng Quan Đông lớn nhất), đường bờ biển khúc khuỷu nhiều vũng vịnh sâu.',
    economicProfile: 'Nghèo khoáng sản nhưng dẫn đầu về rô-bốt, ô tô, điện tử, đóng tàu, đường sắt cao tốc Shinkansen và hệ thống cảng biển dày đặc dọc bờ Thái Bình Dương.',
    highlights: [
      { id: 'jp-fuji', name: 'Núi Phú Sĩ (3 776 m)', shortName: 'Núi Phú Sĩ', lat: 35.36, lon: 138.73, category: 'Địa hình núi lửa', priority: 94, accentColor: '#9A5B25', summary: 'Ngọn núi lửa biểu tượng cao nhất Nhật Bản trên đảo Hôn-su.' },
      { id: 'jp-tokyo', name: 'Tokyo – Yokohama (Vùng Quan Đông)', shortName: 'Tokyo – Yokohama', lat: 35.68, lon: 139.69, category: 'Siêu đô thị & Cảng biển', priority: 100, accentColor: '#DC2626', summary: 'Vùng đô thị đông dân nhất thế giới, trung tâm tài chính, công nghệ và cảng biển.' },
      { id: 'jp-osaka', name: 'Osaka – Kobe – Kyoto (Vùng Kansai)', shortName: 'Osaka – Kobe', lat: 34.69, lon: 135.50, category: 'Công nghiệp & Thương mại', priority: 95, accentColor: '#0284C7', summary: 'Trung tâm công nghiệp chế tạo, thương mại và di sản văn hóa lịch sử.' },
    ],
    source: 'Natural Earth 1:50m · World Bank 2023',
  },
  {
    id: 'russia',
    name: 'Liên bang Nga',
    shortName: 'Liên bang Nga',
    type: 'country',
    isoCodes: ['643'],
    center: [92.0, 61.5],
    zoom: 2.3,
    color: '#4F46E5',
    gradeRef: 'Địa lí 11 · Bài 15–17',
    summary: 'Quốc gia có diện tích lớn nhất thế giới (~17,1 triệu km²) trải rộng trên cả hai châu lục Á – Âu qua 11 múi giờ.',
    physicalProfile: 'Sông Ê-nit-xây chia địa hình thành hai phần: phía Tây là Đồng bằng Đông Âu và Đồng bằng Tây Xi-bia (ngăn cách bởi dãy U-ran); phía Đông là Cao nguyên Trung Xi-bia và núi cao.',
    economicProfile: 'Giàu tài nguyên dầu mỏ, khí tự nhiên, than đá, rừng taiga lá kim lớn nhất thế giới; công nghiệp năng lượng, luyện kim, hàng không vũ trụ và tuyến đường sắt xuyên Xi-bia.',
    highlights: [
      { id: 'ru-moscow', name: 'Mát-xcơ-va (ĐB Đông Âu)', shortName: 'Mát-xcơ-va', lat: 55.75, lon: 37.62, category: 'Thủ đô & Công nghiệp', priority: 100, accentColor: '#DC2626', summary: 'Trung tâm chính trị, kinh tế và đầu mối đường sắt – hàng không lớn nhất Nga.' },
      { id: 'ru-ural', name: 'Dãy núi U-ran (Ranh giới Á – Âu)', shortName: 'Dãy U-ran', lat: 59.5, lon: 59.5, category: 'Địa hình & Khoáng sản', priority: 92, accentColor: '#9A5B25', summary: 'Dãy núi già giàu quặng sắt, kim loại màu và khoáng sản công nghiệp.' },
      { id: 'ru-siberia', name: 'Đồng bằng Tây Xi-bia (Dầu khí & Rừng Taiga)', shortName: 'Tây Xi-bia', lat: 61.5, lon: 73.5, category: 'Năng lượng & Rừng', priority: 94, accentColor: '#087F73', summary: 'Vùng trữ lượng dầu mỏ và khí tự nhiên hàng đầu thế giới.' },
    ],
    source: 'Natural Earth 1:50m · World Bank 2023',
  },
  {
    id: 'asean',
    name: 'Khu vực Đông Nam Á (ASEAN)',
    shortName: 'Đông Nam Á',
    type: 'region',
    isoCodes: ['704', '418', '116', '764', '104', '458', '702', '360', '608', '096', '626'],
    center: [112.0, 8.5],
    zoom: 3.6,
    color: '#087F73',
    gradeRef: 'Địa lí 11 · Bài 10–12',
    summary: 'Khu vực chiến lược cầu nối giữa lục địa Á – Âu và Ô-xtrây-li-a, giữa Ấn Độ Dương và Thái Bình Dương qua Biển Đông và eo biển Ma-lắc-ca.',
    physicalProfile: 'Gồm hai bộ phận: Đông Nam Á lục địa (đồi núi hướng Bắc – Nam, đồng bằng châu thổ Mê Kông, Sông Hồng, Mê Nam) và Đông Nam Á hải đảo (hệ thống đảo núi lửa trẻ, giàu tài nguyên biển).',
    economicProfile: 'Khu vực tăng trưởng năng động, xuất khẩu lúa gạo, cà phê, cao su, thủy sản hàng đầu; công nghiệp điện tử – chế biến và trung tâm trung chuyển hàng hải quốc tế Singapore.',
    highlights: [
      { id: 'as-vn', name: 'Việt Nam (Hà Nội – TP.HCM – Hoàng Sa, Trường Sa)', shortName: 'Việt Nam', lat: 16.0, lon: 108.0, category: 'Cửa ngõ Biển Đông', priority: 99, accentColor: '#DC2626', summary: 'Vị trí cầu nối quan trọng giữa Đông Nam Á lục địa và hải đảo.' },
      { id: 'as-sg', name: 'Singapore (Eo biển Ma-lắc-ca)', shortName: 'Singapore', lat: 1.35, lon: 103.82, category: 'Tài chính & Hàng hải', priority: 98, accentColor: '#0284C7', summary: 'Trung tâm tài chính và cảng trung chuyển container hàng đầu thế giới.' },
      { id: 'as-jkt', name: 'Jakarta – Đảo Java (Indonesia)', shortName: 'Jakarta', lat: -6.2, lon: 106.85, category: 'Đông Nam Á hải đảo', priority: 92, accentColor: '#7C3AED', summary: 'Nền kinh tế lớn nhất Đông Nam Á, giàu khoáng sản và nông sản nhiệt đới.' },
    ],
    source: 'Natural Earth 1:50m · ASEANStats / World Bank 2023',
  },
  {
    id: 'eu',
    name: 'Liên minh châu Âu (EU)',
    shortName: 'Liên minh châu Âu',
    type: 'region',
    isoCodes: ['250', '276', '380', '724', '616', '528', '056', '752', '040', '208', '246', '372', '620', '300', '203', '348', '642', '100', '703', '191', '440', '428', '233', '705', '196', '442', '470'],
    center: [12.5, 49.5],
    zoom: 3.6,
    color: '#1D4ED8',
    gradeRef: 'Địa lí 11 · Bài 8–9',
    summary: 'Liên kết kinh tế khu vực sâu rộng nhất thế giới (27 quốc gia thành viên, thị trường chung và đồng tiền chung Euro).',
    physicalProfile: 'Đồng bằng Bắc Âu rộng lớn nối liền với hệ thống núi trẻ An-pơ ở phía Nam cùng mạng lưới sông Rai-nơ, Đa-nuýp thuận lợi giao thông thủy.',
    economicProfile: 'Dẫn đầu về thương mại quốc tế, công nghiệp hàng không (Airbus), ô tô, dược phẩm, chuyển đổi xanh và mạng lưới đường sắt cao tốc xuyên biên giới.',
    highlights: [
      { id: 'eu-brussels', name: 'Brussels & Hành lang Công nghiệp Tây Âu', shortName: 'Brussels', lat: 50.85, lon: 4.35, category: 'Trụ sở EU', priority: 98, accentColor: '#1D4ED8', summary: 'Trung tâm điều phối chính sách và không gian kinh tế chung châu Âu.' },
      { id: 'eu-rotterdam', name: 'Cảng Rotterdam (Cửa sông Rai-nơ)', shortName: 'Rotterdam', lat: 51.92, lon: 4.48, category: 'Cảng biển lớn nhất EU', priority: 96, accentColor: '#0284C7', summary: 'Cửa ngõ thương mại hàng hải lớn nhất châu Âu kết nối sâu vào nội địa.' },
      { id: 'eu-alps', name: 'Hệ thống núi An-pơ', shortName: 'Dãy An-pơ', lat: 46.5, lon: 9.8, category: 'Địa hình & Thủy năng', priority: 90, accentColor: '#9A5B25', summary: 'Dãy núi trẻ cao nhất Tây – Trung Âu với hệ thống hầm đường sắt xuyên núi.' },
    ],
    source: 'Natural Earth 1:50m · Eurostat / World Bank 2023',
  },
  {
    id: 'australia',
    name: 'Ô-xtrây-li-a',
    shortName: 'Ô-xtrây-li-a',
    type: 'country',
    isoCodes: ['036'],
    center: [134.5, -25.5],
    zoom: 3.5,
    color: '#D97706',
    gradeRef: 'Địa lí 11 · Bài 27–28',
    summary: 'Quốc gia duy nhất chiếm trọn một lục địa, nổi bật với khí hậu khô hạn ở nội địa, khoáng sản phong phú và nông nghiệp công nghệ cao.',
    physicalProfile: 'Phía Tây là sơn nguyên khô hạn rộng lớn, ở giữa là đồng bằng Trung tâm (bồn địa Ác-tê-di), phía Đông là dãy Trường Sơn Ô-xtrây-li-a đón gió ẩm từ Thái Bình Dương.',
    economicProfile: 'Xuất khẩu quặng sắt, than đá, khí hóa lỏng, lúa mì và len cừu hàng đầu thế giới; dân cư và đô thị tập trung ở duyên hải Đông Nam (Sydney, Melbourne, Canberra).',
    highlights: [
      { id: 'au-sydney', name: 'Sydney – Canberra – Melbourne', shortName: 'Sydney', lat: -33.87, lon: 151.21, category: 'Dải đô thị Đông Nam', priority: 98, accentColor: '#DC2626', summary: 'Nơi tập trung phần lớn dân cư, dịch vụ tài chính, giáo dục và cảng biển.' },
      { id: 'au-outback', name: 'Sơn nguyên Tây & Hoang mạc Trung tâm', shortName: 'Nội địa khô hạn', lat: -25.34, lon: 131.03, category: 'Địa hình & Khoáng sản', priority: 92, accentColor: '#9A5B25', summary: 'Giàu quặng sắt, vàng, u-ra-ni và tiềm năng điện mặt trời khổng lồ.' },
    ],
    source: 'Natural Earth 1:50m · World Bank 2023',
  },
  {
    id: 'south-africa',
    name: 'Cộng hòa Nam Phi',
    shortName: 'Nam Phi',
    type: 'country',
    isoCodes: ['710'],
    center: [24.5, -29.0],
    zoom: 4.5,
    color: '#0D9488',
    gradeRef: 'Địa lí 11 · Bài 29–30',
    summary: 'Nền kinh tế công nghiệp phát triển hàng đầu châu Phi, nằm ở cực Nam châu Phi nối Đại Tây Dương và Ấn Độ Dương qua Mũi Hảo Vọng.',
    physicalProfile: 'Phần lớn là cao nguyên rộng lớn (độ cao 1 000–2 000 m), phía Đông Nam có dãy núi Đrê-ken-béc hùng vĩ.',
    economicProfile: 'Dẫn đầu thế giới về khai thác vàng, bạch kim, kim cương, crôm; công nghiệp khai khoáng, chế biến, du lịch sinh thái và thương mại biển.',
    highlights: [
      { id: 'za-jhb', name: 'Johannesburg – Pretoria', shortName: 'Johannesburg', lat: -26.20, lon: 28.04, category: 'Khai khoáng & Tài chính', priority: 98, accentColor: '#D97706', summary: 'Trung tâm công nghiệp khai khoáng và tài chính lớn nhất Nam Phi.' },
      { id: 'za-cpt', name: 'Cape Town – Mũi Hảo Vọng', shortName: 'Cape Town', lat: -33.92, lon: 18.42, category: 'Cảng biển chiến lược', priority: 96, accentColor: '#0284C7', summary: 'Cửa ngõ hàng hải nối Đại Tây Dương và Ấn Độ Dương.' },
    ],
    source: 'Natural Earth 1:50m · World Bank 2023',
  },
];

export const WORLD_CONTINENT_MARKERS: MapFeatureItem[] = [
  { id: 'w-asia', name: 'Châu Á', shortName: 'CHÂU Á', lat: 40.0, lon: 96.0, category: 'Châu lục lớn nhất (44,6 triệu km²)', layer: 'vi-tri', priority: 95, minZoom: 1.2, accentColor: '#0B3954', summary: 'Châu lục rộng lớn và đông dân nhất thế giới với dãy Hi-ma-lay-a, cao nguyên Tây Tạng và nhiều trung tâm kinh tế năng động.', details: ['Chiếm ~60% dân số thế giới', 'Đỉnh Everest (8 848 m) cao nhất Trái Đất'], source: 'Natural Earth / UN' },
  { id: 'w-europe', name: 'Châu Âu', shortName: 'CHÂU ÂU', lat: 51.0, lon: 16.0, category: 'Châu lục (10,5 triệu km²)', layer: 'vi-tri', priority: 94, minZoom: 1.2, accentColor: '#1D4ED8', summary: 'Trung tâm kinh tế, khoa học – công nghệ và liên kết khu vực EU với mạng lưới giao thông hiện đại.', details: ['Đồng bằng Bắc Âu rộng lớn, dãy An-pơ ở phía Nam'], source: 'Natural Earth / Eurostat' },
  { id: 'w-africa', name: 'Châu Phi', shortName: 'CHÂU PHI', lat: 6.0, lon: 21.0, category: 'Châu lục (30,3 triệu km²)', layer: 'vi-tri', priority: 94, minZoom: 1.2, accentColor: '#B45309', summary: 'Lục địa hình khối giàu khoáng sản, hoang mạc Xa-ha-ra lớn nhất thế giới và sông Nin dài nhất thế giới.', details: ['Dân số trẻ tăng nhanh nhất thế giới'], source: 'Natural Earth / UN' },
  { id: 'w-namerica', name: 'Bắc Mỹ', shortName: 'BẮC MỸ', lat: 44.0, lon: -100.0, category: 'Châu Mỹ (24,7 triệu km²)', layer: 'vi-tri', priority: 94, minZoom: 1.2, accentColor: '#2563EB', summary: 'Nổi bật với hệ thống núi Coóc-đi-e, Đồng bằng Trung tâm và các nền kinh tế phát triển Hoa Kỳ, Ca-na-đa.', details: ['Trung tâm thương mại USMCA'], source: 'Natural Earth / World Bank' },
  { id: 'w-samerica', name: 'Nam Mỹ (Mỹ La-tinh)', shortName: 'NAM MỸ', lat: -14.0, lon: -58.0, category: 'Châu Mỹ (17,8 triệu km²)', layer: 'vi-tri', priority: 93, minZoom: 1.2, accentColor: '#15803D', summary: 'Sở hữu dãy núi trẻ An-đét dài nhất thế giới và rừng mưa nhiệt đới A-ma-dôn – lá phổi xanh của hành tinh.', details: ['Giàu khoáng sản đồng, sắt, dầu khí và nông sản nhiệt đới'], source: 'Natural Earth / UN' },
  { id: 'w-oceania', name: 'Châu Đại Dương', shortName: 'CHÂU ĐẠI DƯƠNG', lat: -25.0, lon: 135.0, category: 'Châu lục (8,5 triệu km²)', layer: 'vi-tri', priority: 92, minZoom: 1.2, accentColor: '#D97706', summary: 'Gồm lục địa Ô-xtrây-li-a và hàng nghìn đảo trên Thái Bình Dương với hệ sinh vật đặc hữu phong phú.', details: ['Tỉ lệ đô thị hóa cao tại Ô-xtrây-li-a và New Zealand'], source: 'Natural Earth' },
  { id: 'w-pacific', name: 'Thái Bình Dương', shortName: 'Thái Bình Dương', lat: 12.0, lon: 165.0, category: 'Đại dương lớn nhất (~165 triệu km²)', layer: 'bien-dao', priority: 88, minZoom: 1.2, accentColor: '#0284C7', summary: 'Đại dương rộng và sâu nhất Trái Đất (rãnh Ma-ri-a-na ~11 000 m), bao quanh bởi Vành đai lửa Thái Bình Dương.', details: ['Chiếm gần 1/3 diện tích bề mặt Trái Đất'], source: 'IHO / Natural Earth' },
  { id: 'w-atlantic', name: 'Đại Tây Dương', shortName: 'Đại Tây Dương', lat: 24.0, lon: -38.0, category: 'Đại dương (~106 triệu km²)', layer: 'bien-dao', priority: 86, minZoom: 1.2, accentColor: '#0284C7', summary: 'Tuyến giao thương hàng hải nhộn nhịp nối châu Âu, châu Phi và châu Mỹ; có sống núi ngầm giữa đại dương.', details: ['Hải lưu nóng Gơn-xtrim điều hòa khí hậu Tây Âu'], source: 'IHO / Natural Earth' },
  { id: 'w-indian', name: 'Ấn Độ Dương', shortName: 'Ấn Độ Dương', lat: -16.0, lon: 78.0, category: 'Đại dương (~70,6 triệu km²)', layer: 'bien-dao', priority: 86, minZoom: 1.2, accentColor: '#0284C7', summary: 'Cửa ngõ vận tải dầu khí toàn cầu nối Trung Đông – châu Âu – Đông Á qua eo biển Hoóc-mút và Ma-lắc-ca.', details: ['Chịu chi phối mạnh của hoàn lưu gió mùa Nam Á'], source: 'IHO / Natural Earth' },
];

// =========================================================================
// 5. SIX ECONOMIC REGIONS OF VIETNAM (GRADE 12 CURRICULUM FOCUS)
// =========================================================================
export const VIETNAM_ECONOMIC_REGIONS: {
  id: string;
  name: string;
  shortName: string;
  center: [number, number];
  zoom: number;
  color: string;
  density: string;
  summary: string;
}[] = [
  { id: 'tdmnbb', name: 'Trung du và miền núi Bắc Bộ', shortName: 'TD & MN Bắc Bộ', center: [104.8, 21.95], zoom: 6.7, color: '#9A5B25', density: '138 người/km²', summary: 'Địa hình núi cao Hoàng Liên Sơn, giàu khoáng sản – thủy năng (Sơn La, Hòa Bình), vùng chè lớn nhất cả nước.' },
  { id: 'dbsh', name: 'Đồng bằng sông Hồng', shortName: 'ĐB sông Hồng', center: [106.15, 20.78], zoom: 7.4, color: '#DC2626', density: '1 108 người/km²', summary: 'Vùng Thủ đô Hà Nội – cảng Hải Phòng – Quảng Ninh; mật độ dân số cao nhất cả nước, công nghiệp – dịch vụ năng động.' },
  { id: 'btb-dhntb', name: 'Bắc Trung Bộ và Duyên hải miền Trung', shortName: 'BTB & DHMT', center: [108.15, 15.65], zoom: 6.1, color: '#0284C7', density: '216 người/km²', summary: 'Hành lang kinh tế biển, hệ thống cảng nước sâu, di sản Huế – Hội An – Phong Nha, trực tiếp quản lí Hoàng Sa & Trường Sa.' },
  { id: 'tay-nguyen', name: 'Tây Nguyên', shortName: 'Tây Nguyên', center: [108.05, 13.05], zoom: 6.8, color: '#B45309', density: '112 người/km²', summary: 'Các cao nguyên xếp tầng đất đỏ badan, thủ phủ cà phê – hồ tiêu, giàu tiềm năng điện gió và điện mặt trời.' },
  { id: 'dnb', name: 'Đông Nam Bộ', shortName: 'Đông Nam Bộ', center: [106.85, 11.15], zoom: 7.4, color: '#7C3AED', density: '802 người/km²', summary: 'Đầu tàu công nghiệp – tài chính – logistics của Việt Nam với hạt nhân TP. Hồ Chí Minh, cụm cảng Cái Mép – Thị Vải và dầu khí thềm lục địa.' },
  { id: 'dbscl', name: 'Đồng bằng sông Cửu Long', shortName: 'ĐB sông Cửu Long', center: [105.65, 9.85], zoom: 7.1, color: '#16A34A', density: '429 người/km²', summary: 'Vựa lúa, trái cây và thủy sản số 1 cả nước; châu thổ phì nhiêu đang chuyển đổi mô hình thích ứng xâm nhập mặn.' },
];

// =========================================================================
// 6. RICH VERIFIED PLACES DATASET (VIETNAM)
// =========================================================================
export const VIETNAM_PLACES_DATASET: MapFeatureItem[] = [
  { id: 'hn', name: 'Thủ đô Hà Nội', shortName: 'Hà Nội', lat: 21.0285, lon: 105.8542, category: 'Đô thị đặc biệt · Thủ đô', layer: 'do-thi', priority: 100, minZoom: 3.5, accentColor: '#DC2626', elevationM: 12, tempC: '23,5 °C', rainMm: '1 676 mm', densityPerKm2: '2 556 người/km²', summary: 'Thủ đô nước CHXHCN Việt Nam, trung tâm chính trị – văn hóa – giáo dục – khoa học và cực tăng trưởng vùng Đồng bằng sông Hồng.', details: ['Nằm bên dòng sông Hồng, đầu mối giao thông đường bộ, đường sắt và hàng không phía Bắc.', 'Khí hậu nhiệt đới ẩm gió mùa có mùa đông lạnh đặc trưng (biên độ nhiệt năm ~12,5 °C).'], source: 'GSO 2023 · QCVN 02:2022/BXD' },
  { id: 'hcm', name: 'TP. Hồ Chí Minh', shortName: 'TP. Hồ Chí Minh', lat: 10.7769, lon: 106.7009, category: 'Đô thị đặc biệt', layer: 'do-thi', priority: 99, minZoom: 3.5, accentColor: '#DC2626', elevationM: 19, tempC: '27,6 °C', rainMm: '1 931 mm', densityPerKm2: '4 513 người/km²', summary: 'Trung tâm kinh tế, tài chính, thương mại, dịch vụ và công nghiệp lớn nhất cả nước thuộc vùng Đông Nam Bộ.', details: ['Khí hậu cận xích đạo nóng quanh năm, phân hóa hai mùa mưa – khô rõ rệt.', 'Đóng góp tỉ trọng lớn nhất vào GRDP và thu ngân sách quốc gia.'], source: 'GSO 2023 · QCVN 02:2022/BXD' },
  { id: 'hs', name: 'Quần đảo Hoàng Sa (Việt Nam)', shortName: 'Quần đảo Hoàng Sa', lat: 16.535, lon: 111.95, category: 'Chủ quyền biển đảo · TP. Đà Nẵng', layer: 'bien-dao', priority: 98, minZoom: 3.0, accentColor: '#0284C7', summary: 'Quần đảo thuộc chủ quyền lãnh thổ thiêng liêng của Việt Nam (trực thuộc thành phố Đà Nẵng), gồm hơn 30 đảo, bãi đá san hô giữa Biển Đông.', details: ['Gồm hai nhóm chính: nhóm An Vĩnh (đảo Phú Lâm, Linh Côn...) và nhóm Lưỡi Liềm (đảo Hoàng Sa, Quang Hòa, Hữu Nhật, Tri Tôn...).', 'Việt Nam có đầy đủ bằng chứng lịch sử (Đội Hoàng Sa, Châu bản triều Nguyễn) và cơ sở pháp lí quốc tế khẳng định chủ quyền.'], source: 'Bộ Ngoại giao & Bộ Tài nguyên và Môi trường Việt Nam' },
  { id: 'ts', name: 'Quần đảo Trường Sa (Việt Nam)', shortName: 'Quần đảo Trường Sa', lat: 9.85, lon: 113.85, category: 'Chủ quyền biển đảo · Tỉnh Khánh Hòa', layer: 'bien-dao', priority: 98, minZoom: 3.0, accentColor: '#0284C7', summary: 'Quần đảo thuộc chủ quyền lãnh thổ thiêng liêng của Việt Nam (trực thuộc tỉnh Khánh Hòa), án ngữ tuyến hàng hải quốc tế trọng yếu trên Biển Đông.', details: ['Gồm hơn 100 đảo, đá, bãi ngầm san hô như Trường Sa Lớn, Song Tử Tây, Sinh Tồn, Nam Yết, Sơn Ca, Phan Vinh, An Bang...', 'Giàu tài nguyên hải sản, tiềm năng dầu khí, năng lượng tái tạo và giữ vị trí chiến lược về quốc phòng – an ninh biển đảo.'], source: 'Bộ Ngoại giao & Bộ Tài nguyên và Môi trường Việt Nam' },
  { id: 'dn', name: 'Thành phố Đà Nẵng', shortName: 'Đà Nẵng', lat: 16.0544, lon: 108.2022, category: 'Thành phố trực thuộc TW · Cảng biển', layer: 'do-thi', priority: 94, minZoom: 4.0, accentColor: '#7C3AED', elevationM: 10, tempC: '25,8 °C', rainMm: '2 153 mm', summary: 'Trung tâm kinh tế, du lịch, công nghệ cao và cửa ngõ hành lang kinh tế Đông – Tây của miền Trung; quản lí hành chính Hoàng Sa.', details: ['Sở hữu cảng biển nước sâu Tiên Sa – Liên Chiểu và sân bay quốc tế Đà Nẵng.', 'Nằm ngay phía Nam đèo Hải Vân – ranh giới khí hậu quan trọng giữa miền Bắc và miền Nam.'], source: 'GSO 2023' },
  { id: 'hp', name: 'Thành phố Hải Phòng', shortName: 'Hải Phòng', lat: 20.8449, lon: 106.6881, category: 'Thành phố trực thuộc TW · Cảng biển', layer: 'giao-thong', priority: 90, minZoom: 4.8, accentColor: '#334155', summary: 'Cửa ngõ hàng hải lớn nhất miền Bắc với cảng nước sâu Lạch Huyện, trung tâm công nghiệp chế biến – chế tạo và logistics.', details: ['Kết nối trực tiếp trục cao tốc Hà Nội – Hải Phòng – Quảng Ninh.', 'Bao gồm quần đảo Cát Bà và đảo tiền tiêu Bạch Long Vĩ.'], source: 'GSO 2023 · Bộ GTVT' },
  { id: 'ct', name: 'Thành phố Cần Thơ', shortName: 'Cần Thơ', lat: 10.0452, lon: 105.7469, category: 'Thành phố trực thuộc TW · ĐBSCL', layer: 'nong-nghiep', priority: 90, minZoom: 4.6, accentColor: '#16A34A', tempC: '27,0 °C', rainMm: '1 640 mm', summary: 'Đô thị trung tâm vùng Đồng bằng sông Cửu Long nằm bên bờ sông Hậu, đầu mối dịch vụ nông nghiệp, thủy sản và giáo dục.', details: ['Nổi bật với văn hóa sông nước, chợ nổi Cái Răng và công nghiệp chế biến lương thực – thủy sản.'], source: 'GSO 2023' },
  { id: 'hue', name: 'Thành phố Huế', shortName: 'Huế', lat: 16.4637, lon: 107.5909, category: 'Cố đô · Di sản UNESCO', layer: 'du-lich', priority: 86, minZoom: 5.0, accentColor: '#D97706', tempC: '25,1 °C', rainMm: '2 868 mm', summary: 'Thành phố di sản văn hóa thế giới bên dòng sông Hương, có lượng mưa mùa thu – đông lớn hàng đầu cả nước do địa hình đón gió.', details: ['Gần dãy Bạch Mã (vĩ tuyến 16°B) – ranh giới phân hóa thiên nhiên giữa phần lãnh thổ phía Bắc và phía Nam.'], source: 'UNESCO · QCVN 02:2022/BXD' },
  { id: 'pxp', name: 'Đỉnh Phan-xi-păng (3 143 m)', shortName: 'Phan-xi-păng (3 143m)', lat: 22.3033, lon: 103.775, category: 'Địa hình · Nóc nhà Đông Dương', layer: 'dia-hinh', priority: 88, minZoom: 4.8, accentColor: '#9A5B25', elevationM: 3143, summary: 'Đỉnh núi cao nhất Việt Nam và bán đảo Đông Dương thuộc dãy Hoàng Liên Sơn (Lào Cai – Lai Châu), tiêu biểu cho 3 đai cao tự nhiên.', details: ['Thể hiện đầy đủ đai nhiệt đới gió mùa, đai cận nhiệt đới gió mùa trên núi và đai ôn đới gió mùa trên núi (>2 600 m).'], source: 'SGK Địa lí 12' },
  { id: 'lungcu', name: 'Cực Bắc Lũng Cú (Hà Giang)', shortName: 'Cực Bắc (23°23′B)', lat: 23.364, lon: 105.318, category: 'Điểm cực lãnh thổ', layer: 'vi-tri', priority: 85, minZoom: 5.0, accentColor: '#0B3954', summary: 'Điểm cực Bắc trên đất liền Việt Nam (23°23′B, xã Lũng Cú, huyện Đồng Văn, tỉnh Hà Giang) nằm trên cao nguyên đá vôi Đồng Văn.', details: ['Khẳng định tọa độ cực Bắc phần đất liền trong phạm vi lãnh thổ nước ta.'], source: 'SGK Địa lí 12' },
  { id: 'camau', name: 'Mũi Cà Mau (Cực Nam đất liền)', shortName: 'Mũi Cà Mau (8°34′B)', lat: 8.602, lon: 104.728, category: 'Điểm cực lãnh thổ', layer: 'vi-tri', priority: 86, minZoom: 4.8, accentColor: '#0B3954', summary: 'Điểm cực Nam phần đất liền Việt Nam (8°34′B, xã Đất Mũi, huyện Ngọc Hiển, tỉnh Cà Mau), nổi bật với hệ sinh thái rừng ngập mặn.', details: ['Bồi tụ phù sa liên tục lấn biển hằng năm, giàu nguồn lợi thủy sản ven bờ.'], source: 'SGK Địa lí 12' },
  { id: 'apachai', name: 'A Pa Chải (Cực Tây đất liền)', shortName: 'Cực Tây (102°09′Đ)', lat: 22.4005, lon: 102.144, category: 'Điểm cực lãnh thổ', layer: 'vi-tri', priority: 76, minZoom: 5.6, accentColor: '#0B3954', summary: 'Điểm cực Tây phần đất liền Việt Nam (102°09′Đ, xã Sín Thầu, huyện Mường Nhé, Điện Biên), ngã ba biên giới Việt Nam – Lào – Trung Quốc.', details: ['Thuộc vùng núi Tây Bắc hùng vĩ, độ cao địa hình lớn.'], source: 'SGK Địa lí 12' },
  { id: 'muidoi', name: 'Mũi Đôi (Cực Đông đất liền)', shortName: 'Cực Đông (109°28′Đ)', lat: 12.648, lon: 109.462, category: 'Điểm cực lãnh thổ', layer: 'vi-tri', priority: 78, minZoom: 5.5, accentColor: '#0B3954', summary: 'Điểm cực Đông phần đất liền Việt Nam (109°28′Đ, xã Vạn Thạnh, huyện Vạn Ninh, tỉnh Khánh Hòa), nơi đón ánh bình minh sớm nhất đất liền.', details: ['Nằm gần vịnh Vân Phong – vịnh nước sâu giàu tiềm năng kinh tế biển.'], source: 'SGK Địa lí 12' },
  { id: 'bmt', name: 'Buôn Ma Thuột (Tây Nguyên)', shortName: 'Buôn Ma Thuột', lat: 12.6667, lon: 108.0378, category: 'Vùng chuyên canh Nông nghiệp', layer: 'nong-nghiep', priority: 82, minZoom: 5.2, accentColor: '#16A34A', elevationM: 536, summary: 'Trung tâm vùng chuyên canh cà phê lớn nhất Việt Nam trên cao nguyên Đắk Lắk giàu đất đỏ badan màu mỡ.', details: ['Gắn liền với văn hóa Cồng chiêng Tây Nguyên và phát triển năng lượng tái tạo.'], source: 'GSO 2023' },
  { id: 'quangninh', name: 'Bể than Quảng Ninh & Vịnh Hạ Long', shortName: 'Quảng Ninh', lat: 20.9599, lon: 107.0425, category: 'Khoáng sản & Du lịch', layer: 'khoang-san', priority: 80, minZoom: 5.5, accentColor: '#475569', summary: 'Bể than antraxit lớn nhất Đông Nam Á, trung tâm nhiệt điện – du lịch di sản Vịnh Hạ Long.', details: ['Nằm trong vùng động lực kinh tế phía Bắc (Hà Nội – Hải Phòng – Quảng Ninh).'], source: 'Cục Địa chất · UNESCO' },
  { id: 'vungtau', name: 'Bà Rịa – Vũng Tàu (Dầu khí & Cảng biển)', shortName: 'Vũng Tàu', lat: 10.346, lon: 107.0843, category: 'Công nghiệp & Năng lượng', layer: 'cong-nghiep', priority: 79, minZoom: 5.6, accentColor: '#EA580C', summary: 'Trung tâm công nghiệp khai thác dầu khí thềm lục địa và cụm cảng nước sâu Cái Mép – Thị Vải.', details: ['Cảng cửa ngõ quốc tế tiếp nhận tàu mẹ siêu trọng đi thẳng châu Âu, Bắc Mỹ.'], source: 'Bộ Công Thương · GSO' },
  { id: 'sonla', name: 'Thủy điện Sơn La (2 400 MW)', shortName: 'Thủy điện Sơn La', lat: 21.497, lon: 103.995, category: 'Công nghiệp năng lượng', layer: 'cong-nghiep', priority: 74, minZoom: 5.8, accentColor: '#EA580C', summary: 'Nhà máy thủy điện có công suất lớn nhất Việt Nam và Đông Nam Á, xây dựng trên bậc thang sông Đà.', details: ['Khai thác hiệu quả thế mạnh thủy năng vùng Trung du và miền núi Bắc Bộ.'], source: 'EVN · SGK Địa lí 12' },
  { id: 'ngoclinh', name: 'Đỉnh Ngọc Linh (2 598 m)', shortName: 'Ngọc Linh (2 598m)', lat: 15.068, lon: 107.981, category: 'Địa hình · Trường Sơn Nam', layer: 'dia-hinh', priority: 75, minZoom: 5.8, accentColor: '#9A5B25', elevationM: 2598, summary: 'Đỉnh núi cao nhất miền Trung – Tây Nguyên, nơi có hệ sinh thái rừng đặc hữu và sâm Ngọc Linh quý hiếm.', details: ['Tạo sự bất đối xứng rõ rệt giữa sườn Đông và sườn Tây dãy Trường Sơn Nam.'], source: 'SGK Địa lí 12' },
  { id: 'phuquoc', name: 'Đảo Phú Quốc (Kiên Giang)', shortName: 'Đảo Phú Quốc', lat: 10.227, lon: 103.984, category: 'Biển đảo · Du lịch', layer: 'bien-dao', priority: 83, minZoom: 5.0, accentColor: '#0284C7', summary: 'Hòn đảo có diện tích lớn nhất Việt Nam (~574 km²) nằm trong vịnh Thái Lan, trung tâm du lịch biển đảo và kinh tế biển Tây Nam.', details: ['Có Vườn quốc gia Phú Quốc và hệ sinh thái rạn san hô, thảm cỏ biển phong phú.'], source: 'GSO · SGK Địa lí 12' },
  { id: 'condao', name: 'Quần đảo Côn Đảo', shortName: 'Côn Đảo', lat: 8.685, lon: 106.609, category: 'Biển đảo · Sinh vật & Di tích', layer: 'sinh-vat', priority: 78, minZoom: 5.4, accentColor: '#15803D', summary: 'Vườn quốc gia biển – rừng nổi tiếng về bảo tồn rùa biển và là Di tích lịch sử Quốc gia Đặc biệt.', details: ['Nằm trên tuyến đường biển chiến lược ở Đông Nam thềm lục địa Việt Nam.'], source: 'Cục Kiểm lâm' },
];

// =========================================================================
// 7. HISTORICAL ERAS, HISTORICAL EVENTS, HERITAGE SITES & LESSON PRESETS
// =========================================================================
export const HISTORICAL_ERAS: HistoricalEra[] = [
  {
    id: 'ly-tran',
    name: 'Đại Việt thời Lý – Trần',
    period: 'Thế kỉ XI – XIV (1009 – 1400)',
    capital: 'Kinh đô Thăng Long',
    capitalCoord: [105.84, 21.03],
    summary: 'Nhà nước phong kiến Đại Việt độc lập, tự chủ với trung tâm là kinh đô Thăng Long (định đô năm 1010). Lãnh thổ mở rộng từ vùng núi biên viễn phía Bắc vào tới vùng Thuận Hóa (châu Ô, châu Lý từ năm 1306).',
    territorialNote: 'Giai đoạn này lãnh thổ Đại Việt trải từ vùng Bắc Bộ, Bắc Trung Bộ đến châu Ô – Lý (Quảng Trị, Thừa Thiên Huế); phía Nam là vương quốc Chăm-pa và vùng đất Thủy Chân Lạp — KHÔNG áp dụng ranh giới hành chính hiện đại.',
    sovereigntyNote: 'Cảng biển Vân Đồn (lập năm 1149) trở thành thương cảng quốc tế sầm uất, kiểm soát vùng biển Đông Bắc Đại Việt.',
    center: [106.2, 19.6],
    zoom: 5.6,
    zones: [
      { id: 'daiviet-lytran', label: 'Lãnh thổ Đại Việt (thế kỉ XI – XIV)', fillColor: '#D97706', borderColor: '#92400E', coordinates: [[102.6, 22.3], [104.2, 22.8], [106.5, 22.7], [108.0, 21.5], [106.8, 20.6], [105.8, 19.6], [106.5, 17.8], [107.8, 16.25], [107.1, 16.05], [105.7, 17.6], [104.2, 19.3], [103.5, 20.8], [102.6, 22.3]] },
      { id: 'champa-era1', label: 'Vương quốc Chăm-pa (thế kỉ XI – XIV)', fillColor: '#94A3B8', borderColor: '#475569', coordinates: [[107.2, 16.0], [108.3, 16.05], [109.3, 13.8], [109.2, 11.4], [107.8, 10.9], [107.5, 13.4], [107.2, 16.0]] },
    ],
    places: [
      { id: 'lt-thanglong', name: 'Kinh đô Thăng Long', role: 'Kinh đô (1010)', lat: 21.035, lon: 105.84, priority: 100, description: 'Vua Lý Thái Tổ dời đô từ Hoa Lư ra Đại La và đổi tên thành Thăng Long năm 1010.' },
      { id: 'lt-hoalu', name: 'Cố đô Hoa Lư', role: 'Cố đô Đinh – Tiền Lê', lat: 20.285, lon: 105.907, priority: 84, description: 'Kinh đô đầu tiên của nhà nước phong kiến trung ương tập quyền trước khi dời ra Thăng Long.' },
      { id: 'lt-thientruong', name: 'Phủ Thiên Trường', role: 'Hành cung nhà Trần', lat: 20.45, lon: 106.17, priority: 80, description: 'Kinh đô thứ hai của vương triều Trần, căn cứ chiến lược trong kháng chiến chống Nguyên – Mông.' },
      { id: 'lt-vandon', name: 'Thương cảng Vân Đồn', role: 'Cảng biển quốc tế (1149)', lat: 20.86, lon: 107.52, priority: 86, description: 'Thương cảng giao thương sầm uất bậc nhất Đại Việt, đồng thời là nơi diễn ra trận Vân Đồn (1288).' },
      { id: 'lt-thuanhoa', name: 'Châu Ô – Lý (Thuận Hóa)', role: 'Vùng biên viễn phía Nam (1306)', lat: 16.52, lon: 107.55, priority: 88, description: 'Sáp nhập vào Đại Việt năm 1306, mở đầu tiến trình mở mang bờ cõi về phương Nam.' },
    ],
  },
  {
    id: 'le-so-trinh-nguyen',
    name: 'Đại Việt thế kỉ XV – XVIII (Đàng Ngoài – Đàng Trong)',
    period: 'Thế kỉ XV – XVIII (1428 – 1788)',
    capital: 'Đông Kinh (Thăng Long) & Phú Xuân',
    capitalCoord: [107.58, 16.47],
    summary: 'Từ thời Lê Sơ cường thịnh đến cục diện Đàng Ngoài – Đàng Trong lấy sông Gianh làm giới tuyến lịch sử; các chúa Nguyễn mở mang vùng đất Nam Bộ (phủ Gia Định năm 1698) và lập Đội Hoàng Sa – Đội Bắc Hải.',
    territorialNote: 'Thể hiện rõ ranh giới lịch sử Sông Gianh phân chia Đàng Ngoài (chúa Trịnh) và Đàng Trong (chúa Nguyễn) trong thế kỉ XVII–XVIII cùng vùng đất Gia Định mới khai phá.',
    sovereigntyNote: 'Từ đầu thế kỉ XVII, chúa Nguyễn thành lập Đội Hoàng Sa và Đội Bắc Hải hằng năm ra Hoàng Sa – Trường Sa thu lượm sản vật, đo đạc thủy trình và khẳng định chủ quyền liên tục.',
    center: [107.8, 15.6],
    zoom: 4.95,
    zones: [
      { id: 'dang-ngoai', label: 'Đàng Ngoài (từ sông Gianh trở ra Bắc)', fillColor: '#2563EB', borderColor: '#1E40AF', coordinates: [[102.3, 22.4], [105.3, 23.3], [108.0, 21.5], [106.7, 20.5], [105.8, 19.6], [106.48, 17.70], [105.6, 17.75], [104.1, 19.4], [103.4, 20.8], [102.3, 22.4]] },
      { id: 'dang-trong', label: 'Đàng Trong (từ sông Gianh đến Gia Định)', fillColor: '#0D9488', borderColor: '#115E59', coordinates: [[105.6, 17.65], [106.48, 17.68], [108.25, 16.05], [109.4, 12.6], [108.2, 10.6], [106.5, 9.7], [104.8, 8.8], [104.6, 10.3], [106.0, 11.4], [107.4, 12.5], [107.5, 15.8], [105.6, 17.65]] },
    ],
    dividingLine: { label: 'Giới tuyến lịch sử Sông Gianh', color: '#DC2626', coordinates: [[105.4, 17.75], [106.55, 17.70]] },
    routes: [{ id: 'doi-hoang-sa', label: 'Hải trình Đội Hoàng Sa (từ Lý Sơn – Quảng Ngãi)', color: '#0284C7', dashed: true, coordinates: [[109.12, 15.38], [110.6, 15.95], [111.95, 16.53]] }],
    places: [
      { id: 'dt-dongkinh', name: 'Đông Kinh (Thăng Long)', role: 'Trung tâm Đàng Ngoài', lat: 21.03, lon: 105.85, priority: 98, description: 'Kinh đô nhà Lê và phủ chúa Trịnh ở Đàng Ngoài.' },
      { id: 'dt-phohien', name: 'Phố Hiến', role: 'Thương cảng Đàng Ngoài', lat: 20.64, lon: 106.05, priority: 80, description: 'Đô thị thương cảng lớn thứ hai Đàng Ngoài.' },
      { id: 'dt-songgianh', name: 'Lũy Thầy – Sông Gianh', role: 'Ranh giới Đàng Ngoài – Đàng Trong', lat: 17.70, lon: 106.48, priority: 95, description: 'Giới tuyến phân chia Đàng Ngoài và Đàng Trong suốt hơn 150 năm (1627–1775).' },
      { id: 'dt-phuxuan', name: 'Phú Xuân (Huế)', role: 'Thủ phủ Đàng Trong', lat: 16.47, lon: 107.58, priority: 96, description: 'Thủ phủ của các chúa Nguyễn và sau đó là kinh đô nhà Tây Sơn.' },
      { id: 'dt-hoian', name: 'Thương cảng Hội An', role: 'Cảng thị quốc tế Đàng Trong', lat: 15.88, lon: 108.33, priority: 88, description: 'Thương cảng giao thương nhộn nhịp của thương nhân quốc tế.' },
      { id: 'dt-giadinh', name: 'Phủ Gia Định (1698)', role: 'Trung tâm Nam Bộ', lat: 10.78, lon: 106.70, priority: 94, description: 'Nguyễn Hữu Cảnh lập phủ Gia Định năm 1698, chính thức xác lập hệ thống hành chính Nam Bộ.' },
      { id: 'dt-hoangsa', name: 'Bãi Cát Vàng (Hoàng Sa)', role: 'Đội Hoàng Sa thực thi chủ quyền', lat: 16.53, lon: 111.95, priority: 96, description: 'Chúa Nguyễn cử Đội Hoàng Sa kiêm quản Bắc Hải hằng năm ra khảo sát và quản lí.' },
    ],
  },
  {
    id: 'nguyen-dainam',
    name: 'Đại Nam thời Nguyễn thống nhất',
    period: 'Thế kỉ XIX (1802 – 1884)',
    capital: 'Kinh đô Huế',
    capitalCoord: [107.58, 16.47],
    summary: 'Lãnh thổ Việt Nam thống nhất toàn vẹn từ Ải Nam Quan đến Mũi Cà Mau với quốc hiệu Việt Nam (1804) rồi Đại Nam (1838), đặt kinh đô tại Huế.',
    territorialNote: 'Phản ánh cấu trúc lịch sử Bắc Thành – Kinh kì (Huế) – Gia Định Thành trước khi cải cách 30 tỉnh thời Minh Mạng (1831–1832).',
    sovereigntyNote: 'Vua Gia Long (1816) và vua Minh Mạng (1833–1838) trực tiếp sai thủy quân ra Hoàng Sa – Trường Sa dựng miếu, cắm cột mốc chủ quyền và vẽ Đại Nam nhất thống toàn đồ.',
    center: [108.0, 15.6],
    zoom: 4.9,
    zones: [{ id: 'dainam-unified', label: 'Lãnh thổ Đại Nam thống nhất (1802 – 1884)', fillColor: '#B45309', borderColor: '#78350F', coordinates: [[102.2, 22.4], [105.3, 23.3], [108.0, 21.5], [106.7, 20.5], [105.8, 19.6], [106.5, 17.7], [108.25, 16.05], [109.45, 12.6], [108.2, 10.6], [106.6, 9.8], [104.75, 8.6], [104.5, 10.35], [106.0, 11.5], [107.4, 12.5], [107.5, 15.8], [105.8, 17.5], [104.1, 19.4], [103.3, 20.8], [102.2, 22.4]] }],
    routes: [
      { id: 'thuy-quan-nguyen-hs', label: 'Thủy quân triều Nguyễn cắm mốc Hoàng Sa (1816–1836)', color: '#0284C7', dashed: true, coordinates: [[107.62, 16.56], [109.8, 16.55], [111.95, 16.53]] },
      { id: 'thuy-quan-nguyen-ts', label: 'Hải trình khảo sát Vạn Lý Trường Sa', color: '#0284C7', dashed: true, coordinates: [[109.12, 15.38], [111.5, 12.8], [113.85, 9.85]] },
    ],
    places: [
      { id: 'dn-hue', name: 'Kinh đô Huế (Phủ Thừa Thiên)', role: 'Kinh đô Đại Nam', lat: 16.469, lon: 107.578, priority: 100, description: 'Trung tâm quyền lực triều Nguyễn, nơi lưu giữ Châu bản và Mộc bản xác lập chủ quyền.' },
      { id: 'dn-hanoi', name: 'Tỉnh Hà Nội (1831)', role: 'Trung tâm Bắc Kì', lat: 21.03, lon: 105.85, priority: 92, description: 'Vua Minh Mạng đổi tên Thăng Long thành tỉnh Hà Nội trong cuộc cải cách hành chính năm 1831.' },
      { id: 'dn-giadinh', name: 'Thành Gia Định', role: 'Trung tâm Nam Kì Lục tỉnh', lat: 10.78, lon: 106.70, priority: 92, description: 'Trung tâm vùng Nam Kì Lục tỉnh trù phú.' },
      { id: 'dn-hs', name: 'Hoàng Sa (Đại Nam nhất thống toàn đồ)', role: 'Châu bản xác lập chủ quyền', lat: 16.53, lon: 111.95, priority: 98, description: 'Vẽ rõ trong Đại Nam nhất thống toàn đồ (1838) thuộc lãnh hải Đại Nam.' },
      { id: 'dn-ts', name: 'Vạn Lý Trường Sa', role: 'Châu bản xác lập chủ quyền', lat: 9.85, lon: 113.85, priority: 98, description: 'Đội thủy quân triều Nguyễn thực thi đo vẽ, cắm bia chủ quyền hằng năm.' },
    ],
  },
  {
    id: 'khang-chien-1945-1975',
    name: 'Việt Nam thời kì Kháng chiến (1945 – 1975)',
    period: '1945 – 1975',
    capital: 'Hà Nội & Căn cứ địa Việt Bắc',
    capitalCoord: [105.85, 21.03],
    summary: 'Từ Cách mạng tháng Tám 1945, chiến thắng Điện Biên Phủ (1954), giai đoạn tạm chia cắt ở Vĩ tuyến 17 đến Đại thắng mùa Xuân năm 1975 thống nhất non sông.',
    territorialNote: 'Thể hiện giới tuyến quân sự tạm thời Vĩ tuyến 17 (1954–1975), hậu phương lớn miền Bắc, tiền tuyến lớn miền Nam cùng tuyến vận tải chiến lược Trường Sơn trên bộ và trên biển.',
    sovereigntyNote: 'Tháng 4/1975, Hải quân nhân dân Việt Nam tiếp quản các đảo thuộc quần đảo Trường Sa, giữ vững chủ quyền biển đảo Tổ quốc.',
    center: [107.4, 15.8],
    zoom: 4.95,
    zones: [
      { id: 'mien-bac-1954', label: 'Miền Bắc XHCN (Hậu phương lớn)', fillColor: '#DC2626', borderColor: '#991B1B', coordinates: [[102.2, 22.4], [105.3, 23.3], [108.0, 21.5], [106.7, 20.5], [105.8, 19.6], [107.1, 17.0], [106.0, 17.0], [104.2, 19.3], [103.3, 20.8], [102.2, 22.4]] },
      { id: 'mien-nam-1954', label: 'Miền Nam (Tiền tuyến lớn)', fillColor: '#0284C7', borderColor: '#075985', coordinates: [[106.0, 16.95], [107.15, 16.95], [108.3, 16.0], [109.45, 12.6], [108.1, 10.6], [106.5, 9.7], [104.75, 8.6], [104.5, 10.35], [106.0, 11.5], [107.4, 12.6], [107.5, 15.8], [106.0, 16.95]] },
    ],
    dividingLine: { label: 'Giới tuyến tạm thời Vĩ tuyến 17 (Sông Bến Hải)', color: '#F59E0B', coordinates: [[105.5, 17.0], [107.6, 17.0]] },
    routes: [
      { id: 'duong-truong-son', label: 'Đường Trường Sơn (Đường Hồ Chí Minh trên bộ)', color: '#D97706', coordinates: [[105.68, 18.67], [105.95, 17.55], [106.65, 16.55], [107.35, 15.10], [107.65, 13.70], [107.35, 12.10], [106.62, 11.55]] },
      { id: 'duong-hcm-bien', label: 'Đường Hồ Chí Minh trên biển (Đoàn tàu không số)', color: '#0284C7', dashed: true, coordinates: [[106.82, 20.72], [109.6, 17.5], [110.5, 13.5], [109.4, 11.1], [106.9, 9.5], [104.9, 8.6]] },
    ],
    places: [
      { id: 'kc-vietbac', name: 'Chiến khu Việt Bắc (Tân Trào)', role: 'Thủ đô kháng chiến', lat: 21.74, lon: 105.45, priority: 90, description: 'Nơi tổ chức Quốc dân Đại hội Tân Trào (8/1945) và căn cứ địa kháng chiến chống Pháp.' },
      { id: 'kc-dbp', name: 'Điện Biên Phủ (1954)', role: 'Chiến thắng lịch sử 7/5/1954', lat: 21.386, lon: 103.023, priority: 96, description: 'Chiến thắng lừng lẫy năm châu, chấn động địa cầu, kết thúc thắng lợi kháng chiến chống Pháp.' },
      { id: 'kc-vt17', name: 'Cầu Hiền Lương – Vĩ tuyến 17', role: 'Giới tuyến 1954 – 1975', lat: 17.003, lon: 107.051, priority: 95, description: 'Biểu tượng nỗi đau chia cắt và khát vọng thống nhất non sông suốt 21 năm.' },
      { id: 'kc-saigon', name: 'Sài Gòn – Gia Định (30/4/1975)', role: 'Giải phóng hoàn toàn miền Nam', lat: 10.777, lon: 106.695, priority: 98, description: 'Dinh Độc Lập – nơi kết thúc thắng lợi Chiến dịch Hồ Chí Minh lịch sử.' },
      { id: 'kc-ts', name: 'Tiếp quản Quần đảo Trường Sa (4/1975)', role: 'Giải phóng biển đảo', lat: 9.85, lon: 113.85, priority: 94, description: 'Tháng 4/1975, bộ đội Hải quân giải phóng và tiếp quản các đảo thuộc quần đảo Trường Sa.' },
    ],
  },
  {
    id: 'thong-nhat-nay',
    name: 'Việt Nam thống nhất & Đổi mới (1976 – nay)',
    period: '1976 – 2026',
    capital: 'Thủ đô Hà Nội',
    capitalCoord: [105.85, 21.03],
    summary: 'Nước CHXHCN Việt Nam thống nhất toàn vẹn lãnh thổ đất liền, vùng biển và hai quần đảo Hoàng Sa, Trường Sa; hội nhập sâu rộng và phát triển theo 6 vùng kinh tế – xã hội.',
    territorialNote: 'Sử dụng đường biên giới, đường bờ biển thực tế từ Natural Earth kết hợp toàn vẹn chủ quyền Quần đảo Hoàng Sa (Đà Nẵng) và Quần đảo Trường Sa (Khánh Hòa).',
    sovereigntyNote: 'Khẳng định vững chắc chủ quyền, quyền chủ quyền và quyền tài phán theo Công ước Liên Hợp Quốc về Luật Biển (UNCLOS 1982).',
    center: [108.2, 15.6],
    zoom: 4.85,
    zones: [],
    places: [
      { id: 'tn-hn', name: 'Thủ đô Hà Nội', role: 'Thủ đô CHXHCN Việt Nam', lat: 21.0285, lon: 105.8542, priority: 100, description: 'Thủ đô nước CHXHCN Việt Nam.' },
      { id: 'tn-dn', name: 'TP. Đà Nẵng', role: 'Đô thị trung tâm miền Trung', lat: 16.0544, lon: 108.2022, priority: 92, description: 'Thành phố trực thuộc Trung ương, quản lí hành chính Quần đảo Hoàng Sa.' },
      { id: 'tn-hcm', name: 'TP. Hồ Chí Minh', role: 'Trung tâm kinh tế lớn nhất', lat: 10.7769, lon: 106.7009, priority: 99, description: 'Đầu tàu kinh tế – công nghiệp – đổi mới sáng tạo của cả nước.' },
      { id: 'tn-hs', name: 'Quần đảo Hoàng Sa (Việt Nam)', role: 'Chủ quyền TP. Đà Nẵng', lat: 16.535, lon: 111.95, priority: 98, description: 'Bộ phận lãnh thổ không thể tách rời của Việt Nam.' },
      { id: 'tn-ts', name: 'Quần đảo Trường Sa (Việt Nam)', role: 'Chủ quyền Tỉnh Khánh Hòa', lat: 9.85, lon: 113.85, priority: 98, description: 'Bộ phận lãnh thổ không thể tách rời của Việt Nam.' },
    ],
  },
];

export const HISTORICAL_EVENTS: HistoricalEvent[] = [
  {
    id: 'bach-dang',
    name: 'Chiến thắng Bạch Đằng (938 & 1288)',
    year: '938 & 1288',
    summary: 'Nghệ thuật lợi dụng thủy triều lên xuống trên cửa sông Bạch Đằng kết hợp trận địa cọc ngầm của Ngô Quyền (938) và Hưng Đạo Đại vương Trần Quốc Tuấn (1288).',
    significance: 'Năm 938 chấm dứt hơn 1 000 năm Bắc thuộc; năm 1288 đập tan hoàn toàn cuộc xâm lược lần thứ ba của quân Nguyên – Mông.',
    center: [106.82, 20.88],
    zoom: 9.2,
    routes: [
      { id: 'bd-dich', label: 'Hướng tiến quân & rút chạy của thủy quân địch', color: '#DC2626', dashed: true, coordinates: [[107.18, 20.72], [106.92, 20.84], [106.77, 20.93], [106.62, 20.99]] },
      { id: 'bd-ta', label: 'Thế trận phục kích & truy kích của quân ta', color: '#087F73', coordinates: [[106.66, 20.87], [106.76, 20.91], [106.82, 20.94]] },
    ],
    points: [
      { id: 'bd-coc', name: 'Bãi cọc Bạch Đằng (Quảng Yên – Thủy Nguyên)', role: 'Trận địa cọc ngầm chiến lược', lat: 20.935, lon: 106.785, color: '#0B3954', priority: 100, detail: 'Cắm hàng nghìn cọc gỗ lim bịt sắt dưới lòng sông, tận dụng con nước triều xuống đánh đắm chiến thuyền địch.' },
      { id: 'bd-trangk', name: 'Tràng Kênh – Cửa Nam Triệu', role: 'Điểm chặn đường ra biển', lat: 20.898, lon: 106.752, color: '#087F73', priority: 90, detail: 'Địa hình núi đá vôi ven sông tạo thế phục kích hiểm yếu hai bên bờ.' },
      { id: 'bd-vandon', name: 'Vân Đồn – Cửa Lục', role: 'Phá hủy đoàn thuyền lương (1288)', lat: 20.91, lon: 107.15, color: '#D97706', priority: 85, detail: 'Trần Khánh Dư đánh tan đoàn thuyền lương của Trương Văn Hổ.' },
    ],
  },
  {
    id: 'chi-lang',
    name: 'Chiến dịch Chi Lăng – Xương Giang (1427)',
    year: 'Tháng 10 – 11/1427',
    summary: 'Nghĩa quân Lam Sơn dưới sự lãnh đạo của Lê Lợi và Nguyễn Trãi phục kích tiêu diệt viện binh nhà Minh do Liễu Thăng chỉ huy tại ải Chi Lăng và đánh tan tàn quân tại Xương Giang.',
    significance: 'Quyết định thắng lợi hoàn toàn của khởi nghĩa Lam Sơn, buộc Vương Thông xin hàng.',
    center: [106.48, 21.52],
    zoom: 8.6,
    routes: [
      { id: 'cl-dich', label: 'Đường tiến quân của 10 vạn viện binh Liễu Thăng', color: '#DC2626', dashed: true, coordinates: [[106.76, 21.96], [106.64, 21.74], [106.57, 21.66], [106.20, 21.27]] },
      { id: 'cl-ta', label: 'Đòn phục kích ải Chi Lăng & bao vây Xương Giang', color: '#087F73', coordinates: [[106.42, 21.68], [106.56, 21.65], [106.34, 21.42], [106.20, 21.27]] },
    ],
    points: [
      { id: 'cl-ai', name: 'Ải Chi Lăng (Lạng Sơn)', role: 'Trận phục kích tiêu diệt Liễu Thăng', lat: 21.658, lon: 106.568, color: '#0B3954', priority: 100, detail: 'Thung lũng hẹp kẹp giữa núi đá vôi Cai Kinh và núi Bảo Đài — nơi chém đầu Liễu Thăng ngày 10/10/1427.' },
      { id: 'cl-cancham', name: 'Cần Trạm – Phố Cát', role: 'Truy kích tiêu hao', lat: 21.45, lon: 106.38, color: '#D97706', priority: 86, detail: 'Quân Lam Sơn liên tiếp đánh úp làm tan rã đội hình viện binh nhà Minh.' },
      { id: 'cl-xg', name: 'Thành Xương Giang (Bắc Giang)', role: 'Trận quyết chiến cuối cùng', lat: 21.274, lon: 106.205, color: '#087F73', priority: 95, detail: 'Nghĩa quân hạ thành Xương Giang, tiêu diệt và bắt sống toàn bộ quân địch.' },
    ],
  },
  {
    id: 'rach-gam',
    name: 'Trận Rạch Gầm – Xoài Mút (1785)',
    year: 'Tháng 1/1785',
    summary: 'Nguyễn Huệ bố trí trận địa thủy – bộ phục kích trên đoạn sông Tiền giữa hai rạch Rạch Gầm và Xoài Mút (Tiền Giang), đánh tan 5 vạn quân Xiêm xâm lược chỉ trong một ngày.',
    significance: 'Bảo vệ vững chắc vùng đất Gia Định – Nam Bộ, khẳng định thiên tài quân sự của Quang Trung – Nguyễn Huệ.',
    center: [106.26, 10.33],
    zoom: 10.2,
    routes: [
      { id: 'rg-xiem', label: 'Đường tiến của thủy quân Xiêm dọc sông Tiền', color: '#DC2626', dashed: true, coordinates: [[106.08, 10.30], [106.19, 10.33], [106.28, 10.34]] },
      { id: 'rg-tayson', label: 'Hai gọng kìm phục kích của quân Tây Sơn', color: '#087F73', coordinates: [[106.21, 10.37], [106.23, 10.33], [106.29, 10.36]] },
    ],
    points: [
      { id: 'rg-rachgam', name: 'Vàm Rạch Gầm', role: 'Chốt chặn phía Tây', lat: 10.337, lon: 106.218, color: '#0B3954', priority: 100, detail: 'Thủy binh Tây Sơn phục sẵn trong rạch, bất ngờ đánh khóa đuôi đoàn chiến thuyền Xiêm.' },
      { id: 'rg-thoison', name: 'Cù lao Thới Sơn', role: 'Trận địa pháo binh', lat: 10.341, lon: 106.342, color: '#D97706', priority: 88, detail: 'Đặt đại bác trên cù lao giữa sông khống chế toàn bộ mặt sông Tiền.' },
      { id: 'rg-xoaimut', name: 'Vàm Xoài Mút', role: 'Chốt chặn phía Đông', lat: 10.336, lon: 106.286, color: '#087F73', priority: 95, detail: 'Khép chặt vòng vây tiêu diệt gọn đội hình thủy quân xâm lược.' },
    ],
  },
  {
    id: 'dien-bien-phu',
    name: 'Chiến dịch Điện Biên Phủ (1954)',
    year: '13/3 – 7/5/1954',
    summary: '56 ngày đêm với phương châm "Đánh chắc, tiến chắc" đập tan tập đoàn cứ điểm mạnh nhất Đông Dương tại lòng chảo Mường Thanh.',
    significance: 'Đỉnh cao cuộc kháng chiến chống Pháp, dẫn tới Hiệp định Giơ-ne-vơ (7/1954), giải phóng hoàn toàn miền Bắc.',
    center: [103.02, 21.39],
    zoom: 11.4,
    routes: [
      { id: 'dbp-tancong1', label: 'Đợt 1: Tiến công phân khu Bắc (Him Lam – Độc Lập)', color: '#087F73', coordinates: [[103.065, 21.42], [103.042, 21.398], [103.015, 21.425]] },
      { id: 'dbp-tancong2', label: 'Đợt 2 & 3: Đồi A1 – Tổng công kích hầm Đờ Cát', color: '#DC2626', coordinates: [[103.045, 21.380], [103.030, 21.382], [103.014, 21.388]] },
    ],
    points: [
      { id: 'dbp-a1', name: 'Đồi A1 (Eliane 2)', role: 'Cứ điểm then chốt phía Đông', lat: 21.3818, lon: 103.0285, color: '#DC2626', priority: 100, detail: 'Trận địa ác liệt bậc nhất, quả bộc phá gần 1 tấn đêm 6/5/1954 mở đường tổng công kích.' },
      { id: 'dbp-decastries', name: 'Hầm tướng Đờ Cát (Mường Thanh)', role: 'Sở chỉ huy tập đoàn cứ điểm', lat: 21.3885, lon: 103.0142, color: '#0B3954', priority: 98, detail: '17 giờ 30 ngày 7/5/1954, lá cờ "Quyết chiến Quyết thắng" tung bay trên nóc hầm.' },
      { id: 'dbp-himlam', name: 'Cứ điểm Him Lam', role: 'Trận mở màn 13/3/1954', lat: 21.3972, lon: 103.0415, color: '#087F73', priority: 92, detail: 'Pháo binh ta bất ngờ chế áp hoàn toàn cửa ngõ phía Đông Bắc lòng chảo.' },
      { id: 'dbp-muongphang', name: 'Sở chỉ huy Mường Phăng', role: 'Đại tướng Võ Nguyên Giáp chỉ huy', lat: 21.448, lon: 103.162, color: '#D97706', priority: 88, detail: 'Sở chỉ huy chiến dịch ẩn mình trong rừng núi cách lòng chảo ~25 km.' },
    ],
  },
  {
    id: 'ho-chi-minh-1975',
    name: 'Tổng tiến công & Chiến dịch Hồ Chí Minh (1975)',
    year: '26/4 – 30/4/1975',
    summary: '5 cánh quân chủ lực thần tốc tiến vào giải phóng Sài Gòn – Gia Định, kết thúc trọn vẹn cuộc kháng chiến chống Mỹ, cứu nước.',
    significance: 'Giải phóng hoàn toàn miền Nam, thống nhất đất nước Việt Nam.',
    center: [106.85, 11.45],
    zoom: 7.4,
    routes: [
      { id: 'hcm-c1', label: 'Hướng Tây Bắc & Bắc (Quân đoàn 3, Quân đoàn 1)', color: '#DC2626', coordinates: [[106.15, 11.48], [106.48, 11.12], [106.695, 10.777]] },
      { id: 'hcm-c2', label: 'Hướng Đông & Đông Nam (Quân đoàn 4, Quân đoàn 2)', color: '#087F73', coordinates: [[107.45, 10.95], [107.12, 10.88], [106.85, 10.84], [106.695, 10.777]] },
      { id: 'hcm-c3', label: 'Hướng Tây & Tây Nam (Đoàn 232)', color: '#D97706', coordinates: [[106.12, 10.75], [106.45, 10.68], [106.695, 10.777]] },
    ],
    points: [
      { id: 'hcm-dinh', name: 'Dinh Độc Lập (Sài Gòn)', role: 'Mục tiêu cuối cùng (11h30 ngày 30/4/1975)', lat: 10.7769, lon: 106.6953, color: '#DC2626', priority: 100, detail: 'Xe tăng Quân đoàn 2 húc đổ cổng chính, cắm cờ giải phóng thống nhất non sông.' },
      { id: 'hcm-xuanloc', name: 'Cánh cửa thép Xuân Lộc', role: 'Trận đột phá (9–21/4/1975)', lat: 10.928, lon: 107.242, color: '#087F73', priority: 92, detail: 'Phá vỡ tuyến phòng thủ kiên cố phía Đông mở đường tiến vào Sài Gòn.' },
      { id: 'hcm-locninh', name: 'Bộ Chỉ huy Chiến dịch (Tà Thiết – Lộc Ninh)', role: 'Trung tâm chỉ huy', lat: 11.792, lon: 106.564, color: '#0B3954', priority: 88, detail: 'Nơi Bộ Chỉ huy điều hành 5 cánh quân thần tốc.' },
    ],
  },
];

export const HERITAGE_SITES: HeritageSite[] = [
  { id: 'her-halong', name: 'Vịnh Hạ Long – Quần đảo Cát Bà', shortName: 'Vịnh Hạ Long – Cát Bà', province: 'Quảng Ninh – Hải Phòng', category: 'Di sản Thiên nhiên UNESCO', recognizedYear: '1994 · 2000 · 2023', lat: 20.89, lon: 107.12, priority: 100, minZoom: 3.8, color: '#087F73', summary: 'Di sản Thiên nhiên Thế giới liên tỉnh đầu tiên của Việt Nam, kiệt tác địa mạo cacxtơ ngập biển.', highlights: ['Giá trị thẩm mĩ và địa chất – địa mạo toàn cầu', 'Hệ sinh thái rừng trên đảo đá vôi & hang động kỳ vĩ'] },
  { id: 'her-thanglong', name: 'Khu trung tâm Hoàng thành Thăng Long', shortName: 'Hoàng thành Thăng Long', province: 'TP. Hà Nội', category: 'Di sản Văn hóa UNESCO', recognizedYear: '2010', lat: 21.035, lon: 105.840, priority: 96, minZoom: 4.5, color: '#B45309', summary: 'Trung tâm quyền lực chính trị liên tục qua hơn 13 thế kỉ từ thời Đại La, Lý, Trần, Lê đến Nguyễn.', highlights: ['Bề dày tầng văn hóa khảo cổ học độc đáo ngay trung tâm Thủ đô'] },
  { id: 'her-trangan', name: 'Quần thể danh thắng Tràng An', shortName: 'Tràng An (Ninh Bình)', province: 'Ninh Bình', category: 'Di sản Hỗn hợp UNESCO', recognizedYear: '2014', lat: 20.254, lon: 105.915, priority: 92, minZoom: 5.0, color: '#7C3AED', summary: 'Di sản Văn hóa và Thiên nhiên Thế giới hỗn hợp đầu tiên tại Đông Nam Á.', highlights: ['Minh chứng lịch sử thích ứng với biến đổi mực nước biển', 'Di tích Cố đô Hoa Lư thế kỉ X'] },
  { id: 'her-nhaho', name: 'Thành nhà Hồ', shortName: 'Thành nhà Hồ', province: 'Thanh Hóa', category: 'Di sản Văn hóa UNESCO', recognizedYear: '2011', lat: 20.078, lon: 105.605, priority: 82, minZoom: 5.5, color: '#B45309', summary: 'Kinh đô đá độc nhất vô nhị ở Đông Nam Á xây dựng năm 1397 bằng những khối đá xanh nguyên khối.', highlights: ['Kĩ thuật xây dựng đá nguyên khối kiệt xuất cuối thế kỉ XIV'] },
  { id: 'her-phongnha', name: 'Vườn quốc gia Phong Nha – Kẻ Bàng', shortName: 'Phong Nha – Kẻ Bàng', province: 'Quảng Bình', category: 'Di sản Thiên nhiên UNESCO', recognizedYear: '2003 · 2015', lat: 17.552, lon: 106.283, priority: 94, minZoom: 4.4, color: '#087F73', summary: 'Vùng đá vôi cổ nhất châu Á với hệ thống hang động tráng lệ, nổi bật là hang Sơn Đoòng.', highlights: ['Đa dạng sinh học rừng nhiệt đới trên núi đá vôi đặc hữu'] },
  { id: 'her-hue', name: 'Quần thể di tích Cố đô Huế', shortName: 'Cố đô Huế', province: 'TP. Huế', category: 'Di sản Văn hóa UNESCO', recognizedYear: '1993', lat: 16.469, lon: 107.578, priority: 98, minZoom: 4.0, color: '#B45309', summary: 'Di sản Văn hóa Thế giới đầu tiên của Việt Nam, kiệt tác quy hoạch đô thị cung đình bên sông Hương.', highlights: ['Kinh thành, Hoàng thành, Tử Cấm thành và hệ thống lăng tẩm triều Nguyễn'] },
  { id: 'her-hoian', name: 'Đô thị cổ Hội An', shortName: 'Phố cổ Hội An', province: 'Quảng Nam', category: 'Di sản Văn hóa UNESCO', recognizedYear: '1999', lat: 15.880, lon: 108.338, priority: 95, minZoom: 4.5, color: '#B45309', summary: 'Thương cảng quốc tế sầm uất thế kỉ XVI–XVIII được bảo tồn nguyên vẹn kiến trúc nhà cổ và Chùa Cầu.', highlights: ['Biểu tượng giao lưu văn hóa Việt – Hoa – Nhật – Phương Tây'] },
  { id: 'her-myson', name: 'Khu đền tháp Mỹ Sơn', shortName: 'Thánh địa Mỹ Sơn', province: 'Quảng Nam', category: 'Di sản Văn hóa UNESCO', recognizedYear: '1999', lat: 15.764, lon: 108.124, priority: 84, minZoom: 5.6, color: '#B45309', summary: 'Trung tâm tôn giáo – kiến trúc lớn nhất của vương quốc Chăm-pa cổ từ thế kỉ IV đến XIII.', highlights: ['Nghệ thuật xây gạch nung và điêu khắc đá Chăm-pa tinh xảo'] },
  { id: 'her-congchieng', name: 'Không gian văn hóa Cồng chiêng Tây Nguyên', shortName: 'Cồng chiêng Tây Nguyên', province: '5 tỉnh Tây Nguyên', category: 'Di sản Phi vật thể UNESCO', recognizedYear: '2005', lat: 13.42, lon: 108.15, priority: 90, minZoom: 4.6, color: '#0284C7', summary: 'Di sản văn hóa phi vật thể đại diện của nhân loại gắn liền với đời sống lễ hội các dân tộc Tây Nguyên.', highlights: ['Âm nhạc cồng chiêng hòa quyện kiến trúc nhà rông, nhà dài'] },
  { id: 'her-denhung', name: 'Khu di tích lịch sử Đền Hùng', shortName: 'Đền Hùng (Phú Thọ)', province: 'Phú Thọ', category: 'Di tích Quốc gia Đặc biệt', recognizedYear: '2009 · UNESCO 2012', lat: 21.367, lon: 105.324, priority: 88, minZoom: 5.2, color: '#DC2626', summary: 'Đất Tổ cội nguồn dân tộc Việt Nam trên núi Nghĩa Lĩnh, nơi thờ các Vua Hùng dựng nước Văn Lang.', highlights: ['Tín ngưỡng thờ cúng Hùng Vương được UNESCO ghi danh năm 2012'] },
  { id: 'her-dbp', name: 'Di tích Chiến trường Điện Biên Phủ', shortName: 'Di tích Điện Biên Phủ', province: 'Điện Biên', category: 'Di tích Quốc gia Đặc biệt', recognizedYear: '2009', lat: 21.385, lon: 103.025, priority: 87, minZoom: 5.0, color: '#DC2626', summary: 'Quần thể 45 điểm di tích thành phần gồm Đồi A1, Hầm Đờ Cát, Tượng đài Chiến thắng, Mường Phăng.', highlights: ['Minh chứng lịch sử hào hùng của chiến thắng 7/5/1954'] },
  { id: 'her-cuchi', name: 'Khu di tích lịch sử Địa đạo Củ Chi', shortName: 'Địa đạo Củ Chi', province: 'TP. Hồ Chí Minh', category: 'Di tích Quốc gia Đặc biệt', recognizedYear: '2015', lat: 11.143, lon: 106.462, priority: 89, minZoom: 4.9, color: '#DC2626', summary: 'Hệ thống công trình phòng thủ ngầm dài hơn 250 km trong lòng đất sét pha đá ong.', highlights: ['Kiến trúc địa đạo 3 tầng liên hoàn phục vụ chiến đấu và sinh hoạt'] },
];

export const LESSON_MAP_PRESETS: LessonMapPreset[] = [
  { id: 'l12-vitri', grade: 12, title: 'Bài 1–2 (ĐL 12): Vị trí địa lí, phạm vi lãnh thổ & Biển Đông', lessonRef: 'Địa lí 12 · Chương 1', scope: 'vietnam', center: [108.6, 15.4], zoom: 4.85, pitch: 0, bearing: 0, enable3D: false, layers: ['vi-tri', 'bien-dao', 'do-thi'], focusQuestion: 'Xác định 4 điểm cực trên đất liền và vị trí chiến lược của Quần đảo Hoàng Sa, Trường Sa trên Biển Đông.', keyTakeaways: ['Đất liền kéo dài gần 15 vĩ độ (8°34′B – 23°23′B), nằm trọn trong vùng nội chí tuyến bán cầu Bắc.', 'Vùng biển rộng khoảng 1 triệu km² với hai quần đảo xa bờ Hoàng Sa (Đà Nẵng) và Trường Sa (Khánh Hòa).'] },
  { id: 'l12-diahinh', grade: 12, title: 'Bài 2–3 (ĐL 12): Thiên nhiên nhiều đồi núi & Hệ thống sông ngòi (3D DEM)', lessonRef: 'Địa lí 12 · Chương 1', scope: 'vietnam', center: [105.8, 19.6], zoom: 6.1, pitch: 56, bearing: -15, enable3D: true, layers: ['dia-hinh', 'song-ngoi', 'vi-tri'], focusQuestion: 'Quan sát khối núi Hoàng Liên Sơn, hướng Tây Bắc – Đông Nam và sự phân bố đồng bằng châu thổ trên mô hình 3D DEM.', keyTakeaways: ['Đồi núi chiếm 3/4 diện tích, chủ yếu đồi núi thấp (<1 000 m); cao nhất là đỉnh Phan-xi-păng (3 143 m).', 'Mạng lưới sông ngòi dày đặc chảy theo hai hướng chính Tây Bắc – Đông Nam và vòng cung.'] },
  { id: 'l12-khihau', grade: 12, title: 'Bài 3–4 (ĐL 12): Khí hậu nhiệt đới ẩm gió mùa & Phân hóa Bắc – Nam', lessonRef: 'Địa lí 12 · Chương 1', scope: 'vietnam', center: [107.6, 15.9], zoom: 5.05, pitch: 15, bearing: 0, enable3D: false, layers: ['khi-hau', 'nhiet-do', 'luong-mua', 'dia-hinh'], focusQuestion: 'So sánh chế độ nhiệt – mưa giữa Hà Nội, Huế và TP. Hồ Chí Minh dưới tác động của gió mùa Đông Bắc và dãy Bạch Mã.', keyTakeaways: ['Gió mùa Đông Bắc gây mùa đông lạnh ở miền Bắc và mưa thu – đông ở Trung Bộ.', 'Dãy Bạch Mã (16°B) là ranh giới phân hóa thiên nhiên Bắc – Nam rõ rệt.'] },
  { id: 'l12-vungkinhte', grade: 12, title: 'Chương 4 (ĐL 12): 6 Vùng kinh tế – xã hội & 4 Vùng động lực', lessonRef: 'Địa lí 12 · Chương 4', scope: 'vietnam', center: [107.8, 15.5], zoom: 4.95, pitch: 0, bearing: 0, enable3D: false, layers: ['hanh-chinh', 'kinh-te', 'do-thi', 'cong-nghiep', 'nong-nghiep', 'bien-dao'], focusQuestion: 'Phân tích sự khác biệt thế mạnh kinh tế giữa ĐB sông Hồng, Tây Nguyên, Đông Nam Bộ và ĐB sông Cửu Long.', keyTakeaways: ['Đông Nam Bộ và ĐB sông Hồng là hai đầu tàu công nghiệp – dịch vụ lớn nhất nước.', 'ĐB sông Cửu Long là vựa lúa – thủy sản; Tây Nguyên dẫn đầu cây công nghiệp lâu năm trên đất badan.'] },
  { id: 'l12-giaothong', grade: 12, title: 'Chương 3 (ĐL 12): Giao thông vận tải, Đô thị & Du lịch Di sản', lessonRef: 'Địa lí 12 · Chương 3', scope: 'vietnam', center: [107.9, 15.8], zoom: 5.0, pitch: 22, bearing: 0, enable3D: false, layers: ['giao-thong', 'do-thi', 'du-lich', 'bien-dao'], focusQuestion: 'Xác định trục Quốc lộ 1A, các cảng cửa ngõ quốc tế và chuỗi di sản UNESCO dọc đất nước.', keyTakeaways: ['Trục Bắc – Nam kết nối hai đầu mối lớn nhất là Hà Nội và TP. Hồ Chí Minh.', 'Hệ thống cảng biển (Hải Phòng, Đà Nẵng, Cái Mép – Thị Vải) gắn kết kinh tế biển và hải đảo.'] },
  { id: 'l11-asean', grade: 11, title: 'Bài 10–12 (ĐL 11): Khu vực Đông Nam Á & ASEAN trên Biển Đông', lessonRef: 'Địa lí 11 · Đông Nam Á', scope: 'country', focusCountryId: 'asean', center: [112.0, 8.5], zoom: 3.6, pitch: 0, bearing: 0, enable3D: false, layers: ['vi-tri', 'bien-dao', 'do-thi', 'giao-thong'], focusQuestion: 'Quan sát vị trí cầu nối Á – Âu – Ô-xtrây-li-a của Đông Nam Á và tuyến hàng hải Biển Đông – Ma-lắc-ca.', keyTakeaways: ['Đông Nam Á gồm hai bộ phận: Đông Nam Á lục địa và Đông Nam Á hải đảo.', 'Biển Đông là tuyến hàng hải huyết mạch nối Thái Bình Dương và Ấn Độ Dương.'] },
  { id: 'l11-usa', grade: 11, title: 'Bài 18–20 (ĐL 11): Hợp chúng quốc Hoa Kỳ (Tự nhiên & Kinh tế)', lessonRef: 'Địa lí 11 · Hoa Kỳ', scope: 'country', focusCountryId: 'usa', center: [-98.5, 39.5], zoom: 3.3, pitch: 0, bearing: 0, enable3D: false, layers: ['vi-tri', 'dia-hinh', 'song-ngoi'], focusQuestion: 'Phân tích sự phân hóa địa hình từ Tây sang Đông và phân bố vùng nông nghiệp – công nghiệp Hoa Kỳ.', keyTakeaways: ['Miền Tây núi cao Coóc-đi-e, miền Trung đồng bằng rộng lớn, miền Đông núi già A-pa-lát và đồng bằng ven biển.'] },
  { id: 'l11-china', grade: 11, title: 'Bài 24–26 (ĐL 11): Trung Quốc (Phân hóa miền Đông – miền Tây)', lessonRef: 'Địa lí 11 · Trung Quốc', scope: 'country', focusCountryId: 'china', center: [104.2, 35.8], zoom: 3.4, pitch: 0, bearing: 0, enable3D: false, layers: ['vi-tri', 'dia-hinh', 'song-ngoi'], focusQuestion: 'So sánh điều kiện tự nhiên và phân bố dân cư – kinh tế giữa miền Tây và miền Đông Trung Quốc.', keyTakeaways: ['Miền Tây địa hình cao hiểm trở, giàu khoáng sản; miền Đông đồng bằng châu thổ phì nhiêu, tập trung >90% dân số.'] },
  { id: 'l10-thegioi', grade: 10, title: 'Chương 1–2 (ĐL 10): Hệ thống kinh vĩ tuyến, Châu lục, Đại dương & Bản đồ Thế giới', lessonRef: 'Địa lí 10 · Bản đồ & Trái Đất', scope: 'world', center: [28.0, 18.0], zoom: 1.75, pitch: 0, bearing: 0, enable3D: false, layers: ['vi-tri', 'song-ngoi', 'giao-thong'], focusQuestion: 'Xác định 6 châu lục, 4 đại dương lớn, các tuyến thương mại toàn cầu và vị trí múi giờ UTC+7 của Việt Nam.', keyTakeaways: ['Phép chiếu Web Mercator giữ nguyên góc phương hướng, kết hợp tính toán trắc địa Haversine chính xác.', 'Việt Nam nằm ở múi giờ số 7 (UTC+7), phía đông kinh tuyến gốc 0°.'] },
];

// =========================================================================
// 8. GEODESIC MEASUREMENT & LESSON MATCHING HELPERS
// =========================================================================
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0088;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function geodesicPolygonAreaKm2(pts: { lat: number; lon: number }[]): number {
  if (pts.length < 3) return 0;
  const R = 6371.0088;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const lon1 = (p1.lon * Math.PI) / 180;
    const lon2 = (p2.lon * Math.PI) / 180;
    const lat1 = (p1.lat * Math.PI) / 180;
    const lat2 = (p2.lat * Math.PI) / 180;
    area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((area * R * R) / 2);
}

export function matchLessonToPresetId(grade: 10 | 11 | 12, text: string): string {
  const lower = text.toLowerCase();
  if (grade === 10) return 'l10-thegioi';
  if (grade === 11) {
    if (lower.includes('đông nam á') || lower.includes('asean')) return 'l11-asean';
    if (lower.includes('hoa kỳ') || lower.includes('mỹ')) return 'l11-usa';
    if (lower.includes('trung quốc')) return 'l11-china';
    return 'l10-thegioi';
  }
  if (lower.includes('địa hình') || lower.includes('sông') || lower.includes('đồi núi')) return 'l12-diahinh';
  if (lower.includes('khí hậu') || lower.includes('gió mùa') || lower.includes('nhiệt đới')) return 'l12-khihau';
  if (lower.includes('vùng') || lower.includes('tây nguyên') || lower.includes('cửu long') || lower.includes('sông hồng') || lower.includes('đông nam bộ')) return 'l12-vungkinhte';
  if (lower.includes('giao thông') || lower.includes('du lịch') || lower.includes('đô thị')) return 'l12-giaothong';
  return 'l12-vitri';
}
