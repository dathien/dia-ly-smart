import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  List,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useSimulationStore, ViewMode } from '../core/SimulationState';
import { getSimulationById, SIMULATION_CATALOG } from '../engines/SimulationCatalog';
import { SimulationEngine2D } from '../engines/SimulationEngine2D';
import { SimulationEngine3D } from '../engines/SimulationEngine3D';

interface PresentationModeProps {
  onExit: () => void;
}

/**
 * PresentationManager (Subsystem 23)
 * Classroom-optimized 16:9 presentation viewport with keyboard shortcuts (H: toggle HUD, F: fullscreen, Space: play/pause),
 * ability to completely hide the model selector list, font scaling (>=15px), and responsive 2D / 3D / 2D+3D stage.
 */
export const PresentationMode: React.FC<PresentationModeProps> = ({ onExit }) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [hudVisible, setHudVisible] = useState(true);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [fontScale, setFontScale] = useState(1.05);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const currentIndex = SIMULATION_CATALOG.findIndex((s) => s.id === sim.id);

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

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex min-w-0 flex-col bg-slate-950 text-white"
      style={{ fontSize: `${Math.max(15, Math.round(16 * fontScale))}px` }}
    >
      {/* Top Presentation Bar */}
      {hudVisible && (
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 bg-slate-900 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="font-mono text-[15px] font-bold uppercase tracking-wide text-teal-300">
              Trình chiếu 16:9
            </span>
            <button
              type="button"
              onClick={() => setShowModelSelector((v) => !v)}
              aria-expanded={showModelSelector}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                showModelSelector
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
              }`}
            >
              <List className="h-4 w-4 shrink-0" />
              <span>{showModelSelector ? 'Ẩn danh sách mô hình' : 'Chọn mô hình'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode */}
            <div className="flex rounded-lg border border-slate-700 bg-slate-800 p-0.5">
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
                  onClick={() => st.setParam('viewMode', m.id)}
                  className={`min-h-[38px] rounded-md px-3 text-[15px] font-semibold ${
                    st.viewMode === m.id ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={st.togglePlay}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-[15px] font-semibold text-white hover:bg-slate-700"
            >
              {st.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{st.isPlaying ? 'Tạm dừng' : 'Chạy'}</span>
            </button>

            <button
              type="button"
              onClick={() => setFontScale((s) => Math.max(0.95, Number((s - 0.1).toFixed(2))))}
              title="Thu nhỏ chữ"
              aria-label="Thu nhỏ chữ"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))}
              title="Phóng to chữ"
              aria-label="Phóng to chữ"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setHudVisible(false)}
              title="Ẩn thanh điều khiển (Phím H)"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-[15px] font-medium hover:bg-slate-700"
            >
              <EyeOff className="h-4 w-4" />
              <span>Ẩn HUD (H)</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toàn màn hình (Phím F)"
              aria-label="Toàn màn hình"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 text-[15px] font-semibold text-white hover:bg-rose-800"
            >
              <X className="h-4 w-4" />
              <span>Thoát</span>
            </button>
          </div>
        </header>
      )}

      {/* Optional Collapsible Model Selector Panel (Hidden by default in 16:9 Presentation) */}
      {hudVisible && showModelSelector && (
        <div className="max-h-[42vh] overflow-y-auto border-b border-slate-800 bg-slate-900/98 px-4 py-3">
          <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Floating button when HUD is hidden */}
      {!hudVisible && (
        <button
          type="button"
          onClick={() => setHudVisible(true)}
          className="fixed top-4 right-4 z-50 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/90 px-3.5 py-2 text-[15px] font-semibold text-white hover:bg-slate-800"
        >
          <Eye className="h-4 w-4" />
          <span>Hiện điều khiển (H)</span>
        </button>
      )}

      {/* Stage Area (16:9 classroom projection) */}
      <main className="relative min-h-0 min-w-0 flex-1 overflow-hidden p-3 sm:p-4">
        <div className="mx-auto flex h-full w-full max-w-[1600px] min-w-0 flex-col gap-3">
          {hudVisible && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <h1 className="break-words whitespace-normal text-lg font-bold text-white sm:text-xl">
                  {sim.title}
                </h1>
                <p className="mt-0.5 break-words text-[15px] text-slate-300">
                  Địa lí {sim.grade} · {sim.chapter} · {sim.learningSteps.remember}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepSim(-1)}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 text-[15px] font-semibold hover:bg-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Bài trước</span>
                </button>
                <span className="font-mono text-[15px] text-slate-300">
                  {currentIndex + 1}/{SIMULATION_CATALOG.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepSim(1)}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 text-[15px] font-semibold hover:bg-slate-700"
                >
                  <span>Bài sau</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Synchronized 2D / 3D / Split Stage */}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 md:flex-row">
            {(st.viewMode === '2d' || st.viewMode === 'split') && (
              <div
                className={`${
                  st.viewMode === 'split' ? 'h-1/2 w-full md:h-full md:w-1/2' : 'h-full w-full'
                } min-h-0 min-w-0 bg-white text-slate-900`}
              >
                <SimulationEngine2D />
              </div>
            )}
            {(st.viewMode === '3d' || st.viewMode === 'split') && (
              <div
                className={`${
                  st.viewMode === 'split' ? 'h-1/2 w-full md:h-full md:w-1/2' : 'h-full w-full'
                } min-h-0 min-w-0`}
              >
                <SimulationEngine3D />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
