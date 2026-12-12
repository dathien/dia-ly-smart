import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Expand,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
} from 'lucide-react';
import { useSimulationStore, ViewMode } from '../../core/SimulationState';
import { getSimulationById } from '../SimulationCatalog';
import { SimulationEngine2D } from '../SimulationEngine2D';
import { SimulationEngine3D } from '../SimulationEngine3D';
import { SelectedMapFeature, VietnamMapLibre } from '../../components/VietnamMapLibre';
import { COUNTRY_METRICS, VIETNAM_REGION_METRICS } from './SimulationResultsPanel';

interface SimulationViewportProps {
  theme?: 'light' | 'dark';
  capture3DRef: React.MutableRefObject<(() => string | null) | null>;
  controlsOpen: boolean;
  modelExpanded: boolean;
  onToggleControls: () => void;
  onExpandModel?: () => void;
  onRestoreLayout?: () => void;
  onFullscreen?: () => void;
  showGeoMapToggle?: boolean;
  hideToolbar?: boolean;
}

/**
 * Unified SimulationViewport
 * Hosts the synchronized 2D, 3D, or 2D+3D canvas, compact workspace toolbar,
 * optional GIS MapLibre integration, and live screenshot capture without ever
 * resetting WebGL camera or losing simulation state when panels resize.
 */
export const SimulationViewport: React.FC<SimulationViewportProps> = ({
  theme = 'light',
  capture3DRef,
  controlsOpen,
  modelExpanded,
  onToggleControls,
  onExpandModel,
  onRestoreLayout,
  onFullscreen,
  showGeoMapToggle = true,
  hideToolbar = false,
}) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);
  const [showGeoMap, setShowGeoMap] = useState(false);
  const [geoMapFeature, setGeoMapFeature] = useState<SelectedMapFeature | null>(null);
  const [isSplitSideBySide, setIsSplitSideBySide] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const sync = () => setIsSplitSideBySide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const isWorldCountrySim = sim.id === 'world-regions-11';
  const isVietnamMapSim = sim.id === 'vietnam-regions-12' || sim.id === 'vietnam-disasters';
  const isGeoMapSim = showGeoMapToggle && (isVietnamMapSim || isWorldCountrySim);
  const mappedFocusRegion =
    st.vietnamRegionPreset === 'tay-bac'
      ? 'tdmnbb'
      : st.vietnamRegionPreset === 'duyen-hai'
        ? 'btb-dhntb'
        : st.vietnamRegionPreset;

  const countryInfo = COUNTRY_METRICS[st.countryPreset];
  const vnRegionInfo = VIETNAM_REGION_METRICS[st.vietnamRegionPreset];

  const handleCapture = () => {
    const dataUrl = capture3DRef.current?.();
    if (dataUrl) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `GeoSmart_${sim.id}_${Date.now()}.png`;
      a.click();
      setCaptureNotice('Đã tải ảnh chụp mô hình 3D (.png).');
    } else {
      setCaptureNotice('Chuyển sang chế độ 3D hoặc 2D + 3D để chụp ảnh mô hình 3D.');
    }
    setTimeout(() => setCaptureNotice(null), 3200);
  };

  const isDark = theme === 'dark';

  const toolbarBtnCls = isDark
    ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
    : 'border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]';

  const toolbarBtnActiveCls = isDark
    ? 'border-sky-500 bg-sky-600 text-white'
    : 'border-[#0B3954] bg-[#0B3954] text-white';

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-2">
      {/* Compact Simulation Toolbar */}
      {!hideToolbar && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
          {/* 2D | 3D | 2D + 3D Mode Switcher */}
          <div
            className={`inline-flex rounded-xl border p-1 ${
              isDark ? 'border-slate-700 bg-slate-800' : 'border-[#DCE5F0] bg-[#F5F8FC]'
            }`}
            role="tablist"
            aria-label="Chế độ quan sát mô hình"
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
                type="button"
                role="tab"
                aria-selected={st.viewMode === m.id}
                onClick={() => st.setParam('viewMode', m.id)}
                className={`min-h-[38px] whitespace-nowrap rounded-lg px-3.5 py-1 text-[15px] font-semibold transition-colors ${
                  st.viewMode === m.id
                    ? isDark
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'bg-[#0B3954] text-white shadow-sm'
                    : isDark
                      ? 'text-slate-200 hover:bg-slate-700'
                      : 'text-[#172B4D] hover:bg-white hover:text-[#0B3954]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Right Workspace Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Toggle Narration */}
            <button
              type="button"
              onClick={() => st.setParam('showNarration', !st.showNarration)}
              aria-pressed={st.showNarration}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                st.showNarration
                  ? isDark
                    ? 'border-teal-500 bg-teal-700 text-white'
                    : 'border-[#087F73]/30 bg-[#E6F6F4] text-[#087F73]'
                  : toolbarBtnCls
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>{st.showNarration ? 'Ẩn lời dẫn' : 'Hiện lời dẫn'}</span>
            </button>

            {/* Capture 3D */}
            <button
              type="button"
              onClick={handleCapture}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[15px] font-medium transition-colors ${toolbarBtnCls}`}
            >
              <Camera className={`h-4 w-4 shrink-0 ${isDark ? 'text-teal-300' : 'text-[#087F73]'}`} />
              <span className="hidden sm:inline">Chụp 3D</span>
            </button>

            {/* GIS MapLibre Sync Button for Vietnam / World Regional Simulations */}
            {isGeoMapSim && (
              <button
                type="button"
                onClick={() => setShowGeoMap((v) => !v)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                  showGeoMap
                    ? 'border-[#087F73] bg-[#087F73] text-white'
                    : toolbarBtnCls
                }`}
              >
                <MapIcon className="h-4 w-4 shrink-0" />
                <span>{showGeoMap ? 'Ẩn bản đồ GIS' : 'Bản đồ GIS'}</span>
              </button>
            )}

            {/* Expand Model / Restore Layout */}
            {onExpandModel && onRestoreLayout && (
              <button
                type="button"
                onClick={modelExpanded ? onRestoreLayout : onExpandModel}
                className={`hidden min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[15px] font-semibold transition-colors xl:inline-flex ${
                  modelExpanded ? toolbarBtnActiveCls : toolbarBtnCls
                }`}
              >
                {modelExpanded ? (
                  <>
                    <Minimize2 className="h-4 w-4 shrink-0" />
                    <span>Khôi phục bố cục</span>
                  </>
                ) : (
                  <>
                    <Expand className="h-4 w-4 shrink-0" />
                    <span>Mở rộng mô hình</span>
                  </>
                )}
              </button>
            )}

            {/* Toggle Control Panel */}
            <button
              type="button"
              onClick={onToggleControls}
              aria-expanded={controlsOpen}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                controlsOpen ? toolbarBtnCls : toolbarBtnActiveCls
              }`}
            >
              {controlsOpen ? (
                <>
                  <PanelRightClose className="h-4 w-4 shrink-0" />
                  <span>Ẩn điều khiển</span>
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-4 w-4 shrink-0 xl:inline hidden" />
                  <SlidersHorizontal className="h-4 w-4 shrink-0 xl:hidden" />
                  <span>Hiện điều khiển</span>
                </>
              )}
            </button>

            {/* Fullscreen */}
            {onFullscreen && (
              <button
                type="button"
                onClick={onFullscreen}
                title="Toàn màn hình khu vực mô phỏng"
                aria-label="Toàn màn hình khu vực mô phỏng"
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${toolbarBtnCls}`}
              >
                <Maximize2 className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Optional GIS MapLibre synced strip */}
      {isGeoMapSim && showGeoMap && (
        <div className="shrink-0 rounded-xl border border-sky-200 bg-sky-50/50 p-2.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[15px]">
            <span className="font-bold text-[#0B3954]">
              {isWorldCountrySim
                ? `Bản đồ Thế giới 2D/3D · Đồng bộ ${countryInfo.name}`
                : `Bản đồ Việt Nam 2D/3D · Đồng bộ ${vnRegionInfo.name}`}
            </span>
          </div>
          <VietnamMapLibre
            mode={sim.id === 'vietnam-disasters' ? 'terrain-3d' : 'physical'}
            atlasScope={isWorldCountrySim ? 'country' : 'vietnam'}
            focusCountryId={isWorldCountrySim ? st.countryPreset : null}
            enabledLayers={
              new Set(
                isWorldCountrySim
                  ? ['w-quoc-gia', 'w-thu-do-do-thi', 'w-dia-hinh']
                  : ['vi-tri', 'hanh-chinh', 'bien-dao', 'dia-hinh']
              )
            }
            focusRegionId={isWorldCountrySim ? null : mappedFocusRegion}
            selectedFeature={geoMapFeature}
            onSelectFeature={setGeoMapFeature}
            compact
            heightClass="h-[340px]"
          />
        </div>
      )}

      {captureNotice && (
        <div
          className={`shrink-0 rounded-xl border px-3.5 py-2 text-[15px] font-medium ${
            isDark
              ? 'border-sky-700 bg-sky-950 text-sky-100'
              : 'border-sky-200 bg-sky-50 text-[#0B3954]'
          }`}
        >
          {captureNotice}
        </div>
      )}

      {/* Active Canvas Stage — fluid height filling viewport budget cleanly */}
      <div
        className="grid min-h-[270px] flex-1 gap-2.5 sm:min-h-[320px]"
        style={
          st.viewMode === 'split' && isSplitSideBySide
            ? {
                gridTemplateColumns: `minmax(0, ${st.splitRatio}fr) minmax(0, ${100 - st.splitRatio}fr)`,
              }
            : { gridTemplateColumns: 'minmax(0, 1fr)' }
        }
      >
        {(st.viewMode === '2d' || st.viewMode === 'split') && (
          <div className="h-full min-h-[250px] min-w-0">
            <SimulationEngine2D key="shared-sim-2d" />
          </div>
        )}
        {(st.viewMode === '3d' || st.viewMode === 'split') && (
          <div className="h-full min-h-[250px] min-w-0">
            <SimulationEngine3D
              key="shared-sim-3d"
              captureRef={capture3DRef}
              onFallback2D={() => st.setParam('viewMode', '2d')}
            />
          </div>
        )}
      </div>
    </div>
  );
};
