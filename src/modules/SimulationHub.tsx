import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Layers, Presentation } from 'lucide-react';
import { GradeLevel, NavIntent } from '../core/types';
import { useSimulationStore } from '../core/SimulationState';
import { SIMULATION_CATALOG } from '../engines/SimulationCatalog';
import { SimulationLayout } from '../engines/SimulationLayout';

interface SimulationHubProps {
  navIntent?: NavIntent;
  onOpenPresentation: () => void;
}

type SimFilter = 'all' | 'favorites' | GradeLevel;

export const SimulationHub: React.FC<SimulationHubProps> = ({ navIntent, onOpenPresentation }) => {
  const [filter, setFilter] = useState<SimFilter>(navIntent?.simFilter ?? 'all');
  const activeSimId = useSimulationStore((s) => s.activeSimId);
  const favoriteSimIds = useSimulationStore((s) => s.favoriteSimIds);
  const setActiveSim = useSimulationStore((s) => s.setActiveSim);

  useEffect(() => {
    if (navIntent?.simFilter) setFilter(navIntent.simFilter);
  }, [navIntent?.simFilter, navIntent?.nonce]);

  const visibleCatalog = useMemo(() => {
    if (filter === 'all') return SIMULATION_CATALOG;
    if (filter === 'favorites') {
      return SIMULATION_CATALOG.filter((s) => favoriteSimIds.includes(s.id));
    }
    return SIMULATION_CATALOG.filter((s) => s.grade === filter);
  }, [filter, favoriteSimIds]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Compact Catalog Selector Header */}
      <div className="mb-5 rounded-xl border border-[#DCE5F0] bg-white p-4 shadow-[0_2px_8px_rgba(11,57,84,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 shrink-0 text-[#0B3954]" />
            <div>
              <h1 className="text-[18px] font-bold text-[#172B4D]">
                Phòng thí nghiệm Mô phỏng Địa lí 2D & 3D đồng bộ ({SIMULATION_CATALOG.length} mô hình)
              </h1>
              <p className="text-[14px] text-[#50607A]">
                3D Isometric Diorama + Mô phỏng khoa học · Chuyển đổi mượt 2D | 3D | 2D + 3D · Đồng bộ chọn đối tượng hai chiều.
              </p>
            </div>
          </div>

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
                onClick={() => setFilter(g.id)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-[15px] font-semibold transition-colors ${
                  filter === g.id
                    ? 'bg-[#0B3954] text-white'
                    : 'bg-[#F5F8FC] text-[#172B4D] hover:bg-[#EAF3FA]'
                }`}
              >
                {g.label}
              </button>
            ))}

            <button
              onClick={() => setFilter('favorites')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[15px] font-semibold transition-colors ${
                filter === 'favorites'
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <Heart className="h-4 w-4" />
              Yêu thích ({favoriteSimIds.length})
            </button>

            <button
              onClick={onOpenPresentation}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#087F73] px-3.5 py-1.5 text-[15px] font-semibold text-white hover:bg-[#06665C]"
            >
              <Presentation className="h-4 w-4" />
              Trình chiếu 16:9
            </button>
          </div>
        </div>

        {/* Horizontal scrollable simulation selector */}
        <div className="geo-scroll mt-3 flex gap-2 overflow-x-auto pb-1.5">
          {visibleCatalog.length === 0 ? (
            <div className="rounded-xl bg-[#F5F8FC] px-4 py-3 text-[15px] text-[#50607A]">
              Chưa có mô phỏng yêu thích nào. Nhấn nút <strong>Yêu thích</strong> ở mô hình bất kì để lưu nhanh tại đây.
            </div>
          ) : (
            visibleCatalog.map((sim) => {
              const active = sim.id === activeSimId;
              const isFav = favoriteSimIds.includes(sim.id);
              return (
                <button
                  key={sim.id}
                  onClick={() => setActiveSim(sim.id)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors ${
                    active
                      ? 'border-[#0B3954] bg-[#0B3954] font-semibold text-white shadow-sm'
                      : 'border-[#DCE5F0] bg-[#F5F8FC] text-[#172B4D] hover:border-[#0284C7] hover:bg-white'
                  }`}
                >
                  <span className={`font-mono text-[13px] ${active ? 'text-[#7DD3FC]' : 'text-[#087F73]'}`}>
                    L{sim.grade}
                  </span>
                  <span>{sim.title}</span>
                  {isFav && (
                    <Heart
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'fill-rose-300 text-rose-300' : 'fill-rose-500 text-rose-500'
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Upgraded Synchronized SimulationLayout */}
      <SimulationLayout onOpenPresentation={onOpenPresentation} />
    </div>
  );
};
