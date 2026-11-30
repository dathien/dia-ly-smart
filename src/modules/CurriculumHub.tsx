import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Globe2,
  Map as MapIcon,
  MapPin,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { db } from '../core/db';
import { GradeLevel, LessonData, LessonProgressRecord, MainRoute } from '../core/types';
import { CurriculumManager } from '../data/curriculum';
import { VIETNAM_REGIONS_DATA, WORLD_COMPARISON_DATA } from '../data/geoData';
import { useSimulationStore } from '../core/SimulationState';
import { SelectedMapFeature, VietnamMapLibre } from '../components/VietnamMapLibre';
import { LESSON_MAP_PRESETS, matchLessonToPresetId } from '../data/vietnamMapData';

interface CurriculumHubProps {
  initialGrade?: GradeLevel;
  onNavigate: (route: MainRoute) => void;
}

export const CurriculumHub: React.FC<CurriculumHubProps> = ({ initialGrade = 10, onNavigate }) => {
  const [grade, setGrade] = useState<GradeLevel>(initialGrade);
  const [subView, setSubView] = useState<'lessons' | 'grade11-compare' | 'grade12-regions'>('lessons');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgressRecord>>({});

  // Quiz state for active lesson
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Grade 11 Country comparison
  const [compareA, setCompareA] = useState('usa');
  const [compareB, setCompareB] = useState('china');
  const [compareMapFocus, setCompareMapFocus] = useState<'A' | 'B'>('A');

  // Grade 12 Vietnam regions SGK vs 2026 administrative toggle
  const [regionMode, setRegionMode] = useState<'sgk' | 'update2026'>('sgk');
  const [selectedRegionId, setSelectedRegionId] = useState(VIETNAM_REGIONS_DATA[0].id);
  const [showLessonMap, setShowLessonMap] = useState(false);
  const [selectedMapFeature, setSelectedMapFeature] = useState<SelectedMapFeature | null>(null);

  const setActiveSim = useSimulationStore((s) => s.setActiveSim);

  useEffect(() => {
    setGrade(initialGrade);
    setSubView('lessons');
  }, [initialGrade]);

  const chapters = useMemo(() => CurriculumManager.getChaptersByGrade(grade), [grade]);
  const lessonsInGrade = useMemo(() => CurriculumManager.getLessonsByGrade(grade), [grade]);

  useEffect(() => {
    if (lessonsInGrade.length > 0 && !lessonsInGrade.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(lessonsInGrade[0].id);
      setQuizAnswers({});
      setQuizSubmitted(false);
    }
  }, [lessonsInGrade, selectedLessonId]);

  const loadProgress = async () => {
    const all = await db.lessonProgress.toArray();
    const m: Record<string, LessonProgressRecord> = {};
    all.forEach((p) => {
      m[p.lessonId] = p;
    });
    setProgressMap(m);
  };

  useEffect(() => {
    loadProgress();
  }, []);

  const activeLesson: LessonData | undefined = useMemo(
    () => lessonsInGrade.find((l) => l.id === selectedLessonId) ?? lessonsInGrade[0],
    [lessonsInGrade, selectedLessonId]
  );

  const openLinkedSimulation = (simId: string) => {
    setActiveSim(simId);
    onNavigate('simulations');
  };

  const handleSubmitReinforcement = async () => {
    if (!activeLesson) return;
    let correct = 0;
    activeLesson.reinforcement.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) correct += 1;
    });
    const scorePct =
      activeLesson.reinforcement.length > 0
        ? Math.round((correct / activeLesson.reinforcement.length) * 100)
        : 100;
    setQuizSubmitted(true);
    await db.lessonProgress.put({
      lessonId: activeLesson.id,
      grade: activeLesson.grade,
      completed: true,
      quizScore: scorePct,
      lastVisitedAt: new Date().toISOString(),
    });
    await loadProgress();
  };

  const markLessonCompleted = async () => {
    if (!activeLesson) return;
    await db.lessonProgress.put({
      lessonId: activeLesson.id,
      grade: activeLesson.grade,
      completed: true,
      quizScore: progressMap[activeLesson.id]?.quizScore ?? 100,
      lastVisitedAt: new Date().toISOString(),
    });
    await loadProgress();
  };

  const completedCountInGrade = lessonsInGrade.filter((l) => progressMap[l.id]?.completed).length;

  const countryA = WORLD_COMPARISON_DATA.find((c) => c.id === compareA) ?? WORLD_COMPARISON_DATA[0];
  const countryB = WORLD_COMPARISON_DATA.find((c) => c.id === compareB) ?? WORLD_COMPARISON_DATA[1];
  const activeRegion = VIETNAM_REGIONS_DATA.find((r) => r.id === selectedRegionId) ?? VIETNAM_REGIONS_DATA[0];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Grade Switcher */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[15px] font-semibold text-teal-700">
            Phân hệ 1 · Chương trình GDPT 2018 · SGK Kết nối tri thức với cuộc sống
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Học tập Địa lí {grade} ({completedCountInGrade}/{lessonsInGrade.length} bài đã hoàn thành)
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {([10, 11, 12] as GradeLevel[]).map((g) => (
            <button
              key={g}
              onClick={() => {
                setGrade(g);
                setSubView('lessons');
              }}
              className={`min-h-[44px] rounded-lg px-5 py-2 text-[15px] font-bold transition-colors ${
                grade === g && subView === 'lessons'
                  ? 'bg-[#0B3B60] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Địa lí {g}
            </button>
          ))}
          {grade === 11 && (
            <button
              onClick={() => setSubView(subView === 'grade11-compare' ? 'lessons' : 'grade11-compare')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-[15px] font-semibold ${
                subView === 'grade11-compare'
                  ? 'bg-teal-700 text-white'
                  : 'border border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100'
              }`}
            >
              <Globe2 className="h-4 w-4" />
              So sánh Quốc gia & Khu vực
            </button>
          )}
          {grade === 12 && (
            <button
              onClick={() => setSubView(subView === 'grade12-regions' ? 'lessons' : 'grade12-regions')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-[15px] font-semibold ${
                subView === 'grade12-regions'
                  ? 'bg-teal-700 text-white'
                  : 'border border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100'
              }`}
            >
              <MapPin className="h-4 w-4" />
              Các vùng Kinh tế Việt Nam
            </button>
          )}
        </div>
      </div>

      {/* ==================== GRADE 11 COUNTRY COMPARISON ==================== */}
      {subView === 'grade11-compare' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-bold text-slate-900">
              Công cụ So sánh Quốc gia & Khu vực Thế giới (Địa lí 11)
            </h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Số liệu đối chiếu trực tiếp từ World Bank Open Data (năm tham chiếu 2023), hỗ trợ so sánh song song tự nhiên, dân số, GDP, cơ cấu kinh tế và tỉ lệ đô thị hóa.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-[15px] font-semibold text-slate-700">Quốc gia / Khu vực A</span>
                <select
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                >
                  {WORLD_COMPARISON_DATA.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.region})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[15px] font-semibold text-slate-700">Quốc gia / Khu vực B</span>
                <select
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                >
                  {WORLD_COMPARISON_DATA.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.region})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Embedded Live MapLibre GL JS World/Country Atlas synced with Compare A / B */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[16px] font-bold text-[#0B3954]">
                Bản đồ Atlat Quốc gia 2D/3D (MapLibre GL JS · Natural Earth 1:50m)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCompareMapFocus('A')}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1 text-[15px] font-semibold ${
                    compareMapFocus === 'A'
                      ? 'bg-[#0B3B60] text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Định vị A: {countryA.name}
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMapFocus('B')}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1 text-[15px] font-semibold ${
                    compareMapFocus === 'B'
                      ? 'bg-teal-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Định vị B: {countryB.name}
                </button>
              </div>
            </div>
            <VietnamMapLibre
              mode="physical"
              atlasScope={(compareMapFocus === 'A' ? compareA : compareB) === 'vietnam' ? 'vietnam' : 'country'}
              focusCountryId={
                (compareMapFocus === 'A' ? compareA : compareB) === 'vietnam'
                  ? null
                  : compareMapFocus === 'A'
                    ? compareA
                    : compareB
              }
              enabledLayers={new Set(['vi-tri', 'bien-dao', 'dia-hinh', 'song-ngoi', 'giao-thong'])}
              selectedFeature={selectedMapFeature}
              onSelectFeature={setSelectedMapFeature}
              compact
              heightClass="h-[410px]"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-bold text-slate-700">Tiêu chí so sánh</th>
                  <th className="px-4 py-3 font-bold text-[#0B3B60]">{countryA.name}</th>
                  <th className="px-4 py-3 font-bold text-teal-800">{countryB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Diện tích (km²)</td>
                  <td className="px-4 py-3 font-mono">{countryA.areaKm2.toLocaleString('vi-VN')}</td>
                  <td className="px-4 py-3 font-mono">{countryB.areaKm2.toLocaleString('vi-VN')}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Dân số (triệu người)</td>
                  <td className="px-4 py-3 font-mono">{countryA.populationMillion.toLocaleString('vi-VN')}</td>
                  <td className="px-4 py-3 font-mono">{countryB.populationMillion.toLocaleString('vi-VN')}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Quy mô GDP (tỉ USD)</td>
                  <td className="px-4 py-3 font-mono font-bold">{countryA.gdpBillionUSD.toLocaleString('vi-VN')}</td>
                  <td className="px-4 py-3 font-mono font-bold">{countryB.gdpBillionUSD.toLocaleString('vi-VN')}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">GDP bình quân đầu người (USD)</td>
                  <td className="px-4 py-3 font-mono">{countryA.gdpPerCapitaUSD.toLocaleString('vi-VN')}</td>
                  <td className="px-4 py-3 font-mono">{countryB.gdpPerCapitaUSD.toLocaleString('vi-VN')}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Cơ cấu GDP (Nông – Công – Dịch vụ %)</td>
                  <td className="px-4 py-3 font-mono">
                    {countryA.agriPct}% – {countryA.industryPct}% – {countryA.servicePct}%
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {countryB.agriPct}% – {countryB.industryPct}% – {countryB.servicePct}%
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Tỉ lệ dân thành thị (%)</td>
                  <td className="px-4 py-3 font-mono">{countryA.urbanPct}%</td>
                  <td className="px-4 py-3 font-mono">{countryB.urbanPct}%</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Đặc điểm tự nhiên nổi bật</td>
                  <td className="px-4 py-3">{countryA.naturalHighlights}</td>
                  <td className="px-4 py-3">{countryB.naturalHighlights}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Tài nguyên & Thế mạnh</td>
                  <td className="px-4 py-3">{countryA.keyResources}</td>
                  <td className="px-4 py-3">{countryB.keyResources}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-700">Ngành kinh tế mũi nhọn</td>
                  <td className="px-4 py-3">{countryA.keyIndustries}</td>
                  <td className="px-4 py-3">{countryB.keyIndustries}</td>
                </tr>
                <tr className="bg-slate-50 text-[15px] text-slate-500">
                  <td className="px-4 py-2.5 font-semibold">Nguồn số liệu</td>
                  <td className="px-4 py-2.5">{countryA.source}</td>
                  <td className="px-4 py-2.5">{countryB.source}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== GRADE 12 VIETNAM REGIONS ==================== */}
      {subView === 'grade12-regions' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Khám phá các Vùng Kinh tế – Xã hội Việt Nam (Địa lí 12)
                </h2>
                <p className="mt-1 text-[15px] text-slate-600">
                  Tách biệt minh bạch giữa <strong>khung dữ liệu SGK GDPT 2018</strong> và <strong>ghi chú cập nhật hành chính năm 2026</strong>, bảo đảm toàn vẹn chủ quyền Quần đảo Hoàng Sa (Đà Nẵng) và Trường Sa (Khánh Hòa).
                </p>
              </div>
              <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                <button
                  onClick={() => setRegionMode('sgk')}
                  className={`min-h-[38px] rounded-md px-3.5 py-1 text-[15px] font-semibold ${
                    regionMode === 'sgk' ? 'bg-white text-[#0B3B60] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Chế độ chuẩn SGK
                </button>
                <button
                  onClick={() => setRegionMode('update2026')}
                  className={`min-h-[38px] rounded-md px-3.5 py-1 text-[15px] font-semibold ${
                    regionMode === 'update2026' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Kèm ghi chú hành chính 2026
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {VIETNAM_REGIONS_DATA.map((reg) => (
                <button
                  key={reg.id}
                  onClick={() => setSelectedRegionId(reg.id)}
                  className={`min-h-[42px] rounded-lg px-3.5 py-2 text-[15px] font-semibold ${
                    selectedRegionId === reg.id
                      ? 'bg-[#0B3B60] text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {reg.name}
                </button>
              ))}
            </div>
          </div>

          {/* Embedded Live MapLibre GL JS 2D/3D Map for Vietnam Economic Regions */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[16px] font-bold text-[#0B3954]">
                Bản đồ tương tác 2D/3D (MapLibre GL JS) · Đang định vị: {activeRegion.name}
              </div>
              <span className="text-[15px] text-[#50607A]">
                Chọn nút <strong>3D DEM</strong> trên bản đồ để quan sát địa hình nổi của vùng
              </span>
            </div>
            <VietnamMapLibre
              mode="administrative"
              enabledLayers={new Set(['vi-tri', 'hanh-chinh', 'bien-dao', 'dia-hinh', 'song-ngoi', 'do-thi', 'kinh-te'])}
              focusRegionId={
                selectedRegionId === 'btb' || selectedRegionId === 'dhntb'
                  ? 'btb-dhntb'
                  : selectedRegionId === 'taynguyen'
                    ? 'tay-nguyen'
                    : selectedRegionId
              }
              selectedFeature={selectedMapFeature}
              onSelectFeature={setSelectedMapFeature}
              compact
              heightClass="h-[430px]"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-2xl font-bold text-[#0B3B60]">{activeRegion.name}</h3>
              <div className="font-mono text-[15px] text-slate-700">
                Diện tích: <strong>{activeRegion.areaKm2.toLocaleString('vi-VN')} km²</strong> · Dân số:{' '}
                <strong>{activeRegion.populationThousand.toLocaleString('vi-VN')} nghìn người</strong> · Địa hình:{' '}
                {activeRegion.elevationRange}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-4 text-[15px] text-slate-800">
              <strong>Danh sách tỉnh/thành theo SGK GDPT 2018:</strong> {activeRegion.provincesSGK}
            </div>

            {regionMode === 'update2026' && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-[15px] text-amber-950">
                <strong>Ghi chú cập nhật hành chính 2026 (Tách riêng khỏi chuỗi gốc SGK):</strong>{' '}
                {activeRegion.admin2026Note}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="font-bold text-emerald-800">Thế mạnh nổi bật</h4>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-slate-700">
                  {activeRegion.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="font-bold text-amber-800">Hạn chế & Thách thức</h4>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-slate-700">
                  {activeRegion.challenges.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="font-bold text-[#0B3B60]">Ngành kinh tế trọng điểm</h4>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-slate-700">
                  {activeRegion.keySectors.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => onNavigate('atlas')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
              >
                <Compass className="h-4 w-4" />
                Mở trên Atlat số & GIS Việt Nam
              </button>
              <button
                onClick={() => openLinkedSimulation('vietnam-disasters')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-teal-700 bg-teal-50 px-4 py-2 text-[15px] font-semibold text-teal-900 hover:bg-teal-100"
              >
                <PlayCircle className="h-4 w-4" />
                Mở mô phỏng Thiên tai & Phòng chống 3D
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MAIN LESSON VIEWER ==================== */}
      {subView === 'lessons' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar: Chapters & Lessons */}
          <aside className="min-w-0 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="max-h-[760px] space-y-4 overflow-y-auto pr-1">
                {chapters.map((ch) => (
                  <div key={ch.chapterNumber}>
                    <div className="px-2 py-1 text-[15px] font-bold text-[#0B3B60]">
                      {ch.chapterTitle}
                      {ch.isElective && <span className="ml-1.5 text-[15px] font-semibold text-amber-700">(Chuyên đề)</span>}
                    </div>
                    <div className="mt-1 space-y-1">
                      {ch.lessons.map((lesson) => {
                        const active = activeLesson?.id === lesson.id;
                        const done = progressMap[lesson.id]?.completed;
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => {
                              setSelectedLessonId(lesson.id);
                              setQuizAnswers({});
                              setQuizSubmitted(false);
                            }}
                            className={`flex min-h-[44px] w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left text-[15px] transition-colors ${
                              active
                                ? 'bg-[#0B3B60] font-semibold text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span className="leading-snug">
                              <span className="mr-1.5 font-mono text-[15px] opacity-80">{lesson.code}:</span>
                              {lesson.title}
                            </span>
                            {done && (
                              <CheckCircle2
                                className={`mt-0.5 h-4 w-4 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-600'}`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Lesson Detail (All 14 pedagogical fields) */}
          <section className="min-w-0 space-y-5 lg:col-span-8">
            {activeLesson && (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-[15px] font-semibold text-teal-700">
                        Địa lí {activeLesson.grade} · {activeLesson.chapterTitle} · {activeLesson.verificationStatus}
                      </p>
                      <h2 className="mt-1 text-2xl font-bold text-slate-900">
                        {activeLesson.code}. {activeLesson.title}
                      </h2>
                      <p className="mt-1 text-[15px] text-slate-500">
                        Bộ sách: {activeLesson.textbookSeries}
                      </p>
                    </div>
                    <button
                      onClick={markLessonCompleted}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 text-[15px] font-semibold ${
                        progressMap[activeLesson.id]?.completed
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {progressMap[activeLesson.id]?.completed ? 'Đã hoàn thành bài' : 'Đánh dấu đã học'}
                    </button>
                  </div>

                  {/* Objectives & Required Outcomes */}
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg bg-slate-50 p-4">
                      <h3 className="text-[15px] font-bold text-slate-900">1. Mục tiêu bài học</h3>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-slate-700">
                        {activeLesson.objectives.map((o, i) => (
                          <li key={i}>{o}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-sky-50/70 p-4">
                      <h3 className="text-[15px] font-bold text-[#0B3B60]">2. Yêu cầu cần đạt (CT GDPT 2018)</h3>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-slate-700">
                        {activeLesson.requiredOutcomes.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Core Knowledge (distinguishing SGK vs Extension) */}
                  <div className="mt-5 space-y-3">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                      <BookOpen className="h-5 w-5 text-[#0B3B60]" />
                      3. Kiến thức trọng tâm
                    </h3>
                    {activeLesson.coreKnowledge.map((sec, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border p-4 ${
                          sec.isExtension
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-[16px] font-bold text-slate-900">{sec.heading}</h4>
                          <span className="text-[15px] font-semibold text-slate-500">
                            {sec.isExtension ? 'Kiến thức mở rộng' : 'Chuẩn SGK'}
                          </span>
                        </div>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-slate-700">
                          {sec.points.map((pt, pi) => (
                            <li key={pi}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Visual Summary & Map Focus */}
                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-[15px] font-bold text-slate-800">Tóm tắt trực quan</div>
                      <p className="mt-1 text-[15px] text-slate-700">{activeLesson.visualSummary}</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[15px] font-bold text-slate-800">Trọng tâm bản đồ / Atlat</div>
                        <button
                          type="button"
                          onClick={() => setShowLessonMap((v) => !v)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B3954] px-3 py-1 text-[15px] font-semibold text-white hover:bg-[#092D43]"
                        >
                          <MapIcon className="h-4 w-4" />
                          {showLessonMap ? 'Ẩn bản đồ 2D/3D' : 'Mở bản đồ 2D/3D'}
                        </button>
                      </div>
                      <p className="mt-1.5 text-[15px] text-slate-700">{activeLesson.mapFocus}</p>
                    </div>
                  </div>

                  {/* Interactive Lesson MapLibre 2D/3D Panel */}
                  {showLessonMap && (() => {
                    const presetId = matchLessonToPresetId(
                      activeLesson.grade,
                      `${activeLesson.title} ${activeLesson.mapFocus}`
                    );
                    const preset =
                      LESSON_MAP_PRESETS.find((p) => p.id === presetId) ?? LESSON_MAP_PRESETS[0];
                    return (
                      <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/40 p-4">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[15px] font-bold text-[#0B3954]">
                            Bản đồ tương tác 2D/3D theo bài học: {activeLesson.title}
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('atlas')}
                            className="text-[15px] font-semibold text-[#0284C7] hover:underline"
                          >
                            Mở phòng Bản đồ & GIS đầy đủ →
                          </button>
                        </div>
                        <VietnamMapLibre
                          mode="lesson"
                          lessonPresetId={preset.id}
                          enabledLayers={new Set(preset.layers)}
                          selectedFeature={selectedMapFeature}
                          onSelectFeature={setSelectedMapFeature}
                          compact
                          heightClass="h-[420px]"
                        />
                      </div>
                    );
                  })()}

                  {/* Linked 2D/3D Simulations */}
                  {activeLesson.simulationIds.length > 0 && (
                    <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                      <div className="text-[15px] font-bold text-teal-950">
                        Mô phỏng 2D & 3D tích hợp cho bài học này
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {activeLesson.simulationIds.map((simId) => (
                          <button
                            key={simId}
                            onClick={() => openLinkedSimulation(simId)}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
                          >
                            <PlayCircle className="h-4 w-4" />
                            Mở mô phỏng: {simId}
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Discovery, Practice & Application */}
                  <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4 text-[15px] text-slate-700">
                    <p>
                      <strong className="text-slate-900">Hoạt động khám phá:</strong> {activeLesson.discoveryActivity}
                    </p>
                    <p>
                      <strong className="text-slate-900">Hoạt động luyện tập:</strong> {activeLesson.practiceActivity}
                    </p>
                    <p>
                      <strong className="text-slate-900">Bài tập vận dụng thực tiễn:</strong>{' '}
                      {activeLesson.applicationExercise}
                    </p>
                    <p className="text-[15px] text-slate-500 pt-1 border-t border-slate-200">
                      Nguồn tham chiếu: {activeLesson.sourceReference}
                    </p>
                  </div>
                </div>

                {/* Lesson Reinforcement Quiz */}
                {activeLesson.reinforcement.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                      <Sparkles className="h-5 w-5 text-amber-600" />
                      Câu hỏi củng cố cuối bài ({activeLesson.reinforcement.length} câu)
                    </h3>
                    <div className="mt-4 space-y-4">
                      {activeLesson.reinforcement.map((q, qi) => (
                        <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[15px] font-bold text-slate-900">
                            Câu {qi + 1}. {q.question}
                          </p>
                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {q.options.map((opt, oi) => {
                              const chosen = quizAnswers[q.id] === oi;
                              const isCorrect = q.correctIndex === oi;
                              let cls = 'border-slate-200 bg-white hover:border-[#0B3B60]';
                              if (!quizSubmitted && chosen) cls = 'border-[#0B3B60] bg-sky-50 font-semibold text-[#0B3B60]';
                              if (quizSubmitted) {
                                if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950';
                                else if (chosen) cls = 'border-red-400 bg-red-50 text-red-900';
                              }
                              return (
                                <button
                                  key={oi}
                                  disabled={quizSubmitted}
                                  onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                                  className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-left text-[15px] ${cls}`}
                                >
                                  <strong className="mr-1.5 font-mono">{['A', 'B', 'C', 'D'][oi]}.</strong>
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && (
                            <p className="mt-3 rounded-lg bg-slate-50 p-3 text-[15px] text-slate-700">
                              <strong>Giải thích:</strong> {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={handleSubmitReinforcement}
                        className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                      >
                        Kiểm tra & Lưu tiến độ bài học
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
