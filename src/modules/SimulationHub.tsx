import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Heart,
  Layers,
  LayoutGrid,
  List,
  Presentation,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { GradeLevel, NavIntent } from '../core/types';
import { useSimulationStore } from '../core/SimulationState';
import { getSimulationById, SIMULATION_CATALOG } from '../engines/SimulationCatalog';
import { SimulationLayout } from '../engines/SimulationLayout';

interface SimulationHubProps {
  navIntent?: NavIntent;
  onOpenPresentation: () => void;
}

type SimFilter = 'all' | 'favorites' | GradeLevel;
type CatalogDisplayMode = 'grid' | 'list';

/**
 * Normalize Vietnamese text for diacritics-insensitive search while preserving exact diacritics matching.
 */
function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const SimulationHub: React.FC<SimulationHubProps> = ({ navIntent, onOpenPresentation }) => {
  const [filter, setFilter] = useState<SimFilter>(navIntent?.simFilter ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [displayMode, setDisplayMode] = useState<CatalogDisplayMode>('grid');
  const [catalogExpanded, setCatalogExpanded] = useState(true);

  const activeSimId = useSimulationStore((s) => s.activeSimId);
  const favoriteSimIds = useSimulationStore((s) => s.favoriteSimIds);
  const setActiveSim = useSimulationStore((s) => s.setActiveSim);
  const toggleFavoriteSim = useSimulationStore((s) => s.toggleFavoriteSim);

  const catalogSectionRef = useRef<HTMLElement | null>(null);
  const stageSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (navIntent?.simFilter) {
      setFilter(navIntent.simFilter);
      setCatalogExpanded(true);
    }
  }, [navIntent?.simFilter, navIntent?.nonce]);

  const activeSim = useMemo(() => getSimulationById(activeSimId), [activeSimId]);

  const visibleCatalog = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    const normQuery = normalizeVietnamese(searchQuery);

    return SIMULATION_CATALOG.filter((sim) => {
      if (filter === 'favorites' && !favoriteSimIds.includes(sim.id)) {
        return false;
      }
      if (typeof filter === 'number' && sim.grade !== filter) {
        return false;
      }
      if (!rawQuery) return true;

      const haystackRaw = [
        sim.title,
        sim.chapter,
        `địa lí ${sim.grade}`,
        `lớp ${sim.grade}`,
        sim.shortDesc,
        sim.quickGuide,
        sim.styleTag ?? '',
        ...sim.objects.map((o) => `${o.name} ${o.category}`),
      ]
        .join(' ')
        .toLowerCase();

      if (haystackRaw.includes(rawQuery)) return true;
      return normalizeVietnamese(haystackRaw).includes(normQuery);
    });
  }, [filter, favoriteSimIds, searchQuery]);

  const hasActiveFilters = filter !== 'all' || searchQuery.trim().length > 0;

  const handleClearFilters = () => {
    setFilter('all');
    setSearchQuery('');
  };

  const handleOpenSimulation = (simId: string, collapseAfterSelect = false) => {
    setActiveSim(simId);
    if (collapseAfterSelect) {
      setCatalogExpanded(false);
    }
    requestAnimationFrame(() => {
      stageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleChooseAnotherModel = () => {
    setCatalogExpanded(true);
    requestAnimationFrame(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="mx-auto w-full max-w-[1680px] min-w-0 px-3 py-5 sm:px-6">
      {/* ==================== ACTIVE TEACHING BANNER (ALWAYS VISIBLE, NO TRUNCATION) ==================== */}
      <div className="mb-4 rounded-2xl border border-[#CFE4F5] bg-[#EAF3FA]/80 p-4 shadow-[0_2px_8px_rgba(11,57,84,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-[#087F73]">
              <span>Đang mở mô hình</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0B3954]">Địa lí {activeSim.grade}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#50607A]">{activeSim.chapter}</span>
            </div>
            <p className="mt-1 break-words whitespace-normal text-[17px] font-bold leading-snug text-[#172B4D]">
              {activeSim.title}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={catalogExpanded ? () => setCatalogExpanded(false) : handleChooseAnotherModel}
              aria-expanded={catalogExpanded}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0B3954]/25 bg-white px-4 py-2 text-[15px] font-semibold text-[#0B3954] transition-colors hover:bg-[#F5F8FC]"
            >
              {catalogExpanded ? (
                <>
                  <ChevronUp className="h-4 w-4 shrink-0" />
                  <span>Thu gọn danh sách mô hình</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 shrink-0" />
                  <span>Chọn mô hình khác ({SIMULATION_CATALOG.length})</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenPresentation}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#087F73] px-4 py-2 text-[15px] font-semibold text-white transition-colors hover:bg-[#06665C]"
            >
              <Presentation className="h-4 w-4 shrink-0" />
              <span>Trình chiếu 16:9</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== RESPONSIVE MODEL CATALOG & FILTERS ==================== */}
      <section
        ref={catalogSectionRef}
        aria-label="Danh mục mô hình mô phỏng Địa lí 2D và 3D"
        className="mb-6 rounded-2xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_10px_rgba(11,57,84,0.05)] sm:p-5"
      >
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#0B3954]">
              <Layers className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="break-words whitespace-normal text-[20px] font-bold leading-snug text-[#172B4D] sm:text-[22px]">
                Phòng thí nghiệm Mô phỏng Địa lí 2D & 3D đồng bộ ({SIMULATION_CATALOG.length} mô hình)
              </h1>
              <p className="mt-1 break-words text-[15px] leading-relaxed text-[#50607A]">
                3D Isometric Diorama và mô phỏng khoa học · Chuyển đổi mượt 2D, 3D và 2D + 3D · Đồng bộ chọn đối tượng hai chiều.
              </p>
            </div>
          </div>

          {/* Collapse / View Switcher Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-1"
              role="group"
              aria-label="Chế độ hiển thị danh sách mô hình"
            >
              <button
                type="button"
                onClick={() => setDisplayMode('grid')}
                aria-pressed={displayMode === 'grid'}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                  displayMode === 'grid'
                    ? 'bg-[#0B3954] text-white shadow-sm'
                    : 'text-[#172B4D] hover:bg-white'
                }`}
              >
                <LayoutGrid className="h-4 w-4 shrink-0" />
                <span>Lưới</span>
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('list')}
                aria-pressed={displayMode === 'list'}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                  displayMode === 'list'
                    ? 'bg-[#0B3954] text-white shadow-sm'
                    : 'text-[#172B4D] hover:bg-white'
                }`}
              >
                <List className="h-4 w-4 shrink-0" />
                <span>Danh sách</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCatalogExpanded((v) => !v)}
              aria-expanded={catalogExpanded}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3.5 py-2 text-[15px] font-semibold text-[#172B4D] hover:bg-[#EAF3FA]"
            >
              {catalogExpanded ? (
                <>
                  <ChevronUp className="h-4 w-4 shrink-0" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 shrink-0" />
                  <span>Mở danh sách</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Filter Buttons & Search Toolbar (Always wraps cleanly, zero horizontal overflow) */}
        <div className="mt-4 space-y-3 border-t border-[#EDF2F7] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Tất cả (${SIMULATION_CATALOG.length})` },
                { id: 10, label: 'Địa lí 10' },
                { id: 11, label: 'Địa lí 11' },
                { id: 12, label: 'Địa lí 12' },
              ] as { id: SimFilter; label: string }[]
            ).map((g) => (
              <button
                key={String(g.id)}
                type="button"
                onClick={() => {
                  setFilter(g.id);
                  setCatalogExpanded(true);
                }}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors ${
                  filter === g.id
                    ? 'bg-[#0B3954] text-white shadow-sm'
                    : 'border border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-[#EAF3FA]'
                }`}
              >
                {g.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setFilter('favorites');
                setCatalogExpanded(true);
              }}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors ${
                filter === 'favorites'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <Heart className="h-4 w-4 shrink-0" />
              <span>Yêu thích ({favoriteSimIds.length})</span>
            </button>

            <button
              type="button"
              onClick={onOpenPresentation}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#087F73] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#06665C]"
            >
              <Presentation className="h-4 w-4 shrink-0" />
              <span>Trình chiếu 16:9</span>
            </button>
          </div>

          {/* Search Bar + Result Counter + Clear Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 flex-1 basis-[260px]">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#50607A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCatalogExpanded(true);
                }}
                placeholder="Tìm theo tên mô hình hoặc từ khóa (có dấu hoặc không dấu: nui lua, kien tao, bao, vung kinh te...)"
                aria-label="Tìm kiếm mô hình mô phỏng theo tên hoặc từ khóa"
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pr-10 pl-10 text-[15px] text-[#172B4D] placeholder:text-[#64748B] focus:border-[#0284C7] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#50607A] hover:bg-[#F5F8FC] hover:text-[#172B4D]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[15px] font-semibold text-[#50607A]">
                Kết quả:{' '}
                <strong className="font-mono text-[#0B3954]">
                  {visibleCatalog.length}/{SIMULATION_CATALOG.length}
                </strong>{' '}
                mô hình
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3.5 py-2 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Xóa bộ lọc</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Responsive Card Grid OR Clean List View (NEVER 1 horizontal row, NEVER truncated titles) */}
        {catalogExpanded && (
          <div className="mt-5">
            {visibleCatalog.length === 0 ? (
              <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-6 text-center">
                <p className="text-[16px] font-semibold text-[#172B4D]">
                  {filter === 'favorites' && !searchQuery.trim()
                    ? 'Chưa có mô phỏng yêu thích nào.'
                    : 'Không tìm thấy mô hình phù hợp với bộ lọc hiện tại.'}
                </p>
                <p className="mt-1.5 text-[15px] text-[#50607A]">
                  {filter === 'favorites' && !searchQuery.trim()
                    ? 'Nhấn biểu tượng trái tim trên bất kì thẻ mô hình nào để lưu vào danh sách Yêu thích.'
                    : 'Thử nhập từ khóa khác (không cần dấu) hoặc nhấn Xóa bộ lọc để xem đủ 16 mô hình.'}
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B3954] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092D43]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Hiển thị tất cả {SIMULATION_CATALOG.length} mô hình</span>
                </button>
              </div>
            ) : displayMode === 'grid' ? (
              <div className="geo-sim-catalog-container">
                <div className="geo-sim-card-grid">
                {visibleCatalog.map((sim) => {
                  const isSelected = sim.id === activeSimId;
                  const isFav = favoriteSimIds.includes(sim.id);

                  return (
                    <article
                      key={sim.id}
                      className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? 'border-[#0B3954] bg-[#F0F7FD] ring-2 ring-[#0B3954]/20 shadow-[0_4px_14px_rgba(11,57,84,0.10)]'
                          : 'border-[#DCE5F0] bg-white hover:border-[#0284C7] hover:shadow-sm'
                      }`}
                    >
                      <div className="min-w-0">
                        {/* Top metadata row (Zero-pill clean text + Favorite button) */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-[#087F73]">
                            <span>Địa lí {sim.grade}</span>
                            <span className="mx-1.5 text-[#94A3B8]" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-medium text-[#50607A]">{sim.chapter}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleFavoriteSim(sim.id)}
                            aria-label={isFav ? `Bỏ yêu thích ${sim.title}` : `Lưu yêu thích ${sim.title}`}
                            aria-pressed={isFav}
                            title={isFav ? 'Bỏ khỏi yêu thích' : 'Lưu vào yêu thích'}
                            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                              isFav
                                ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                                : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#50607A] hover:bg-white hover:text-rose-600'
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-600' : ''}`} />
                          </button>
                        </div>

                        {/* Full Model Title — NEVER truncated or ellipsized */}
                        <h2 className="mt-2 break-words whitespace-normal text-[17px] font-bold leading-snug text-[#172B4D]">
                          {sim.title}
                        </h2>

                        {/* Main Simulation Content Summary */}
                        <p className="mt-2 break-words whitespace-normal text-[15px] leading-relaxed text-[#50607A]">
                          {sim.shortDesc}
                        </p>
                      </div>

                      {/* Card Footer: Selected status + Open button */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[15px] font-semibold ${
                            isSelected ? 'text-[#0B3954]' : 'text-[#50607A]'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#087F73]" />
                              <span>Đang chọn</span>
                            </>
                          ) : (
                            <span>2D & 3D đồng bộ</span>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleOpenSimulation(sim.id, true)}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors ${
                            isSelected
                              ? 'bg-[#087F73] text-white hover:bg-[#06665C]'
                              : 'bg-[#0B3954] text-white hover:bg-[#092D43]'
                          }`}
                        >
                          <span>{isSelected ? 'Xem khung mô phỏng' : 'Mở mô hình'}</span>
                          <ArrowRight className="h-4 w-4 shrink-0" />
                        </button>
                      </div>
                    </article>
                  );
                })}
                </div>
              </div>
            ) : (
              /* Clean List View */
              <div className="space-y-3">
                {visibleCatalog.map((sim) => {
                  const isSelected = sim.id === activeSimId;
                  const isFav = favoriteSimIds.includes(sim.id);

                  return (
                    <article
                      key={sim.id}
                      className={`flex flex-col gap-3 rounded-2xl border p-4 transition-all md:flex-row md:items-center md:justify-between ${
                        isSelected
                          ? 'border-[#0B3954] bg-[#F0F7FD] ring-2 ring-[#0B3954]/20'
                          : 'border-[#DCE5F0] bg-white hover:border-[#0284C7]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-[#087F73]">
                          <span>Địa lí {sim.grade}</span>
                          <span className="text-[#94A3B8]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-medium text-[#50607A]">{sim.chapter}</span>
                          {isSelected && (
                            <>
                              <span className="text-[#94A3B8]" aria-hidden="true">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#0B3954]">
                                <CheckCircle2 className="h-4 w-4 text-[#087F73]" />
                                Đang chọn
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="mt-1 break-words whitespace-normal text-[17px] font-bold leading-snug text-[#172B4D]">
                          {sim.title}
                        </h2>
                        <p className="mt-1 break-words whitespace-normal text-[15px] leading-relaxed text-[#50607A]">
                          {sim.shortDesc}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleFavoriteSim(sim.id)}
                          aria-label={isFav ? `Bỏ yêu thích ${sim.title}` : `Lưu yêu thích ${sim.title}`}
                          aria-pressed={isFav}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[15px] font-semibold transition-colors ${
                            isFav
                              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:bg-white'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
                          <span>{isFav ? 'Đã lưu' : 'Yêu thích'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenSimulation(sim.id, true)}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-[15px] font-semibold text-white transition-colors ${
                            isSelected ? 'bg-[#087F73] hover:bg-[#06665C]' : 'bg-[#0B3954] hover:bg-[#092D43]'
                          }`}
                        >
                          <span>{isSelected ? 'Xem mô phỏng' : 'Mở mô hình'}</span>
                          <ArrowRight className="h-4 w-4 shrink-0" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ==================== SYNCHRONIZED 2D & 3D SIMULATION WORKSPACE ==================== */}
      <div ref={stageSectionRef} className="min-w-0 scroll-mt-20">
        <SimulationLayout
          onOpenPresentation={onOpenPresentation}
          onChooseAnotherModel={handleChooseAnotherModel}
        />
      </div>
    </div>
  );
};
