import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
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
 * font scaling, quick slide/simulation navigation, and synchronized 2D / 3D / 2D+3D stage.
 */
export const PresentationMode: React.FC<PresentationModeProps> = ({ onExit }) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [hudVisible, setHudVisible] = useState(true);
  const [fontScale, setFontScale] = useState(1.1);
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
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white"
      style={{ fontSize: `${Math.round(16 * fontScale)}px` }}
    >
      {/* Top Presentation Bar */}
      {hudVisible && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <span className="rounded bg-teal-700 px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wide text-white">
              Trình chiếu 16:9
            </span>
            <select
              value={sim.id}
              onChange={(e) => st.setActiveSim(e.target.value)}
              className="min-h-[40px] max-w-md rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm font-semibold text-white"
            >
              {SIMULATION_CATALOG.map((item, i) => (
                <option key={item.id} value={item.id}>
                  {i + 1}. [Địa lí {item.grade}] {item.title}
                </option>
              ))}
            </select>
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
                  onClick={() => st.setParam('viewMode', m.id)}
                  className={`min-h-[36px] rounded-md px-3 text-sm font-semibold ${
                    st.viewMode === m.id ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              onClick={st.togglePlay}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-sm font-semibold text-white hover:bg-slate-700"
            >
              {st.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {st.isPlaying ? 'Tạm dừng' : 'Chạy'}
            </button>

            <button
              onClick={() => setFontScale((s) => Math.max(0.9, Number((s - 0.1).toFixed(1))))}
              title="Thu nhỏ chữ"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              onClick={() => setFontScale((s) => Math.min(1.5, Number((s + 0.1).toFixed(1))))}
              title="Phóng to chữ"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              onClick={() => setHudVisible(false)}
              title="Ẩn thanh điều khiển (Phím H)"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-slate-800 px-3 text-sm hover:bg-slate-700"
            >
              <EyeOff className="h-4 w-4" />
              Ẩn HUD (H)
            </button>

            <button
              onClick={toggleFullscreen}
              title="Toàn màn hình (Phím F)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              onClick={onExit}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-rose-700 px-3.5 text-sm font-semibold text-white hover:bg-rose-800"
            >
              <X className="h-4 w-4" />
              Thoát
            </button>
          </div>
        </header>
      )}

      {/* Floating button when HUD is hidden */}
      {!hudVisible && (
        <button
          onClick={() => setHudVisible(true)}
          className="fixed right-4 top-4 z-50 inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900/90 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Eye className="h-4 w-4" />
          Hiện điều khiển (H)
        </button>
      )}

      {/* Stage Area (16:9 classroom projection) */}
      <main className="relative flex-1 overflow-hidden p-3 sm:p-4">
        <div className="mx-auto flex h-full max-w-[1600px] flex-col gap-3">
          {hudVisible && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-2.5">
              <div>
                <h1 className="text-lg font-bold text-white sm:text-xl">
                  {sim.title}
                </h1>
                <p className="text-sm text-slate-300">
                  Địa lí {sim.grade} · {sim.chapter} · {sim.learningSteps.remember}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => stepSim(-1)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm font-semibold hover:bg-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Bài trước
                </button>
                <span className="font-mono text-sm text-slate-400">
                  {currentIndex + 1}/{SIMULATION_CATALOG.length}
                </span>
                <button
                  onClick={() => stepSim(1)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm font-semibold hover:bg-slate-700"
                >
                  Bài sau
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Synchronized 2D / 3D / Split Stage */}
          <div className="relative flex flex-1 gap-3 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            {(st.viewMode === '2d' || st.viewMode === 'split') && (
              <div className={`${st.viewMode === 'split' ? 'w-1/2' : 'w-full'} h-full bg-white text-slate-900`}>
                <SimulationEngine2D />
              </div>
            )}
            {(st.viewMode === '3d' || st.viewMode === 'split') && (
              <div className={`${st.viewMode === 'split' ? 'w-1/2' : 'w-full'} h-full`}>
                <SimulationEngine3D />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
