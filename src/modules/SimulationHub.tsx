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
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { GradeLevel, NavIntent } from '../core/types';
import { useSimulationStore } from '../core/SimulationState';
import { SIMULATION_CATALOG } from '../engines/SimulationCatalog';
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
  // Collapsed by default so the Simulation Workspace fits immediately above the fold on desktop
  const [catalogExpanded, setCatalogExpanded] = useState<boolean>(
    Boolean(navIntent?.simFilter && !navIntent?.simId)
  );

  const activeSimId = useSimulationStore((s) => s.activeSimId);
  const favoriteSimIds = useSimulationStore((s) => s.favoriteSimIds);
  const setActiveSim = useSimulationStore((s) => s.setActiveSim);
  const toggleFavoriteSim = useSimulationStore((s) => s.toggleFavoriteSim);

  const catalogSectionRef = useRef<HTMLElement | null>(null);
  const stageSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (navIntent?.simId) {
      setCatalogExpanded(false);
    } else if (navIntent?.simFilter) {
      setFilter(navIntent.simFilter);
      setCatalogExpanded(true);
    }
  }, [navIntent?.simFilter, navIntent?.simId, navIntent?.nonce]);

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

  const handleOpenSimulation = (simId: string, collapseAfterSelect = true) => {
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
    <div className="mx-auto w-full max-w-[1720px] min-w-0 px-3 py-3 sm:px-5">
      {/* ==================== COMPACT MODEL CATALOG BAR + COLLAPSIBLE RESPONSIVE CARD GRID ==================== */}
      <section
        ref={catalogSectionRef}
        aria-label="Danh mục mô hình mô phỏng Địa lí 2D và 3D"
        className="mb-3 rounded-xl border border-[#DCE5F0] bg-white px-3.5 py-2.5 shadow-[0_1px_6px_rgba(11,57,84,0.04)]"
      >
        {/* Single Compact Filter & Search Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCatalogExpanded((v) => !v)}
              aria-expanded={catalogExpanded}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[15px] font-bold transition-colors ${
                catalogExpanded
                  ? 'bg-[#0B3954] text-white'
                  : 'border border-[#0B3954]/25 bg-[#EAF3FA] text-[#0B3954] hover:bg-sky-100'
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" />
              <span>Kho mô phỏng ({SIMULATION_CATALOG.length})</span>
              {catalogExpanded ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
            </button>

            {(
              [
                { id: 'all', label: 'Tất cả' },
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
                className={`min-h-[40px] rounded-xl px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                  filter === g.id && catalogExpanded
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
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                filter === 'favorites' && catalogExpanded
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <Heart className="h-4 w-4 shrink-0" />
              <span>Yêu thích ({favoriteSimIds.length})</span>
            </button>
          </div>

          {/* Search Input + View Toggle */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:flex-initial">
            <div className="relative min-w-[200px] flex-1 sm:w-[270px] sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#50607A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCatalogExpanded(true);
                }}
                placeholder="Tìm nhanh mô hình (nui lua, kien tao...)"
                aria-label="Tìm kiếm mô hình mô phỏng theo tên hoặc từ khóa"
                className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white py-1.5 pr-9 pl-9 text-[15px] text-[#172B4D] placeholder:text-[#64748B] focus:border-[#0284C7] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#50607A] hover:bg-[#F5F8FC] hover:text-[#172B4D]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {catalogExpanded && (
              <div
                className="inline-flex rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-0.5"
                role="group"
                aria-label="Chế độ hiển thị danh sách mô hình"
              >
                <button
                  type="button"
                  onClick={() => setDisplayMode('grid')}
                  aria-pressed={displayMode === 'grid'}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-[15px] font-semibold transition-colors ${
                    displayMode === 'grid'
                      ? 'bg-[#0B3954] text-white'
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
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-[15px] font-semibold transition-colors ${
                    displayMode === 'list'
                      ? 'bg-[#0B3954] text-white'
                      : 'text-[#172B4D] hover:bg-white'
                  }`}
                >
                  <List className="h-4 w-4 shrink-0" />
                  <span>Danh sách</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Expandable Responsive Card Grid OR Clean List View */}
        {catalogExpanded && (
          <div className="mt-3 border-t border-[#EDF2F7] pt-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-[#50607A]">
                Hiển thị{' '}
                <strong className="font-mono text-[#0B3954]">
                  {visibleCatalog.length}/{SIMULATION_CATALOG.length}
                </strong>{' '}
                mô hình Địa lí 2D &amp; 3D đồng bộ
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-1 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA]"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Xóa bộ lọc</span>
                </button>
              )}
            </div>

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

                          <h3 className="mt-2 break-words whitespace-normal text-[17px] font-bold leading-snug text-[#172B4D]">
                            {sim.title}
                          </h3>

                          <p className="mt-2 break-words whitespace-normal text-[15px] leading-relaxed text-[#50607A]">
                            {sim.shortDesc}
                          </p>
                        </div>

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
                              <span>2D &amp; 3D đồng bộ</span>
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleOpenSimulation(sim.id, true)}
                            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors ${
                              isSelected
                                ? 'bg-[#087F73] text-white hover:bg-[#06665C]'
                                : 'bg-[#0B3954] text-white hover:bg-[#092D43]'
                            }`}
                          >
                            <span>{isSelected ? 'Đang mở' : 'Mở mô hình'}</span>
                            <ArrowRight className="h-4 w-4 shrink-0" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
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
                        <h3 className="mt-1 break-words whitespace-normal text-[17px] font-bold leading-snug text-[#172B4D]">
                          {sim.title}
                        </h3>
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
                          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[15px] font-semibold transition-colors ${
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
                          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-[15px] font-semibold text-white transition-colors ${
                            isSelected ? 'bg-[#087F73] hover:bg-[#06665C]' : 'bg-[#0B3954] hover:bg-[#092D43]'
                          }`}
                        >
                          <span>{isSelected ? 'Đang mở' : 'Mở mô hình'}</span>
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

      {/* ==================== UNIFIED SYNCHRONIZED 2D & 3D SIMULATION WORKSPACE ==================== */}
      <div ref={stageSectionRef} className="min-w-0 scroll-mt-16">
        <SimulationLayout
          onOpenPresentation={onOpenPresentation}
          onChooseAnotherModel={handleChooseAnotherModel}
        />
      </div>
    </div>
  );
};
