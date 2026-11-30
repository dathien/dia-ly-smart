import React, { useEffect, useState } from 'react';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import {
  BookMarked,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Info,
  Play,
  Plus,
  Presentation,
  Save,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { db } from '../core/db';
import {
  AssignmentRecord,
  ClassroomRecord,
  ExamArchive,
  GradeLevel,
  LessonPlanRecord,
  MainRoute,
  NavIntent,
  SubmissionRecord,
} from '../core/types';
import { SIMULATION_CATALOG } from '../engines/SimulationCatalog';
import { useSimulationStore } from '../core/SimulationState';

type TeacherTab = 'classroom' | 'lesson-plan' | 'worksheet' | 'presets';
type ViewRole = 'teacher' | 'student' | 'parent';

interface TeacherCornerHubProps {
  navIntent?: NavIntent;
  onNavigate: (route: MainRoute) => void;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export const TeacherCornerHub: React.FC<TeacherCornerHubProps> = ({ navIntent, onNavigate }) => {
  const [tab, setTab] = useState<TeacherTab>(navIntent?.teacherTab ?? 'classroom');
  const [role, setRole] = useState<ViewRole>('teacher');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (navIntent?.teacherTab) setTab(navIntent.teacherTab);
  }, [navIntent?.teacherTab, navIntent?.nonce]);

  // Classroom & Assignments
  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [archives, setArchives] = useState<ExamArchive[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');

  // New class & student forms
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>(12);
  const [newStudentName, setNewStudentName] = useState('');

  // New assignment form
  const [newAsgTitle, setNewAsgTitle] = useState('');
  const [newAsgArchiveId, setNewAsgArchiveId] = useState('');
  const [newAsgDuration, setNewAsgDuration] = useState(45);

  // Student Online Test Simulator
  const [activeTestAsg, setActiveTestAsg] = useState<AssignmentRecord | null>(null);
  const [studentTestName, setStudentTestName] = useState('Nguyễn Minh Anh');
  const [testAnswers, setTestAnswers] = useState<Record<string, number>>({});
  const [testTabSwitches, setTestTabSwitches] = useState(0);
  const [testSecondsLeft, setTestSecondsLeft] = useState(0);

  // Lesson Plans
  const [lessonPlans, setLessonPlans] = useState<LessonPlanRecord[]>([]);
  const [planDraft, setPlanDraft] = useState<Omit<LessonPlanRecord, 'id' | 'updatedAt'>>({
    title: 'Kế hoạch bài dạy: Vòng tuần hoàn nước và Hệ thống sông',
    grade: 10,
    chapter: 'Chương 5. Thủy quyển',
    lessonTitle: 'Bài 10. Thủy quyển, nước trên lục địa',
    simulationIds: ['water-cycle', 'river-basin'],
    atlasLayers: ['Sông ngòi', 'Khí hậu – Lượng mưa'],
    chartNote: 'Vẽ biểu đồ kết hợp lưu lượng dòng chảy và lượng mưa theo tháng.',
    objectives: 'Phân tích được các khâu vòng tuần hoàn nước và các nhân tố ảnh hưởng chế độ nước sông.',
    activities: '1. Dự đoán lượng thấm nước khi giảm độ che phủ rừng.\n2. Khám phá mô phỏng 2D + 3D Vòng tuần hoàn nước.\n3. Thảo luận nhóm phiếu học tập.',
    worksheetTasks: 'Câu 1: So sánh vòng tuần hoàn nhỏ và vòng tuần hoàn lớn.\nCâu 2: Giải thích vai trò của rừng phòng hộ đầu nguồn đối với lũ quét.',
    assessmentGuide: 'Đánh giá qua phiếu học tập nhóm (50%) và câu hỏi củng cố cuối tiết (50%).',
  });

  // Worksheet generator
  const [wsTitle, setWsTitle] = useState('PHIẾU HỌC TẬP ĐỊA LÍ THPT – THỰC HÀNH PHÂN TÍCH BIỂU ĐỒ & MÔ PHỎNG');
  const [wsGrade, setWsGrade] = useState<GradeLevel>(12);
  const [wsTasks, setWsTasks] = useState(
    'Nhiệm vụ 1: Quan sát mô phỏng 2D & 3D Thiên tai Việt Nam, ghi lại sự khác biệt về mức độ ngập lụt trước và sau khi trồng đai rừng ngập mặn.\n\nNhiệm vụ 2: Dựa vào bảng số liệu GDP Việt Nam 2015–2023, tính tỉ trọng khu vực Dịch vụ và nhận xét xu hướng chuyển dịch.\n\nNhiệm vụ 3: Đề xuất 3 giải pháp thích ứng với xâm nhập mặn ở Đồng bằng sông Cửu Long.'
  );

  const setActiveSim = useSimulationStore((s) => s.setActiveSim);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const refreshAll = async () => {
    const [cls, asgs, subs, archs, plans] = await Promise.all([
      db.classrooms.toArray(),
      db.assignments.toArray(),
      db.submissions.toArray(),
      db.examArchives.toArray(),
      db.lessonPlans.toArray(),
    ]);
    setClassrooms(cls);
    setAssignments(asgs);
    setSubmissions(subs);
    setArchives(archs);
    setLessonPlans(plans);
    if (!selectedClassId && cls[0]) setSelectedClassId(cls[0].id);
    if (!newAsgArchiveId && archs[0]) setNewAsgArchiveId(archs[0].id);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  // Track visibility change politely during student test simulation
  useEffect(() => {
    if (!activeTestAsg) return;
    const onVis = () => {
      if (document.hidden) {
        setTestTabSwitches((c) => c + 1);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    const timer = window.setInterval(() => {
      setTestSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(timer);
    };
  }, [activeTestAsg]);

  const activeClass = classrooms.find((c) => c.id === selectedClassId) ?? classrooms[0];

  const handleCreateClass = async () => {
    if (!newClassName.trim()) return;
    const rec: ClassroomRecord = {
      id: `cls-${Date.now()}`,
      name: newClassName.trim(),
      grade: newClassGrade,
      schoolYear: '2026–2027',
      teacherName: 'Thầy Hồ Nguyễn Đa Thiện',
      joinCode: `GEO${newClassGrade}${Math.floor(100 + Math.random() * 900)}`,
      students: [],
      createdAt: new Date().toISOString(),
    };
    await db.classrooms.put(rec);
    setNewClassName('');
    setSelectedClassId(rec.id);
    await refreshAll();
    notify(`Đã tạo lớp "${rec.name}" với mã tham gia ${rec.joinCode}.`);
  };

  const handleAddStudent = async () => {
    if (!activeClass || !newStudentName.trim()) return;
    const idx = activeClass.students.length + 1;
    const updated: ClassroomRecord = {
      ...activeClass,
      students: [
        ...activeClass.students,
        {
          id: `st-${Date.now()}`,
          studentCode: `HS${activeClass.grade}${String(idx).padStart(2, '0')}`,
          fullName: newStudentName.trim(),
          parentCode: `PH-${activeClass.grade}${String(idx).padStart(2, '0')}`,
          avgScore: 0,
          completedCount: 0,
        },
      ],
    };
    await db.classrooms.put(updated);
    setNewStudentName('');
    await refreshAll();
    notify('Đã thêm học sinh vào danh sách lớp.');
  };

  const handleImportRosterExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeClass) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
    const added = rows.map((r, i) => ({
      id: `st-imp-${Date.now()}-${i}`,
      studentCode: String(r['MaHS'] ?? r['Mã HS'] ?? `HS${activeClass.students.length + i + 1}`),
      fullName: String(r['HoTen'] ?? r['Họ và tên'] ?? r['Tên'] ?? `Học sinh ${i + 1}`),
      parentCode: String(r['MaPH'] ?? `PH-${activeClass.students.length + i + 1}`),
      avgScore: Number(r['DiemTB']) || 0,
      completedCount: 0,
    }));
    await db.classrooms.put({ ...activeClass, students: [...activeClass.students, ...added] });
    await refreshAll();
    notify(`Đã nhập ${added.length} học sinh từ bảng tính Excel.`);
    e.target.value = '';
  };

  const handleExportRosterExcel = () => {
    if (!activeClass) return;
    const wb = XLSX.utils.book_new();
    const data = activeClass.students.map((s, idx) => ({
      STT: idx + 1,
      'Mã HS': s.studentCode,
      'Họ và tên': s.fullName,
      'Mã phụ huynh': s.parentCode,
      'Số bài hoàn thành': s.completedCount,
      'Điểm TB': s.avgScore,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSachLop');
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `DanhSach_${activeClass.joinCode}.xlsx`
    );
    notify('Đã xuất danh sách lớp và bảng điểm ra tệp Excel (.xlsx).');
  };

  const handleCreateAssignment = async () => {
    if (!activeClass || !newAsgTitle.trim()) return;
    const rec: AssignmentRecord = {
      id: `asg-${Date.now()}`,
      classroomId: activeClass.id,
      title: newAsgTitle.trim(),
      examArchiveId: newAsgArchiveId || undefined,
      grade: activeClass.grade,
      durationMinutes: newAsgDuration,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      assignedCodes: ['101', '102', '103', '104'],
      allowReviewSolution: true,
      allowParentView: true,
      isOfficialExam: false,
      createdAt: new Date().toISOString(),
    };
    await db.assignments.put(rec);
    setNewAsgTitle('');
    await refreshAll();
    notify('Đã giao bài kiểm tra mới cho lớp.');
  };

  const handleSubmitStudentTest = async () => {
    if (!activeTestAsg) return;
    const arch = archives.find((a) => a.id === activeTestAsg.examArchiveId) ?? archives[0];
    const mcqs = (arch?.questions ?? []).filter((q) => q.type === 'mcq').slice(0, 8);
    let correct = 0;
    mcqs.forEach((q) => {
      if (testAnswers[q.id] === q.correctOptionIndex) correct += 1;
    });
    const score = mcqs.length > 0 ? Number(((correct / mcqs.length) * 10).toFixed(2)) : 10;
    const sub: SubmissionRecord = {
      id: `sub-${Date.now()}`,
      assignmentId: activeTestAsg.id,
      classroomId: activeTestAsg.classroomId,
      studentId: 'st-sim',
      studentName: studentTestName.trim() || 'Học sinh thực hành',
      examCode: activeTestAsg.assignedCodes[0] ?? '101',
      answers: Object.fromEntries(Object.entries(testAnswers).map(([k, v]) => [k, String(v)])),
      score,
      maxScore: 10,
      elapsedSeconds: Math.max(10, activeTestAsg.durationMinutes * 60 - testSecondsLeft),
      tabSwitchCount: testTabSwitches,
      activityLog: [
        { time: new Date().toLocaleTimeString('vi-VN'), event: `Nộp bài (Số lần rời tab ghi nhận: ${testTabSwitches})` },
      ],
      submittedAt: new Date().toISOString(),
    };
    await db.submissions.put(sub);
    setActiveTestAsg(null);
    await refreshAll();
    notify(`Đã nộp bài! Điểm đạt: ${score}/10 (Ghi nhận rời tab: ${testTabSwitches} lần — chỉ dùng để tham khảo hỗ trợ).`);
  };

  const exportWorksheetWord = async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [new TextRun({ text: wsTitle, bold: true, font: 'Times New Roman', size: 28 })],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Môn: Địa lí ${wsGrade} · Họ và tên / Nhóm: .......................................... · Lớp: ..........`,
                  italics: true,
                  font: 'Times New Roman',
                  size: 24,
                }),
              ],
            }),
            ...wsTasks.split('\n').map(
              (line) =>
                new Paragraph({
                  children: [new TextRun({ text: line, font: 'Times New Roman', size: 26 })],
                })
            ),
          ],
        },
      ],
    });
    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, `PhieuHocTap_DiaLi_${wsGrade}.docx`);
    notify('Đã xuất Phiếu học tập định dạng Word (.docx).');
  };

  const exportWorksheetPdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const safe = (t: string) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(safe(wsTitle), 14, 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Mon: Dia li ${wsGrade} | Ho va ten / Nhom: ........................................`, 14, 26);
    const lines = doc.splitTextToSize(safe(wsTasks), 180);
    doc.text(lines, 14, 36);
    doc.save(`PhieuHocTap_DiaLi_${wsGrade}.pdf`);
    notify('Đã xuất Phiếu học tập định dạng PDF (.pdf).');
  };

  const handleSaveLessonPlan = async () => {
    const rec: LessonPlanRecord = {
      ...planDraft,
      id: `plan-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    await db.lessonPlans.put(rec);
    await refreshAll();
    notify('Đã lưu Kế hoạch bài dạy (Giáo án) vào kho cục bộ.');
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold text-teal-700">
              Phân hệ 21 & 22 · Quản lí Lớp học, Giao bài, Giáo án & Phiếu học tập
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Góc Giáo viên & Quản lí Lớp học
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'classroom', label: 'Lớp học & Giao bài' },
                { id: 'lesson-plan', label: 'Soạn Kế hoạch bài dạy' },
                { id: 'worksheet', label: 'Tạo Phiếu học tập' },
                { id: 'presets', label: 'Kịch bản Trình chiếu' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-[15px] font-semibold ${
                  tab === t.id
                    ? 'bg-[#0B3B60] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {toast && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] font-semibold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            {toast}
          </div>
        )}
      </div>

      {/* ==================== TAB 1: CLASSROOM & ASSIGNMENTS ==================== */}
      {tab === 'classroom' && (
        <div className="space-y-5">
          {/* Transparent local-vs-cloud notice + Role switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
            <div className="flex items-start gap-2.5 text-[15px] text-slate-800 max-w-3xl">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0B3B60]" />
              <span>
                <strong>Chế độ hoạt động cục bộ (Offline-first):</strong> Danh sách lớp, bài giao và bài nộp được lưu trực tiếp trong trình duyệt (IndexedDB) để dùng ngay không cần đăng nhập hay API trả phí. Đồng bộ nhiều thiết bị trực tuyến giữa giáo viên – học sinh – phụ huynh cần kết nối máy chủ backend riêng khi triển khai cấp trường.
              </span>
            </div>
            <div className="flex rounded-lg border border-slate-300 bg-white p-1">
              {(
                [
                  { id: 'teacher', label: 'Giáo viên' },
                  { id: 'student', label: 'Học sinh' },
                  { id: 'parent', label: 'Phụ huynh' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRole(r.id)}
                  className={`min-h-[38px] rounded-md px-3.5 py-1 text-[15px] font-semibold ${
                    role === r.id ? 'bg-[#0B3B60] text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Student Online Exam Simulator Active */}
          {activeTestAsg && (
            <div className="rounded-xl border border-teal-300 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{activeTestAsg.title}</h2>
                  <p className="text-[15px] text-slate-600">
                    Chế độ làm bài trực tiếp · Ghi nhận chuyển tab: {testTabSwitches} lần (chỉ lưu nhật kí hỗ trợ giáo viên)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 font-mono font-bold text-[#0B3B60]">
                    <Clock className="h-4 w-4" />
                    {Math.floor(testSecondsLeft / 60)}:{String(testSecondsLeft % 60).padStart(2, '0')}
                  </span>
                  <button
                    onClick={handleSubmitStudentTest}
                    className="min-h-[44px] rounded-lg bg-teal-700 px-5 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
                  >
                    Nộp bài
                  </button>
                </div>
              </div>

              <label className="block max-w-sm">
                <span className="text-[15px] font-semibold text-slate-700">Họ và tên học sinh</span>
                <input
                  type="text"
                  value={studentTestName}
                  onChange={(e) => setStudentTestName(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
                />
              </label>

              <div className="space-y-3">
                {(
                  (archives.find((a) => a.id === activeTestAsg.examArchiveId) ?? archives[0])?.questions ?? []
                )
                  .filter((q) => q.type === 'mcq')
                  .slice(0, 8)
                  .map((q, qi) => (
                    <div key={q.id} className="rounded-lg border border-slate-200 p-4">
                      <p className="font-semibold text-slate-900">
                        Câu {qi + 1}. {q.stem}
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(q.options ?? []).map((opt, oi) => (
                          <button
                            key={oi}
                            onClick={() => setTestAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                            className={`min-h-[42px] rounded-lg border px-3 py-2 text-left text-[15px] ${
                              testAnswers[q.id] === oi
                                ? 'border-[#0B3B60] bg-sky-50 font-semibold text-[#0B3B60]'
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <strong className="mr-1.5 font-mono">{['A', 'B', 'C', 'D'][oi]}.</strong>
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Role: Teacher */}
          {role === 'teacher' && !activeTestAsg && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-4 lg:col-span-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <Users className="h-5 w-5 text-[#0B3B60]" />
                    Danh sách lớp học ({classrooms.length})
                  </h2>
                  <div className="mt-3 space-y-2">
                    {classrooms.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedClassId(c.id)}
                        className={`flex min-h-[48px] w-full items-center justify-between rounded-lg border px-3.5 py-2 text-left ${
                          activeClass?.id === c.id
                            ? 'border-[#0B3B60] bg-sky-50 font-bold text-[#0B3B60]'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>{c.name}</span>
                        <span className="font-mono text-[15px]">{c.joinCode}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                    <div className="text-[15px] font-semibold text-slate-700">Tạo lớp mới</div>
                    <input
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      placeholder="Ví dụ: Lớp 11A2"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
                    />
                    <div className="flex gap-2">
                      <select
                        value={newClassGrade}
                        onChange={(e) => setNewClassGrade(Number(e.target.value) as GradeLevel)}
                        className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                      >
                        <option value={10}>Khối 10</option>
                        <option value={11}>Khối 11</option>
                        <option value={12}>Khối 12</option>
                      </select>
                      <button
                        onClick={handleCreateClass}
                        className="min-h-[42px] flex-1 rounded-lg bg-[#0B3B60] px-3 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                      >
                        + Tạo lớp
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="min-w-0 space-y-5 lg:col-span-8">
                {activeClass && (
                  <>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">
                            {activeClass.name} · Mã lớp: <span className="font-mono text-teal-700">{activeClass.joinCode}</span>
                          </h3>
                          <p className="text-[15px] text-slate-600">
                            Sĩ số: {activeClass.students.length} học sinh · Năm học {activeClass.schoolYear}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50">
                            <Upload className="h-4 w-4" />
                            Nhập Excel
                            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImportRosterExcel} className="hidden" />
                          </label>
                          <button
                            onClick={handleExportRosterExcel}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-4 w-4" />
                            Xuất Excel
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <input
                          value={newStudentName}
                          onChange={(e) => setNewStudentName(e.target.value)}
                          placeholder="Thêm họ và tên học sinh..."
                          className="min-h-[42px] flex-1 rounded-lg border border-slate-300 px-3 text-[15px]"
                        />
                        <button
                          onClick={handleAddStudent}
                          className="min-h-[42px] rounded-lg bg-teal-700 px-4 text-[15px] font-semibold text-white hover:bg-teal-800"
                        >
                          + Thêm HS
                        </button>
                      </div>

                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-[15px]">
                          <thead className="border-y border-slate-200 bg-slate-50">
                            <tr>
                              <th className="px-3 py-2">Mã HS</th>
                              <th className="px-3 py-2">Họ và tên</th>
                              <th className="px-3 py-2">Mã Phụ huynh</th>
                              <th className="px-3 py-2 text-right">Điểm TB</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {activeClass.students.map((st) => (
                              <tr key={st.id}>
                                <td className="px-3 py-2 font-mono">{st.studentCode}</td>
                                <td className="px-3 py-2 font-medium text-slate-900">{st.fullName}</td>
                                <td className="px-3 py-2 font-mono text-slate-500">{st.parentCode}</td>
                                <td className="px-3 py-2 text-right font-mono font-bold text-[#0B3B60]">
                                  {st.avgScore}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Assign Exam */}
                    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                      <h3 className="text-lg font-bold text-slate-900">Giao bài tập & Kiểm tra cho lớp</h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                          value={newAsgTitle}
                          onChange={(e) => setNewAsgTitle(e.target.value)}
                          placeholder="Tên bài giao (VD: Kiểm tra 15p Chương 1)"
                          className="min-h-[42px] rounded-lg border border-slate-300 px-3 text-[15px] sm:col-span-2"
                        />
                        <input
                          type="number"
                          value={newAsgDuration}
                          onChange={(e) => setNewAsgDuration(Number(e.target.value) || 45)}
                          className="min-h-[42px] rounded-lg border border-slate-300 px-3 font-mono text-[15px]"
                          placeholder="Thời gian (phút)"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={newAsgArchiveId}
                          onChange={(e) => setNewAsgArchiveId(e.target.value)}
                          className="min-h-[42px] w-full min-w-0 max-w-full flex-1 basis-[260px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                        >
                          {archives.map((a) => (
                            <option key={a.id} value={a.id}>
                              Gắn hồ sơ đề: {a.title}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={handleCreateAssignment}
                          className="min-h-[42px] shrink-0 rounded-lg bg-[#0B3B60] px-5 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                        >
                          Giao bài ngay
                        </button>
                      </div>

                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {assignments
                          .filter((a) => a.classroomId === activeClass.id)
                          .map((a) => (
                            <div
                              key={a.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                            >
                              <div>
                                <div className="font-semibold text-slate-900">{a.title}</div>
                                <div className="text-[15px] text-slate-500">
                                  Thời gian: {a.durationMinutes} phút · Hạn nộp: {a.dueDate} · Mã đề: {a.assignedCodes.join(', ')}
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setActiveTestAsg(a);
                                  setTestAnswers({});
                                  setTestTabSwitches(0);
                                  setTestSecondsLeft(a.durationMinutes * 60);
                                }}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-[15px] font-semibold text-white hover:bg-teal-800"
                              >
                                <Play className="h-3.5 w-3.5" />
                                Xem thử chế độ HS làm bài
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Role: Student */}
          {role === 'student' && !activeTestAsg && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <GraduationCap className="h-5 w-5 text-teal-700" />
                Góc Học sinh — Bài tập & Đề kiểm tra được giao
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {assignments.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="font-bold text-slate-900">{a.title}</div>
                    <p className="mt-1 text-[15px] text-slate-600">
                      Lớp {a.grade} · Thời gian {a.durationMinutes} phút · Hạn nộp: {a.dueDate}
                    </p>
                    <button
                      onClick={() => {
                        setActiveTestAsg(a);
                        setTestAnswers({});
                        setTestTabSwitches(0);
                        setTestSecondsLeft(a.durationMinutes * 60);
                      }}
                      className="mt-3 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                    >
                      <Play className="h-4 w-4" />
                      Vào làm bài
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Role: Parent */}
          {role === 'parent' && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                Góc Phụ huynh — Theo dõi kết quả học tập được cấp quyền
              </h2>
              <p className="text-[15px] text-slate-600">
                Hiển thị điểm số và nhật kí hoàn thành bài làm đã lưu trên thiết bị (phụ huynh chỉ xem thông tin của con em khi được giáo viên cấp mã theo dõi).
              </p>
              {submissions.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-4 text-[15px] text-slate-600">
                  Chưa có bài nộp trực tiếp mới. Hãy chuyển sang góc Học sinh làm thử 1 bài để xem báo cáo hiển thị tại đây.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {submissions.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3.5">
                      <div>
                        <div className="font-bold text-slate-900">{s.studentName}</div>
                        <div className="text-[15px] text-slate-500">
                          Mã đề {s.examCode} · Nộp lúc {new Date(s.submittedAt).toLocaleString('vi-VN')} · Rời tab: {s.tabSwitchCount} lần
                        </div>
                      </div>
                      <div className="font-mono text-lg font-bold text-teal-700">
                        {s.score} / {s.maxScore} điểm
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: LESSON PLAN BUILDER ==================== */}
      {tab === 'lesson-plan' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-8">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <BookMarked className="h-5 w-5 text-[#0B3B60]" />
              Trình soạn Kế hoạch bài dạy (Giáo án Địa lí GDPT 2018)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={planDraft.title}
                onChange={(e) => setPlanDraft({ ...planDraft, title: e.target.value })}
                placeholder="Tiêu đề Kế hoạch bài dạy"
                className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-[15px] sm:col-span-2"
              />
              <select
                value={planDraft.grade}
                onChange={(e) => setPlanDraft({ ...planDraft, grade: Number(e.target.value) as GradeLevel })}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
              >
                <option value={10}>Địa lí 10</option>
                <option value={11}>Địa lí 11</option>
                <option value={12}>Địa lí 12</option>
              </select>
            </div>
            <label className="block">
              <span className="text-[15px] font-semibold text-slate-700">Mục tiêu & Yêu cầu cần đạt</span>
              <textarea
                rows={2}
                value={planDraft.objectives}
                onChange={(e) => setPlanDraft({ ...planDraft, objectives: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-[15px]"
              />
            </label>
            <label className="block">
              <span className="text-[15px] font-semibold text-slate-700">Tiến trình hoạt động (Gắn mô phỏng 2D/3D & Atlat)</span>
              <textarea
                rows={4}
                value={planDraft.activities}
                onChange={(e) => setPlanDraft({ ...planDraft, activities: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-[15px]"
              />
            </label>
            <label className="block">
              <span className="text-[15px] font-semibold text-slate-700">Nhiệm vụ Phiếu học tập & Đánh giá cuối tiết</span>
              <textarea
                rows={3}
                value={planDraft.worksheetTasks}
                onChange={(e) => setPlanDraft({ ...planDraft, worksheetTasks: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-[15px]"
              />
            </label>
            <button
              onClick={handleSaveLessonPlan}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
            >
              <Save className="h-4 w-4" />
              Lưu Kế hoạch bài dạy
            </button>
          </div>

          <aside className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
            <h3 className="text-lg font-bold text-slate-900">Giáo án đã lưu ({lessonPlans.length})</h3>
            <div className="mt-3 space-y-2.5">
              {lessonPlans.length === 0 ? (
                <p className="text-[15px] text-slate-500">Chưa có giáo án nào. Bấm "Lưu Kế hoạch bài dạy" để lưu trữ.</p>
              ) : (
                lessonPlans.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[15px] font-semibold text-teal-700">Địa lí {p.grade}</div>
                        <div className="font-bold text-slate-900">{p.title}</div>
                      </div>
                      <button
                        onClick={async () => {
                          await db.lessonPlans.delete(p.id);
                          await refreshAll();
                        }}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 3: WORKSHEET GENERATOR ==================== */}
      {tab === 'worksheet' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Tạo & Xuất Phiếu học tập Địa lí (Word · PDF)</h2>
              <p className="text-[15px] text-slate-600">
                Biên soạn nhanh phiếu nhiệm vụ cho học sinh thảo luận nhóm hoặc thực hành mô phỏng, xuất trực tiếp ra tệp Word (.docx) hoặc PDF in ấn.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={exportWorksheetWord}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
              >
                <FileText className="h-4 w-4" />
                Xuất Word (.docx)
              </button>
              <button
                onClick={exportWorksheetPdf}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[15px] font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Xuất PDF (.pdf)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              value={wsTitle}
              onChange={(e) => setWsTitle(e.target.value)}
              className="min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-[15px] font-semibold sm:col-span-3"
            />
            <select
              value={wsGrade}
              onChange={(e) => setWsGrade(Number(e.target.value) as GradeLevel)}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
            >
              <option value={10}>Địa lí 10</option>
              <option value={11}>Địa lí 11</option>
              <option value={12}>Địa lí 12</option>
            </select>
          </div>
          <textarea
            rows={9}
            value={wsTasks}
            onChange={(e) => setWsTasks(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-4 text-[15px] leading-relaxed"
          />
        </div>
      )}

      {/* ==================== TAB 4: SIMULATION PRESENTATION PRESETS ==================== */}
      {tab === 'presets' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Danh sách Kịch bản Trình chiếu Nhanh trên Lớp (Màn hình 16:9)
              </h2>
              <p className="text-[15px] text-slate-600">
                Nhấp một nút để mở ngay mô phỏng ở chế độ Trình chiếu bài giảng lớn, chữ rõ và ẩn bảng điều khiển thừa.
              </p>
            </div>
            <button
              onClick={() => onNavigate('presentation')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
            >
              <Presentation className="h-4 w-4" />
              Vào Trình chiếu ngay
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SIMULATION_CATALOG.map((sim) => (
              <button
                key={sim.id}
                onClick={() => {
                  setActiveSim(sim.id);
                  onNavigate('presentation');
                }}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
              >
                <div>
                  <div className="text-[15px] font-bold text-teal-700">
                    Địa lí {sim.grade} · {sim.chapter}
                  </div>
                  <div className="mt-1 font-bold text-slate-900">{sim.title}</div>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0B3B60]">
                  <Plus className="h-4 w-4" />
                  Chiếu 16:9 ngay
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
