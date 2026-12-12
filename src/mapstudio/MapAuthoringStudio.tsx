import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import mammoth from 'mammoth';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  MapPin,
  Monitor,
  Plus,
  Redo2,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  Undo2,
  Upload,
  Volume2,
} from 'lucide-react';
import { VietnamMapLibre, ExtraMapMarker } from '../components/VietnamMapLibre';
import { db } from '../core/db';
import { GradeLevel } from '../core/types';
import { MapModeId } from '../data/vietnamMapData';
import { SpeechNarrationBar } from './SpeechNarrationBar';
import {
  AuthoringFeatureItem,
  GeorefControlPoint,
  MapAuthoringProject,
} from './types';

// =========================================================================
// SECURITY HELPERS: SANITIZE SVG & PARSE GIS FILES CLIENT-SIDE
// =========================================================================

function sanitizeSvgString(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/xlink:href\s*=\s*["']\s*javascript:[^"']*["']/gi, '');
}

function parseKmlToGeoJson(xmlText: string): FeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const placemarks = Array.from(doc.getElementsByTagName('Placemark'));
  const features: Feature[] = [];

  for (const pm of placemarks) {
    const name = pm.getElementsByTagName('name')[0]?.textContent?.trim() || 'Đối tượng KML';
    const desc = pm.getElementsByTagName('description')[0]?.textContent?.trim() || '';
    const coordNode = pm.getElementsByTagName('coordinates')[0];
    if (!coordNode?.textContent) continue;
    const pairs = coordNode.textContent
      .trim()
      .split(/\s+/)
      .map((token) => {
        const parts = token.split(',').map(Number);
        return [parts[0], parts[1]] as [number, number];
      })
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));

    if (pairs.length === 1) {
      features.push({
        type: 'Feature',
        properties: { name, description: desc },
        geometry: { type: 'Point', coordinates: pairs[0] },
      });
    } else if (pairs.length > 1) {
      const isPolygon = pm.getElementsByTagName('Polygon').length > 0;
      if (isPolygon && pairs.length >= 3) {
        const ring = [...pairs];
        if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) {
          ring.push(ring[0]);
        }
        features.push({
          type: 'Feature',
          properties: { name, description: desc },
          geometry: { type: 'Polygon', coordinates: [ring] },
        });
      } else {
        features.push({
          type: 'Feature',
          properties: { name, description: desc },
          geometry: { type: 'LineString', coordinates: pairs },
        });
      }
    }
  }
  return { type: 'FeatureCollection', features };
}

function parseGpxToGeoJson(xmlText: string): FeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const features: Feature[] = [];

  Array.from(doc.getElementsByTagName('wpt')).forEach((wpt, idx) => {
    const lat = Number(wpt.getAttribute('lat'));
    const lon = Number(wpt.getAttribute('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const name = wpt.getElementsByTagName('name')[0]?.textContent?.trim() || `Điểm GPX ${idx + 1}`;
    features.push({
      type: 'Feature',
      properties: { name },
      geometry: { type: 'Point', coordinates: [lon, lat] },
    });
  });

  const trkpts = Array.from(doc.getElementsByTagName('trkpt'))
    .map((pt) => [Number(pt.getAttribute('lon')), Number(pt.getAttribute('lat'))] as [number, number])
    .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (trkpts.length >= 2) {
    features.push({
      type: 'Feature',
      properties: { name: 'Tuyến GPX' },
      geometry: { type: 'LineString', coordinates: trkpts },
    });
  }
  return { type: 'FeatureCollection', features };
}

function parseCsvToGeoJson(csvText: string): FeatureCollection {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { type: 'FeatureCollection', features: [] };

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const latIdx = headers.findIndex((h) => ['lat', 'latitude', 'vido', 'vi_do'].includes(h));
  const lonIdx = headers.findIndex((h) => ['lon', 'lng', 'longitude', 'kinhdo', 'kinh_do'].includes(h));
  const nameIdx = headers.findIndex((h) => ['name', 'title', 'ten', 'diadanh', 'label'].includes(h));
  const descIdx = headers.findIndex((h) => ['desc', 'description', 'mota', 'note'].includes(h));

  if (latIdx === -1 || lonIdx === -1) {
    return { type: 'FeatureCollection', features: [] };
  }

  const features: Feature[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const lat = Number(cols[latIdx]);
    const lon = Number(cols[lonIdx]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    features.push({
      type: 'Feature',
      properties: {
        name: nameIdx >= 0 ? cols[nameIdx] || `Điểm ${i}` : `Điểm ${i}`,
        description: descIdx >= 0 ? cols[descIdx] || '' : '',
      },
      geometry: { type: 'Point', coordinates: [lon, lat] },
    });
  }
  return { type: 'FeatureCollection', features };
}

/**
 * Computes approximate RMSE (km) for >= 3 GCP control points via affine least squares.
 */
function computeGeorefRmseKm(points: GeorefControlPoint[]): number | undefined {
  if (points.length < 3) return undefined;
  // Simple linear regression lon = a0 + a1*x + a2*y, lat = b0 + b1*x + b2*y
  const n = points.length;
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  let slon = 0, sxlon = 0, sylon = 0;
  let slat = 0, sxlat = 0, sylat = 0;
  for (const p of points) {
    sx += p.xPct;
    sy += p.yPct;
    sxx += p.xPct * p.xPct;
    syy += p.yPct * p.yPct;
    sxy += p.xPct * p.yPct;
    slon += p.lon;
    sxlon += p.xPct * p.lon;
    sylon += p.yPct * p.lon;
    slat += p.lat;
    sxlat += p.xPct * p.lat;
    sylat += p.yPct * p.lat;
  }

  const solve3 = (A: number[][], b: number[]): number[] | null => {
    const M = A.map((row, i) => [...row, b[i]]);
    for (let i = 0; i < 3; i++) {
      let maxRow = i;
      for (let r = i + 1; r < 3; r++) {
        if (Math.abs(M[r][i]) > Math.abs(M[maxRow][i])) maxRow = r;
      }
      [M[i], M[maxRow]] = [M[maxRow], M[i]];
      if (Math.abs(M[i][i]) < 1e-10) return null;
      for (let r = i + 1; r < 3; r++) {
        const f = M[r][i] / M[i][i];
        for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c];
      }
    }
    const x = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let sum = M[i][3];
      for (let c = i + 1; c < 3; c++) sum -= M[i][c] * x[c];
      x[i] = sum / M[i][i];
    }
    return x;
  };

  const A = [
    [n, sx, sy],
    [sx, sxx, sxy],
    [sy, sxy, syy],
  ];
  const coeffLon = solve3(A, [slon, sxlon, sylon]);
  const coeffLat = solve3(A, [slat, sxlat, sylat]);
  if (!coeffLon || !coeffLat) return undefined;

  let sqErrKm = 0;
  for (const p of points) {
    const predLon = coeffLon[0] + coeffLon[1] * p.xPct + coeffLon[2] * p.yPct;
    const predLat = coeffLat[0] + coeffLat[1] * p.xPct + coeffLat[2] * p.yPct;
    const dLatKm = (predLat - p.lat) * 111.32;
    const dLonKm = (predLon - p.lon) * 111.32 * Math.cos((p.lat * Math.PI) / 180);
    sqErrKm += dLatKm * dLatKm + dLonKm * dLonKm;
  }
  return Math.round(Math.sqrt(sqErrKm / n) * 10) / 10;
}

const SYMBOL_CATALOG: { id: AuthoringFeatureItem['symbolType']; label: string; glyph: string }[] = [
  { id: 'city', label: 'Đô thị / Thành phố', glyph: '●' },
  { id: 'peak', label: 'Đỉnh núi / Địa hình', glyph: '▲' },
  { id: 'port', label: 'Cảng biển / Hàng hải', glyph: '⚓' },
  { id: 'industry', label: 'Trung tâm công nghiệp', glyph: '⚙' },
  { id: 'agriculture', label: 'Nông nghiệp chuyên canh', glyph: '❖' },
  { id: 'mineral', label: 'Khoáng sản / Năng lượng', glyph: '◆' },
  { id: 'heritage', label: 'Di sản / Du lịch', glyph: '★' },
  { id: 'island', label: 'Đảo & Quần đảo', glyph: '◎' },
  { id: 'wind', label: 'Hướng gió / Khí hậu', glyph: '➤' },
  { id: 'river', label: 'Sông ngòi / Thủy điện', glyph: '≈' },
  { id: 'custom', label: 'Ký hiệu tùy chỉnh', glyph: '✦' },
];

function createBlankProject(): MapAuthoringProject {
  const now = new Date().toISOString();
  return {
    id: `proj-${Date.now()}`,
    title: 'Bản đồ tương tác bài học mới',
    grade: 12,
    textbookSeries: 'Kết nối tri thức với cuộc sống (GDPT 2018)',
    chapter: 'Địa lí tự nhiên Việt Nam',
    lesson: 'Bài 1: Vị trí địa lí và phạm vi lãnh thổ',
    objectives: 'Học sinh định vị được các đối tượng địa lí trọng điểm và phân tích mối quan hệ không gian.',
    requiredOutcomes: 'Đọc đúng tọa độ, nhận diện lãnh thổ đất liền và biển đảo Việt Nam.',
    description: 'Bản đồ học liệu tương tác do giáo viên thiết kế trên GEO MAP STUDIO.',
    folder: 'Bản đồ bài giảng của tôi',
    favorite: false,
    baseMethod: 'verified-map',
    baseAtlasScope: 'vietnam',
    baseMapMode: 'physical',
    baseEnabledLayers: ['vi-tri', 'bien-dao', 'dia-hinh', 'song-ngoi'],
    georefPoints: [],
    features: [
      {
        id: 'feat-init-1',
        kind: 'point',
        title: 'Thủ đô Hà Nội',
        symbolType: 'city',
        color: '#dc2626',
        size: 16,
        coords: [[105.8542, 21.0285]],
        content: {
          description: 'Trung tâm chính trị, văn hóa và khoa học lớn của cả nước tại Đồng bằng sông Hồng.',
          curriculumLink: 'Địa lí 12 – Bài 1 & Vùng Đồng bằng sông Hồng',
          question: 'Thủ đô Hà Nội nằm ở vùng kinh tế – xã hội nào của Việt Nam?',
          questionType: 'short-answer',
          answer: 'Đồng bằng sông Hồng',
          solution: 'Hà Nội nằm ở trung tâm Đồng bằng sông Hồng, bên dòng sông Hồng.',
          points: 10,
          source: 'SGK Địa lí 12 (Kết nối tri thức)',
          dataYear: '2024',
        },
      },
    ],
    activityConfig: {
      type: 'free-explore',
      totalPoints: 100,
      timeLimitMinutes: 15,
      maxAttempts: 3,
      passingScorePct: 70,
      graded: false,
    },
    checklist: {
      placeNamesVerified: false,
      coordsVerified: false,
      sovereigntyVerified: false,
      sourcesCited: false,
      answersChecked: false,
      offlineChecked: false,
    },
    reviewStatus: 'Bản nháp',
    createdAt: now,
    updatedAt: now,
  };
}

interface MapAuthoringStudioProps {
  initialProject?: MapAuthoringProject | null;
  onSavedProject?: (project: MapAuthoringProject) => void;
  onOpenExport?: (project: MapAuthoringProject) => void;
  onOpenMyMaps?: () => void;
}

const MapAuthoringStudio: React.FC<MapAuthoringStudioProps> = ({
  initialProject,
  onSavedProject,
  onOpenExport,
  onOpenMyMaps,
}) => {
  const [project, setProject] = useState<MapAuthoringProject>(() =>
    initialProject ? structuredClone(initialProject) : createBlankProject()
  );
  const [historyPast, setHistoryPast] = useState<MapAuthoringProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<MapAuthoringProject[]>([]);

  const [activeStep, setActiveStep] = useState<number>(1);
  const [previewMode, setPreviewMode] = useState<'edit' | 'student' | 'mobile' | 'present-16-9' | '3d'>('edit');
  const [activeTool, setActiveTool] = useState<AuthoringFeatureItem['kind']>('point');
  const [activeSymbol, setActiveSymbol] = useState<AuthoringFeatureItem['symbolType']>('city');
  const [activeColor, setActiveColor] = useState<string>('#dc2626');
  const [draftVertices, setDraftVertices] = useState<[number, number][]>([]);
  const [draftRelVertices, setDraftRelVertices] = useState<{ xPct: number; yPct: number }[]>([]);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(
    initialProject?.features[0]?.id ?? 'feat-init-1'
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Student preview interactive answer state
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [studentChecked, setStudentChecked] = useState<Record<string, boolean>>({});

  // Sync if user switches initialProject from My Maps
  useEffect(() => {
    if (initialProject) {
      setProject(structuredClone(initialProject));
      setSelectedFeatureId(initialProject.features[0]?.id ?? null);
      setHistoryPast([]);
      setHistoryFuture([]);
      setDraftVertices([]);
      setDraftRelVertices([]);
    }
  }, [initialProject]);

  const commitChange = useCallback((updater: (prev: MapAuthoringProject) => MapAuthoringProject) => {
    setProject((prev) => {
      const next = updater(prev);
      setHistoryPast((past) => [...past.slice(-24), prev]);
      setHistoryFuture([]);
      return { ...next, updatedAt: new Date().toISOString() };
    });
  }, []);

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryFuture((f) => [project, ...f]);
    setHistoryPast((p) => p.slice(0, -1));
    setProject(previous);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryPast((p) => [...p, project]);
    setHistoryFuture((f) => f.slice(1));
    setProject(next);
  };

  const selectedFeature = useMemo(
    () => project.features.find((f) => f.id === selectedFeatureId) ?? null,
    [project.features, selectedFeatureId]
  );

  const allChecklistDone = useMemo(() => {
    const c = project.checklist;
    return (
      c.placeNamesVerified &&
      c.coordsVerified &&
      c.sovereigntyVerified &&
      c.sourcesCited &&
      c.answersChecked &&
      c.offlineChecked
    );
  }, [project.checklist]);

  const handleSaveProject = async (asVerified?: boolean) => {
    if (asVerified && !allChecklistDone) {
      setStatusMessage('Chưa thể kiểm duyệt: Vui lòng hoàn tất đủ 6 mục kiểm tra ở Bước 8.');
      setActiveStep(8);
      return;
    }
    const toSave: MapAuthoringProject = {
      ...project,
      reviewStatus: asVerified ? 'Đã kiểm duyệt' : project.reviewStatus,
      updatedAt: new Date().toISOString(),
    };
    setProject(toSave);
    try {
      await db.mapProjects.put(toSave);
      setStatusMessage(
        asVerified
          ? `Đã kiểm duyệt và lưu "${toSave.title}" vào Kho bản đồ của tôi.`
          : `Đã lưu bản nháp "${toSave.title}" vào IndexedDB trên thiết bị.`
      );
      onSavedProject?.(toSave);
    } catch {
      setStatusMessage('Không thể lưu vào bộ nhớ cục bộ (kiểm tra dung lượng ảnh/âm thanh đính kèm).');
    }
  };

  // =========================================================================
  // DOCUMENT & GIS FILE IMPORTER (DOCX, PDF, GEOJSON, KML, GPX, CSV, IMAGES)
  // =========================================================================
  const handleImportDocumentOrGis = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

    try {
      if (ext === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer });
        const text = res.value.trim().slice(0, 4000);
        commitChange((prev) => ({
          ...prev,
          importedDocSummary: `[Word: ${file.name}]\n${text}`,
          description: prev.description || text.slice(0, 320),
        }));
        setStatusMessage(`Đã trích xuất nội dung văn bản từ tệp Word "${file.name}".`);
      } else if (ext === 'pdf') {
        const buffer = await file.arrayBuffer();
        const raw = new TextDecoder('latin1').decode(buffer);
        const matches = raw.match(/\(([^()]{4,140})\)/g) ?? [];
        const extracted = matches
          .map((m) => m.slice(1, -1))
          .filter((s) => /[a-zA-Z0-9]/.test(s))
          .slice(0, 60)
          .join(' ');
        commitChange((prev) => ({
          ...prev,
          importedDocSummary: extracted
            ? `[PDF: ${file.name}]\n${extracted}`
            : `[PDF: ${file.name}] Tệp PDF dạng ảnh quét/nén luồng — hãy nhập thêm mô tả trực tiếp hoặc tải ảnh bản đồ ở Cách C.`,
        }));
        setStatusMessage(`Đã tiếp nhận tệp PDF "${file.name}".`);
      } else if (['geojson', 'json', 'kml', 'gpx', 'csv'].includes(ext)) {
        const txt = await file.text();
        let fc: FeatureCollection = { type: 'FeatureCollection', features: [] };
        if (ext === 'geojson' || ext === 'json') {
          const parsed = JSON.parse(txt);
          if (parsed?.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
            fc = parsed;
          }
        } else if (ext === 'kml') {
          fc = parseKmlToGeoJson(txt);
        } else if (ext === 'gpx') {
          fc = parseGpxToGeoJson(txt);
        } else if (ext === 'csv') {
          fc = parseCsvToGeoJson(txt);
        }

        const importedPoints: AuthoringFeatureItem[] = [];
        fc.features.slice(0, 25).forEach((f, idx) => {
          if (f.geometry?.type === 'Point') {
            const [lon, lat] = f.geometry.coordinates;
            if (Number.isFinite(lon) && Number.isFinite(lat)) {
              importedPoints.push({
                id: `imp-${Date.now()}-${idx}`,
                kind: 'point',
                title: String(f.properties?.name || f.properties?.title || `Điểm GIS ${idx + 1}`),
                symbolType: 'custom',
                color: '#0284c7',
                size: 14,
                coords: [[lon, lat]],
                content: {
                  description: String(f.properties?.description || `Nhập từ tệp ${file.name}`),
                  source: file.name,
                },
              });
            }
          }
        });

        commitChange((prev) => ({
          ...prev,
          baseMethod: 'gis-upload',
          importedGeoJsonStr: JSON.stringify(fc),
          features: [...prev.features, ...importedPoints],
        }));
        setStatusMessage(
          `Đã nhập ${fc.features.length} đối tượng GIS từ "${file.name}" (${importedPoints.length} điểm tương tác).`
        );
      } else if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) {
        if (ext === 'svg') {
          const rawSvg = await file.text();
          const cleanSvg = sanitizeSvgString(rawSvg);
          const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cleanSvg)}`;
          commitChange((prev) => ({
            ...prev,
            baseMethod: 'textbook-image',
            baseImageDataUrl: dataUrl,
            baseImageName: file.name,
          }));
          setStatusMessage(`Đã làm sạch mã an toàn và nạp nền ảnh SVG "${file.name}" (Cách C).`);
        } else {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || '');
            commitChange((prev) => ({
              ...prev,
              baseMethod: 'textbook-image',
              baseImageDataUrl: dataUrl,
              baseImageName: file.name,
            }));
            setStatusMessage(`Đã nạp ảnh bản đồ nền "${file.name}" theo hệ tọa độ tương đối % (Cách C).`);
          };
          reader.readAsDataURL(file);
        }
      } else {
        setStatusMessage(`Định dạng .${ext} chưa hỗ trợ. Hãy chọn DOCX, PDF, GeoJSON, KML, GPX, CSV hoặc ảnh PNG/JPG/WebP/SVG.`);
      }
    } catch {
      setStatusMessage(`Lỗi đọc tệp "${file.name}". Vui lòng kiểm tra cấu trúc tệp hợp lệ.`);
    }
    e.target.value = '';
  };

  // =========================================================================
  // INTERACTIVE CANVAS CLICK HANDLERS (MAP OR RELATIVE % IMAGE)
  // =========================================================================
  const handleMapCoordClick = useCallback(
    (pt: { lat: number; lon: number }) => {
      if (previewMode !== 'edit') return;

      if (activeTool === 'line' || activeTool === 'polygon') {
        setDraftVertices((prev) => [...prev, [pt.lon, pt.lat]]);
        return;
      }

      const newId = `feat-${Date.now()}`;
      const newFeature: AuthoringFeatureItem = {
        id: newId,
        kind: activeTool,
        title: `${SYMBOL_CATALOG.find((s) => s.id === activeSymbol)?.label ?? 'Điểm'} #${project.features.length + 1}`,
        symbolType: activeSymbol,
        color: activeColor,
        size: 16,
        coords: [[pt.lon, pt.lat]],
        content: {
          description: `Tọa độ địa lí: ${pt.lat.toFixed(4)}°B, ${pt.lon.toFixed(4)}°Đ. Nhập nội dung bài học ở bảng bên phải.`,
          source: 'Giáo viên biên soạn trên GEO MAP STUDIO',
          dataYear: '2026',
        },
      };
      commitChange((prev) => ({
        ...prev,
        features: [...prev.features, newFeature],
      }));
      setSelectedFeatureId(newId);
    },
    [previewMode, activeTool, activeSymbol, activeColor, project.features.length, commitChange]
  );

  const handleImageCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (previewMode !== 'edit') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;

    if (activeStep === 3) {
      // Adding GCP control point in Step 3
      const gcp: GeorefControlPoint = {
        id: `gcp-${Date.now()}`,
        label: `GCP ${project.georefPoints.length + 1}`,
        xPct,
        yPct,
        lon: 105.85,
        lat: 21.03,
      };
      commitChange((prev) => {
        const nextGcps = [...prev.georefPoints, gcp];
        return {
          ...prev,
          georefPoints: nextGcps,
          georefRmseKm: computeGeorefRmseKm(nextGcps),
        };
      });
      return;
    }

    if (activeTool === 'line' || activeTool === 'polygon') {
      setDraftRelVertices((prev) => [...prev, { xPct, yPct }]);
      return;
    }

    const newId = `feat-${Date.now()}`;
    const newFeature: AuthoringFeatureItem = {
      id: newId,
      kind: activeTool,
      title: `Điểm ảnh #${project.features.length + 1}`,
      symbolType: activeSymbol,
      color: activeColor,
      size: 16,
      relativePoints: [{ xPct, yPct }],
      content: {
        description: `Vị trí tương đối trên ảnh bản đồ SGK: (${xPct}%, ${yPct}%).`,
        source: project.baseImageName || 'Ảnh bản đồ SGK',
      },
    };
    commitChange((prev) => ({
      ...prev,
      features: [...prev.features, newFeature],
    }));
    setSelectedFeatureId(newId);
  };

  const finalizeDraftShape = () => {
    if (project.baseMethod === 'textbook-image') {
      if (draftRelVertices.length < 2) return;
      const newId = `feat-${Date.now()}`;
      const newFeat: AuthoringFeatureItem = {
        id: newId,
        kind: activeTool,
        title: `${activeTool === 'polygon' ? 'Vùng' : 'Tuyến'} #${project.features.length + 1}`,
        symbolType: activeSymbol,
        color: activeColor,
        size: 14,
        relativePoints: draftRelVertices,
        content: {
          description: `Đối tượng ${activeTool === 'polygon' ? 'vùng' : 'tuyến'} gồm ${draftRelVertices.length} đỉnh trên ảnh bản đồ.`,
        },
      };
      commitChange((prev) => ({ ...prev, features: [...prev.features, newFeat] }));
      setDraftRelVertices([]);
      setSelectedFeatureId(newId);
      return;
    }

    if (draftVertices.length < 2) return;
    const newId = `feat-${Date.now()}`;
    const newFeat: AuthoringFeatureItem = {
      id: newId,
      kind: activeTool,
      title: `${activeTool === 'polygon' ? 'Vùng khoanh' : 'Tuyến đường'} #${project.features.length + 1}`,
      symbolType: activeSymbol,
      color: activeColor,
      size: 14,
      coords: draftVertices,
      content: {
        description: `Đối tượng ${activeTool === 'polygon' ? 'vùng' : 'đường'} gồm ${draftVertices.length} điểm tọa độ WGS84.`,
      },
    };
    commitChange((prev) => ({ ...prev, features: [...prev.features, newFeat] }));
    setDraftVertices([]);
    setSelectedFeatureId(newId);
  };

  // Feature content updater
  const updateSelectedFeature = (updater: (f: AuthoringFeatureItem) => AuthoringFeatureItem) => {
    if (!selectedFeatureId) return;
    commitChange((prev) => ({
      ...prev,
      features: prev.features.map((f) => (f.id === selectedFeatureId ? updater(f) : f)),
    }));
  };

  const handleUploadFeatureMedia = (kind: 'image' | 'audio', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedFeatureId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      updateSelectedFeature((f) => ({
        ...f,
        content:
          kind === 'image'
            ? { ...f.content, imageDataUrl: dataUrl, imageCaption: f.content.imageCaption || file.name }
            : { ...f.content, audioDataUrl: dataUrl, audioName: file.name },
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Build ExtraMapMarkers + ExtraGeoJson for VietnamMapLibre
  const mapMarkers: ExtraMapMarker[] = useMemo(() => {
    if (project.baseMethod === 'textbook-image') return [];
    const list: ExtraMapMarker[] = [];
    project.features.forEach((f, idx) => {
      if (!f.coords?.length) return;
      const [lon, lat] = f.coords[0];
      const glyph = SYMBOL_CATALOG.find((s) => s.id === f.symbolType)?.glyph ?? `${idx + 1}`;
      list.push({
        id: f.id,
        badge: glyph,
        label: f.title,
        lat,
        lon,
        color: f.color,
        showLabel: f.kind === 'label' || f.id === selectedFeatureId || previewMode === 'edit',
        isSelected: f.id === selectedFeatureId,
        onClick: () => setSelectedFeatureId(f.id),
      });
    });
    draftVertices.forEach((v, idx) => {
      list.push({
        id: `draft-${idx}`,
        badge: `${idx + 1}`,
        lat: v[1],
        lon: v[0],
        color: '#f59e0b',
      });
    });
    return list;
  }, [project.baseMethod, project.features, selectedFeatureId, previewMode, draftVertices]);

  const mapOverlayGeoJson: FeatureCollection | null = useMemo(() => {
    const features: Feature[] = [];
    if (project.importedGeoJsonStr) {
      try {
        const parsed = JSON.parse(project.importedGeoJsonStr) as FeatureCollection;
        if (Array.isArray(parsed.features)) features.push(...parsed.features);
      } catch {
        // ignore invalid json
      }
    }
    project.features.forEach((f) => {
      if (!f.coords || f.coords.length < 2) return;
      if (f.kind === 'line') {
        const feat: Feature<LineString> = {
          type: 'Feature',
          properties: { color: f.color, name: f.title },
          geometry: { type: 'LineString', coordinates: f.coords },
        };
        features.push(feat);
      } else if (f.kind === 'polygon' && f.coords.length >= 3) {
        const ring = [...f.coords, f.coords[0]];
        const feat: Feature<Polygon> = {
          type: 'Feature',
          properties: { color: f.color, name: f.title },
          geometry: { type: 'Polygon', coordinates: [ring] },
        };
        features.push(feat);
      }
    });
    if (draftVertices.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { color: '#f59e0b' },
        geometry: { type: 'LineString', coordinates: draftVertices },
      });
    }
    return features.length > 0 ? { type: 'FeatureCollection', features } : null;
  }, [project.importedGeoJsonStr, project.features, draftVertices]);

  const enabledLayersSet = useMemo(() => new Set(project.baseEnabledLayers), [project.baseEnabledLayers]);

  const STEP_LABELS = [
    { n: 1, title: '1. Bài học' },
    { n: 2, title: '2. Nhập dữ liệu' },
    { n: 3, title: '3. Nền bản đồ' },
    { n: 4, title: '4. Đối tượng' },
    { n: 5, title: '5. Nội dung & Câu hỏi' },
    { n: 6, title: '6. Hoạt động' },
    { n: 7, title: '7. Xem trước' },
    { n: 8, title: '8. Kiểm duyệt' },
  ];

  return (
    <div className="space-y-4">
      {/* Studio Top Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Trình tạo bản đồ tương tác không cần lập trình
            </h2>
            <p className="text-[15px] text-slate-600">
              Dự án hiện tại: <strong className="text-slate-900">{project.title}</strong> · Trạng thái:{' '}
              <strong className={project.reviewStatus === 'Đã kiểm duyệt' ? 'text-emerald-700' : 'text-amber-700'}>
                {project.reviewStatus}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const fresh = createBlankProject();
                setProject(fresh);
                setSelectedFeatureId(fresh.features[0]?.id ?? null);
                setHistoryPast([]);
                setHistoryFuture([]);
                setStatusMessage('Đã tạo dự án bản đồ mới.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              Tạo mới
            </button>
            {onOpenMyMaps && (
              <button
                type="button"
                onClick={onOpenMyMaps}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FolderOpen className="h-4 w-4" />
                Mở từ Kho
              </button>
            )}
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              title="Hoàn tác"
            >
              <Undo2 className="h-4 w-4" />
              Hoàn tác
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              title="Làm lại"
            >
              <Redo2 className="h-4 w-4" />
              Làm lại
            </button>
            <button
              type="button"
              onClick={() => handleSaveProject(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-[15px] font-bold text-white hover:bg-sky-800"
            >
              <Save className="h-4 w-4" />
              Lưu bản đồ
            </button>
            {onOpenExport && (
              <button
                type="button"
                onClick={async () => {
                  await handleSaveProject(false);
                  onOpenExport(project);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-[15px] font-bold text-white hover:bg-emerald-800"
              >
                <Download className="h-4 w-4" />
                Xuất HTML / SCORM
              </button>
            )}
          </div>
        </div>

        {/* 8-Step Bar */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          {STEP_LABELS.map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => {
                setActiveStep(s.n);
                if (s.n === 7) setPreviewMode('student');
                else if (previewMode !== 'edit') setPreviewMode('edit');
              }}
              className={`rounded-xl px-3.5 py-2 text-[15px] font-semibold transition ${
                activeStep === s.n
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>

        {statusMessage && (
          <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-[15px] font-medium text-sky-900">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Main 3-Column / Responsive Studio Body */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT PANEL: STEP CONTROLS */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-4">
          {/* STEP 1: METADATA */}
          {activeStep === 1 && (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-slate-900">Bước 1: Thiết lập thông tin bài học</h3>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Tên bản đồ tương tác</label>
                <input
                  type="text"
                  value={project.title}
                  onChange={(e) => commitChange((p) => ({ ...p, title: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700">Khối lớp</label>
                  <select
                    value={project.grade}
                    onChange={(e) => commitChange((p) => ({ ...p, grade: Number(e.target.value) as GradeLevel }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                  >
                    <option value={10}>Địa lí 10</option>
                    <option value={11}>Địa lí 11</option>
                    <option value={12}>Địa lí 12</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700">Thư mục lưu</label>
                  <input
                    type="text"
                    value={project.folder}
                    onChange={(e) => commitChange((p) => ({ ...p, folder: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Bộ sách / Chương</label>
                <input
                  type="text"
                  value={project.chapter}
                  onChange={(e) => commitChange((p) => ({ ...p, chapter: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Bài học cụ thể</label>
                <input
                  type="text"
                  value={project.lesson}
                  onChange={(e) => commitChange((p) => ({ ...p, lesson: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Yêu cầu cần đạt (GDPT 2018)</label>
                <textarea
                  rows={3}
                  value={project.requiredOutcomes}
                  onChange={(e) => commitChange((p) => ({ ...p, requiredOutcomes: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                />
              </div>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Mô tả ngắn</label>
                <textarea
                  rows={2}
                  value={project.description}
                  onChange={(e) => commitChange((p) => ({ ...p, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                />
              </div>
            </div>
          )}

          {/* STEP 2: IMPORT DOCUMENTS, IMAGES, GIS */}
          {activeStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Bước 2: Nhập tài liệu &amp; Dữ liệu GIS</h3>
              <p className="text-[15px] text-slate-600">
                Hỗ trợ trực tiếp ngay trên trình duyệt (100% offline): <strong>Word (.docx)</strong>,{' '}
                <strong>PDF</strong>, ảnh bản đồ SGK (<strong>PNG, JPG, WebP, SVG</strong> – tự lọc mã độc) và dữ liệu
                không gian (<strong>GeoJSON, KML, GPX, CSV</strong> có cột lat/lon).
              </p>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-400 bg-sky-50/60 p-6 text-center hover:bg-sky-50">
                <Upload className="h-8 w-8 text-sky-700" />
                <span className="mt-2 text-[15px] font-bold text-sky-900">Chọn tệp từ máy tính để nhập</span>
                <span className="mt-1 text-[15px] text-slate-600">.docx, .pdf, .geojson, .kml, .gpx, .csv, .png, .jpg, .svg</span>
                <input
                  type="file"
                  accept=".docx,.pdf,.geojson,.json,.kml,.gpx,.csv,.png,.jpg,.jpeg,.webp,.svg"
                  onChange={handleImportDocumentOrGis}
                  className="hidden"
                />
              </label>

              {project.importedDocSummary && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-[15px] font-bold text-slate-800">
                    <FileText className="h-4 w-4 text-sky-700" />
                    Văn bản đã trích xuất:
                  </div>
                  <p className="mt-1.5 max-h-40 overflow-y-auto whitespace-pre-wrap text-[15px] text-slate-700">
                    {project.importedDocSummary}
                  </p>
                </div>
              )}

              {project.importedGeoJsonStr && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[15px] text-emerald-900">
                  Đã nạp lớp dữ liệu không gian vector GIS và hiển thị trực tiếp trên bản đồ!
                </div>
              )}
            </div>
          )}

          {/* STEP 3: BASE MAP METHODS A / B / C + GCP GEOREF */}
          {activeStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Bước 3: Chọn 1 trong 3 cách dựng nền</h3>
              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'verified-map',
                      title: 'Cách A: Dùng nền bản đồ chuẩn hóa có sẵn',
                      desc: 'Sử dụng bản đồ Việt Nam (có Hoàng Sa – Trường Sa) hoặc Thế giới 2D và địa hình 3D.',
                    },
                    {
                      id: 'gis-upload',
                      title: 'Cách B: Dữ liệu GIS vector (GeoJSON/KML/GPX/CSV)',
                      desc: 'Chồng lớp dữ liệu không gian thực tế do giáo viên tải lên.',
                    },
                    {
                      id: 'textbook-image',
                      title: 'Cách C: Ảnh bản đồ SGK / Phiếu bài tập',
                      desc: 'Gắn điểm tương tác theo tọa độ phần trăm tương đối (%) – KHÔNG bịa tọa độ địa lí.',
                    },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => commitChange((p) => ({ ...p, baseMethod: m.id }))}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      project.baseMethod === m.id
                        ? 'border-sky-600 bg-sky-50 ring-2 ring-sky-200'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-[15px] font-bold text-slate-900">{m.title}</div>
                    <div className="mt-0.5 text-[15px] text-slate-600">{m.desc}</div>
                  </button>
                ))}
              </div>

              {project.baseMethod !== 'textbook-image' ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700">Phạm vi bản đồ nền</label>
                    <select
                      value={project.baseAtlasScope}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          baseAtlasScope: e.target.value as 'vietnam' | 'world',
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                    >
                      <option value="vietnam">Việt Nam &amp; Biển Đông (đầy đủ Hoàng Sa – Trường Sa)</option>
                      <option value="world">Bản đồ Thế giới (Natural Earth 1:50m)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700">Chủ đề nền hiển thị</label>
                    <select
                      value={project.baseMapMode}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          baseMapMode: e.target.value as MapModeId,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                    >
                      <option value="physical">Địa hình – Tự nhiên (Hypsometric)</option>
                      <option value="administrative">Hành chính &amp; 6 vùng kinh tế</option>
                      <option value="terrain-3d">Địa hình 3D</option>
                      <option value="heritage">Di sản &amp; Văn hóa</option>
                      <option value="lesson">Bản đồ theo bài học</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                  <div className="text-[15px] font-bold text-amber-950">Nắn tọa độ ảnh tùy chọn (GCP Control Points)</div>
                  <p className="text-[15px] text-slate-700">
                    Khi đang ở Bước 3, nhấp vào ảnh bên phải để đặt điểm khống chế GCP rồi nhập Kinh/Vĩ độ thực để hệ thống tự tính sai số <strong>RMSE (km)</strong>.
                  </p>
                  {project.georefRmseKm !== undefined && (
                    <div className="rounded-lg bg-white px-3 py-2 text-[15px] font-bold text-emerald-800">
                      Sai số nắn tọa độ RMSE hiện tại: {project.georefRmseKm} km ({project.georefPoints.length} điểm GCP)
                    </div>
                  )}
                  <div className="max-h-40 space-y-2 overflow-y-auto">
                    {project.georefPoints.map((g) => (
                      <div key={g.id} className="grid grid-cols-3 items-center gap-1.5 rounded-lg bg-white p-2 text-[15px]">
                        <span className="font-semibold">
                          {g.label} ({g.xPct}%, {g.yPct}%)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={g.lat}
                          onChange={(e) =>
                            commitChange((p) => {
                              const next = p.georefPoints.map((x) =>
                                x.id === g.id ? { ...x, lat: Number(e.target.value) } : x
                              );
                              return { ...p, georefPoints: next, georefRmseKm: computeGeorefRmseKm(next) };
                            })
                          }
                          className="rounded border border-slate-300 px-2 py-1"
                          placeholder="Vĩ độ"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={g.lon}
                          onChange={(e) =>
                            commitChange((p) => {
                              const next = p.georefPoints.map((x) =>
                                x.id === g.id ? { ...x, lon: Number(e.target.value) } : x
                              );
                              return { ...p, georefPoints: next, georefRmseKm: computeGeorefRmseKm(next) };
                            })
                          }
                          className="rounded border border-slate-300 px-2 py-1"
                          placeholder="Kinh độ"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: DESIGN INTERACTIVE FEATURES & SYMBOLS */}
          {activeStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Bước 4: Đặt đối tượng &amp; Ký hiệu địa lí</h3>
              <p className="text-[15px] text-slate-600">
                Chọn loại đối tượng, ký hiệu và màu sắc bên dưới rồi <strong>nhấp trực tiếp lên bản đồ bên phải</strong>.
              </p>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'point', label: 'Điểm' },
                    { id: 'symbol', label: 'Ký hiệu' },
                    { id: 'label', label: 'Nhãn chữ' },
                    { id: 'line', label: 'Đường/Tuyến' },
                    { id: 'polygon', label: 'Khoanh vùng' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTool(t.id);
                      setDraftVertices([]);
                      setDraftRelVertices([]);
                    }}
                    className={`rounded-xl px-3.5 py-2 text-[15px] font-semibold ${
                      activeTool === t.id
                        ? 'bg-sky-700 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(activeTool === 'line' || activeTool === 'polygon') && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-[15px]">
                  <div>
                    Đã chấm{' '}
                    <strong>
                      {project.baseMethod === 'textbook-image' ? draftRelVertices.length : draftVertices.length}
                    </strong>{' '}
                    đỉnh trên bản đồ.
                  </div>
                  <button
                    type="button"
                    onClick={finalizeDraftShape}
                    className="mt-2 rounded-lg bg-amber-600 px-3.5 py-2 text-[15px] font-bold text-white hover:bg-amber-700"
                  >
                    Hoàn tất {activeTool === 'polygon' ? 'vùng khoanh' : 'tuyến đường'}
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Thư viện ký hiệu địa lí</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {SYMBOL_CATALOG.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => setActiveSymbol(sym.id)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[15px] ${
                        activeSymbol === sym.id
                          ? 'border-sky-600 bg-sky-50 font-bold text-sky-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-lg">{sym.glyph}</span>
                      <span className="leading-tight">{sym.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Màu nổi bật</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {['#dc2626', '#0284c7', '#059669', '#d97706', '#7c3aed', '#0f172a'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setActiveColor(c)}
                      className={`h-8 w-8 rounded-full border-2 ${
                        activeColor === c ? 'border-slate-900 scale-110' : 'border-white shadow'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Chọn màu ${c}`}
                    />
                  ))}
                </div>
              </div>

              {/* Feature List */}
              <div className="border-t border-slate-200 pt-3">
                <div className="text-[15px] font-bold text-slate-900">
                  Danh sách đối tượng ({project.features.length})
                </div>
                <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
                  {project.features.map((f) => (
                    <div
                      key={f.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[15px] ${
                        f.id === selectedFeatureId
                          ? 'border-sky-500 bg-sky-50 font-bold text-sky-950'
                          : 'border-slate-200 bg-white text-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedFeatureId(f.id)}
                        className="flex-1 text-left"
                      >
                        {f.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          commitChange((p) => ({
                            ...p,
                            features: p.features.filter((x) => x.id !== f.id),
                          }));
                          if (selectedFeatureId === f.id) setSelectedFeatureId(null);
                        }}
                        className="text-rose-600 hover:text-rose-800"
                        title="Xóa đối tượng"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: FEATURE RICH CONTENT & QUESTIONS */}
          {activeStep === 5 && (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-slate-900">Bước 5: Nội dung &amp; Câu hỏi đối tượng</h3>
              {!selectedFeature ? (
                <p className="rounded-xl bg-slate-50 p-4 text-[15px] text-slate-600">
                  Nhấp vào một đối tượng trên bản đồ (hoặc tạo ở Bước 4) để gắn văn bản, ảnh, âm thanh và câu hỏi.
                </p>
              ) : (
                <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700">Tên đối tượng</label>
                    <input
                      type="text"
                      value={selectedFeature.title}
                      onChange={(e) => updateSelectedFeature((f) => ({ ...f, title: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-[15px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700">Nội dung thuyết minh</label>
                    <textarea
                      rows={3}
                      value={selectedFeature.content.description}
                      onChange={(e) =>
                        updateSelectedFeature((f) => ({
                          ...f,
                          content: { ...f.content, description: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-[15px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-100">
                      <ImageIcon className="h-4 w-4" />
                      Ảnh đính kèm
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadFeatureMedia('image', e)}
                        className="hidden"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-100">
                      <Volume2 className="h-4 w-4" />
                      Âm thanh đọc
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => handleUploadFeatureMedia('audio', e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {selectedFeature.content.imageDataUrl && (
                    <img
                      src={selectedFeature.content.imageDataUrl}
                      alt={selectedFeature.title}
                      className="max-h-32 w-full rounded-lg object-cover"
                    />
                  )}
                  <div>
                    <label className="block text-[15px] font-semibold text-slate-700">Bảng số liệu / Công thức</label>
                    <input
                      type="text"
                      value={selectedFeature.content.dataTableText ?? ''}
                      onChange={(e) =>
                        updateSelectedFeature((f) => ({
                          ...f,
                          content: { ...f.content, dataTableText: e.target.value },
                        }))
                      }
                      placeholder="VD: Diện tích 331.212 km²; dân số 100,3 triệu người (Niên giám 2023)"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-[15px]"
                    />
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                    <div className="text-[15px] font-bold text-indigo-950">Câu hỏi tương tác gắn vào điểm này</div>
                    <input
                      type="text"
                      value={selectedFeature.content.question ?? ''}
                      onChange={(e) =>
                        updateSelectedFeature((f) => ({
                          ...f,
                          content: { ...f.content, question: e.target.value },
                        }))
                      }
                      placeholder="Nhập câu hỏi kiểm tra học sinh..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={selectedFeature.content.answer ?? ''}
                        onChange={(e) =>
                          updateSelectedFeature((f) => ({
                            ...f,
                            content: { ...f.content, answer: e.target.value },
                          }))
                        }
                        placeholder="Đáp án đúng"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                      />
                      <input
                        type="number"
                        value={selectedFeature.content.points ?? 10}
                        onChange={(e) =>
                          updateSelectedFeature((f) => ({
                            ...f,
                            content: { ...f.content, points: Number(e.target.value) },
                          }))
                        }
                        placeholder="Điểm"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                      />
                    </div>
                    <input
                      type="text"
                      value={selectedFeature.content.solution ?? ''}
                      onChange={(e) =>
                        updateSelectedFeature((f) => ({
                          ...f,
                          content: { ...f.content, solution: e.target.value },
                        }))
                      }
                      placeholder="Giải thích khoa học..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={selectedFeature.content.source ?? ''}
                      onChange={(e) =>
                        updateSelectedFeature((f) => ({
                          ...f,
                          content: { ...f.content, source: e.target.value },
                        }))
                      }
                      placeholder="Nguồn dữ liệu"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-[15px]"
                    />
                    <input
                      type="text"
                      value={selectedFeature.content.dataYear ?? ''}
                      onChange={(e) =>
                        updateSelectedFeature((f) => ({
                          ...f,
                          content: { ...f.content, dataYear: e.target.value },
                        }))
                      }
                      placeholder="Năm số liệu"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-[15px]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 6: ACTIVITY CONFIGURATION */}
          {activeStep === 6 && (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-slate-900">Bước 6: Cấu hình hoạt động học tập</h3>
              <div>
                <label className="block text-[15px] font-semibold text-slate-700">Dạng hoạt động chính</label>
                <select
                  value={project.activityConfig.type}
                  onChange={(e) =>
                    commitChange((p) => ({
                      ...p,
                      activityConfig: {
                        ...p.activityConfig,
                        type: e.target.value as MapAuthoringProject['activityConfig']['type'],
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                >
                  <option value="free-explore">Khám phá tự do (không bắt buộc điểm)</option>
                  <option value="guided-tour">Khám phá theo thứ tự từng điểm</option>
                  <option value="find-place">Tìm địa danh trên bản đồ</option>
                  <option value="fill-blank">Bản đồ câm – Điền tên địa danh</option>
                  <option value="drag-drop">Kéo thả nhãn địa danh</option>
                  <option value="short-answer">Trả lời ngắn tại từng điểm</option>
                  <option value="gis-practice">Thực hành đo đạc GIS</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[15px] font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={project.activityConfig.graded}
                  onChange={(e) =>
                    commitChange((p) => ({
                      ...p,
                      activityConfig: { ...p.activityConfig, graded: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-sky-700"
                />
                Có tính điểm kiểm tra (nếu tắt, gói SCORM chỉ báo trạng thái hoàn thành, không gửi điểm giả)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700">Thời gian (phút)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={project.activityConfig.timeLimitMinutes}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        activityConfig: { ...p.activityConfig, timeLimitMinutes: Number(e.target.value) },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                  />
                </div>
                <div>
                  <label className="block text-[15px] font-semibold text-slate-700">Điểm đạt (%)</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={project.activityConfig.passingScorePct}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        activityConfig: { ...p.activityConfig, passingScorePct: Number(e.target.value) },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-[15px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: MULTI-MODE PREVIEW */}
          {activeStep === 7 && (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-slate-900">Bước 7: Xem trước trải nghiệm</h3>
              <p className="text-[15px] text-slate-600">
                Chuyển nhanh các góc nhìn để kiểm tra trước khi xuất bản cho học sinh hoặc đóng gói SCORM.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'student', label: 'Góc nhìn Học sinh', icon: Eye },
                    { id: 'mobile', label: 'Khung Di động', icon: Smartphone },
                    { id: 'present-16-9', label: 'Trình chiếu 16:9', icon: Monitor },
                    { id: '3d', label: 'Địa hình 3D', icon: Layers },
                  ] as const
                ).map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPreviewMode(pm.id)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[15px] font-semibold ${
                        previewMode === pm.id
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {pm.label}
                    </button>
                  );
                })}
              </div>

              {/* Interactive Student Inspector Card */}
              {selectedFeature && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-2.5">
                  <div className="text-lg font-bold text-slate-900">{selectedFeature.title}</div>
                  <p className="text-[15px] text-slate-700">{selectedFeature.content.description}</p>
                  {selectedFeature.content.imageDataUrl && (
                    <img
                      src={selectedFeature.content.imageDataUrl}
                      alt={selectedFeature.title}
                      className="max-h-40 w-full rounded-lg object-cover"
                    />
                  )}
                  <SpeechNarrationBar
                    title={selectedFeature.title}
                    text={`${selectedFeature.title}. ${selectedFeature.content.description}`}
                    customAudioUrl={selectedFeature.content.audioDataUrl}
                  />
                  {selectedFeature.content.question && (
                    <div className="rounded-lg bg-white p-3 space-y-2">
                      <div className="text-[15px] font-bold text-indigo-900">
                        Câu hỏi: {selectedFeature.content.question}
                      </div>
                      <input
                        type="text"
                        value={studentAnswers[selectedFeature.id] ?? ''}
                        onChange={(e) =>
                          setStudentAnswers((prev) => ({ ...prev, [selectedFeature.id]: e.target.value }))
                        }
                        placeholder="Nhập câu trả lời thử nghiệm..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-[15px]"
                      />
                      <button
                        type="button"
                        onClick={() => setStudentChecked((prev) => ({ ...prev, [selectedFeature.id]: true }))}
                        className="rounded-lg bg-indigo-700 px-3.5 py-1.5 text-[15px] font-semibold text-white"
                      >
                        Kiểm tra thử
                      </button>
                      {studentChecked[selectedFeature.id] && (
                        <div className="text-[15px] text-emerald-800">
                          <strong>Đáp án chuẩn:</strong> {selectedFeature.content.answer || '(Chưa nhập)'}
                          {selectedFeature.content.solution && ` — ${selectedFeature.content.solution}`}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 8: VERIFICATION CHECKLIST GATING PUBLISH */}
          {activeStep === 8 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-emerald-700" />
                <h3 className="text-lg font-bold text-slate-900">Bước 8: Kiểm duyệt học thuật trước xuất bản</h3>
              </div>
              <p className="text-[15px] text-slate-600">
                Hệ thống yêu cầu giáo viên xác nhận đầy đủ 6 tiêu chuẩn khoa học và chủ quyền lãnh thổ trước khi chuyển trạng thái <strong>Đã kiểm duyệt</strong>.
              </p>

              <div className="space-y-2.5">
                {(
                  [
                    { key: 'placeNamesVerified', label: '1. Tên địa danh, chính tả tiếng Việt chuẩn SGK GDPT 2018.' },
                    { key: 'coordsVerified', label: '2. Tọa độ WGS84 hoặc vị trí tương đối trên ảnh đã đối chiếu đúng.' },
                    { key: 'sovereigntyVerified', label: '3. Thể hiện đầy đủ chủ quyền Hoàng Sa (Đà Nẵng) & Trường Sa (Khánh Hòa).' },
                    { key: 'sourcesCited', label: '4. Đã ghi rõ nguồn dữ liệu, năm số liệu và đơn vị đo.' },
                    { key: 'answersChecked', label: '5. Đã rà soát câu hỏi, đáp án và lời giải giải thích khoa học.' },
                    { key: 'offlineChecked', label: '6. Đã xem trước hiển thị tốt trên máy tính, điện thoại và chế độ offline.' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[15px] text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={project.checklist[item.key]}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          checklist: { ...p.checklist, [item.key]: e.target.checked },
                        }))
                      }
                      className="mt-1 h-4 w-4 accent-emerald-700"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              {!allChecklistDone && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[15px] text-amber-900">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>Cần tích xác nhận đủ 6/6 tiêu chí để bật trạng thái &quot;Đã kiểm duyệt&quot;.</span>
                </div>
              )}

              <button
                type="button"
                disabled={!allChecklistDone}
                onClick={() => handleSaveProject(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-[15px] font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CheckCircle2 className="h-5 w-5" />
                Xác nhận Kiểm duyệt &amp; Lưu hoàn chỉnh
              </button>
            </div>
          )}
        </div>

        {/* CENTER/RIGHT INTERACTIVE MAP OR IMAGE CANVAS */}
        <div className="xl:col-span-8">
          <div
            className={`mx-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all ${
              previewMode === 'mobile'
                ? 'max-w-[390px]'
                : previewMode === 'present-16-9'
                ? 'aspect-video w-full'
                : 'w-full'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[15px]">
              <span className="font-bold text-slate-800">
                {project.baseMethod === 'textbook-image'
                  ? 'Khung thiết kế trên ảnh bản đồ SGK (tọa độ % tương đối)'
                  : 'Khung bản đồ chuẩn hóa tương tác (nhấp trực tiếp để đặt đối tượng)'}
              </span>
              <span className="font-semibold text-sky-800">
                {previewMode === 'edit' ? `Công cụ: ${activeTool}` : `Xem trước: ${previewMode}`}
              </span>
            </div>

            {project.baseMethod === 'textbook-image' ? (
              <div
                onClick={handleImageCanvasClick}
                className="relative flex min-h-[480px] w-full cursor-crosshair items-center justify-center bg-slate-100"
              >
                {project.baseImageDataUrl ? (
                  <>
                    <img
                      src={project.baseImageDataUrl}
                      alt={project.baseImageName || 'Ảnh bản đồ SGK'}
                      className="max-h-[540px] w-full object-contain select-none"
                    />
                    {/* SVG lines/polygons in relative % */}
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {project.features.map((f) => {
                        if (!f.relativePoints || f.relativePoints.length < 2) return null;
                        const pts = f.relativePoints.map((pt) => `${pt.xPct},${pt.yPct}`).join(' ');
                        return f.kind === 'polygon' ? (
                          <polygon
                            key={f.id}
                            points={pts}
                            fill={f.color}
                            fillOpacity={0.22}
                            stroke={f.color}
                            strokeWidth={0.6}
                          />
                        ) : (
                          <polyline
                            key={f.id}
                            points={pts}
                            fill="none"
                            stroke={f.color}
                            strokeWidth={0.7}
                          />
                        );
                      })}
                    </svg>
                    {/* Point markers in relative % */}
                    {project.features.map((f, idx) => {
                      const first = f.relativePoints?.[0];
                      if (!first) return null;
                      const glyph = SYMBOL_CATALOG.find((s) => s.id === f.symbolType)?.glyph ?? `${idx + 1}`;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setSelectedFeatureId(f.id);
                          }}
                          style={{ left: `${first.xPct}%`, top: `${first.yPct}%`, backgroundColor: f.color }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white px-2.5 py-1 text-[15px] font-bold text-white shadow-md ${
                            f.id === selectedFeatureId ? 'ring-4 ring-sky-300' : ''
                          }`}
                          title={f.title}
                        >
                          {glyph} {f.title}
                        </button>
                      );
                    })}
                    {/* GCP pins */}
                    {project.georefPoints.map((g) => (
                      <div
                        key={g.id}
                        style={{ left: `${g.xPct}%`, top: `${g.yPct}%` }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded bg-amber-600 px-1.5 py-0.5 text-[15px] font-bold text-white"
                      >
                        {g.label}
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="p-8 text-center">
                    <ImageIcon className="mx-auto h-12 w-12 text-slate-400" />
                    <p className="mt-2 text-[15px] font-semibold text-slate-700">
                      Chưa tải ảnh bản đồ SGK. Hãy vào Bước 2 để chọn ảnh PNG, JPG, WebP hoặc SVG.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full">
                <VietnamMapLibre
                  mode={project.baseMapMode}
                  atlasScope={project.baseAtlasScope}
                  enabledLayers={enabledLayersSet}
                  forcedViewMode={previewMode === '3d' ? '3d' : undefined}
                  extraMarkers={mapMarkers}
                  extraGeoJson={mapOverlayGeoJson}
                  onMapClickCoord={handleMapCoordClick}
                  heightClass="h-[520px]"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapAuthoringStudio;
