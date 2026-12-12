import React from 'react';
import {
  PanelRightClose,
  Pause,
  Play,
  RotateCcw,
  Route,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CountryPreset,
  DisasterType,
  EndoExoStage,
  SpatialPlanMode,
  TectonicType,
  useSimulationStore,
  VietnamRegionPreset,
  WindMode,
} from '../../core/SimulationState';
import { getSimulationById } from '../SimulationCatalog';
import { AdvancedSettings } from './AdvancedSettings';
import { ParameterSlider } from './ParameterSlider';

interface SimulationControlPanelProps {
  theme?: 'light' | 'dark';
  onCollapse?: () => void;
  collapseLabel?: string;
  hideHeader?: boolean;
}

const EARTH_DAY_PRESETS = [
  { d: 80, short: 'Xuân phân', date: '21/3' },
  { d: 172, short: 'Hạ chí', date: '22/6' },
  { d: 266, short: 'Thu phân', date: '23/9' },
  { d: 355, short: 'Đông chí', date: '22/12' },
];

const LUNAR_PRESETS = [
  { deg: 0, short: 'Không trăng', sub: '0° · Triều cường' },
  { deg: 90, short: 'Trăng khuyết', sub: '90° · Triều kém' },
  { deg: 180, short: 'Trăng tròn', sub: '180° · Triều cường' },
  { deg: 270, short: 'Trăng khuyết', sub: '270° · Triều kém' },
];

/**
 * Unified SimulationControlPanel
 * Used across ALL 16 simulations and Presentation Mode.
 * Splits controls into:
 * 1) Primary Controls (always visible): Playback, Speed, Model-specific parameters & quick presets.
 * 2) Advanced Settings (collapsed by default).
 */
export const SimulationControlPanel: React.FC<SimulationControlPanelProps> = ({
  theme = 'light',
  onCollapse,
  collapseLabel = 'Ẩn điều khiển',
  hideHeader = false,
}) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const hasCtrl = (c: (typeof sim.controls)[number]) => sim.controls.includes(c);

  const isDark = theme === 'dark';

  const surfaceCls = isDark
    ? 'border-slate-700 bg-slate-900 text-slate-100'
    : 'border-[#DCE5F0] bg-white text-[#172B4D]';

  const dividerCls = isDark ? 'border-slate-700' : 'border-[#EDF2F7]';

  const optionActive = isDark
    ? 'border-sky-500 bg-sky-600 text-white'
    : 'border-[#0B3954] bg-[#0B3954] text-white';

  const optionTealActive = 'border-[#087F73] bg-[#087F73] text-white';

  const optionIdle = isDark
    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
    : 'border-[#DCE5F0] bg-[#F8FAFC] text-[#172B4D] hover:bg-[#EAF3FA]';

  return (
    <aside
      aria-label="Bảng điều khiển thông số mô phỏng"
      className={`flex h-full min-h-0 min-w-0 flex-col rounded-xl border shadow-[0_2px_10px_rgba(11,57,84,0.05)] ${surfaceCls}`}
    >
      {/* Panel Header */}
      {!hideHeader && (
        <div className={`flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3 ${dividerCls}`}>
          <div className="inline-flex min-w-0 items-center gap-2">
            <SlidersHorizontal className={`h-5 w-5 shrink-0 ${isDark ? 'text-sky-400' : 'text-[#0B3954]'}`} />
            <h3 className={`truncate text-[17px] font-bold ${isDark ? 'text-white' : 'text-[#172B4D]'}`}>
              Điều khiển mô phỏng
            </h3>
          </div>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title={collapseLabel}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[15px] font-semibold transition-colors ${optionIdle}`}
            >
              <PanelRightClose className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Ẩn</span>
            </button>
          )}
        </div>
      )}

      {/* Scrollable Inner Parameter Body (only scrolls internally when needed, keeping model anchored) */}
      <div className="geo-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
        {/* GROUP 1: PRIMARY PLAYBACK & SPEED */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => st.togglePlay()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B3954] px-3 py-2 text-[15px] font-bold text-white transition-colors hover:bg-[#092D43]"
            >
              {st.isPlaying ? <Pause className="h-4 w-4 shrink-0" /> : <Play className="h-4 w-4 shrink-0" />}
              <span>{st.isPlaying ? 'Tạm dừng' : 'Bắt đầu'}</span>
            </button>
            <button
              type="button"
              onClick={() => st.resetSim()}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[15px] font-semibold transition-colors ${optionIdle}`}
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Làm lại</span>
            </button>
          </div>

          <ParameterSlider
            label="Tốc độ chuyển động"
            value={Number(st.speed.toFixed(1))}
            min={0.2}
            max={3}
            step={0.2}
            unit="×"
            theme={theme}
            minLabel="0.2×"
            maxLabel="3.0×"
            onChange={(v) => st.setParam('speed', v)}
          />
        </div>

        {/* DIVIDER: MODEL-SPECIFIC PRIMARY PARAMETERS */}
        <div className={`space-y-4 border-t pt-3.5 ${dividerCls}`}>
          <div className={`text-[15px] font-bold ${isDark ? 'text-sky-300' : 'text-[#0B3954]'}`}>
            Thông số chính của bài học
          </div>

          {/* 1. EARTH MOTION: Day of Year + 2x2 Quick Season Presets */}
          {hasCtrl('dayOfYear') && (
            <div className="space-y-2.5">
              <ParameterSlider
                label="Ngày trong năm"
                value={st.dayOfYear}
                min={1}
                max={365}
                step={1}
                unit="/365"
                theme={theme}
                minLabel="Ngày 1"
                maxLabel="Ngày 365"
                onChange={(v) => st.setParam('dayOfYear', Math.round(v))}
              />
              <div className="grid grid-cols-2 gap-2">
                {EARTH_DAY_PRESETS.map((p) => {
                  const active = Math.abs(st.dayOfYear - p.d) <= 1;
                  return (
                    <button
                      key={p.d}
                      type="button"
                      onClick={() => st.setParam('dayOfYear', p.d)}
                      className={`min-h-[44px] rounded-xl border px-2.5 py-1.5 text-left text-[15px] leading-tight transition-colors ${
                        active ? optionTealActive : optionIdle
                      }`}
                    >
                      <div className="font-bold">{p.short}</div>
                      <div className={`font-mono text-[13px] ${active ? 'text-teal-50' : 'opacity-75'}`}>
                        {p.date} · Ngày {p.d}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Latitude */}
          {hasCtrl('latitude') && (
            <ParameterSlider
              label="Vĩ độ quan sát"
              value={Number(st.latitude.toFixed(1))}
              min={-80}
              max={80}
              step={1}
              displayValue={`${Math.abs(st.latitude).toFixed(1)}°${st.latitude >= 0 ? 'B' : 'N'}`}
              theme={theme}
              minLabel="80°N"
              maxLabel="80°B"
              onChange={(v) => st.setParam('latitude', v)}
            />
          )}

          {/* Longitude */}
          {hasCtrl('longitude') && (
            <ParameterSlider
              label="Kinh độ quan sát"
              value={Math.round(st.longitude)}
              min={-180}
              max={180}
              step={5}
              displayValue={`${Math.abs(Math.round(st.longitude))}°${st.longitude >= 0 ? 'Đ' : 'T'}`}
              theme={theme}
              minLabel="180°T"
              maxLabel="180°Đ"
              onChange={(v) => st.setParam('longitude', v)}
            />
          )}

          {/* Cutaway Depth (Earth interior, Plate tectonics, Volcano) */}
          {hasCtrl('cutawayDepth') && (
            <ParameterSlider
              label="Độ sâu mặt cắt 3D"
              value={st.cutawayDepth}
              min={0}
              max={100}
              step={5}
              unit="%"
              theme={theme}
              onChange={(v) => st.setParam('cutawayDepth', v)}
            />
          )}

          {/* Exploded Factor (Earth interior) */}
          {hasCtrl('explodedFactor') && (
            <ParameterSlider
              label="Tách lớp 3D"
              value={st.explodedFactor}
              min={0}
              max={100}
              step={5}
              unit="%"
              accentColor="teal"
              theme={theme}
              onChange={(v) => st.setParam('explodedFactor', v)}
            />
          )}

          {/* Tectonic Type */}
          {hasCtrl('tectonicType') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">Kiểu tiếp xúc mảng kiến tạo</span>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: 'convergent', label: 'Hội tụ (Hút chìm & Tạo núi)' },
                    { id: 'divergent', label: 'Phân kì (Sống núi đại dương)' },
                    { id: 'transform', label: 'Trượt ngang (Đứt gãy)' },
                  ] as { id: TectonicType; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => st.setParam('tectonicType', t.id)}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-[15px] font-semibold transition-colors ${
                      st.tectonicType === t.id ? optionActive : optionIdle
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Wind Mode */}
          {hasCtrl('windMode') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">Chế độ gió minh họa</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'global', label: 'Hoàn lưu hành tinh' },
                    { id: 'monsoon', label: 'Gió mùa' },
                    { id: 'sea_land', label: 'Gió biển – đất' },
                    { id: 'foehn', label: 'Gió Phơn' },
                  ] as { id: WindMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => st.setParam('windMode', m.id)}
                    className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-[15px] font-semibold leading-tight transition-colors ${
                      st.windMode === m.id ? optionActive : optionIdle
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Endo-Exo Geological Process */}
          {hasCtrl('endoExoStage') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">Quá trình địa chất</span>
              <div className="grid grid-cols-2 gap-1.5">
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
                    type="button"
                    onClick={() => st.setParam('endoExoStage', m.id)}
                    className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-[15px] font-semibold leading-tight transition-colors ${
                      st.endoExoStage === m.id ? optionActive : optionIdle
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Before / After comparison */}
          {hasCtrl('beforeAfterMode') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">So sánh Trước – Sau tác động</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => st.setParam('beforeAfterMode', 'before')}
                  className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-[15px] font-semibold leading-tight ${
                    st.beforeAfterMode === 'before' ? optionActive : optionIdle
                  }`}
                >
                  Trước tác động
                </button>
                <button
                  type="button"
                  onClick={() => st.setParam('beforeAfterMode', 'after')}
                  className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-[15px] font-semibold leading-tight ${
                    st.beforeAfterMode === 'after' ? optionTealActive : optionIdle
                  }`}
                >
                  Sau tác động
                </button>
              </div>
            </div>
          )}

          {/* Socio-economic spatial plan mode */}
          {hasCtrl('spatialPlanMode') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">Phương án tổ chức không gian</span>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: 'balanced', label: 'Phát triển cân bằng' },
                    { id: 'port-led', label: 'Ưu tiên Logistics – Cảng biển' },
                    { id: 'eco-corridor', label: 'Hành lang Đô thị sinh thái' },
                  ] as { id: SpatialPlanMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => st.setParam('spatialPlanMode', m.id)}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-[15px] font-semibold ${
                      st.spatialPlanMode === m.id ? optionTealActive : optionIdle
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Transport routes toggle */}
          {hasCtrl('showTransportRoutes') && (
            <button
              type="button"
              onClick={() => st.setParam('showTransportRoutes', !st.showTransportRoutes)}
              className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[15px] font-semibold transition-colors ${
                st.showTransportRoutes ? optionActive : optionIdle
              }`}
            >
              <Route className="h-4 w-4 shrink-0" />
              <span>{st.showTransportRoutes ? 'Đang bật luồng vận tải' : 'Bật luồng vận tải'}</span>
            </button>
          )}

          {/* Grade 11 Country Presets */}
          {hasCtrl('countryPreset') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">Quốc gia / Khu vực (Địa lí 11)</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'usa', label: 'Hoa Kỳ' },
                    { id: 'china', label: 'Trung Quốc' },
                    { id: 'japan', label: 'Nhật Bản' },
                    { id: 'russia', label: 'Liên bang Nga' },
                    { id: 'australia', label: 'Ô-xtrây-li-a' },
                    { id: 'asean', label: 'ASEAN' },
                    { id: 'eu', label: 'EU' },
                  ] as { id: CountryPreset; label: string }[]
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => st.setParam('countryPreset', c.id)}
                    className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-[15px] font-semibold ${
                      st.countryPreset === c.id ? optionActive : optionIdle
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Grade 12 Vietnam 6 Regions */}
          {hasCtrl('vietnamRegionPreset') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">6 Vùng kinh tế Việt Nam</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'tay-bac', label: 'TD & MN Bắc Bộ' },
                    { id: 'dbsh', label: 'ĐB sông Hồng' },
                    { id: 'tay-nguyen', label: 'Tây Nguyên' },
                    { id: 'duyen-hai', label: 'DH Miền Trung' },
                    { id: 'dnb', label: 'Đông Nam Bộ' },
                    { id: 'dbscl', label: 'ĐB sông Cửu Long' },
                  ] as { id: VietnamRegionPreset; label: string }[]
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => st.setParam('vietnamRegionPreset', r.id)}
                    className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-[15px] font-semibold leading-tight ${
                      st.vietnamRegionPreset === r.id ? optionTealActive : optionIdle
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 8 Vietnam Disasters */}
          {hasCtrl('disasterType') && (
            <div className="space-y-2">
              <span className="block text-[15px] font-semibold">8 Loại thiên tai Việt Nam</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'typhoon', label: 'Bão' },
                    { id: 'flood', label: 'Lũ lụt' },
                    { id: 'flash_flood', label: 'Lũ quét' },
                    { id: 'landslide', label: 'Sạt lở đất' },
                    { id: 'salinity', label: 'Xâm nhập mặn' },
                    { id: 'drought', label: 'Hạn hán' },
                    { id: 'coastal_erosion', label: 'Xói lở bờ biển' },
                    { id: 'urban_flood', label: 'Ngập đô thị' },
                  ] as { id: DisasterType; label: string }[]
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => st.setParam('disasterType', d.id)}
                    className={`min-h-[42px] rounded-xl border px-2.5 py-1.5 text-[15px] font-semibold leading-tight ${
                      st.disasterType === d.id ? optionActive : optionIdle
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Disaster Mitigation Toggle */}
          {hasCtrl('mitigationOn') && (
            <button
              type="button"
              onClick={() => st.setParam('mitigationOn', !st.mitigationOn)}
              className={`min-h-[46px] w-full rounded-xl border px-3 py-2 text-left text-[15px] font-bold leading-snug transition-colors ${
                st.mitigationOn
                  ? 'border-[#087F73] bg-[#087F73] text-white'
                  : isDark
                    ? 'border-amber-500/60 bg-amber-950/50 text-amber-200 hover:bg-amber-950'
                    : 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100'
              }`}
            >
              {st.mitigationOn
                ? 'Đã bật: Biện pháp giảm thiểu (Rừng + Đê cống)'
                : 'Chưa bật bảo vệ — Nhấn để so sánh Trước/Sau'}
            </button>
          )}

          {/* Lunar Phase + 2x2 Quick Presets */}
          {hasCtrl('lunarPhase') && (
            <div className="space-y-2.5">
              <ParameterSlider
                label="Pha Mặt Trăng"
                value={st.lunarPhase}
                min={0}
                max={360}
                step={15}
                unit="°"
                theme={theme}
                onChange={(v) => st.setParam('lunarPhase', v)}
              />
              <div className="grid grid-cols-2 gap-1.5">
                {LUNAR_PRESETS.map((b) => {
                  const active = st.lunarPhase === b.deg;
                  return (
                    <button
                      key={b.deg}
                      type="button"
                      onClick={() => st.setParam('lunarPhase', b.deg)}
                      className={`min-h-[44px] rounded-xl border px-2.5 py-1.5 text-left text-[15px] leading-tight ${
                        active ? optionTealActive : optionIdle
                      }`}
                    >
                      <div className="font-bold">{b.short}</div>
                      <div className={`font-mono text-[13px] ${active ? 'text-teal-50' : 'opacity-75'}`}>
                        {b.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Altitude / Hypocenter Depth */}
          {hasCtrl('altitude') && (
            <ParameterSlider
              label={st.activeSimId === 'earthquake' ? 'Độ sâu chấn tiêu minh họa' : 'Độ cao địa hình'}
              value={st.altitude}
              min={0}
              max={3200}
              step={100}
              unit="m"
              theme={theme}
              onChange={(v) => st.setParam('altitude', v)}
            />
          )}

          {/* Temperature */}
          {hasCtrl('temperature') && (
            <ParameterSlider
              label="Nhiệt độ không khí / mặt biển"
              value={st.temperature}
              min={5}
              max={40}
              step={1}
              unit="°C"
              theme={theme}
              onChange={(v) => st.setParam('temperature', v)}
            />
          )}

          {/* Pressure */}
          {hasCtrl('pressure') && (
            <ParameterSlider
              label={st.activeSimId === 'volcano' ? 'Áp suất buồng magma' : 'Áp suất khí quyển / cường độ'}
              value={st.pressure}
              min={960}
              max={1040}
              step={1}
              unit="hPa"
              theme={theme}
              onChange={(v) => st.setParam('pressure', v)}
            />
          )}

          {/* Rainfall */}
          {hasCtrl('rainfall') && (
            <ParameterSlider
              label="Cường độ lượng mưa"
              value={st.rainfall}
              min={10}
              max={380}
              step={10}
              unit="mm"
              theme={theme}
              onChange={(v) => st.setParam('rainfall', v)}
            />
          )}

          {/* Wind Speed / Logistics flow */}
          {hasCtrl('windSpeed') && (
            <ParameterSlider
              label={st.activeSimId === 'socio-economic' ? 'Cường độ luồng vận tải' : 'Tốc độ gió'}
              value={st.windSpeed}
              min={10}
              max={180}
              step={5}
              unit={st.activeSimId === 'socio-economic' ? '%' : 'km/h'}
              theme={theme}
              onChange={(v) => st.setParam('windSpeed', v)}
            />
          )}

          {/* Water level */}
          {hasCtrl('waterLevel') && (
            <ParameterSlider
              label={st.activeSimId === 'socio-economic' ? 'Mực nước sông – cảng' : 'Mực nước dòng chảy'}
              value={st.waterLevel}
              min={10}
              max={100}
              step={5}
              unit="%"
              theme={theme}
              onChange={(v) => st.setParam('waterLevel', v)}
            />
          )}

          {/* Slope */}
          {hasCtrl('slope') && (
            <ParameterSlider
              label="Độ dốc sườn địa hình"
              value={st.slope}
              min={5}
              max={55}
              step={1}
              unit="°"
              theme={theme}
              onChange={(v) => st.setParam('slope', v)}
            />
          )}

          {/* Vegetation */}
          {hasCtrl('vegetation') && (
            <ParameterSlider
              label="Độ che phủ thực vật (Rừng)"
              value={st.vegetation}
              min={5}
              max={95}
              step={5}
              unit="%"
              accentColor="teal"
              theme={theme}
              onChange={(v) => st.setParam('vegetation', v)}
            />
          )}
        </div>

        {/* GROUP 2: COLLAPSIBLE ADVANCED SETTINGS (Collapsed by default) */}
        <AdvancedSettings theme={theme} defaultOpen={false} />
      </div>
    </aside>
  );
};
