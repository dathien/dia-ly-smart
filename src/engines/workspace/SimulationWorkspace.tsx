import React, { useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Heart,
  Info,
  Layers,
  Presentation,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useSimulationStore } from '../../core/SimulationState';
import { getSimulationById } from '../SimulationCatalog';
import { useResponsiveLayoutManager } from './ResponsiveLayoutManager';
import { SimulationControlPanel } from './SimulationControlPanel';
import { SimulationResultsPanel } from './SimulationResultsPanel';
import { SimulationViewport } from './SimulationViewport';

interface SimulationWorkspaceProps {
  onOpenPresentation?: () => void;
  onChooseAnotherModel?: () => void;
}

/**
 * Unified SimulationWorkspace (Section II – XII)
 * Applies consistently to ALL 16 geography simulations (Grades 10, 11, 12):
 * - Desktop (>=1200px): 70% Left Simulation (Viewport + Live Results + Object strip) | 30% Right Sticky Control Panel (320-360px)
 *   sized with dvh so teachers adjust parameters and watch model + results on ONE screen without vertical scrolling.
 * - Tablet (768-1199px): Full-width model priority + slide-over Control Panel drawer.
 * - Mobile (<768px): Model on top + adjustable-height touch bottom sheet Control Panel that never blocks the full model.
 */
export const SimulationWorkspace: React.FC<SimulationWorkspaceProps> = ({
  onOpenPresentation,
  onChooseAnotherModel,
}) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const layout = useResponsiveLayoutManager();

  const workspaceRootRef = useRef<HTMLDivElement | null>(null);
  const capture3DRef = useRef<(() => string | null) | null>(null);

  const [knowledgeExpanded, setKnowledgeExpanded] = useState(false);
  const [activeLearningStep, setActiveLearningStep] =
    useState<keyof typeof sim.learningSteps>('predict');

  const selectedObj = sim.objects.find((o) => o.id === st.selectedObjectId) ?? sim.objects[0];
  const isFav = st.favoriteSimIds.includes(sim.id);

  const handleFullscreen = () => {
    const el = workspaceRootRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const learningTabs: { key: keyof typeof sim.learningSteps; label: string }[] = [
    { key: 'predict', label: '1. Dự đoán' },
    { key: 'observe', label: '2. Quan sát' },
    { key: 'practice', label: '3. Thực hành' },
    { key: 'comment', label: '4. Nhận xét' },
    { key: 'explain', label: '5. Giải thích' },
    { key: 'remember', label: '6. Ghi nhớ' },
    { key: 'apply', label: '7. Vận dụng' },
  ];

  const desktopGridCols =
    layout.isDesktop && layout.controlsOpen && !layout.modelExpanded
      ? 'xl:grid-cols-[minmax(0,1fr)_350px]'
      : 'xl:grid-cols-[minmax(0,1fr)]';

  const mobileSheetHeightClass =
    layout.mobileSheetHeight === 'compact'
      ? 'h-[36dvh]'
      : layout.mobileSheetHeight === 'tall'
        ? 'h-[62dvh]'
        : 'h-[48dvh]';

  return (
    <div ref={workspaceRootRef} className="min-w-0 space-y-3 bg-[#F5F8FC]">
      {/* COMPACT LESSON TITLE HEADER (Single balanced strip, never pushes viewport off-screen) */}
      <header className="rounded-xl border border-[#DCE5F0] bg-white px-4 py-2.5 shadow-[0_1px_6px_rgba(11,57,84,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] font-semibold text-[#50607A]">
              <span className="text-[#0B3954]">Địa lí {sim.grade}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium">{sim.chapter}</span>
              {sim.styleTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#087F73]">{sim.styleTag}</span>
                </>
              )}
            </div>
            <h2 className="mt-0.5 break-words whitespace-normal text-[19px] font-bold leading-snug text-[#172B4D] sm:text-[21px]">
              {sim.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onChooseAnotherModel && (
              <button
                type="button"
                onClick={onChooseAnotherModel}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#EAF3FA] px-3 py-1.5 text-[15px] font-semibold text-[#0B3954] transition-colors hover:bg-sky-100"
              >
                <Layers className="h-4 w-4 shrink-0" />
                <span>Đổi mô hình</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => st.toggleFavoriteSim(sim.id)}
              aria-pressed={isFav}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                isFav
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC]'
              }`}
            >
              <Heart className={`h-4 w-4 shrink-0 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
              <span className="hidden sm:inline">{isFav ? 'Đã yêu thích' : 'Yêu thích'}</span>
            </button>

            {onOpenPresentation && (
              <button
                type="button"
                onClick={onOpenPresentation}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#087F73] px-3.5 py-1.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#06665C]"
              >
                <Presentation className="h-4 w-4 shrink-0" />
                <span>Trình chiếu 16:9</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================== MAIN 2-ZONE SIMULATION WORKSPACE (dvh-budgeted) ==================== */}
      <div
        className={`grid min-w-0 grid-cols-1 gap-3 ${desktopGridCols} ${
          layout.isDesktop
            ? layout.modelExpanded
              ? 'xl:h-[calc(100dvh-132px)] xl:min-h-[580px] xl:max-h-[920px]'
              : 'xl:h-[calc(100dvh-158px)] xl:min-h-[540px] xl:max-h-[840px]'
            : ''
        }`}
      >
        {/* LEFT ZONE (~70% Desktop, 100% when expanded/collapsed): Viewport + Live Results + Objects */}
        <section className="flex min-h-0 min-w-0 flex-col gap-2.5 rounded-xl border border-[#DCE5F0] bg-white p-3 shadow-[0_2px_10px_rgba(11,57,84,0.05)] sm:p-3.5">
          {/* 1. Synchronized 2D / 3D / 2D+3D Stage */}
          <div
            className={`min-h-0 min-w-0 flex-1 ${
              !layout.isDesktop ? 'h-[44dvh] min-h-[300px] sm:h-[52dvh] sm:min-h-[360px]' : ''
            }`}
          >
            <SimulationViewport
              capture3DRef={capture3DRef}
              controlsOpen={layout.controlsOpen}
              modelExpanded={layout.modelExpanded}
              onToggleControls={layout.toggleControls}
              onExpandModel={layout.expandModel}
              onRestoreLayout={layout.restoreLayout}
              onFullscreen={handleFullscreen}
            />
          </div>

          {/* 2. Live Analytical Result Cards (Directly under model — zero scrolling needed) */}
          <div className="shrink-0">
            <SimulationResultsPanel compact />
          </div>

          {/* 3. Compact Object Selector + Optional Narration & Scientific Note */}
          <div className="shrink-0 space-y-2 rounded-xl border border-[#DCE5F0] bg-[#F8FAFC] px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[15px] font-semibold text-[#172B4D]">Đối tượng 2D ↔ 3D:</span>
              {sim.objects.map((obj) => (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => st.setParam('selectedObjectId', obj.id)}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-[15px] font-medium transition-colors ${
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
              <div className="border-t border-[#DCE5F0] pt-2 text-[15px] leading-relaxed text-[#172B4D]">
                <span className="font-bold text-[#0B3954]">{selectedObj.name}:</span>{' '}
                <span>{selectedObj.description}</span>
                {selectedObj.facts.length > 0 && (
                  <span className="ml-2 text-[#50607A]">
                    ({selectedObj.facts.slice(0, 2).join(' · ')})
                  </span>
                )}
              </div>
            )}

            {/* Essential concise scientific disclaimer (scale/proportion note) */}
            <div className="flex items-start gap-2 border-t border-[#E2E8F0] pt-2 text-[14px] leading-snug text-[#50607A]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
              <span>{sim.scientificNote}</span>
            </div>
          </div>
        </section>

        {/* RIGHT ZONE (~30% Desktop: 350px sticky/height-bounded Control Panel) */}
        {layout.isDesktop && layout.controlsOpen && !layout.modelExpanded && (
          <div className="h-full min-h-0 min-w-0">
            <SimulationControlPanel onCollapse={() => layout.setControlsOpen(false)} />
          </div>
        )}
      </div>

      {/* ==================== TABLET SLIDE-OVER CONTROL DRAWER (768px – 1199px) ==================== */}
      {layout.isTablet && layout.controlsOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/25"
            aria-hidden="true"
            onClick={() => layout.setControlsOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 z-50 flex w-[min(370px,88vw)] flex-col p-2.5 shadow-2xl">
            <SimulationControlPanel
              onCollapse={() => layout.setControlsOpen(false)}
              collapseLabel="Đóng bảng điều khiển"
            />
          </div>
        </>
      )}

      {/* ==================== MOBILE ADJUSTABLE BOTTOM SHEET (<768px) ==================== */}
      {layout.isMobile && (
        <>
          {!layout.controlsOpen && (
            <div className="fixed right-3 bottom-3 z-40">
              <button
                type="button"
                onClick={() => layout.setControlsOpen(true)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#0B3954] px-4 py-2.5 text-[15px] font-bold text-white shadow-lg hover:bg-[#092D43]"
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                <span>Điều khiển thông số</span>
              </button>
            </div>
          )}

          {layout.controlsOpen && (
            <div
              className={`fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl border-t border-[#CBD5E1] bg-white shadow-[0_-8px_30px_rgba(11,57,84,0.18)] transition-[height] duration-200 ${mobileSheetHeightClass}`}
            >
              {/* Touch handle + height adjuster bar (never covers entire model) */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EDF2F7] px-3.5 py-2">
                <button
                  type="button"
                  onClick={layout.cycleMobileSheetHeight}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#F5F8FC] px-3 py-1 text-[15px] font-semibold text-[#0B3954]"
                >
                  <span className="inline-block h-1.5 w-8 rounded-full bg-[#94A3B8]" />
                  <span>
                    Cỡ bảng:{' '}
                    {layout.mobileSheetHeight === 'compact'
                      ? 'Thấp'
                      : layout.mobileSheetHeight === 'tall'
                        ? 'Cao'
                        : 'Vừa'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => layout.setControlsOpen(false)}
                  aria-label="Đóng bảng điều khiển"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5F0] bg-white text-[#172B4D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-hidden">
                <SimulationControlPanel hideHeader />
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== EXPANDABLE KNOWLEDGE & 7-STEP DISCOVERY SECTION ==================== */}
      <section className="rounded-xl border border-[#DCE5F0] bg-white shadow-[0_1px_6px_rgba(11,57,84,0.04)]">
        <button
          type="button"
          onClick={() => setKnowledgeExpanded((v) => !v)}
          aria-expanded={knowledgeExpanded}
          className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
        >
          <span className="inline-flex items-center gap-2 text-[16px] font-bold text-[#172B4D]">
            <BookOpen className="h-5 w-5 shrink-0 text-[#087F73]" />
            <span>Kiến thức SGK, Mục tiêu &amp; Hoạt động khám phá 7 bước</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-[#0B3954]">
            <span>{knowledgeExpanded ? 'Thu gọn' : 'Mở xem'}</span>
            {knowledgeExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {knowledgeExpanded && (
          <div className="space-y-4 border-t border-[#EDF2F7] px-4 py-4 sm:px-5">
            {/* Quick Guide + Objectives + Outcomes */}
            <p className="rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-3.5 text-[15px] leading-relaxed text-[#172B4D]">
              <strong className="text-[#0B3954]">Hướng dẫn nhanh:</strong> {sim.quickGuide}
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="text-[16px] font-bold text-[#0B3954]">Mục tiêu bài mô phỏng</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[15px] text-[#50607A]">
                  {sim.objectives.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-[#087F73]">Yêu cầu cần đạt</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[15px] text-[#50607A]">
                  {sim.outcomes.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Selected Object Role & Connections (when available) */}
            {selectedObj && (selectedObj.role || selectedObj.connections) && (
              <div className="grid gap-3 md:grid-cols-2">
                {selectedObj.role && (
                  <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFC] p-3 text-[15px]">
                    <span className="font-bold text-[#087F73]">Vai trò ({selectedObj.name}): </span>
                    <span className="text-[#172B4D]">{selectedObj.role}</span>
                  </div>
                )}
                {selectedObj.connections && (
                  <div className="rounded-xl border border-[#DCE5F0] bg-[#F8FAFC] p-3 text-[15px]">
                    <span className="font-bold text-[#0284C7]">Mối liên kết không gian: </span>
                    <span className="text-[#172B4D]">{selectedObj.connections}</span>
                  </div>
                )}
              </div>
            )}

            {/* 7-Step Classroom Discovery */}
            <div className="border-t border-[#EDF2F7] pt-4">
              <h3 className="text-[16px] font-bold text-[#172B4D]">Hoạt động học tập khám phá (7 bước)</h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {learningTabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveLearningStep(t.key)}
                    className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-[15px] font-semibold transition-colors ${
                      activeLearningStep === t.key
                        ? 'bg-[#0B3954] text-white'
                        : 'border border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-[#EAF3FA]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-3.5 text-[16px] leading-relaxed text-[#172B4D]">
                {sim.learningSteps[activeLearningStep]}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
