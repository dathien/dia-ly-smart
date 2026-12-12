import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Download,
  Globe,
  GraduationCap,
  Home,
  LineChart,
  Menu,
  MoreHorizontal,
  X,
} from 'lucide-react';
import { MainRoute, NavIntent } from '../core/types';
import { usePWAInstall } from '../core/OfflineManager';

interface HeaderProps {
  currentRoute: MainRoute;
  onNavigate: (route: MainRoute, intent?: NavIntent) => void;
}

interface SubMenuItem {
  label: string;
  desc: string;
  route: MainRoute;
  intent?: NavIntent;
}

interface TopNavEntry {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeRoutes: MainRoute[];
  /** Lower number = higher priority to remain visible on the main horizontal bar */
  priority: number;
  directRoute?: MainRoute;
  items?: SubMenuItem[];
}

const TOP_NAV_ITEMS: TopNavEntry[] = [
  {
    id: 'trang-chu',
    label: 'Trang chủ',
    icon: Home,
    activeRoutes: ['home'],
    priority: 1,
    directRoute: 'home',
  },
  {
    id: 'hoc-tap',
    label: 'Học tập',
    icon: BookOpen,
    activeRoutes: ['curriculum', 'practice'],
    priority: 2,
    items: [
      { label: 'Địa lí 10', desc: 'SGK Kết nối tri thức lớp 10 & Chuyên đề', route: 'curriculum', intent: { grade: 10 } },
      { label: 'Địa lí 11', desc: 'Địa lí kinh tế – xã hội thế giới & Quốc gia', route: 'curriculum', intent: { grade: 11 } },
      { label: 'Địa lí 12', desc: 'Địa lí tự nhiên, kinh tế & 6 vùng Việt Nam', route: 'curriculum', intent: { grade: 12 } },
      { label: 'Ôn tập theo bài', desc: 'Luyện câu hỏi củng cố theo từng lớp & bài học', route: 'practice', intent: { practiceMode: 'grade-drill', grade: 12 } },
      { label: 'Ôn tập theo chương', desc: 'Rèn kỹ năng tính toán & làm lại câu sai', route: 'practice', intent: { practiceMode: 'calc-drill' } },
      { label: 'Luyện thi tốt nghiệp', desc: 'Đề thi thử THPT 2026 chuẩn 50 phút · 28 câu', route: 'practice', intent: { practiceMode: 'thpt-2026-mock' } },
    ],
  },
  {
    id: 'mo-phong',
    label: 'Mô phỏng',
    icon: Box,
    activeRoutes: ['simulations'],
    priority: 3,
    items: [
      { label: 'Mô phỏng 2D', desc: 'Sơ đồ tương tác, mặt cắt & luồng vận động 2D', route: 'simulations', intent: { simMode: '2d', simFilter: 'all' } },
      { label: 'Mô phỏng 3D', desc: 'Diorama 3D Isometric & mô hình khoa học WebGL', route: 'simulations', intent: { simMode: '3d', simFilter: 'all' } },
      { label: 'Quan sát 2D + 3D', desc: 'Chia đôi đồng bộ 2D và 3D theo thời gian thực', route: 'simulations', intent: { simMode: 'split', simFilter: 'all' } },
      { label: 'Danh mục mô phỏng', desc: 'Trọn bộ 16 mô phỏng Địa lí 10 · 11 · 12', route: 'simulations', intent: { simFilter: 'all' } },
      { label: 'Mô phỏng yêu thích', desc: 'Danh sách mô hình đã đánh dấu lưu nhanh', route: 'simulations', intent: { simFilter: 'favorites' } },
    ],
  },
  {
    id: 'atlat-gis',
    label: 'Atlat & GIS',
    icon: Compass,
    activeRoutes: ['atlas', 'terrain'],
    priority: 5,
    items: [
      { label: 'GEO MAP STUDIO (12 phân hệ)', desc: 'Trung tâm bản đồ tương tác 2D/3D, bản đồ câm, trò chơi & SCORM', route: 'atlas', intent: { studioSection: 'hub' } },
      { label: 'Atlat Việt Nam', desc: '18 lớp bản đồ Việt Nam, 6 vùng KT-XH, Hoàng Sa & Trường Sa', route: 'atlas', intent: { studioSection: 'atlat-vietnam' } },
      { label: 'Atlat thế giới', desc: 'Châu lục, quốc gia & so sánh song song Địa lí 11', route: 'atlas', intent: { studioSection: 'atlat-world' } },
      { label: 'Thực hành GIS', desc: 'Đo khoảng cách km, diện tích km², tọa độ DMS & xuất GeoJSON', route: 'atlas', intent: { studioSection: 'gis-practice' } },
      { label: 'Bản đồ câm & 20 trò chơi', desc: 'Rèn kỹ năng định vị, kéo thả nhãn & xuất phiếu PDF', route: 'atlas', intent: { studioSection: 'map-challenges' } },
      { label: 'Tạo bản đồ & Xuất SCORM', desc: 'Thiết kế bản đồ bài giảng không cần code, đóng gói SCORM 1.2/2004', route: 'atlas', intent: { studioSection: 'map-authoring' } },
      { label: 'Địa hình DEM & Lát cắt', desc: 'Mô hình số độ cao DEM 2D/3D, đường đồng mức & lát cắt A → B', route: 'terrain' },
    ],
  },
  {
    id: 'thuc-hanh',
    label: 'Thực hành',
    icon: LineChart,
    activeRoutes: ['charts', 'calculator', 'mathlive', 'games'],
    priority: 6,
    items: [
      { label: 'Vẽ biểu đồ', desc: '8 dạng biểu đồ Địa lí ECharts, nhập Excel/CSV', route: 'charts', intent: { chartMode: 'draw' } },
      { label: 'Phân tích biểu đồ', desc: 'Gợi ý dạng biểu đồ & nhận xét số liệu tự động', route: 'charts', intent: { chartMode: 'analyze' } },
      { label: 'Tính toán địa lí', desc: '25 công thức dân cư, kinh tế, khí hậu, múi giờ', route: 'calculator' },
      { label: 'MathLive', desc: 'Soạn công thức trực quan không cần nhớ mã LaTeX', route: 'mathlive' },
      { label: 'Trò chơi học tập', desc: '12 trò chơi Địa lí 3 mức độ & bảng điểm cao', route: 'games' },
    ],
  },
  {
    id: 'kiem-tra',
    label: 'Kiểm tra',
    icon: ClipboardCheck,
    activeRoutes: ['exam-studio'],
    priority: 4,
    items: [
      { label: 'Ngân hàng câu hỏi', desc: 'Quản lí câu hỏi, lọc chuẩn, phát hiện trùng & JSON', route: 'exam-studio', intent: { examTab: 'bank' } },
      { label: 'Tạo đề kiểm tra', desc: 'Quy trình 7 bước, 4 phương thức tạo đề CV 7991', route: 'exam-studio', intent: { examTab: 'wizard', examStep: 1 } },
      { label: 'Ma trận', desc: 'Bảng ma trận đề kiểm tra cuộn ngang & toàn màn hình', route: 'exam-studio', intent: { examTab: 'wizard', examStep: 2 } },
      { label: 'Bản đặc tả', desc: 'Gắn yêu cầu cần đạt & năng lực Địa lí đồng bộ', route: 'exam-studio', intent: { examTab: 'wizard', examStep: 3 } },
      { label: 'Trộn đề', desc: 'Sinh 2–40 mã đề tái lập, khóa phương án phụ thuộc', route: 'exam-studio', intent: { examTab: 'wizard', examStep: 6 } },
      { label: 'Đề thi tốt nghiệp', desc: 'Chuẩn định hướng THPT 2026 (28 câu / 40 lệnh hỏi)', route: 'exam-studio', intent: { examTab: 'standards' } },
      { label: 'Đáp án', desc: 'Đáp án theo từng mã đề & hướng dẫn chấm chi tiết', route: 'exam-studio', intent: { examTab: 'wizard', examStep: 7 } },
      { label: 'Phiếu trả lời', desc: 'Xuất phiếu trắc nghiệm OMR khổ A4 (PDF) & khóa chấm', route: 'exam-studio', intent: { examTab: 'omr' } },
      { label: 'Hồ sơ kiểm tra', desc: '13 bộ hồ sơ mẫu 2026–2027 & xuất trọn gói ZIP', route: 'exam-studio', intent: { examTab: 'archives' } },
    ],
  },
  {
    id: 'giao-vien',
    label: 'Giáo viên',
    icon: GraduationCap,
    activeRoutes: ['teacher', 'presentation', 'guide'],
    priority: 7,
    items: [
      { label: 'Quản lí lớp học', desc: 'Tạo lớp, quản lí danh sách & sao lưu dữ liệu', route: 'teacher', intent: { teacherTab: 'classroom' } },
      { label: 'Quản lí học sinh', desc: 'Nhập/xuất Excel học sinh & theo dõi tiến độ', route: 'teacher', intent: { teacherTab: 'classroom' } },
      { label: 'Giao bài', desc: 'Giao đề từ kho hồ sơ kiểm tra theo từng lớp', route: 'teacher', intent: { teacherTab: 'classroom' } },
      { label: 'Kiểm tra trực tuyến', desc: 'Mở mô phỏng làm bài học sinh & theo dõi nộp bài', route: 'teacher', intent: { teacherTab: 'classroom' } },
      { label: 'Soạn bài', desc: 'Soạn kế hoạch bài dạy gắn mô phỏng 2D/3D', route: 'teacher', intent: { teacherTab: 'lesson-plan' } },
      { label: 'Phiếu học tập', desc: 'Tạo & xuất phiếu học tập Word / PDF chuẩn in', route: 'teacher', intent: { teacherTab: 'worksheet' } },
      { label: 'Trình chiếu', desc: 'Chế độ trình chiếu bài giảng 16:9 cỡ chữ lớn', route: 'presentation' },
      { label: 'Thống kê', desc: 'Kịch bản giảng dạy & thống kê điểm bài nộp', route: 'teacher', intent: { teacherTab: 'presets' } },
      { label: 'Hướng dẫn sử dụng', desc: 'Hướng dẫn 1 phút, 25 phân hệ & quản lí Offline', route: 'guide' },
    ],
  },
];

// Progressive priority-drop order:
// Keep priority items (1. Trang chủ, 2. Học tập, 3. Mô phỏng, 4. Kiểm tra) as long as space permits;
// drop Giáo viên -> Thực hành -> Atlat & GIS first, then Kiểm tra -> Mô phỏng on narrow tablets (e.g. 768px)
// so tablets maintain a crisp single-row horizontal menu + "Thêm ▾" instead of collapsing to Hamburger.
const OVERFLOW_DROP_ORDER = ['giao-vien', 'thuc-hanh', 'atlat-gis', 'kiem-tra', 'mo-phong'] as const;

interface LayoutPlan {
  isMobile: boolean;
  compactAction: boolean;
  overflowIds: string[];
}

export const Header: React.FC<HeaderProps> = ({ currentRoute, onNavigate }) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [expandedMoreGroup, setExpandedMoreGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('mo-phong');
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [dropdownShiftX, setDropdownShiftX] = useState(0);

  const [layout, setLayout] = useState<LayoutPlan>(() => ({
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 700 : false,
    compactAction: typeof window !== 'undefined' ? window.innerWidth < 1300 : false,
    overflowIds:
      typeof window !== 'undefined' && window.innerWidth < 1200
        ? window.innerWidth < 860
          ? ['kiem-tra', 'atlat-gis', 'thuc-hanh', 'giao-vien']
          : window.innerWidth < 1040
            ? ['atlat-gis', 'thuc-hanh', 'giao-vien']
            : ['thuc-hanh', 'giao-vien']
        : [],
  }));

  const headerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const brandMeasureRef = useRef<HTMLDivElement | null>(null);
  const fullActionMeasureRef = useRef<HTMLDivElement | null>(null);
  const moreMeasureRef = useRef<HTMLDivElement | null>(null);
  const itemMeasureRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dropdownPanelRef = useRef<HTMLDivElement | null>(null);

  const pwa = usePWAInstall();

  const recomputeLayout = useCallback(() => {
    const innerEl = innerRef.current;
    if (!innerEl) return;

    const style = getComputedStyle(innerEl);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const availableTotal = innerEl.clientWidth - padX;
    if (availableTotal <= 0) return;

    const brandW = Math.max(184, brandMeasureRef.current?.offsetWidth ?? 192);
    const fullActionW = fullActionMeasureRef.current?.offsetWidth ?? 156;
    const compactActionW = 42;
    const moreW = moreMeasureRef.current?.offsetWidth ?? 96;

    const itemWidths: Record<string, number> = {};
    for (const item of TOP_NAV_ITEMS) {
      itemWidths[item.id] = itemMeasureRefs.current[item.id]?.offsetWidth ?? 112;
    }

    const navGap = 4;
    const zoneGaps = 20; // gaps between Brand | Nav | Action + safety cushion

    const fitsConfig = (dropped: string[], compactAct: boolean): boolean => {
      const visible = TOP_NAV_ITEMS.filter((i) => !dropped.includes(i.id));
      const navCount = visible.length + (dropped.length > 0 ? 1 : 0);
      const navW =
        visible.reduce((sum, i) => sum + itemWidths[i.id], 0) +
        (dropped.length > 0 ? moreW : 0) +
        Math.max(0, navCount - 1) * navGap;
      const actW = compactAct ? compactActionW : fullActionW;
      return brandW + navW + actW + zoneGaps <= availableTotal;
    };

    // Dedicated Mobile Drawer below 700px (e.g. 430px, 390px, 360px)
    if (innerEl.clientWidth < 700) {
      setLayout((prev) =>
        prev.isMobile && prev.compactAction && prev.overflowIds.length === TOP_NAV_ITEMS.length
          ? prev
          : { isMobile: true, compactAction: true, overflowIds: TOP_NAV_ITEMS.map((i) => i.id) }
      );
      return;
    }

    // Priority-Plus evaluation: try full 7 items first, then drop lowest-priority items into "Thêm ▾"
    const dropStages: string[][] = [
      [],
      [OVERFLOW_DROP_ORDER[0]],
      [OVERFLOW_DROP_ORDER[0], OVERFLOW_DROP_ORDER[1]],
      [OVERFLOW_DROP_ORDER[0], OVERFLOW_DROP_ORDER[1], OVERFLOW_DROP_ORDER[2]],
      [OVERFLOW_DROP_ORDER[0], OVERFLOW_DROP_ORDER[1], OVERFLOW_DROP_ORDER[2], OVERFLOW_DROP_ORDER[3]],
      [
        OVERFLOW_DROP_ORDER[0],
        OVERFLOW_DROP_ORDER[1],
        OVERFLOW_DROP_ORDER[2],
        OVERFLOW_DROP_ORDER[3],
        OVERFLOW_DROP_ORDER[4],
      ],
    ];

    let chosen: LayoutPlan | null = null;
    for (const dropped of dropStages) {
      if (fitsConfig(dropped, false)) {
        chosen = { isMobile: false, compactAction: false, overflowIds: dropped };
        break;
      }
      if (fitsConfig(dropped, true)) {
        chosen = { isMobile: false, compactAction: true, overflowIds: dropped };
        break;
      }
    }

    if (!chosen) {
      chosen = { isMobile: true, compactAction: true, overflowIds: TOP_NAV_ITEMS.map((i) => i.id) };
    }

    setLayout((prev) => {
      const same =
        prev.isMobile === chosen!.isMobile &&
        prev.compactAction === chosen!.compactAction &&
        prev.overflowIds.length === chosen!.overflowIds.length &&
        prev.overflowIds.every((id, idx) => id === chosen!.overflowIds[idx]);
      return same ? prev : chosen!;
    });
  }, []);

  useLayoutEffect(() => {
    recomputeLayout();
    const innerEl = innerRef.current;
    if (!innerEl) return;

    let rafId = 0;
    const schedule = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(recomputeLayout);
    };

    const ro = new ResizeObserver(schedule);
    ro.observe(innerEl);
    window.addEventListener('resize', schedule);
    document.fonts?.ready?.then(schedule).catch(() => {});

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [recomputeLayout, pwa.isInstalled]);

  // Close mobile drawer automatically when expanding back to desktop/tablet horizontal nav
  useEffect(() => {
    if (!layout.isMobile && mobileOpen) {
      setMobileOpen(false);
    }
  }, [layout.isMobile, mobileOpen]);

  // Keep open dropdown strictly inside the viewport (never clipped left or right)
  useLayoutEffect(() => {
    if (!openDropdown) {
      setDropdownShiftX(0);
      return;
    }
    const panel = dropdownPanelRef.current;
    if (!panel) return;
    setDropdownShiftX(0);
    const raf = requestAnimationFrame(() => {
      const el = dropdownPanelRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const margin = 12;
      if (rect.right > vw - margin) {
        setDropdownShiftX(Math.round(vw - margin - rect.right));
      } else if (rect.left < margin) {
        setDropdownShiftX(Math.round(margin - rect.left));
      } else {
        setDropdownShiftX(0);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [openDropdown, expandedMoreGroup, layout.overflowIds.length]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const visibleNavItems = useMemo(
    () => TOP_NAV_ITEMS.filter((item) => !layout.overflowIds.includes(item.id)),
    [layout.overflowIds]
  );

  const overflowNavItems = useMemo(
    () => TOP_NAV_ITEMS.filter((item) => layout.overflowIds.includes(item.id)),
    [layout.overflowIds]
  );

  const isOverflowActive = useMemo(
    () => overflowNavItems.some((g) => g.activeRoutes.includes(currentRoute)),
    [overflowNavItems, currentRoute]
  );

  const handleInstallClick = async () => {
    if (pwa.isInstallable) {
      await pwa.install();
    } else {
      setShowInstallModal(true);
    }
  };

  const navigateAndClose = (route: MainRoute, intent?: NavIntent) => {
    setOpenDropdown(null);
    setMobileOpen(false);
    onNavigate(route, intent ? { ...intent, nonce: Date.now() } : { nonce: Date.now() });
  };

  const installLabel = pwa.isInstalled ? 'Offline sẵn sàng' : 'Cài app offline';

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-40 w-full border-b border-[#DCE5F0] bg-white"
      >
        {/* Zero-footprint measurement probe for pixel-accurate ResizeObserver Priority-Plus calculations */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-0 w-0 overflow-hidden opacity-0"
        >
          <div className="inline-flex flex-nowrap items-center">
            <div ref={brandMeasureRef} className="inline-flex shrink-0 items-center gap-2.5 pr-1">
              <span className="h-[42px] w-[42px] shrink-0" />
              <span className="flex flex-col">
                <span className="whitespace-nowrap text-[17px] font-extrabold leading-none">GEO SMART</span>
                <span className="mt-1 whitespace-nowrap text-[14px] font-medium leading-none">
                  Địa lí THPT 10 · 11 · 12
                </span>
              </span>
            </div>

            {TOP_NAV_ITEMS.map((entry) => {
              const Icon = entry.icon;
              return (
                <div
                  key={`measure-${entry.id}`}
                  ref={(el) => {
                    itemMeasureRefs.current[entry.id] = el;
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-[15px] font-semibold"
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{entry.label}</span>
                  {entry.items && <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
                </div>
              );
            })}

            <div
              ref={moreMeasureRef}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-2.5 py-2 text-[15px] font-semibold"
            >
              <MoreHorizontal className="h-4 w-4 shrink-0" />
              <span>Thêm</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </div>

            <div
              ref={fullActionMeasureRef}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2 text-[15px] font-semibold"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>{installLabel}</span>
            </div>
          </div>
        </div>

        {/* MAIN SINGLE-ROW 3-ZONE HEADER (STRICTLY flex-nowrap — NEVER WRAPS) */}
        <div
          ref={innerRef}
          className="mx-auto flex h-[68px] w-full max-w-[1680px] flex-nowrap items-center justify-between gap-2.5 px-3 sm:px-4"
        >
          {/* ZONE 1: BRAND (Fixed shrink-0, Logo 42px, 1-line GEO SMART + 1-line subtitle, ~190px) */}
          <button
            type="button"
            onClick={() => navigateAndClose('home')}
            className="flex min-h-[46px] shrink-0 flex-nowrap items-center gap-2.5 rounded-lg pr-1 text-left transition-colors hover:opacity-90"
          >
            <span className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#0B3954] text-white">
              <Globe className="h-[22px] w-[22px] text-[#7DD3FC]" />
            </span>
            <span className="flex shrink-0 flex-col">
              <span className="whitespace-nowrap text-[17px] font-extrabold leading-none tracking-tight text-[#0B3954]">
                GEO SMART
              </span>
              <span className="mt-1 whitespace-nowrap text-[14px] font-medium leading-none text-[#50607A]">
                Địa lí THPT 10 · 11 · 12
              </span>
            </span>
          </button>

          {/* ZONE 2: NAVIGATION (flex-1, min-w-0, STRICTLY flex-nowrap single row + Priority-Plus "Thêm ▾") */}
          {!layout.isMobile ? (
            <nav
              aria-label="Điều hướng chính GEO SMART"
              className="flex min-w-0 flex-1 flex-nowrap items-center justify-center gap-1"
            >
              {visibleNavItems.map((entry) => {
                const Icon = entry.icon;
                const isActive = entry.activeRoutes.includes(currentRoute);

                if (entry.directRoute) {
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => navigateAndClose(entry.directRoute!)}
                      className={`inline-flex min-h-[42px] shrink-0 flex-nowrap items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#EAF3FA] text-[#0B3954]'
                          : 'text-[#172B4D] hover:bg-[#F5F8FC] hover:text-[#0B3954]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#0284C7]" />
                      <span>{entry.label}</span>
                    </button>
                  );
                }

                const isOpen = openDropdown === entry.id;
                const isWide = (entry.items?.length ?? 0) >= 7;

                return (
                  <div
                    key={entry.id}
                    className="relative shrink-0"
                    onMouseEnter={() => setOpenDropdown(entry.id)}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-haspopup="menu"
                      onClick={() => setOpenDropdown(isOpen ? null : entry.id)}
                      className={`inline-flex min-h-[42px] shrink-0 flex-nowrap items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors ${
                        isActive || isOpen
                          ? 'bg-[#EAF3FA] text-[#0B3954]'
                          : 'text-[#172B4D] hover:bg-[#F5F8FC] hover:text-[#0B3954]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#087F73]' : 'text-[#0284C7]'
                        }`}
                      />
                      <span>{entry.label}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && entry.items && (
                      <div
                        ref={dropdownPanelRef}
                        role="menu"
                        style={
                          dropdownShiftX !== 0
                            ? { transform: `translateX(${dropdownShiftX}px)` }
                            : undefined
                        }
                        className={`absolute top-full z-50 pt-1.5 ${
                          entry.id === 'giao-vien' || entry.id === 'kiem-tra' ? 'right-0' : 'left-0'
                        } ${isWide ? 'w-[540px] max-w-[92dvw]' : 'w-[340px] max-w-[92dvw]'}`}
                      >
                        <div
                          className={`rounded-xl border border-[#DCE5F0] bg-white p-2 shadow-[0_12px_30px_rgba(11,57,84,0.13)] ${
                            isWide ? 'grid grid-cols-2 gap-1' : 'space-y-0.5'
                          }`}
                        >
                          {entry.items.map((item, idx) => (
                            <button
                              key={`${entry.id}-${idx}`}
                              type="button"
                              role="menuitem"
                              onClick={() => navigateAndClose(item.route, item.intent)}
                              className="flex min-h-[46px] w-full flex-col justify-center rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#F5F8FC]"
                            >
                              <span className="text-[15px] font-semibold text-[#172B4D]">
                                {item.label}
                              </span>
                              <span className="mt-0.5 text-[14px] leading-snug text-[#50607A]">
                                {item.desc}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* PRIORITY-PLUS OVERFLOW MENU ("Thêm ▾") */}
              {overflowNavItems.length > 0 && (
                <div
                  className="relative shrink-0"
                  onMouseEnter={() => {
                    setOpenDropdown('more');
                    setExpandedMoreGroup((prev) =>
                      prev && overflowNavItems.some((g) => g.id === prev)
                        ? prev
                        : overflowNavItems[0]?.id ?? null
                    );
                  }}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    aria-expanded={openDropdown === 'more'}
                    aria-haspopup="menu"
                    onClick={() => {
                      const nextOpen = openDropdown === 'more' ? null : 'more';
                      setOpenDropdown(nextOpen);
                      if (nextOpen === 'more') {
                        setExpandedMoreGroup((prev) =>
                          prev && overflowNavItems.some((g) => g.id === prev)
                            ? prev
                            : overflowNavItems[0]?.id ?? null
                        );
                      }
                    }}
                    className={`inline-flex min-h-[42px] shrink-0 flex-nowrap items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-semibold transition-colors ${
                      isOverflowActive || openDropdown === 'more'
                        ? 'bg-[#EAF3FA] text-[#0B3954]'
                        : 'text-[#172B4D] hover:bg-[#F5F8FC] hover:text-[#0B3954]'
                    }`}
                  >
                    <MoreHorizontal className="h-4 w-4 shrink-0 text-[#0284C7]" />
                    <span>Thêm</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-150 ${
                        openDropdown === 'more' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {openDropdown === 'more' && (
                    <div
                      ref={dropdownPanelRef}
                      role="menu"
                      style={
                        dropdownShiftX !== 0
                          ? { transform: `translateX(${dropdownShiftX}px)` }
                          : undefined
                      }
                      className="absolute top-full right-0 z-50 w-[360px] max-w-[92dvw] pt-1.5"
                    >
                      <div className="max-h-[75vh] overflow-y-auto rounded-xl border border-[#DCE5F0] bg-white p-2 shadow-[0_12px_30px_rgba(11,57,84,0.14)]">
                        {overflowNavItems.map((group) => {
                          const Icon = group.icon;
                          const isGrpActive = group.activeRoutes.includes(currentRoute);
                          const isExpanded = expandedMoreGroup === group.id;

                          return (
                            <div
                              key={`more-${group.id}`}
                              className="border-b border-[#EDF2F7] py-1 last:border-b-0"
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedMoreGroup(isExpanded ? null : group.id)}
                                className={`flex min-h-[42px] w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[15px] font-semibold transition-colors ${
                                  isGrpActive
                                    ? 'bg-[#EAF3FA] text-[#0B3954]'
                                    : 'text-[#172B4D] hover:bg-[#F5F8FC]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <Icon className="h-4 w-4 shrink-0 text-[#087F73]" />
                                  <span>{group.label}</span>
                                </span>
                                <ChevronRight
                                  className={`h-4 w-4 shrink-0 text-[#50607A] transition-transform ${
                                    isExpanded ? 'rotate-90' : ''
                                  }`}
                                />
                              </button>

                              {isExpanded && group.items && (
                                <div className="mt-1 space-y-0.5 pl-2">
                                  {group.items.map((sub, sIdx) => (
                                    <button
                                      key={`more-${group.id}-${sIdx}`}
                                      type="button"
                                      role="menuitem"
                                      onClick={() => navigateAndClose(sub.route, sub.intent)}
                                      className="flex min-h-[42px] w-full flex-col justify-center rounded-lg px-3 py-1.5 text-left transition-colors hover:bg-[#F5F8FC]"
                                    >
                                      <span className="text-[15px] font-semibold text-[#172B4D]">
                                        {sub.label}
                                      </span>
                                      <span className="text-[14px] leading-snug text-[#50607A]">
                                        {sub.desc}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </nav>
          ) : (
            <div className="min-w-0 flex-1" />
          )}

          {/* ZONE 3: ACTION (Fixed shrink-0, adaptive label -> icon-only + Hamburger only in mobile mode) */}
          <div className="flex shrink-0 flex-nowrap items-center gap-2">
            {!pwa.isInstalled ? (
              <button
                type="button"
                onClick={handleInstallClick}
                title="Cài đặt ứng dụng GEO SMART dùng Offline (PWA)"
                aria-label="Cài app offline"
                className={
                  layout.compactAction
                    ? 'inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg bg-[#087F73] text-white transition-colors hover:bg-[#06665C]'
                    : 'inline-flex min-h-[42px] shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap rounded-lg bg-[#087F73] px-3.5 py-2 text-[15px] font-semibold text-white transition-colors hover:bg-[#06665C]'
                }
              >
                <Download className="h-[18px] w-[18px] shrink-0" />
                {!layout.compactAction && <span>Cài app offline</span>}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateAndClose('guide')}
                title="Ứng dụng Offline đã sẵn sàng — Mở quản lí Offline"
                aria-label="Offline sẵn sàng"
                className={
                  layout.compactAction
                    ? 'inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#087F73] transition-colors hover:bg-[#DCEAF7]'
                    : 'inline-flex min-h-[42px] shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap rounded-lg bg-[#EAF3FA] px-3.5 py-2 text-[15px] font-semibold text-[#0B3954] transition-colors hover:bg-[#DCEAF7]'
                }
              >
                <Download className="h-[18px] w-[18px] shrink-0 text-[#087F73]" />
                {!layout.compactAction && <span>Offline sẵn sàng</span>}
              </button>
            )}

            {layout.isMobile && (
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label={mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
                aria-expanded={mobileOpen}
                className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-[#DCE5F0] bg-white text-[#172B4D] transition-colors hover:bg-[#F5F8FC]"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>

        {/* MOBILE DRAWER (Vertical list strictly inside Drawer, NEVER inside the Header bar) */}
        {layout.isMobile && mobileOpen && (
          <div
            role="dialog"
            aria-label="Menu điều hướng di động GEO SMART"
            className="max-h-[82vh] overflow-y-auto border-t border-[#DCE5F0] bg-white px-4 py-4 shadow-lg"
          >
            <nav aria-label="Menu di động GEO SMART" className="space-y-1.5">
              {TOP_NAV_ITEMS.map((grp) => {
                const Icon = grp.icon;
                if (grp.directRoute) {
                  const active = grp.activeRoutes.includes(currentRoute);
                  return (
                    <button
                      key={`mob-${grp.id}`}
                      type="button"
                      onClick={() => navigateAndClose(grp.directRoute!)}
                      className={`flex min-h-[46px] w-full items-center gap-2.5 rounded-lg px-3.5 text-left text-[15px] font-semibold ${
                        active ? 'bg-[#EAF3FA] text-[#0B3954]' : 'bg-[#F5F8FC] text-[#172B4D]'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0 text-[#0284C7]" />
                      <span>{grp.label}</span>
                    </button>
                  );
                }

                const expanded = mobileExpanded === grp.id;
                const active = grp.activeRoutes.includes(currentRoute);
                return (
                  <div
                    key={`mob-${grp.id}`}
                    className="rounded-xl border border-[#DCE5F0] bg-white"
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setMobileExpanded(expanded ? null : grp.id)}
                      className={`flex min-h-[46px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[15px] font-semibold ${
                        active ? 'bg-[#EAF3FA] text-[#0B3954]' : 'text-[#0B3954]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-[18px] w-[18px] shrink-0 text-[#087F73]" />
                        <span>{grp.label}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#50607A] transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {expanded && grp.items && (
                      <div className="grid grid-cols-1 gap-1 border-t border-[#EDF2F7] p-2 sm:grid-cols-2">
                        {grp.items.map((item, idx) => (
                          <button
                            key={`mob-${grp.id}-${idx}`}
                            type="button"
                            onClick={() => navigateAndClose(item.route, item.intent)}
                            className="flex min-h-[46px] flex-col justify-center rounded-lg px-3 py-2 text-left hover:bg-[#F5F8FC]"
                          >
                            <span className="text-[15px] font-semibold text-[#172B4D]">
                              {item.label}
                            </span>
                            <span className="text-[14px] leading-snug text-[#50607A]">
                              {item.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      {/* Real PWA Offline Install Guide Modal */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B3954]/55 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#DCE5F0] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[20px] font-bold text-[#0B3954]">
                  Cài đặt GEO SMART 2D & 3D dùng Offline
                </h2>
                <p className="mt-1 text-[15px] text-[#50607A]">
                  Ứng dụng hoạt động độc lập (PWA) ngay cả khi không có Internet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                aria-label="Đóng hộp thoại cài đặt"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#50607A] hover:bg-[#F5F8FC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-[15px] text-[#172B4D]">
              {pwa.isIOS ? (
                <p>
                  Trên <strong>iPhone / iPad (Safari)</strong>: Nhấn nút <strong>Chia sẻ (Share)</strong> ở thanh dưới → chọn <strong>Thêm vào Màn hình chính</strong> → bấm <strong>Thêm</strong>.
                </p>
              ) : (
                <>
                  <p>
                    <strong>Máy tính (Chrome / Edge):</strong> Nhấp biểu tượng <strong>Cài đặt ứng dụng</strong> ở góc phải thanh địa chỉ, hoặc mở menu trình duyệt → <em>Lưu và chia sẻ → Cài đặt ứng dụng</em>.
                  </p>
                  <p>
                    <strong>Android (Chrome):</strong> Nhấp menu <strong>⋮</strong> ở góc trên phải → chọn <strong>Cài đặt ứng dụng</strong>.
                  </p>
                </>
              )}
              <div className="rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] p-3.5 text-[15px] text-[#50607A]">
                Toàn bộ dữ liệu SGK 10 · 11 · 12, 16 mô phỏng 2D/3D, Atlat số 18 lớp, 25 công thức, ngân hàng câu hỏi và 13 hồ sơ đề mẫu chạy 100% cục bộ trên thiết bị.
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowInstallModal(false);
                  navigateAndClose('guide');
                }}
                className="min-h-[44px] rounded-xl border border-[#DCE5F0] bg-white px-4 py-2 text-[15px] font-semibold text-[#172B4D] hover:bg-[#F5F8FC]"
              >
                Quản lí bộ nhớ Offline
              </button>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="min-h-[44px] rounded-xl bg-[#0B3954] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092D43]"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
