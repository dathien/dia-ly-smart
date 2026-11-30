import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Download,
  Globe,
  GraduationCap,
  Home,
  LineChart,
  Menu,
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

interface TopMenuGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeRoutes: MainRoute[];
  items: SubMenuItem[];
}

const TOP_MENU_GROUPS: TopMenuGroup[] = [
  {
    id: 'hoc-tap',
    label: 'Học tập',
    icon: BookOpen,
    activeRoutes: ['curriculum', 'practice'],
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
    items: [
      { label: 'Atlat Việt Nam', desc: '18 lớp bản đồ Việt Nam, Hoàng Sa & Trường Sa', route: 'atlas', intent: { atlasScope: 'vietnam' } },
      { label: 'Atlat thế giới', desc: 'Cảnh quan & không gian kinh tế quốc gia – khu vực', route: 'simulations', intent: { simId: 'world-regions-11', simMode: 'split' } },
      { label: 'Bản đồ tương tác', desc: 'Tra cứu địa danh, độ mờ lớp & so sánh không gian', route: 'atlas', intent: { atlasScope: 'vietnam' } },
      { label: 'GIS', desc: 'Đo khoảng cách Haversine, diện tích đa giác & xuất SVG', route: 'atlas', intent: { atlasScope: 'gis' } },
      { label: 'Địa hình', desc: 'Mô hình số độ cao DEM 2D và khối địa hình 3D', route: 'terrain' },
      { label: 'Đường đồng mức', desc: 'Đọc khoảng cao đều, độ dốc sườn & đỉnh núi', route: 'terrain' },
      { label: 'Lát cắt địa hình', desc: 'Vẽ lát cắt A → B và so sánh 3 loại khoảng cách', route: 'terrain' },
    ],
  },
  {
    id: 'thuc-hanh',
    label: 'Thực hành',
    icon: LineChart,
    activeRoutes: ['charts', 'calculator', 'mathlive', 'games'],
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

export const Header: React.FC<HeaderProps> = ({ currentRoute, onNavigate }) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>('mo-phong');
  const [showInstallModal, setShowInstallModal] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const pwa = usePWAInstall();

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

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-[#DCE5F0] bg-white/98 shadow-[0_1px_4px_rgba(11,57,84,0.06)]"
      >
        <div className="mx-auto flex min-h-[68px] w-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-6">
          {/* Left: Clean Brand Lockup (Never breaks awkwardly) */}
          <button
            onClick={() => navigateAndClose('home')}
            className="flex min-h-[44px] min-w-0 shrink items-center gap-2 rounded-xl pr-1 text-left transition-colors hover:opacity-95 sm:gap-2.5 sm:pr-2"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3954] text-white shadow-sm">
              <Globe className="h-5 w-5 text-[#7DD3FC]" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[17px] font-extrabold leading-none tracking-tight text-[#0B3954]">
                GEO SMART
              </span>
              <span className="mt-1 hidden text-[15px] font-medium leading-none text-[#50607A] sm:inline">
                Địa lí THPT 10 · 11 · 12
              </span>
            </span>
          </button>

          {/* Center: Exact 7-Item Single-Line Desktop Top Menu (15px, never wraps) */}
          <nav
            className="hidden items-center gap-0.5 xl:flex"
            aria-label="Điều hướng chính GEO SMART"
          >
            <button
              onClick={() => navigateAndClose('home')}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[15px] font-semibold transition-colors ${
                currentRoute === 'home'
                  ? 'bg-[#EAF3FA] text-[#0B3954]'
                  : 'text-[#172B4D] hover:bg-[#F5F8FC] hover:text-[#0B3954]'
              }`}
            >
              <Home className="h-4 w-4 shrink-0 text-[#0284C7]" />
              <span>Trang chủ</span>
            </button>

            {TOP_MENU_GROUPS.map((group) => {
              const Icon = group.icon;
              const isActive = group.activeRoutes.includes(currentRoute);
              const isOpen = openDropdown === group.id;
              const isWide = group.items.length >= 7;

              return (
                <div
                  key={group.id}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(group.id)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() => setOpenDropdown(isOpen ? null : group.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[15px] font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#EAF3FA] text-[#0B3954]'
                        : 'text-[#172B4D] hover:bg-[#F5F8FC] hover:text-[#0B3954]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#087F73]' : 'text-[#0284C7]'}`} />
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      className={`absolute top-full z-50 pt-1.5 ${
                        group.id === 'giao-vien' || group.id === 'kiem-tra' ? 'right-0' : 'left-0'
                      } ${isWide ? 'w-[560px] max-w-[92dvw]' : 'w-[350px] max-w-[92dvw]'}`}
                    >
                      <div
                        className={`rounded-2xl border border-[#DCE5F0] bg-white p-2.5 shadow-[0_14px_34px_rgba(11,57,84,0.14)] ${
                          isWide ? 'grid grid-cols-2 gap-1' : 'space-y-0.5'
                        }`}
                      >
                        {group.items.map((item, idx) => (
                          <button
                            key={`${group.id}-${idx}`}
                            role="menuitem"
                            onClick={() => navigateAndClose(item.route, item.intent)}
                            className="flex min-h-[48px] w-full flex-col justify-center rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#F5F8FC]"
                          >
                            <span className="text-[15px] font-semibold text-[#172B4D]">
                              {item.label}
                            </span>
                            <span className="mt-0.5 text-[15px] leading-snug text-[#50607A]">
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
          </nav>

          {/* Right: CTA "Cài app offline" + Responsive Drawer Toggle */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!pwa.isInstalled ? (
              <button
                onClick={handleInstallClick}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#087F73] px-3 py-2 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#06665C] sm:gap-2 sm:px-4"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Cài app offline</span>
                <span className="sm:hidden">Cài app</span>
              </button>
            ) : (
              <button
                onClick={() => navigateAndClose('guide')}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#DCE5F0] bg-[#F5F8FC] px-3 py-2 text-[15px] font-semibold text-[#0B3954] hover:bg-[#EAF3FA] sm:gap-2 sm:px-3.5"
              >
                <Download className="h-4 w-4 shrink-0 text-[#087F73]" />
                <span>Offline</span>
              </button>
            )}

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileOpen}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE5F0] bg-white text-[#172B4D] hover:bg-[#F5F8FC] xl:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Collapsible Drawer (< 1280px so text NEVER shrinks below 15px) */}
        {mobileOpen && (
          <div className="max-h-[82vh] overflow-y-auto border-t border-[#DCE5F0] bg-white px-4 py-4 shadow-lg xl:hidden">
            <button
              onClick={() => navigateAndClose('home')}
              className={`mb-2 flex min-h-[46px] w-full items-center gap-2.5 rounded-xl px-3.5 text-[15px] font-semibold ${
                currentRoute === 'home'
                  ? 'bg-[#EAF3FA] text-[#0B3954]'
                  : 'bg-[#F5F8FC] text-[#172B4D]'
              }`}
            >
              <Home className="h-4 w-4 text-[#0284C7]" />
              Trang chủ
            </button>

            <div className="space-y-1.5">
              {TOP_MENU_GROUPS.map((grp) => {
                const Icon = grp.icon;
                const expanded = mobileExpanded === grp.id;
                return (
                  <div key={grp.id} className="rounded-xl border border-[#DCE5F0] bg-white">
                    <button
                      onClick={() => setMobileExpanded(expanded ? null : grp.id)}
                      className="flex min-h-[48px] w-full items-center justify-between px-3.5 text-left text-[15px] font-semibold text-[#0B3954]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-[#087F73]" />
                        {grp.label}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#50607A] transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {expanded && (
                      <div className="grid gap-1 border-t border-[#EDF2F7] p-2 sm:grid-cols-2">
                        {grp.items.map((item, idx) => (
                          <button
                            key={`${grp.id}-m-${idx}`}
                            onClick={() => navigateAndClose(item.route, item.intent)}
                            className="flex min-h-[46px] flex-col justify-center rounded-lg px-3 py-2 text-left hover:bg-[#F5F8FC]"
                          >
                            <span className="text-[15px] font-semibold text-[#172B4D]">
                              {item.label}
                            </span>
                            <span className="text-[15px] text-[#50607A]">{item.desc}</span>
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
                onClick={() => {
                  setShowInstallModal(false);
                  navigateAndClose('guide');
                }}
                className="min-h-[44px] rounded-xl border border-[#DCE5F0] bg-white px-4 py-2 text-[15px] font-semibold text-[#172B4D] hover:bg-[#F5F8FC]"
              >
                Quản lí bộ nhớ Offline
              </button>
              <button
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
