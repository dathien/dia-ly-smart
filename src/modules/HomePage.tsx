import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  ClipboardList,
  Compass,
  FileSpreadsheet,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Layers,
  Map as MapIcon,
  Mountain,
  Presentation,
  Sigma,
  Users,
} from 'lucide-react';
import { db } from '../core/db';
import { GradeLevel, LessonProgressRecord, MainRoute } from '../core/types';
import { CurriculumManager } from '../data/curriculum';
import { HeroGlobe3D } from '../engines/HeroGlobe3D';

interface HomePageProps {
  reducedMotion: boolean;
  onNavigate: (route: MainRoute, grade?: GradeLevel) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ reducedMotion, onNavigate }) => {
  const [progress, setProgress] = useState<LessonProgressRecord[]>([]);
  const [examCount, setExamCount] = useState(13);

  useEffect(() => {
    Promise.all([db.lessonProgress.toArray(), db.examArchives.count()]).then(([prog, eCount]) => {
      setProgress(prog);
      if (eCount > 0) setExamCount(eCount);
    });
  }, []);

  const gradeCards: {
    grade: GradeLevel;
    subtitle: string;
    desc: string;
    accent: string;
  }[] = [
    {
      grade: 10,
      subtitle: 'Địa lí tự nhiên đại cương & Kinh tế – Xã hội đại cương',
      desc: 'Bản đồ, Trái Đất, Thạch quyển, Khí quyển, Thủy quyển, Đất – Sinh quyển, Dân cư và các ngành kinh tế.',
      accent: 'text-[#0B3B60]',
    },
    {
      grade: 11,
      subtitle: 'Địa lí Kinh tế – Xã hội Thế giới & Các khu vực, quốc gia',
      desc: 'Toàn cầu hóa, EU, Đông Nam Á, Tây Nam Á, Hoa Kỳ, Trung Quốc, Nhật Bản, Liên bang Nga, Ô-xtrây-li-a và Nam Phi.',
      accent: 'text-teal-800',
    },
    {
      grade: 12,
      subtitle: 'Địa lí Tự nhiên, Dân cư, Ngành & Vùng kinh tế Việt Nam',
      desc: 'Vị trí, thiên nhiên nhiệt đới ẩm gió mùa, Biển Đông, Hoàng Sa – Trường Sa, 6 vùng kinh tế và ôn thi THPT 2026.',
      accent: 'text-amber-800',
    },
  ];

  const learningExploreItems: { route: MainRoute; title: string; desc: string; icon: React.ReactNode }[] = [
    {
      route: 'simulations',
      title: 'Mô phỏng tương tác 2D & 3D',
      desc: '16 mô hình Diorama 3D Isometric & Khoa học Địa lí 10 · 11 · 12 (Kinh tế – Xã hội, Trái Đất, Kiến tạo mảng, Núi lửa, Quốc gia, 6 Vùng & Thiên tai Việt Nam).',
      icon: <Layers className="h-5 w-5 text-[#0B3954]" />,
    },
    {
      route: 'atlas',
      title: 'Bản đồ Việt Nam 2D/3D & Atlat GIS',
      desc: 'MapLibre GL JS tích hợp địa hình DEM 3D, 7 chế độ bản đồ (Hành chính, Tự nhiên, Lịch sử, Sự kiện, Di sản, Bài học), 18 lớp GIS và chủ quyền Hoàng Sa – Trường Sa.',
      icon: <MapIcon className="h-5 w-5 text-teal-700" />,
    },
    {
      route: 'terrain',
      title: 'Thực hành Địa hình (DEM)',
      desc: 'Bản đồ đường đồng mức 2D kết hợp khối 3D phóng đại độ cao 1×–5× và vẽ lát cắt địa hình A→B tức thì.',
      icon: <Mountain className="h-5 w-5 text-emerald-700" />,
    },
    {
      route: 'charts',
      title: 'Vẽ & Phân tích Biểu đồ',
      desc: '8 dạng biểu đồ Địa lí chuẩn, nhập Excel/CSV, gợi ý chọn biểu đồ thông minh và nhận xét tự động.',
      icon: <BarChart3 className="h-5 w-5 text-sky-700" />,
    },
    {
      route: 'calculator',
      title: '25 Công thức Tính toán Địa lí',
      desc: 'Tính mật độ dân số, tỉ suất sinh/tử, tốc độ tăng trưởng, năng suất, XNK, biên độ nhiệt, tỉ lệ bản đồ và múi giờ.',
      icon: <Calculator className="h-5 w-5 text-amber-700" />,
    },
    {
      route: 'games',
      title: '12 Trò chơi Học tập Địa lí',
      desc: 'Thử thách tọa độ, quốc gia – thủ đô, dạng địa hình, múi giờ, các loại gió và địa lí Việt Nam theo 3 mức độ.',
      icon: <Gamepad2 className="h-5 w-5 text-indigo-700" />,
    },
  ];

  const assessmentItems: { route: MainRoute; title: string; desc: string; icon: React.ReactNode }[] = [
    {
      route: 'exam-studio',
      title: 'Tạo đề, Ma trận & Đặc tả 2026',
      desc: `Quy trình 7 bước chuẩn CV 7991 & định hướng TN THPT 2026 · Sẵn có ${examCount} hồ sơ mẫu trọn bộ.`,
      icon: <FileSpreadsheet className="h-5 w-5 text-[#0B3B60]" />,
    },
    {
      route: 'practice',
      title: 'Ôn tập & Thi thử THPT 2026',
      desc: 'Đề 50 phút đủ 28 câu (40 lệnh hỏi), chấm phi tuyến Phần II Đúng/Sai, luyện câu tính toán & ôn câu làm sai.',
      icon: <GraduationCap className="h-5 w-5 text-teal-700" />,
    },
    {
      route: 'mathlive',
      title: 'Soạn Công thức MathLive',
      desc: 'Trình soạn công thức và kí hiệu địa lí (‰, °C, km², tạ/ha, tọa độ) trực quan không cần viết mã LaTeX.',
      icon: <Sigma className="h-5 w-5 text-slate-700" />,
    },
  ];

  const teacherItems: { route: MainRoute; title: string; desc: string; icon: React.ReactNode }[] = [
    {
      route: 'teacher',
      title: 'Quản lí Lớp học, Giáo án & Phiếu học tập',
      desc: 'Quản lí danh sách lớp (Excel), giao bài kiểm tra, soạn Kế hoạch bài dạy và xuất Phiếu học tập Word/PDF.',
      icon: <Users className="h-5 w-5 text-[#0B3B60]" />,
    },
    {
      route: 'presentation',
      title: 'Trình chiếu Bài giảng 16:9',
      desc: 'Phóng to mô phỏng 2D/3D lên màn chiếu lớp học, ẩn thanh thừa bằng phím H, phóng to cỡ chữ và đổi bài nhanh.',
      icon: <Presentation className="h-5 w-5 text-teal-700" />,
    },
    {
      route: 'guide',
      title: 'Hướng dẫn 1 phút & Quản lí Offline',
      desc: 'Hướng dẫn thao tác toàn bộ 25 phân hệ, cài app dùng offline trên máy tính/điện thoại và quản lí bộ nhớ.',
      icon: <HelpCircle className="h-5 w-5 text-amber-700" />,
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* ==================== HERO BANNER WITH REAL 3D EARTH GLOBE ==================== */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#07263f] via-[#0B3B60] to-[#0c4a6e] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-7 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-11">
          <div className="min-w-0 lg:col-span-7">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              GEO SMART 2D & 3D
            </h1>
            <p className="mt-2 text-lg font-semibold text-teal-300 sm:text-xl">
              Hệ thống Học tập, Mô phỏng và Kiểm tra Địa lí thông minh THPT 10 · 11 · 12
            </p>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-sky-100">
              <strong className="text-white">Khám phá Trái Đất – Hiểu thế giới.</strong> Dạy học trực quan với 16 mô phỏng 2D & 3D đồng bộ, bản đồ Việt Nam 2D/3D MapLibre tích hợp địa hình DEM thực tế, 25 công thức tính toán, vẽ biểu đồ và trung tâm tạo ma trận – trộn 40 mã đề chuẩn 2026.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('curriculum', 12)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-[16px] font-bold text-slate-950 transition-colors hover:bg-teal-400"
              >
                <Compass className="h-5 w-5 shrink-0" />
                Khám phá ngay
                <ArrowRight className="h-5 w-5 shrink-0" />
              </button>
              <button
                onClick={() => onNavigate('simulations')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-sky-300/60 bg-white/10 px-6 py-3 text-[16px] font-bold text-white transition-colors hover:bg-white/20"
              >
                <Layers className="h-5 w-5 shrink-0" />
                Xem mô phỏng 2D & 3D
              </button>
              <button
                onClick={() => onNavigate('atlas')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-sky-200/50 bg-sky-500/20 px-5 py-3 text-[16px] font-semibold text-white transition-colors hover:bg-sky-500/30"
              >
                <MapIcon className="h-5 w-5 shrink-0" />
                Bản đồ 2D/3D Việt Nam
              </button>
              <button
                onClick={() => onNavigate('exam-studio')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-500/15 px-5 py-3 text-[16px] font-semibold text-amber-100 transition-colors hover:bg-amber-500/25"
              >
                <ClipboardList className="h-5 w-5 shrink-0" />
                Tạo đề & Trộn đề 2026
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] text-sky-200/95">
              <span>25 phân hệ tích hợp</span>
              <span>·</span>
              <span>16 mô hình WebGL 3D & 2D</span>
              <span>·</span>
              <span>Bản đồ MapLibre 2D/3D & DEM</span>
              <span>·</span>
              <span>13 hồ sơ đề mẫu 2026–2027</span>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="relative mx-auto h-[320px] w-full max-w-[430px] overflow-hidden sm:h-[360px]">
              <HeroGlobe3D reducedMotion={reducedMotion} />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3 GRADE CARDS (ĐỊA LÍ 10 · 11 · 12) ==================== */}
      <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Học tập theo Khối lớp (SGK GDPT 2018)</h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Chọn khối lớp để học theo từng bài, xem bản đồ tương tác 2D/3D, mở mô phỏng gắn sẵn và lưu tiến độ học tập.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {gradeCards.map((card) => {
            const stats = CurriculumManager.getStatsByGrade(card.grade);
            const doneCount = progress.filter((p) => p.grade === card.grade && p.completed).length;
            const pct = stats.lessonCount > 0 ? Math.round((doneCount / stats.lessonCount) * 100) : 0;

            return (
              <div
                key={card.grade}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-baseline justify-between">
                    <h3 className={`text-2xl font-extrabold ${card.accent}`}>ĐỊA LÍ {card.grade}</h3>
                    <span className="font-mono text-[15px] font-semibold text-slate-500">
                      {doneCount}/{stats.lessonCount} bài
                    </span>
                  </div>
                  <p className="mt-1.5 text-[15px] font-semibold text-slate-800">{card.subtitle}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{card.desc}</p>

                  <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[15px] font-medium text-slate-600">
                    <span>{stats.chapterCount} chương & chuyên đề</span>
                    <span>·</span>
                    <span>{stats.lessonCount} bài học</span>
                    <span>·</span>
                    <span>{stats.simulationCount} mô phỏng</span>
                  </div>

                  {/* Clean progress bar */}
                  <div className="mt-3">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onNavigate('curriculum', card.grade)}
                  className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B60] px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  <BookOpen className="h-4 w-4" />
                  Vào học Địa lí {card.grade}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== 3 FUNCTIONAL GROUPS ==================== */}
      <section className="mx-auto max-w-7xl space-y-10 px-4 pb-14 sm:px-6 lg:px-8">
        {/* Group 1 */}
        <div>
          <h2 className="text-xl font-bold text-slate-900">1. Học tập, Mô phỏng & Công cụ Địa lí</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {learningExploreItems.map((item) => (
              <button
                key={item.route}
                onClick={() => onNavigate(item.route)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-[#0B3B60] hover:shadow-sm"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                    {item.icon}
                  </div>
                  <h3 className="mt-3 text-[16px] font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[15px] font-semibold text-[#0B3B60]">
                  Mở phân hệ <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Group 2 */}
        <div>
          <h2 className="text-xl font-bold text-slate-900">2. Kiểm tra, Đánh giá & Luyện thi THPT 2026</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {assessmentItems.map((item) => (
              <button
                key={item.route}
                onClick={() => onNavigate(item.route)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-teal-700 hover:shadow-sm"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                    {item.icon}
                  </div>
                  <h3 className="mt-3 text-[16px] font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[15px] font-semibold text-teal-700">
                  Mở phân hệ <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Group 3 */}
        <div>
          <h2 className="text-xl font-bold text-slate-900">3. Góc Giáo viên, Trình chiếu & Hỗ trợ Offline</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {teacherItems.map((item) => (
              <button
                key={item.route}
                onClick={() => onNavigate(item.route)}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-slate-700 hover:shadow-sm"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                    {item.icon}
                  </div>
                  <h3 className="mt-3 text-[16px] font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[15px] font-semibold text-slate-800">
                  Mở phân hệ <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
