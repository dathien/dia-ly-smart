import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Heart,
  Layers,
  Map as MapIcon,
  Maximize2,
  Pause,
  Play,
  Presentation,
  RefreshCw,
  RotateCcw,
  Route,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CountryPreset,
  DisasterType,
  EndoExoStage,
  GraphicsQuality,
  SpatialPlanMode,
  TectonicType,
  useSimulationStore,
  ViewMode,
  VietnamRegionPreset,
  WindMode,
} from '../core/SimulationState';
import { getSimulationById } from './SimulationCatalog';
import { SimulationEngine2D } from './SimulationEngine2D';
import { SimulationEngine3D } from './SimulationEngine3D';
import { SelectedMapFeature, VietnamMapLibre } from '../components/VietnamMapLibre';

interface SimulationLayoutProps {
  onOpenPresentation?: () => void;
  onChooseAnotherModel?: () => void;
}

const COUNTRY_METRICS: Record<
  CountryPreset,
  { name: string; gdp: string; pop: string; feature: string; source: string }
> = {
  usa: { name: 'Hoa Kỳ', gdp: '27 360 tỉ USD', pop: '334,9 triệu', feature: 'Nền kinh tế lớn nhất thế giới, đồng bằng Trung tâm rộng & công nghệ cao.', source: 'World Bank 2023' },
  china: { name: 'Trung Quốc', gdp: '17 795 tỉ USD', pop: '1 410,7 triệu', feature: 'Công xưởng chế tạo toàn cầu, phân hóa Đông – Tây rõ rệt.', source: 'World Bank 2023' },
  japan: { name: 'Nhật Bản', gdp: '4 213 tỉ USD', pop: '124,5 triệu', feature: 'Quốc đảo núi lửa, nghèo khoáng sản nhưng dẫn đầu công nghệ & cảng biển.', source: 'World Bank 2023' },
  russia: { name: 'Liên bang Nga', gdp: '2 021 tỉ USD', pop: '143,8 triệu', feature: 'Diện tích lớn nhất thế giới, rừng taiga & tài nguyên năng lượng dồi dào.', source: 'World Bank 2023' },
  australia: { name: 'Ô-xtrây-li-a', gdp: '1 724 tỉ USD', pop: '26,6 triệu', feature: 'Lục địa khô hạn trung tâm, thế mạnh khai khoáng, chăn nuôi & năng lượng mặt trời.', source: 'World Bank 2023' },
  asean: { name: 'Khu vực ASEAN', gdp: '~3 800 tỉ USD', pop: '~680 triệu', feature: 'Vị trí ngã tư hàng hải quốc tế, nông nghiệp nhiệt đới & công nghiệp năng động.', source: 'World Bank / ASEANStats 2023' },
  eu: { name: 'Liên minh châu Âu (EU)', gdp: '18 349 tỉ USD', pop: '449,2 triệu', feature: 'Thị trường chung thống nhất, dẫn đầu chuyển đổi xanh & giao thương nội khối.', source: 'World Bank 2023' },
};

const VIETNAM_REGION_METRICS: Record<
  VietnamRegionPreset,
  { name: string; highlight: string; focus: string }
> = {
  'tay-bac': { name: 'Trung du & Miền núi Bắc Bộ', highlight: 'Thủy điện · Chè · Ruộng bậc thang', focus: 'Địa hình núi cao Hoàng Liên Sơn, giàu khoáng sản & thủy năng.' },
  dbsh: { name: 'Đồng bằng sông Hồng', highlight: 'Đô thị hóa cao · Công nghiệp · Dịch vụ', focus: 'Vùng Thủ đô Hà Nội – cảng Hải Phòng, hệ thống đê điều lâu đời.' },
  'tay-nguyen': { name: 'Tây Nguyên', highlight: 'Cà phê · Hồ tiêu · Điện gió – Mặt trời', focus: 'Các cao nguyên xếp tầng đất đỏ badan màu mỡ, vai trò rừng đầu nguồn.' },
  'duyen-hai': { name: 'Bắc Trung Bộ & DH Nam Trung Bộ', highlight: 'Kinh tế biển · Cảng nước sâu · Hoàng Sa – Trường Sa', focus: 'Hành lang biển dài, đánh bắt – du lịch biển & chủ quyền hải đảo.' },
  dnb: { name: 'Đông Nam Bộ', highlight: 'Đầu tàu Công nghiệp · Tài chính · Logistics', focus: 'TP. Hồ Chí Minh dẫn đầu GRDP cả nước, cụm cảng nước sâu hiện đại.' },
  dbscl: { name: 'Đồng bằng sông Cửu Long', highlight: 'Vựa lúa · Thủy sản · Rừng ngập mặn', focus: 'Hệ thống kênh rạch chằng chịt, thích ứng xâm nhập mặn & nước biển dâng.' },
};

export const SimulationLayout: React.FC<SimulationLayoutProps> = ({
  onOpenPresentation,
  onChooseAnotherModel,
}) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const capture3DRef = useRef<(() => string | null) | null>(null);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [showGeoMap, setShowGeoMap] = useState(false);
  const [geoMapFeature, setGeoMapFeature] = useState<SelectedMapFeature | null>(null);
  const [activeLearningStep, setActiveLearningStep] = useState<keyof typeof sim.learningSteps>('predict');
  const [isDesktopSplit, setIsDesktopSplit] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktopSplit(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const isWorldCountrySim = sim.id === 'world-regions-11';
  const isVietnamMapSim = sim.id === 'vietnam-regions-12' || sim.id === 'vietnam-disasters';
  const isGeoMapSim = isVietnamMapSim || isWorldCountrySim;
  const mappedFocusRegion =
    st.vietnamRegionPreset === 'tay-bac'
      ? 'tdmnbb'
      : st.vietnamRegionPreset === 'duyen-hai'
        ? 'btb-dhntb'
        : st.vietnamRegionPreset;

  const selectedObj = sim.objects.find((o) => o.id === st.selectedObjectId) ?? sim.objects[0];
  const isFav = st.favoriteSimIds.includes(sim.id);

  // Live domain calculations synced with SimulationState
  const solarDecl = 23.45 * Math.sin(((2 * Math.PI) / 365) * (st.dayOfYear - 80));
  const latRad = (st.latitude * Math.PI) / 180;
  const declRad = (solarDecl * Math.PI) / 180;
  const cosH0 = Math.max(-1, Math.min(1, -Math.tan(latRad) * Math.tan(declRad)));
  const dayLengthHours = Number(((2 * Math.acos(cosH0) * 180) / Math.PI / 15).toFixed(1));
  const nightLengthHours = Number((24 - dayLengthHours).toFixed(1));
  const timezone = Math.round(st.longitude / 15);
  const peakM = Math.max(400, st.altitude);
  const foehnLeeTemp = Number((st.temperature - (peakM / 100) * 0.6 + (peakM / 100) * 1.0).toFixed(1));
  const runoffIndex = Math.round((st.rainfall * (1 + st.slope / 45) * (1.25 - st.vegetation / 120)) / 2.2);
  const tidalAlign = Math.abs(Math.cos((st.lunarPhase * Math.PI) / 180));
  const tideAmplitudeM = Number((1.2 + tidalAlign * 2.4).toFixed(2));
  const riskScore = Math.max(
    12,
    Math.min(
      98,
      Math.round(
        (st.rainfall / 4 + st.windSpeed / 2.4 + (100 - st.vegetation) * 0.35) * (st.mitigationOn ? 0.45 : 1)
      )
    )
  );

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const handleCapture = () => {
    const dataUrl = capture3DRef.current?.();
    if (dataUrl) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `GeoSmart_${sim.id}_${Date.now()}.png`;
      a.click();
      setCaptureNotice('Đã tải ảnh chụp mô hình 3D (.png).');
    } else {
      setCaptureNotice('Chuyển sang chế độ 3D hoặc 2D + 3D để chụp ảnh mô hình 3D trực tiếp.');
    }
    setTimeout(() => setCaptureNotice(null), 3500);
  };

  const hasCtrl = (c: (typeof sim.controls)[number]) => sim.controls.includes(c);

  const learningTabs: { key: keyof typeof sim.learningSteps; label: string }[] = [
    { key: 'predict', label: '1. Dự đoán' },
    { key: 'observe', label: '2. Quan sát' },
    { key: 'practice', label: '3. Thực hành' },
    { key: 'comment', label: '4. Nhận xét' },
    { key: 'explain', label: '5. Giải thích' },
    { key: 'remember', label: '6. Ghi nhớ' },
    { key: 'apply', label: '7. Vận dụng' },
  ];

  const countryInfo = COUNTRY_METRICS[st.countryPreset];
  const vnRegionInfo = VIETNAM_REGION_METRICS[st.vietnamRegionPreset];

  return (
    <div className="space-y-5">
      {/* KHU VỰC 1: TIÊU ĐỀ GỌN & HƯỚNG DẪN THU GỌN ĐƯỢC (Không che khung mô phỏng) */}
      <section className="rounded-xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.04)] sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[15px] font-medium text-[#50607A]">
              <span className="font-semibold text-[#0B3954]">Địa lí {sim.grade}</span>
              <span aria-hidden="true">·</span>
              <span>{sim.chapter}</span>
              {sim.styleTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#087F73]">{sim.styleTag}</span>
                </>
              )}
            </div>
            <h2 className="mt-1 break-words whitespace-normal text-[21px] font-bold leading-snug text-[#172B4D] sm:text-[22px]">
              {sim.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onChooseAnotherModel && (
              <button
                type="button"
                onClick={onChooseAnotherModel}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE5F0] bg-[#EAF3FA] px-3.5 py-2 text-[15px] font-semibold text-[#0B3954] transition-colors hover:bg-sky-100"
              >
                <Layers className="h-4 w-4 shrink-0" />
                <span>Chọn mô hình khác</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => st.toggleFavoriteSim(sim.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                isFav
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
              }`}
            >
              <Heart className={`h-4 w-4 shrink-0 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
              <span>{isFav ? 'Đã yêu thích' : 'Yêu thích'}</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              aria-expanded={guideOpen}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3.5 py-2 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA]"
            >
              <span>Mục tiêu & Hướng dẫn</span>
              {guideOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
            </button>

            {onOpenPresentation && (
              <button
                type="button"
                onClick={onOpenPresentation}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B3954] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092D43]"
              >
                <Presentation className="h-4 w-4 shrink-0" />
                <span>Trình chiếu 16:9</span>
              </button>
            )}
          </div>
        </div>

        {guideOpen && (
          <div className="mt-4 border-t border-[#EDF2F7] pt-4">
            <p className="text-[15px] text-[#172B4D]">{sim.quickGuide}</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-[15px] font-semibold text-[#0B3954]">Mục tiêu bài mô phỏng</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[15px] text-[#50607A]">
                  {sim.objectives.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-[#087F73]">Yêu cầu cần đạt</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[15px] text-[#50607A]">
                  {sim.outcomes.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* KHU VỰC 2: KHUNG MÔ PHỎNG 2D | 3D | 2D + 3D + GÓC NHÌN CAMERA */}
      <section
        ref={stageRef}
        className="rounded-xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_10px_rgba(11,57,84,0.05)] sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          {/* Mode selector */}
          <div
            className="inline-flex rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-1"
            role="tablist"
            aria-label="Chế độ quan sát"
          >
            {(
              [
                { id: '2d', label: '2D' },
                { id: '3d', label: '3D' },
                { id: 'split', label: '2D + 3D' },
              ] as { id: ViewMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={st.viewMode === m.id}
                onClick={() => st.setParam('viewMode', m.id)}
                className={`min-h-[40px] whitespace-nowrap rounded-lg px-4 py-1.5 text-[15px] font-semibold transition-colors ${
                  st.viewMode === m.id
                    ? 'bg-[#0B3954] text-white shadow-sm'
                    : 'text-[#172B4D] hover:bg-white hover:text-[#0B3954]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Stage utility & Camera Preset buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {(st.viewMode === '3d' || st.viewMode === 'split') && (
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-1">
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('default')}
                  className="min-h-[40px] rounded-lg px-2.5 py-1 text-[15px] font-semibold text-[#172B4D] hover:bg-white"
                  title="Góc nhìn Isometric mặc định"
                >
                  Mặc định
                </button>
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('top')}
                  className="min-h-[40px] rounded-lg px-2.5 py-1 text-[15px] font-semibold text-[#172B4D] hover:bg-white"
                  title="Góc nhìn từ trên xuống"
                >
                  Từ trên xuống
                </button>
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('side')}
                  className="min-h-[40px] rounded-lg px-2.5 py-1 text-[15px] font-semibold text-[#172B4D] hover:bg-white"
                  title="Góc nhìn ngang"
                >
                  Nhìn ngang
                </button>
                <button
                  type="button"
                  onClick={() => st.setParam('autoRotate', !st.autoRotate)}
                  className={`inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 py-1 text-[15px] font-semibold ${
                    st.autoRotate
                      ? 'bg-[#087F73] text-white'
                      : 'text-[#172B4D] hover:bg-white'
                  }`}
                >
                  <RefreshCw className="h-4 w-4 shrink-0" />
                  Xoay tự động
                </button>
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('reset')}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 py-1 text-[15px] font-semibold text-[#172B4D] hover:bg-white"
                  title="Đặt lại góc nhìn"
                >
                  <Compass className="h-4 w-4 shrink-0" />
                  Đặt lại
                </button>
              </div>
            )}

            <button
              onClick={() => st.setParam('showLabels', !st.showLabels)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-[15px] font-medium text-[#172B4D] hover:bg-[#F5F8FC]"
            >
              {st.showLabels ? <Eye className="h-4 w-4 text-[#0284C7]" /> : <EyeOff className="h-4 w-4" />}
              {st.showLabels ? 'Ẩn nhãn' : 'Hiện nhãn'}
            </button>
            <button
              onClick={handleCapture}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-[15px] font-medium text-[#172B4D] hover:bg-[#F5F8FC]"
            >
              <Camera className="h-4 w-4 text-[#087F73]" />
              Chụp 3D
            </button>
            {isGeoMapSim && (
              <button
                onClick={() => setShowGeoMap((v) => !v)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-[15px] font-semibold transition-colors ${
                  showGeoMap
                    ? 'border-[#087F73] bg-[#087F73] text-white'
                    : 'border-[#DCE5F0] bg-[#EAF3FA] text-[#0B3954] hover:bg-sky-100'
                }`}
              >
                <MapIcon className="h-4 w-4" />
                {showGeoMap ? 'Ẩn bản đồ GIS 2D/3D' : 'Bản đồ MapLibre 2D/3D'}
              </button>
            )}
            <button
              onClick={handleFullscreen}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-white px-3 py-2 text-[15px] font-medium text-[#172B4D] hover:bg-[#F5F8FC]"
            >
              <Maximize2 className="h-4 w-4 text-[#0B3954]" />
              Toàn màn hình
            </button>
          </div>
        </div>

        {isGeoMapSim && showGeoMap && (
          <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50/40 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[15px]">
              <span className="font-bold text-[#0B3954]">
                {isWorldCountrySim
                  ? `Atlat Thế giới & Quốc gia 2D/3D (MapLibre GL JS) · Đồng bộ với ${countryInfo.name}`
                  : `Bản đồ Việt Nam 2D/3D (MapLibre GL JS + DEM thực tế) · Đồng bộ với ${sim.title}`}
              </span>
              <span className="text-[#50607A]">
                Đang định vị: <strong>{isWorldCountrySim ? countryInfo.name : vnRegionInfo.name}</strong>
              </span>
            </div>
            <VietnamMapLibre
              mode={sim.id === 'vietnam-disasters' ? 'terrain-3d' : 'physical'}
              atlasScope={isWorldCountrySim ? 'country' : 'vietnam'}
              focusCountryId={isWorldCountrySim ? st.countryPreset : null}
              enabledLayers={new Set(['vi-tri', 'hanh-chinh', 'bien-dao', 'dia-hinh', 'song-ngoi', 'khi-hau', 'do-thi', 'giao-thong'])}
              focusRegionId={isWorldCountrySim ? null : mappedFocusRegion}
              selectedFeature={geoMapFeature}
              onSelectFeature={setGeoMapFeature}
              compact
              heightClass="h-[410px]"
            />
          </div>
        )}

        {captureNotice && (
          <div className="mb-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-[15px] text-[#0B3954]">
            {captureNotice}
          </div>
        )}

        {/* Resizable Split Ratio Slider in 2D + 3D desktop mode */}
        {st.viewMode === 'split' && (
          <div className="mb-3 hidden items-center gap-3 text-[15px] text-[#50607A] lg:flex">
            <span className="font-medium">Tỉ lệ khung 2D / 3D:</span>
            <input
              type="range"
              min={32}
              max={68}
              value={st.splitRatio}
              onChange={(e) => st.setParam('splitRatio', Number(e.target.value))}
              className="w-44 accent-[#0B3954]"
              aria-label="Điều chỉnh tỉ lệ khung 2D và 3D"
            />
            <span className="font-mono tabular-nums">
              {st.splitRatio}% / {100 - st.splitRatio}%
            </span>
          </div>
        )}

        {/* Active Viewport(s) — Generous vertical height & zero overflow */}
        {st.viewMode === '2d' && (
          <div className="h-[400px] min-w-0 sm:h-[490px]">
            <SimulationEngine2D />
          </div>
        )}

        {st.viewMode === '3d' && (
          <div className="h-[420px] min-w-0 sm:h-[510px]">
            <SimulationEngine3D
              captureRef={capture3DRef}
              onFallback2D={() => st.setParam('viewMode', '2d')}
            />
          </div>
        )}

        {st.viewMode === 'split' && (
          <div
            className="grid grid-cols-1 gap-4"
            style={
              isDesktopSplit
                ? { gridTemplateColumns: `minmax(0, ${st.splitRatio}fr) minmax(0, ${100 - st.splitRatio}fr)` }
                : undefined
            }
          >
            <div className="h-[380px] min-w-0 sm:h-[440px]">
              <SimulationEngine2D />
            </div>
            <div className="h-[380px] min-w-0 sm:h-[440px]">
              <SimulationEngine3D
                captureRef={capture3DRef}
                onFallback2D={() => st.setParam('viewMode', '2d')}
              />
            </div>
          </div>
        )}

        {/* Synchronized Object Selector & Rich Knowledge Card */}
        <div className="mt-4 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-[#172B4D]">Chọn đối tượng đồng bộ 2D ↔ 3D:</span>
            {sim.objects.map((obj) => (
              <button
                key={obj.id}
                onClick={() => st.setParam('selectedObjectId', obj.id)}
                className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-[15px] font-medium transition-colors ${
                  selectedObj?.id === obj.id
                    ? 'bg-[#0B3954] text-white'
                    : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#EAF3FA]'
                }`}
              >
                {obj.name}
              </button>
            ))}
          </div>

          {st.showNarration && selectedObj && (
            <div className="mt-3 border-t border-[#DCE5F0] pt-3">
              <div className="text-[16px] font-bold text-[#0B3954]">
                {selectedObj.name}{' '}
                <span className="font-medium text-[#50607A]">· {selectedObj.category}</span>
              </div>
              <p className="mt-1 text-[15px] leading-relaxed text-[#172B4D]">{selectedObj.description}</p>
              {(selectedObj.role || selectedObj.connections) && (
                <div className="mt-2 grid gap-2 text-[15px] md:grid-cols-2">
                  {selectedObj.role && (
                    <div className="rounded-lg bg-white p-2.5 border border-[#DCE5F0]">
                      <span className="font-semibold text-[#087F73]">Vai trò: </span>
                      <span className="text-[#172B4D]">{selectedObj.role}</span>
                    </div>
                  )}
                  {selectedObj.connections && (
                    <div className="rounded-lg bg-white p-2.5 border border-[#DCE5F0]">
                      <span className="font-semibold text-[#0284C7]">Mối liên kết không gian: </span>
                      <span className="text-[#172B4D]">{selectedObj.connections}</span>
                    </div>
                  )}
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-[#50607A]">
                {selectedObj.facts.map((f, idx) => (
                  <span key={idx}>• {f}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* KHU VỰC 3 & 4: BẢNG ĐIỀU KHIỂN THÔNG SỐ + KẾT QUẢ PHÂN TÍCH */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DCE5F0] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2F7] pb-4">
            <h3 className="inline-flex items-center gap-2 text-[18px] font-bold text-[#172B4D]">
              <SlidersHorizontal className="h-5 w-5 text-[#0B3954]" />
              Bảng điều khiển mô phỏng
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => st.togglePlay()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B3954] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092D43]"
              >
                {st.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {st.isPlaying ? 'Tạm dừng' : 'Tiếp tục'}
              </button>
              <button
                onClick={() => st.resetSim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE5F0] bg-white px-4 py-2 text-[15px] font-medium text-[#172B4D] hover:bg-[#F5F8FC]"
              >
                <RotateCcw className="h-4 w-4" />
                Làm lại
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {/* Common speed & label scale */}
            <label className="block">
              <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                <span>Tốc độ chuyển động</span>
                <span className="font-mono tabular-nums text-[#0B3954]">{st.speed.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3}
                step={0.2}
                value={st.speed}
                onChange={(e) => st.setParam('speed', Number(e.target.value))}
                className="mt-2 w-full accent-[#0B3954]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                <span>Cỡ chữ chú thích</span>
                <span className="font-mono tabular-nums text-[#0B3954]">{Math.round(st.labelScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={1.35}
                step={0.05}
                value={st.labelScale}
                onChange={(e) => st.setParam('labelScale', Number(e.target.value))}
                className="mt-2 w-full accent-[#0B3954]"
              />
            </label>

            {/* Socio-Economic Spatial Planning Mode */}
            {hasCtrl('spatialPlanMode') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">
                  So sánh mô hình tổ chức không gian kinh tế
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'balanced', label: 'Phát triển cân bằng' },
                      { id: 'port-led', label: 'Ưu tiên Logistics – Cảng biển' },
                      { id: 'eco-corridor', label: 'Hành lang Đô thị sinh thái' },
                    ] as { id: SpatialPlanMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => st.setParam('spatialPlanMode', m.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium ${
                        st.spatialPlanMode === m.id
                          ? 'bg-[#087F73] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Transport Routes Toggle */}
            {hasCtrl('showTransportRoutes') && (
              <div className="sm:col-span-2">
                <button
                  onClick={() => st.setParam('showTransportRoutes', !st.showTransportRoutes)}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-[15px] font-semibold transition-colors ${
                    st.showTransportRoutes
                      ? 'border-[#0284C7] bg-[#EAF3FA] text-[#0B3954]'
                      : 'border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                  }`}
                >
                  <Route className="h-4 w-4 text-[#0284C7]" />
                  {st.showTransportRoutes
                    ? 'Đang bật: Luồng vận tải & kết nối thương mại 3 phân khu'
                    : 'Đang tắt luồng vận tải — Nhấn để bật hiển thị'}
                </button>
              </div>
            )}

            {/* Grade 11 Country / Region Selector */}
            {hasCtrl('countryPreset') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">
                  Chọn Quốc gia / Khu vực (Địa lí 11)
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'usa', label: 'Hoa Kỳ' },
                      { id: 'china', label: 'Trung Quốc' },
                      { id: 'japan', label: 'Nhật Bản' },
                      { id: 'russia', label: 'Liên bang Nga' },
                      { id: 'australia', label: 'Ô-xtrây-li-a' },
                      { id: 'asean', label: 'ASEAN' },
                      { id: 'eu', label: 'Liên minh châu Âu (EU)' },
                    ] as { id: CountryPreset; label: string }[]
                  ).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => st.setParam('countryPreset', c.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium ${
                        st.countryPreset === c.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Grade 12 Vietnam 6 Regions Selector */}
            {hasCtrl('vietnamRegionPreset') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">
                  Chọn Vùng Kinh tế – Xã hội Việt Nam (Địa lí 12)
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'tay-bac', label: 'TD & MN Bắc Bộ' },
                      { id: 'dbsh', label: 'ĐB sông Hồng' },
                      { id: 'tay-nguyen', label: 'Tây Nguyên' },
                      { id: 'duyen-hai', label: 'Duyên hải Miền Trung' },
                      { id: 'dnb', label: 'Đông Nam Bộ' },
                      { id: 'dbscl', label: 'ĐB sông Cửu Long' },
                    ] as { id: VietnamRegionPreset; label: string }[]
                  ).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => st.setParam('vietnamRegionPreset', r.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium ${
                        st.vietnamRegionPreset === r.id
                          ? 'bg-[#087F73] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Before / After Comparison Toggle (Endo-Exo) */}
            {hasCtrl('beforeAfterMode') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">
                  So sánh Trạng thái Địa hình Trước & Sau tác động
                </span>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => st.setParam('beforeAfterMode', 'before')}
                    className={`min-h-[42px] flex-1 rounded-xl px-3.5 py-2 text-[15px] font-semibold ${
                      st.beforeAfterMode === 'before'
                        ? 'bg-[#0B3954] text-white'
                        : 'border border-[#DCE5F0] bg-white text-[#172B4D]'
                    }`}
                  >
                    Trước tác động (Các lớp đá nằm ngang)
                  </button>
                  <button
                    onClick={() => st.setParam('beforeAfterMode', 'after')}
                    className={`min-h-[42px] flex-1 rounded-xl px-3.5 py-2 text-[15px] font-semibold ${
                      st.beforeAfterMode === 'after'
                        ? 'bg-[#087F73] text-white'
                        : 'border border-[#DCE5F0] bg-white text-[#172B4D]'
                    }`}
                  >
                    Sau tác động (Biến dạng địa hình)
                  </button>
                </div>
              </div>
            )}

            {hasCtrl('dayOfYear') && (
              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[15px] font-medium text-[#172B4D]">
                  <span>Ngày trong năm (Quỹ đạo Mặt Trời)</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">Ngày thứ {st.dayOfYear}/365</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={365}
                  value={st.dayOfYear}
                  onChange={(e) => st.setParam('dayOfYear', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { d: 80, label: 'Xuân phân (21/3)' },
                    { d: 172, label: 'Hạ chí (22/6)' },
                    { d: 266, label: 'Thu phân (23/9)' },
                    { d: 355, label: 'Đông chí (22/12)' },
                  ].map((p) => (
                    <button
                      key={p.d}
                      type="button"
                      onClick={() => st.setParam('dayOfYear', p.d)}
                      className="min-h-[40px] rounded-lg border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-1.5 text-[15px] font-medium text-[#172B4D] hover:bg-[#EAF3FA]"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasCtrl('latitude') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Vĩ độ quan sát</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">
                    {Math.abs(st.latitude).toFixed(1)}°{st.latitude >= 0 ? 'B' : 'N'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-80}
                  max={80}
                  step={1}
                  value={st.latitude}
                  onChange={(e) => st.setParam('latitude', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('longitude') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Kinh độ (Tính múi giờ)</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">
                    {Math.abs(st.longitude).toFixed(0)}°{st.longitude >= 0 ? 'Đ' : 'T'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  value={st.longitude}
                  onChange={(e) => st.setParam('longitude', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('explodedFactor') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Tách lớp 3D</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.explodedFactor}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={st.explodedFactor}
                  onChange={(e) => st.setParam('explodedFactor', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('tectonicType') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">Kiểu tiếp xúc mảng kiến tạo</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'convergent', label: 'Hội tụ (Hút chìm & Tạo núi)' },
                      { id: 'divergent', label: 'Phân kì (Sống núi đại dương)' },
                      { id: 'transform', label: 'Trượt ngang (Đứt gãy)' },
                    ] as { id: TectonicType; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => st.setParam('tectonicType', t.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium ${
                        st.tectonicType === t.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasCtrl('windMode') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">Chế độ gió minh họa</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'global', label: 'Hoàn lưu hành tinh' },
                      { id: 'monsoon', label: 'Gió mùa' },
                      { id: 'sea_land', label: 'Gió biển – Gió đất' },
                      { id: 'foehn', label: 'Hiệu ứng gió Phơn' },
                    ] as { id: WindMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => st.setParam('windMode', m.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium ${
                        st.windMode === m.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasCtrl('endoExoStage') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">Quá trình địa chất</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'folding', label: 'Uốn nếp' },
                      { id: 'faulting', label: 'Đứt gãy' },
                      { id: 'weathering', label: 'Phong hóa' },
                      { id: 'erosion_deposition', label: 'Xói mòn – Bồi tụ' },
                    ] as { id: EndoExoStage; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => st.setParam('endoExoStage', m.id)}
                      className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium ${
                        st.endoExoStage === m.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasCtrl('disasterType') && (
              <div className="sm:col-span-2">
                <span className="block text-[15px] font-semibold text-[#172B4D]">
                  8 Loại thiên tai Việt Nam
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'typhoon', label: 'Bão' },
                      { id: 'flood', label: 'Lũ lụt' },
                      { id: 'flash_flood', label: 'Lũ quét' },
                      { id: 'landslide', label: 'Sạt lở đất' },
                      { id: 'salinity', label: 'Xâm nhập mặn' },
                      { id: 'drought', label: 'Hạn hán' },
                      { id: 'coastal_erosion', label: 'Xói lở bờ biển' },
                      { id: 'urban_flood', label: 'Ngập úng đô thị' },
                    ] as { id: DisasterType; label: string }[]
                  ).map((d) => (
                    <button
                      key={d.id}
                      onClick={() => st.setParam('disasterType', d.id)}
                      className={`min-h-[42px] rounded-xl px-3 py-1.5 text-[15px] font-medium ${
                        st.disasterType === d.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasCtrl('mitigationOn') && (
              <div className="sm:col-span-2">
                <button
                  onClick={() => st.setParam('mitigationOn', !st.mitigationOn)}
                  className={`min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-[15px] font-semibold transition-colors ${
                    st.mitigationOn
                      ? 'border-[#087F73] bg-[#087F73] text-white'
                      : 'border-amber-500 bg-amber-50 text-amber-950 hover:bg-amber-100'
                  }`}
                >
                  {st.mitigationOn
                    ? 'Đang bật: Trạng thái SAU giảm thiểu (Rừng phòng hộ + Đê cống + Rừng ngập mặn)'
                    : 'Đang tắt: Trạng thái TRƯỚC biện pháp bảo vệ — Nhấn để bật so sánh'}
                </button>
              </div>
            )}

            {hasCtrl('altitude') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>{st.activeSimId === 'earthquake' ? 'Độ sâu chấn tiêu minh họa' : 'Độ cao địa hình'}</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.altitude} m</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3200}
                  step={100}
                  value={st.altitude}
                  onChange={(e) => st.setParam('altitude', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('temperature') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Nhiệt độ không khí / mặt biển</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.temperature} °C</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={st.temperature}
                  onChange={(e) => st.setParam('temperature', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('pressure') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Áp suất khí quyển / magma</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.pressure} hPa</span>
                </div>
                <input
                  type="range"
                  min={960}
                  max={1040}
                  value={st.pressure}
                  onChange={(e) => st.setParam('pressure', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('rainfall') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Cường độ lượng mưa</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.rainfall} mm</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={380}
                  step={10}
                  value={st.rainfall}
                  onChange={(e) => st.setParam('rainfall', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('windSpeed') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>{st.activeSimId === 'socio-economic' ? 'Cường độ luồng vận tải' : 'Tốc độ gió'}</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">
                    {st.activeSimId === 'socio-economic' ? `${st.windSpeed}%` : `${st.windSpeed} km/h`}
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={180}
                  step={5}
                  value={st.windSpeed}
                  onChange={(e) => st.setParam('windSpeed', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('slope') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Độ dốc sườn địa hình</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.slope}°</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={55}
                  value={st.slope}
                  onChange={(e) => st.setParam('slope', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
              </label>
            )}

            {hasCtrl('vegetation') && (
              <label className="block">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Độ che phủ thực vật (Rừng)</span>
                  <span className="font-mono tabular-nums text-[#087F73]">{st.vegetation}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  step={5}
                  value={st.vegetation}
                  onChange={(e) => st.setParam('vegetation', Number(e.target.value))}
                  className="mt-2 w-full accent-[#087F73]"
                />
              </label>
            )}

            {hasCtrl('lunarPhase') && (
              <div className="sm:col-span-2">
                <div className="flex justify-between text-[15px] font-medium text-[#172B4D]">
                  <span>Vị trí góc Mặt Trăng so với Mặt Trời</span>
                  <span className="font-mono tabular-nums text-[#0B3954]">{st.lunarPhase}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={st.lunarPhase}
                  onChange={(e) => st.setParam('lunarPhase', Number(e.target.value))}
                  className="mt-2 w-full accent-[#0B3954]"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { deg: 0, lbl: '0° Không trăng (Triều cường)' },
                    { deg: 90, lbl: '90° Trăng khuyết (Triều kém)' },
                    { deg: 180, lbl: '180° Trăng tròn (Triều cường)' },
                    { deg: 270, lbl: '270° Trăng khuyết (Triều kém)' },
                  ].map((b) => (
                    <button
                      key={b.deg}
                      type="button"
                      onClick={() => st.setParam('lunarPhase', b.deg)}
                      className="min-h-[40px] rounded-lg border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-1.5 text-[15px] font-medium text-[#172B4D] hover:bg-[#EAF3FA]"
                    >
                      {b.lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Graphics Quality Preset */}
            <div className="border-t border-[#EDF2F7] pt-3 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[15px] font-semibold text-[#50607A]">Chất lượng đồ họa 3D:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'auto', label: 'Tự động' },
                      { id: 'low', label: 'Tiết kiệm' },
                      { id: 'standard', label: 'Tiêu chuẩn' },
                      { id: 'high', label: 'Cao' },
                    ] as { id: GraphicsQuality; label: string }[]
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => st.setParam('graphicsQuality', q.id)}
                      className={`min-h-[40px] rounded-lg px-3 py-1.5 text-[15px] font-medium ${
                        st.graphicsQuality === q.id
                          ? 'bg-[#0B3954] text-white'
                          : 'border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* KHU VỰC 4: KẾT QUẢ & GIẢI THÍCH */}
        <section className="min-w-0 rounded-xl border border-[#DCE5F0] bg-white p-4 sm:p-5 lg:col-span-5">
          <h3 className="border-b border-[#EDF2F7] pb-3 text-[18px] font-bold text-[#172B4D]">
            Kết quả phân tích trực tiếp
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {st.activeSimId === 'earth-motion' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Độ dài ban ngày</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#0B3954]">{dayLengthHours} giờ</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Độ dài ban đêm</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#172B4D]">{nightLengthHours} giờ</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Múi giờ địa phương</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#087F73]">
                    UTC{timezone >= 0 ? `+${timezone}` : timezone}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Mặt Trời lên thiên đỉnh</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-amber-700">
                    {Math.abs(solarDecl).toFixed(1)}°{solarDecl >= 0 ? 'B' : 'N'}
                  </div>
                </div>
              </>
            )}

            {st.activeSimId === 'atmosphere-wind' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Nhiệt độ sườn đón gió</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#0B3954]">{st.temperature} °C</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Nhiệt độ sườn khuất gió</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-red-700">{foehnLeeTemp} °C</div>
                </div>
              </>
            )}

            {(st.activeSimId === 'water-cycle' || st.activeSimId === 'river-basin') && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Chỉ số dòng chảy đỉnh lũ</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#0B3954]">{runoffIndex} đv</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Tỉ lệ thấm nước ngầm</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#087F73]">
                    {Math.min(72, Math.round(12 + st.vegetation * 0.58))}%
                  </div>
                </div>
              </>
            )}

            {st.activeSimId === 'tides-waves' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Biên độ triều minh họa</div>
                  <div className="mt-1 font-mono text-[22px] font-bold tabular-nums text-[#0B3954]">{tideAmplitudeM} m</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Phân loại thủy triều</div>
                  <div className="mt-1 text-[18px] font-bold text-[#087F73]">
                    {tidalAlign > 0.72 ? 'Triều cường' : tidalAlign < 0.3 ? 'Triều kém' : 'Trung bình'}
                  </div>
                </div>
              </>
            )}

            {st.activeSimId === 'vietnam-disasters' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Chỉ số rủi ro mô phỏng</div>
                  <div className={`mt-1 font-mono text-[22px] font-bold tabular-nums ${riskScore > 65 ? 'text-red-700' : 'text-[#087F73]'}`}>
                    {riskScore}/100
                  </div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Trạng thái bảo vệ</div>
                  <div className="mt-1 text-[16px] font-bold text-[#0B3954]">
                    {st.mitigationOn ? 'Đã áp dụng giảm thiểu' : 'Chưa có bảo vệ'}
                  </div>
                </div>
              </>
            )}

            {st.activeSimId === 'socio-economic' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Phương án quy hoạch</div>
                  <div className="mt-1 text-[16px] font-bold text-[#0B3954]">
                    {st.spatialPlanMode === 'balanced'
                      ? 'Phát triển cân bằng'
                      : st.spatialPlanMode === 'port-led'
                      ? 'Hướng cảng – Logistics'
                      : 'Hành lang sinh thái'}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Kết nối vận tải</div>
                  <div className="mt-1 text-[16px] font-bold text-[#087F73]">
                    Đường bộ · Cầu · Cảng biển
                  </div>
                </div>
              </>
            )}

            {st.activeSimId === 'world-regions-11' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">GDP ({countryInfo.source})</div>
                  <div className="mt-1 font-mono text-[18px] font-bold tabular-nums text-[#0B3954]">{countryInfo.gdp}</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Dân số tham chiếu</div>
                  <div className="mt-1 font-mono text-[18px] font-bold tabular-nums text-[#087F73]">{countryInfo.pop}</div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3 text-[15px] text-[#172B4D] sm:col-span-2">
                  <strong className="text-[#0B3954]">{countryInfo.name}:</strong> {countryInfo.feature}
                </div>
              </>
            )}

            {st.activeSimId === 'vietnam-regions-12' && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3 sm:col-span-2">
                  <div className="text-[15px] text-[#50607A]">Thế mạnh mũi nhọn · {vnRegionInfo.name}</div>
                  <div className="mt-1 text-[16px] font-bold text-[#087F73]">{vnRegionInfo.highlight}</div>
                  <p className="mt-1 text-[15px] text-[#172B4D]">{vnRegionInfo.focus}</p>
                </div>
              </>
            )}

            {![
              'earth-motion',
              'atmosphere-wind',
              'water-cycle',
              'river-basin',
              'tides-waves',
              'vietnam-disasters',
              'socio-economic',
              'world-regions-11',
              'vietnam-regions-12',
            ].includes(st.activeSimId) && (
              <>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Trạng thái mô hình</div>
                  <div className="mt-1 text-[16px] font-bold text-[#0B3954]">
                    {st.isPlaying ? 'Đang vận hành đồng bộ' : 'Đang tạm dừng'}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F5F8FC] p-3">
                  <div className="text-[15px] text-[#50607A]">Chế độ quan sát</div>
                  <div className="mt-1 text-[16px] font-bold text-[#087F73]">{st.viewMode.toUpperCase()}</div>
                </div>
              </>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-[#CFE4F5] bg-[#F0F7FD] p-3.5 text-[15px] text-[#172B4D]">
            <div className="font-semibold text-[#0B3954]">Lưu ý khoa học & Minh bạch</div>
            <p className="mt-1 leading-relaxed">{sim.scientificNote}</p>
          </div>
        </section>
      </div>

      {/* KHU VỰC 5: HOẠT ĐỘNG HỌC TẬP KHÁM PHÁ 7 BƯỚC */}
      <section className="rounded-xl border border-[#DCE5F0] bg-white p-5 sm:p-6">
        <h3 className="text-[18px] font-bold text-[#172B4D]">Hoạt động học tập khám phá (7 bước)</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {learningTabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveLearningStep(t.key)}
              className={`min-h-[42px] rounded-xl px-3.5 py-2 text-[15px] font-medium transition-colors ${
                activeLearningStep === t.key
                  ? 'bg-[#0B3954] text-white'
                  : 'border border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-[#EAF3FA]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-4 text-[16px] leading-relaxed text-[#172B4D]">
          {sim.learningSteps[activeLearningStep]}
        </div>
      </section>
    </div>
  );
};
