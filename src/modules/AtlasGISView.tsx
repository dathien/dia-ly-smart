import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Factory,
  FolderHeart,
  Gamepad2,
  Globe2,
  Map as MapIcon,
  MapPinOff,
  Mountain,
  PackageCheck,
  PenTool,
  Ruler,
  Search,
  Star,
} from 'lucide-react';
import { NavIntent } from '../core/types';
import BlankMapStudio from '../mapstudio/BlankMapStudio';
import { GeoMapWorkspace } from '../mapstudio/GeoMapWorkspace';
import MapAuthoringStudio from '../mapstudio/MapAuthoringStudio';
import MapExportScormView from '../mapstudio/MapExportScormView';
import MapGamesArena from '../mapstudio/MapGamesArena';
import { GEO_MAP_LIBRARY, normalizeViText } from '../mapstudio/mapLibraryData';
import MyMapsLibrary from '../mapstudio/MyMapsLibrary';
import {
  GeoMapLibraryItem,
  MapAuthoringProject,
  MapStudioSectionId,
} from '../mapstudio/types';

interface AtlasGISViewProps {
  navIntent?: NavIntent;
}

interface StudioCardDef {
  id: Exclude<MapStudioSectionId, 'hub'>;
  number: number;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  accentBg: string;
  accentText: string;
}

const STUDIO_12_CARDS: StudioCardDef[] = [
  {
    id: 'atlat-vietnam',
    number: 1,
    title: 'Atlat Việt Nam',
    subtitle: 'Khám phá tự nhiên, hành chính, 6 vùng kinh tế và chủ quyền Hoàng Sa, Trường Sa.',
    icon: MapIcon,
    accentBg: 'bg-sky-50 border-sky-200',
    accentText: 'text-sky-800',
  },
  {
    id: 'atlat-world',
    number: 2,
    title: 'Atlat thế giới',
    subtitle: 'Khám phá tự nhiên, dân cư và kinh tế thế giới.',
    icon: Globe2,
    accentBg: 'bg-indigo-50 border-indigo-200',
    accentText: 'text-indigo-800',
  },
  {
    id: 'physical-maps',
    number: 3,
    title: 'Bản đồ địa lí tự nhiên',
    subtitle: 'Địa hình, khí hậu gió mùa, hệ thống sông ngòi, đất, sinh vật và thiên tai.',
    icon: Compass,
    accentBg: 'bg-emerald-50 border-emerald-200',
    accentText: 'text-emerald-800',
  },
  {
    id: 'socioecon-maps',
    number: 4,
    title: 'Bản đồ kinh tế – xã hội',
    subtitle: 'Dân cư, đô thị hóa, nông – công nghiệp, giao thông, du lịch và 4 vùng động lực.',
    icon: Factory,
    accentBg: 'bg-amber-50 border-amber-200',
    accentText: 'text-amber-800',
  },
  {
    id: 'terrain-3d',
    number: 5,
    title: 'Bản đồ địa hình 3D',
    subtitle: 'Quan sát độ cao địa hình 3D thực tế, xoay nghiêng góc nhìn và vẽ lát cắt độ cao.',
    icon: Mountain,
    accentBg: 'bg-teal-50 border-teal-200',
    accentText: 'text-teal-800',
  },
  {
    id: 'lesson-maps',
    number: 6,
    title: 'Bản đồ tương tác theo bài học',
    subtitle: 'Thư viện bản đồ chuẩn hóa bám sát từng bài học SGK Kết nối tri thức lớp 10, 11, 12.',
    icon: BookOpen,
    accentBg: 'bg-blue-50 border-blue-200',
    accentText: 'text-blue-800',
  },
  {
    id: 'gis-practice',
    number: 7,
    title: 'Thực hành GIS',
    subtitle: 'Đo khoảng cách km, diện tích km², đọc tọa độ địa lí, vẽ đối tượng và xuất GeoJSON.',
    icon: Ruler,
    accentBg: 'bg-cyan-50 border-cyan-200',
    accentText: 'text-cyan-800',
  },
  {
    id: 'blank-maps',
    number: 8,
    title: 'Bản đồ câm',
    subtitle: 'Ẩn tên địa danh và lớp dữ liệu, điền tên, kéo thả nhãn, định vị và xuất phiếu học tập.',
    icon: MapPinOff,
    accentBg: 'bg-orange-50 border-orange-200',
    accentText: 'text-orange-800',
  },
  {
    id: 'map-challenges',
    number: 9,
    title: 'Thử thách bản đồ',
    subtitle: 'Trò chơi địa lí tương tác trực tiếp trên bản đồ Việt Nam và thế giới.',
    icon: Gamepad2,
    accentBg: 'bg-violet-50 border-violet-200',
    accentText: 'text-violet-800',
  },
  {
    id: 'map-authoring',
    number: 10,
    title: 'Tạo bản đồ tương tác',
    subtitle: 'Thiết kế bản đồ bài giảng không cần lập trình từ Word, PDF, dữ liệu bản đồ hoặc ảnh SGK.',
    icon: PenTool,
    accentBg: 'bg-rose-50 border-rose-200',
    accentText: 'text-rose-800',
  },
  {
    id: 'my-maps',
    number: 11,
    title: 'Kho bản đồ của tôi',
    subtitle: 'Quản lí dự án lưu trên thiết bị, phân thư mục và sao lưu tệp bản đồ ngoại tuyến.',
    icon: FolderHeart,
    accentBg: 'bg-slate-100 border-slate-300',
    accentText: 'text-slate-800',
  },
  {
    id: 'export-scorm',
    number: 12,
    title: 'Xuất học liệu và SCORM',
    subtitle: 'Đóng gói HTML độc lập, HTML ZIP, SCORM 1.2 / 2004, phiếu PDF và theo dõi tiến độ.',
    icon: PackageCheck,
    accentBg: 'bg-lime-50 border-lime-200',
    accentText: 'text-lime-800',
  },
];

const WORKSPACE_SECTIONS = new Set<MapStudioSectionId>([
  'atlat-vietnam',
  'atlat-world',
  'physical-maps',
  'socioecon-maps',
  'terrain-3d',
  'gis-practice',
]);

const FAV_STORAGE_KEY = 'geosmart_mapstudio_favs_v1';

export const AtlasGISView: React.FC<AtlasGISViewProps> = ({ navIntent }) => {
  const [activeSection, setActiveSection] = useState<MapStudioSectionId>('hub');
  const [activeLibraryMap, setActiveLibraryMap] = useState<GeoMapLibraryItem | null>(null);
  const [editingProject, setEditingProject] = useState<MapAuthoringProject | null>(null);
  const [exportProject, setExportProject] = useState<MapAuthoringProject | null>(null);

  // Library browser filters
  const [gradeFilter, setGradeFilter] = useState<'all' | '10' | '11' | '12'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAV_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // React cleanly to Top Menu or Home nav intents
  useEffect(() => {
    if (!navIntent) return;
    if (navIntent.studioSection) {
      setActiveLibraryMap(null);
      setActiveSection(navIntent.studioSection as MapStudioSectionId);
      return;
    }
    if (navIntent.atlasScope === 'vietnam') {
      setActiveLibraryMap(null);
      setActiveSection('atlat-vietnam');
    } else if (navIntent.atlasScope === 'world') {
      setActiveLibraryMap(null);
      setActiveSection('atlat-world');
    } else if (navIntent.atlasScope === 'gis') {
      setActiveLibraryMap(null);
      setActiveSection('gis-practice');
    }
  }, [navIntent?.studioSection, navIntent?.atlasScope, navIntent?.nonce]);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const filteredLibraryMaps = useMemo(() => {
    const q = normalizeViText(searchQuery);
    return GEO_MAP_LIBRARY.filter((item) => {
      if (gradeFilter !== 'all' && String(item.grade) !== gradeFilter) return false;
      if (categoryFilter === 'favorites' && !favoriteIds.includes(item.id)) return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'favorites' && item.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = normalizeViText(
          `${item.title} ${item.chapterGroup} ${item.lessonRef} ${item.summary}`
        );
        return hay.includes(q);
      }
      return true;
    });
  }, [gradeFilter, categoryFilter, searchQuery, favoriteIds]);

  const openLibraryMap = (item: GeoMapLibraryItem) => {
    setActiveLibraryMap(item);
    const targetSection: MapStudioSectionId =
      item.mapMode === 'terrain-3d'
        ? 'terrain-3d'
        : item.atlasScope === 'world' || item.atlasScope === 'country'
        ? 'atlat-world'
        : item.category === 'socioecon'
        ? 'socioecon-maps'
        : item.category === 'natural'
        ? 'physical-maps'
        : 'atlat-vietnam';
    setActiveSection(targetSection);
  };

  const activeCardMeta = useMemo(
    () => STUDIO_12_CARDS.find((c) => c.id === activeSection) ?? null,
    [activeSection]
  );

  // Reusable Curriculum Map Library Browser (shown on Hub and Lesson Maps view)
  const renderCurriculumLibraryBrowser = (heading: string) => (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[#172B4D]">{heading}</h3>
          <p className="mt-1 text-[15px] text-slate-600">
            Mở trực tiếp bản đồ 2D, địa hình 3D hoặc chế độ song song 2D + 3D gắn với từng bài học SGK Kết nối tri thức.
          </p>
        </div>
        <div className="text-[15px] font-semibold text-sky-800">
          Hiển thị {filteredLibraryMaps.length} / {GEO_MAP_LIBRARY.length} bản đồ chuẩn hóa
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'Tất cả lớp' },
              { id: '10', label: 'Địa lí 10' },
              { id: '11', label: 'Địa lí 11' },
              { id: '12', label: 'Địa lí 12' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGradeFilter(g.id)}
              className={`rounded-xl px-3.5 py-2 text-[15px] font-semibold transition ${
                gradeFilter === g.id
                  ? 'bg-sky-700 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full max-w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700 sm:w-auto"
        >
          <option value="all">Tất cả chuyên đề</option>
          <option value="vietnam">Atlat Việt Nam</option>
          <option value="world">Atlat Thế giới</option>
          <option value="region">Quốc gia &amp; Khu vực 11</option>
          <option value="natural">Địa lí tự nhiên</option>
          <option value="socioecon">Kinh tế – xã hội</option>
          <option value="terrain">Địa hình 3D</option>
          <option value="maritime">Biển đảo &amp; Chủ quyền</option>
          <option value="favorites">Đã đánh dấu yêu thích ({favoriteIds.length})</option>
        </select>

        <div className="relative min-w-[230px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên bài học, vùng, quốc gia..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-4 pl-10 text-[15px] text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Responsive Card Grid for Verified Maps */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredLibraryMaps.map((item) => {
          const isFav = favoriteIds.includes(item.id);
          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-sky-400 hover:bg-white hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[15px] font-bold text-sky-800">
                    Địa lí lớp {item.grade} · {item.supports3D ? '2D & Địa hình 3D' : 'Bản đồ 2D'}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(item.id)}
                    className="rounded-lg p-1 text-slate-500 hover:text-amber-600"
                    title="Đánh dấu yêu thích"
                  >
                    <Star className={`h-5 w-5 ${isFav ? 'fill-amber-400 text-amber-500' : ''}`} />
                  </button>
                </div>
                <h4 className="mt-1.5 text-lg font-bold leading-snug text-[#172B4D]">{item.title}</h4>
                <div className="mt-1 text-[15px] font-medium text-indigo-800">{item.lessonRef}</div>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{item.summary}</p>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-3">
                <div className="text-[15px] text-slate-600">
                  Nguồn: {item.citation.source} ({item.citation.year})
                </div>
                <button
                  type="button"
                  onClick={() => openLibraryMap(item)}
                  className="w-full rounded-xl bg-sky-700 px-4 py-2.5 text-[15px] font-bold text-white hover:bg-sky-800"
                >
                  Mở bản đồ tương tác
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 px-3 py-4 sm:px-5 lg:px-6">
      {/* COMPACT SECTION HEADER WITH GUARANTEED HIGH CONTRAST (#FFFFFF / #E0F2FE) */}
      <div className="rounded-2xl border border-[#0B3954] bg-gradient-to-r from-[#0B3954] via-[#0E4B70] to-[#0F6384] px-4 py-3.5 text-white shadow-sm sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            {activeSection === 'hub' ? (
              <>
                <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#FFFFFF] sm:text-[26px]">
                  GEO MAP STUDIO – Bản đồ địa lí tương tác
                </h1>
                <p className="mt-1 text-[15px] leading-snug text-[#E0F2FE]">
                  Khám phá Trái Đất – Hiểu thế giới.
                </p>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('hub');
                    setActiveLibraryMap(null);
                  }}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 py-1.5 text-[15px] font-semibold text-[#FFFFFF] hover:bg-white/25"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kho bản đồ
                </button>
                <div className="min-w-0 flex-1">
                  <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#FFFFFF] sm:text-[26px]">
                    {activeLibraryMap ? activeLibraryMap.title : activeCardMeta?.title ?? 'Kho bản đồ'}
                  </h1>
                  <p className="mt-0.5 text-[15px] leading-snug text-[#E0F2FE]">
                    {activeLibraryMap
                      ? `${activeLibraryMap.lessonRef} · ${activeLibraryMap.chapterGroup}`
                      : activeCardMeta?.subtitle ?? 'Khám phá bản đồ địa lí tương tác.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* HUB VIEW: RESPONSIVE CARD GRID + CURRICULUM MAP LIBRARY */}
      {activeSection === 'hub' && (
        <div className="space-y-6">
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-bold text-[#172B4D]">
                Kho phân hệ bản đồ, thực hành GIS, bản đồ câm, trò chơi &amp; xuất học liệu
              </h2>
              <span className="text-[15px] text-slate-600">
                Chọn một phân hệ bên dưới để bắt đầu giảng dạy hoặc học tập
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {STUDIO_12_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setActiveLibraryMap(null);
                      setActiveSection(card.id);
                    }}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-sky-500 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${card.accentBg} ${card.accentText}`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="text-[15px] font-bold text-slate-400 group-hover:text-sky-700">
                          #{String(card.number).padStart(2, '0')}
                        </span>
                      </div>
                      <h3 className="mt-3.5 text-lg font-bold leading-snug text-slate-900 group-hover:text-sky-800">
                        {card.title}
                      </h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{card.subtitle}</p>
                    </div>
                    <div className="mt-4 text-[15px] font-bold text-sky-700 group-hover:translate-x-0.5 transition">
                      Mở phân hệ →
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {renderCurriculumLibraryBrowser('Thư viện bản đồ chuẩn hóa theo chương trình Địa lí 10 · 11 · 12')}
        </div>
      )}

      {/* SECTION: 2D / 3D / SPLIT MAP & GIS WORKSPACE */}
      {WORKSPACE_SECTIONS.has(activeSection) && (
        <GeoMapWorkspace
          key={`${activeSection}-${activeLibraryMap?.id ?? 'default'}`}
          initialSection={activeSection}
          initialLibraryMap={activeLibraryMap}
          onJumpSection={(sec) => {
            setActiveLibraryMap(null);
            setActiveSection(sec);
          }}
        />
      )}

      {/* SECTION 6: LESSON MAPS LIBRARY */}
      {activeSection === 'lesson-maps' &&
        renderCurriculumLibraryBrowser('Bản đồ tương tác theo từng bài học Địa lí 10 · 11 · 12 (SGK Kết nối tri thức)')}

      {/* SECTION 8: SMART BLANK MAPS */}
      {activeSection === 'blank-maps' && (
        <BlankMapStudio onBackToHub={() => setActiveSection('hub')} />
      )}

      {/* SECTION 9: 20 INTERACTIVE MAP GAMES */}
      {activeSection === 'map-challenges' && <MapGamesArena />}

      {/* SECTION 10: VISUAL MAP AUTHORING STUDIO */}
      {activeSection === 'map-authoring' && (
        <MapAuthoringStudio
          initialProject={editingProject}
          onSavedProject={(p) => setEditingProject(p)}
          onOpenMyMaps={() => setActiveSection('my-maps')}
          onOpenExport={(p) => {
            setExportProject(p);
            setActiveSection('export-scorm');
          }}
        />
      )}

      {/* SECTION 11: MY MAPS LIBRARY */}
      {activeSection === 'my-maps' && (
        <MyMapsLibrary
          onEditProject={(p) => {
            setEditingProject(p);
            setActiveSection('map-authoring');
          }}
          onCreateNew={() => {
            setEditingProject(null);
            setActiveSection('map-authoring');
          }}
          onExportProject={(p) => {
            setExportProject(p);
            setActiveSection('export-scorm');
          }}
        />
      )}

      {/* SECTION 12: EXPORT & SCORM 1.2 / 2004 + LEARNING TRACKER */}
      {activeSection === 'export-scorm' && (
        <MapExportScormView
          selectedProject={exportProject}
          onRetryGames={() => setActiveSection('map-challenges')}
          onRetryBlankMaps={() => setActiveSection('blank-maps')}
        />
      )}
    </div>
  );
};

export default AtlasGISView;
