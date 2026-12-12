import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  EyeOff,
  LayoutPanelLeft,
  List,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Pause,
  Play,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useSimulationStore } from '../core/SimulationState';
import { getSimulationById, SIMULATION_CATALOG } from '../engines/SimulationCatalog';
import { SimulationControlPanel } from '../engines/workspace/SimulationControlPanel';
import { SimulationResultsPanel } from '../engines/workspace/SimulationResultsPanel';
import { SimulationViewport } from '../engines/workspace/SimulationViewport';

interface PresentationModeProps {
  onExit: () => void;
}

type PresentationLayoutId = 'interactive' | 'fullscreen-observe' | 'compare-2d-3d';

/**
 * PresentationMode (16:9 Dedicated Classroom Projection — Section VI)
 * Provides 3 specialized teaching layouts reusing the unified SimulationWorkspace components:
 * 1) Giảng dạy tương tác: Model left (~70%), live Results below model, Control Panel right (~30%).
 * 2) Quan sát toàn màn hình: Maximum model stage area, collapsible quick-open Control Panel.
 * 3) So sánh 2D + 3D: Synchronized side-by-side 2D & 3D sharing ONE single unified Control Panel.
 */
export const PresentationMode: React.FC<PresentationModeProps> = ({ onExit }) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const capture3DRef = useRef<(() => string | null) | null>(null);

  const [presLayout, setPresLayout] = useState<PresentationLayoutId>('interactive');
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [showModelSelector, setShowModelSelector] = useState<boolean>(false);
  const [fontScale, setFontScale] = useState<number>(1.0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const currentIndex = SIMULATION_CATALOG.findIndex((s) => s.id === sim.id);

  const applyPresentationLayout = (nextLayout: PresentationLayoutId) => {
    setPresLayout(nextLayout);
    if (nextLayout === 'interactive') {
      setControlsOpen(true);
    } else if (nextLayout === 'fullscreen-observe') {
      setControlsOpen(false);
    } else if (nextLayout === 'compare-2d-3d') {
      st.setParam('viewMode', 'split');
      setControlsOpen(true);
    }
  };

  const stepSim = (delta: number) => {
    const nextIdx = (currentIndex + delta + SIMULATION_CATALOG.length) % SIMULATION_CATALOG.length;
    st.setActiveSim(SIMULATION_CATALOG[nextIdx].id);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen restriction inside sandboxed iframe
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'h' || e.key === 'H') setHudVisible((v) => !v);
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      if (e.key === '1') applyPresentationLayout('interactive');
      if (e.key === '2') applyPresentationLayout('fullscreen-observe');
      if (e.key === '3') applyPresentationLayout('compare-2d-3d');
      if (e.key === ' ') {
        e.preventDefault();
        st.togglePlay();
      }
      if (e.key === 'ArrowRight') stepSim(1);
      if (e.key === 'ArrowLeft') stepSim(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIndex]);

  const showInlineRightPanel = controlsOpen && presLayout !== 'fullscreen-observe';

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex h-[100dvh] w-full min-w-0 flex-col overflow-hidden bg-slate-950 text-white"
      style={{ fontSize: `${Math.max(15, Math.round(15 * fontScale))}px` }}
    >
      {/* Top Presentation Control Bar */}
      {hudVisible && (
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="font-mono text-[15px] font-bold tracking-wide text-teal-300">
              Trình chiếu 16:9
            </span>
            <button
              type="button"
              onClick={() => setShowModelSelector((v) => !v)}
              aria-expanded={showModelSelector}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1 text-[15px] font-semibold transition-colors ${
                showModelSelector
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
              }`}
            >
              <List className="h-4 w-4 shrink-0" />
              <span>{showModelSelector ? 'Ẩn danh sách' : 'Chọn mô hình'}</span>
            </button>

            {/* 3 Presentation Layouts Switcher */}
            <div
              className="inline-flex flex-wrap rounded-lg border border-slate-700 bg-slate-800 p-0.5"
              role="group"
              aria-label="Chọn bố cục trình chiếu 16:9"
            >
              <button
                type="button"
                onClick={() => applyPresentationLayout('interactive')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[15px] font-semibold transition-colors ${
                  presLayout === 'interactive'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutPanelLeft className="h-4 w-4 shrink-0" />
                <span>Giảng dạy tương tác</span>
              </button>
              <button
                type="button"
                onClick={() => applyPresentationLayout('fullscreen-observe')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[15px] font-semibold transition-colors ${
                  presLayout === 'fullscreen-observe'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <MonitorPlay className="h-4 w-4 shrink-0" />
                <span>Quan sát toàn màn hình</span>
              </button>
              <button
                type="button"
                onClick={() => applyPresentationLayout('compare-2d-3d')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-[15px] font-semibold transition-colors ${
                  presLayout === 'compare-2d-3d'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Columns2 className="h-4 w-4 shrink-0" />
                <span>So sánh 2D + 3D</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={st.togglePlay}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-[15px] font-semibold text-white hover:bg-slate-700"
            >
              {st.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{st.isPlaying ? 'Tạm dừng' : 'Bắt đầu'}</span>
            </button>

            <button
              type="button"
              onClick={() => setFontScale((s) => Math.max(0.95, Number((s - 0.1).toFixed(2))))}
              title="Thu nhỏ chữ"
              aria-label="Thu nhỏ chữ"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.min(1.35, Number((s + 0.1).toFixed(2))))}
              title="Phóng to chữ"
              aria-label="Phóng to chữ"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setHudVisible(false)}
              title="Ẩn thanh điều khiển (Phím H)"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-[15px] font-medium hover:bg-slate-700"
            >
              <EyeOff className="h-4 w-4" />
              <span>Ẩn thanh (H)</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toàn màn hình (Phím F)"
              aria-label="Toàn màn hình"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-rose-700 px-3 text-[15px] font-semibold text-white hover:bg-rose-800"
            >
              <X className="h-4 w-4" />
              <span>Thoát</span>
            </button>
          </div>
        </header>
      )}

      {/* Optional Collapsible Model Selector Overlay */}
      {hudVisible && showModelSelector && (
        <div className="max-h-[42dvh] shrink-0 overflow-y-auto border-b border-slate-800 bg-slate-900 px-4 py-3">
          <div className="mx-auto grid max-w-[1640px] grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SIMULATION_CATALOG.map((item, idx) => {
              const active = item.id === sim.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    st.setActiveSim(item.id);
                    setShowModelSelector(false);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left text-[15px] transition-colors ${
                    active
                      ? 'border-sky-400 bg-sky-900/60 font-semibold text-white'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-[15px] font-semibold text-teal-300">
                    {idx + 1}. Địa lí {item.grade}
                  </div>
                  <div className="mt-0.5 break-words whitespace-normal leading-snug">{item.title}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Controls when HUD is hidden */}
      {!hudVisible && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-[15px] font-semibold text-white hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{controlsOpen ? 'Ẩn thông số' : 'Mở thông số'}</span>
          </button>
          <button
            type="button"
            onClick={() => setHudVisible(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-[15px] font-semibold text-white hover:bg-slate-800"
          >
            <Eye className="h-4 w-4" />
            <span>Hiện thanh (H)</span>
          </button>
        </div>
      )}

      {/* ==================== 16:9 PRESENTATION WORKSPACE STAGE ==================== */}
      <main className="relative min-h-0 min-w-0 flex-1 overflow-hidden p-2.5 sm:p-3">
        <div className="mx-auto flex h-full w-full max-w-[1720px] min-w-0 flex-col gap-2.5">
          {/* Compact Active Lesson Bar */}
          {hudVisible && presLayout !== 'fullscreen-observe' && (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2">
              <div className="min-w-0 flex-1">
                <h1 className="break-words whitespace-normal text-[17px] font-bold text-white sm:text-[19px]">
                  {sim.title}
                </h1>
                <p className="text-[15px] text-slate-300">
                  Địa lí {sim.grade} · {sim.chapter} · {sim.learningSteps.remember}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepSim(-1)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-[15px] font-semibold hover:bg-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Bài trước</span>
                </button>
                <span className="font-mono text-[15px] tabular-nums text-slate-300">
                  {currentIndex + 1}/{SIMULATION_CATALOG.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepSim(1)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-[15px] font-semibold hover:bg-slate-700"
                >
                  <span>Bài sau</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Synchronized Workspace Grid (70% Model + Live Results | 30% Single Shared Control Panel) */}
          <div
            className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-2.5 ${
              showInlineRightPanel ? 'lg:grid-cols-[minmax(0,1fr)_345px]' : 'lg:grid-cols-[minmax(0,1fr)]'
            }`}
          >
            {/* Left Stage: Model Viewport + Live Results directly underneath */}
            <div className="flex min-h-0 min-w-0 flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-900 p-2.5">
              <div className="min-h-0 min-w-0 flex-1">
                <SimulationViewport
                  theme="dark"
                  capture3DRef={capture3DRef}
                  controlsOpen={controlsOpen}
                  modelExpanded={presLayout === 'fullscreen-observe'}
                  onToggleControls={() => setControlsOpen((v) => !v)}
                  onExpandModel={() => applyPresentationLayout('fullscreen-observe')}
                  onRestoreLayout={() => applyPresentationLayout('interactive')}
                  showGeoMapToggle={false}
                  hideToolbar={!hudVisible}
                />
              </div>

              {presLayout !== 'fullscreen-observe' && (
                <div className="shrink-0">
                  <SimulationResultsPanel theme="dark" compact />
                </div>
              )}
            </div>

            {/* Right Zone: Single Unified Control Panel (shared by 2D, 3D, and 2D+3D) */}
            {showInlineRightPanel && (
              <div className="hidden h-full min-h-0 min-w-0 lg:block">
                <SimulationControlPanel
                  theme="dark"
                  onCollapse={() => setControlsOpen(false)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Floating Quick-Open Control Drawer (Fullscreen Observe mode OR screens < 1024px) */}
        {controlsOpen && (
          <div
            className={`fixed inset-y-16 right-3 z-50 flex w-[min(360px,90vw)] flex-col shadow-2xl ${
              showInlineRightPanel ? 'lg:hidden' : ''
            }`}
          >
            <SimulationControlPanel
              theme="dark"
              onCollapse={() => setControlsOpen(false)}
              collapseLabel="Thu gọn bảng điều khiển"
            />
          </div>
        )}

        {/* Quick-open button when controls are hidden in Fullscreen Observe mode */}
        {presLayout === 'fullscreen-observe' && !controlsOpen && hudVisible && (
          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            className="fixed right-5 bottom-5 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-sky-500/60 bg-slate-900 px-4 py-2 text-[15px] font-bold text-white shadow-xl hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-4 w-4 text-sky-400" />
            <span>Mở nhanh bảng điều khiển</span>
          </button>
        )}
      </main>
    </div>
  );
};
