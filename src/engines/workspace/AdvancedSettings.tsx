import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Grid3X3,
  RefreshCw,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { GraphicsQuality, useSimulationStore } from '../../core/SimulationState';
import { ParameterSlider } from './ParameterSlider';

interface AdvancedSettingsProps {
  theme?: 'light' | 'dark';
  defaultOpen?: boolean;
}

/**
 * Collapsible AdvancedSettings panel (collapsed by default)
 * Groups secondary visualization controls: label scale, graphics quality, lighting,
 * animation effects, label & reference line toggles, 3D camera presets, and split ratio.
 */
export const AdvancedSettings: React.FC<AdvancedSettingsProps> = ({
  theme = 'light',
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const st = useSimulationStore();
  const isDark = theme === 'dark';

  const cardSurface = isDark
    ? 'border-slate-700 bg-slate-800/70'
    : 'border-[#DCE5F0] bg-[#F8FAFC]';

  const btnInactive = isDark
    ? 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
    : 'border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#EAF3FA]';

  const btnActive = isDark
    ? 'border-sky-500 bg-sky-600 text-white'
    : 'border-[#0B3954] bg-[#0B3954] text-white';

  return (
    <div className={`rounded-xl border ${cardSurface}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[15px] font-bold transition-colors ${
          isDark ? 'text-slate-100 hover:bg-slate-800' : 'text-[#172B4D] hover:bg-[#EAF3FA]/60'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <Settings2 className={`h-4 w-4 shrink-0 ${isDark ? 'text-sky-300' : 'text-[#0B3954]'}`} />
          <span>Thiết lập nâng cao</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[15px] font-medium opacity-80">
          <span>{open ? 'Thu gọn' : 'Mở rộng'}</span>
          {open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </span>
      </button>

      {open && (
        <div
          className={`space-y-4 border-t px-3.5 py-3.5 ${
            isDark ? 'border-slate-700' : 'border-[#DCE5F0]'
          }`}
        >
          {/* Toggle Chips: Nhãn, Đường tham chiếu, Hiệu ứng */}
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => st.setParam('showLabels', !st.showLabels)}
              aria-pressed={st.showLabels}
              className={`inline-flex min-h-[42px] items-center justify-between rounded-xl border px-3 py-2 text-[15px] font-semibold transition-colors ${
                st.showLabels ? btnActive : btnInactive
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {st.showLabels ? <Eye className="h-4 w-4 shrink-0" /> : <EyeOff className="h-4 w-4 shrink-0" />}
                <span>Hiển thị nhãn chú thích</span>
              </span>
              <span>{st.showLabels ? 'Bật' : 'Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={() => st.setParam('showReferenceLines', !st.showReferenceLines)}
              aria-pressed={st.showReferenceLines}
              className={`inline-flex min-h-[42px] items-center justify-between rounded-xl border px-3 py-2 text-[15px] font-semibold transition-colors ${
                st.showReferenceLines ? btnActive : btnInactive
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Grid3X3 className="h-4 w-4 shrink-0" />
                <span>Hiển thị đường tham chiếu</span>
              </span>
              <span>{st.showReferenceLines ? 'Bật' : 'Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={() => st.setParam('effectsEnabled', !st.effectsEnabled)}
              aria-pressed={st.effectsEnabled}
              className={`inline-flex min-h-[42px] items-center justify-between rounded-xl border px-3 py-2 text-[15px] font-semibold transition-colors ${
                st.effectsEnabled ? btnActive : btnInactive
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Hiệu ứng chuyển động</span>
              </span>
              <span>{st.effectsEnabled ? 'Bật' : 'Tắt'}</span>
            </button>
          </div>

          {/* Label font scale */}
          <ParameterSlider
            label="Cỡ chữ chú thích"
            value={Math.round(st.labelScale * 100)}
            min={100}
            max={135}
            step={5}
            unit="%"
            allowDirectInput={false}
            theme={theme}
            onChange={(v) => st.setParam('labelScale', Number((v / 100).toFixed(2)))}
          />

          {/* Lighting intensity */}
          <ParameterSlider
            label="Ánh sáng mô hình 3D"
            value={Math.round(st.lightingIntensity * 100)}
            min={70}
            max={140}
            step={5}
            unit="%"
            allowDirectInput={false}
            accentColor="teal"
            theme={theme}
            onChange={(v) => st.setParam('lightingIntensity', Number((v / 100).toFixed(2)))}
          />

          {/* 2D / 3D Split ratio when in split mode */}
          {st.viewMode === 'split' && (
            <ParameterSlider
              label="Tỉ lệ khung 2D / 3D"
              value={st.splitRatio}
              min={32}
              max={68}
              step={2}
              displayValue={`${st.splitRatio}/${100 - st.splitRatio}`}
              allowDirectInput={false}
              theme={theme}
              minLabel="32% 2D"
              maxLabel="68% 2D"
              onChange={(v) => st.setParam('splitRatio', v)}
            />
          )}

          {/* Graphics quality */}
          <div className="space-y-1.5">
            <div className={`text-[15px] font-semibold ${isDark ? 'text-slate-200' : 'text-[#172B4D]'}`}>
              Chất lượng đồ họa 3D
            </div>
            <div className="grid grid-cols-2 gap-1.5">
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
                  className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-[15px] font-semibold transition-colors ${
                    st.graphicsQuality === q.id ? btnActive : btnInactive
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Camera viewpoint presets */}
          {(st.viewMode === '3d' || st.viewMode === 'split') && (
            <div className="space-y-1.5">
              <div className={`text-[15px] font-semibold ${isDark ? 'text-slate-200' : 'text-[#172B4D]'}`}>
                Cấu hình góc nhìn 3D
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('default')}
                  className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-[15px] font-semibold ${btnInactive}`}
                >
                  Mặc định
                </button>
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('top')}
                  className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-[15px] font-semibold ${btnInactive}`}
                >
                  Từ trên xuống
                </button>
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('side')}
                  className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-[15px] font-semibold ${btnInactive}`}
                >
                  Nhìn ngang
                </button>
                <button
                  type="button"
                  onClick={() => st.triggerCameraPreset('reset')}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[15px] font-semibold ${btnInactive}`}
                >
                  <Compass className="h-4 w-4 shrink-0" />
                  <span>Đặt lại</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => st.setParam('autoRotate', !st.autoRotate)}
                className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                  st.autoRotate
                    ? 'border-[#087F73] bg-[#087F73] text-white'
                    : btnInactive
                }`}
              >
                <RefreshCw className="h-4 w-4 shrink-0" />
                <span>{st.autoRotate ? 'Đang bật xoay tự động 3D' : 'Bật xoay tự động 3D'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
