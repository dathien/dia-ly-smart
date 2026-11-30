import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Maximize2,
  Minimize2,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { db } from '../core/db';
import {
  AssessmentStandard,
  CognitiveLevel,
  ExamArchive,
  ExamConfig,
  GeoCompetency,
  GradeLevel,
  MatrixRow,
  NavIntent,
  QuestionItem,
  QuestionType,
} from '../core/types';
import { EXAM_FORMAT_REGISTRY } from '../data/assessmentStandards';
import { CurriculumManager } from '../data/curriculum';
import { buildMatrixFromQuestions, computeMatrixSummary, computeRowPoints } from '../assessment/MatrixBuilder';
import { generateShuffledVariants } from '../assessment/ExamShuffleEngine';
import { validateExamPackage } from '../assessment/ExamValidator';
import { importExamFile, parseTextToQuestions } from '../assessment/ExamImporter';
import {
  exportCompleteExamZip,
  exportExamExcel,
  exportExamPdf,
  exportExamWord,
  exportMatrixWord,
} from '../assessment/ExamDocumentExporter';
import { AnswerSheetBuilder } from '../assessment/AnswerSheetBuilder';
import { FormulaEditorWidget } from './MathLiveEditor';

type StudioTab = 'overview' | 'wizard' | 'bank' | 'standards' | 'archives' | 'omr';
type CreationMethod = 'manual' | 'pick-bank' | 'auto-matrix' | 'import-file';

function createDefaultConfig(grade: GradeLevel = 12): ExamConfig {
  return {
    schoolName: 'TRƯỜNG THPT MẪU',
    departmentName: 'TỔ ĐỊA LÍ',
    schoolYear: '2026–2027',
    subject: 'Địa lí',
    grade,
    examType: 'Kiểm tra giữa học kì I',
    semester: 'Học kì I',
    durationMinutes: 45,
    totalPoints: 10,
    numCodes: 4,
    codeFormat: '3digits',
    standardId: 'std-cv7991-2024',
    selectedChapters: [],
    paperSize: 'A4',
    fontSize: 13,
    isReferenceOnly: false,
  };
}

interface ExamStudioHubProps {
  navIntent?: NavIntent;
}

export const ExamStudioHub: React.FC<ExamStudioHubProps> = ({ navIntent }) => {
  const [activeTab, setActiveTab] = useState<StudioTab>(navIntent?.examTab ?? 'overview');
  const [step, setStep] = useState<number>(navIntent?.examStep ?? 1);

  useEffect(() => {
    if (navIntent?.examTab) setActiveTab(navIntent.examTab);
    if (navIntent?.examStep) setStep(navIntent.examStep);
  }, [navIntent?.examTab, navIntent?.examStep, navIntent?.nonce]);
  const [fullscreenMatrix, setFullscreenMatrix] = useState(false);

  // Persistent collections from IndexedDB
  const [bankQuestions, setBankQuestions] = useState<QuestionItem[]>([]);
  const [standards, setStandards] = useState<AssessmentStandard[]>([]);
  const [archives, setArchives] = useState<ExamArchive[]>([]);

  // Active working Exam Archive in Wizard
  const [currentArchiveId, setCurrentArchiveId] = useState<string>(`exam-${Date.now()}`);
  const [examTitle, setExamTitle] = useState('Đề kiểm tra giữa học kì I – Địa lí 12 (2026–2027)');
  const [config, setConfig] = useState<ExamConfig>(createDefaultConfig(12));
  const [matrixRows, setMatrixRows] = useState<MatrixRow[]>([]);
  const [examQuestions, setExamQuestions] = useState<QuestionItem[]>([]);
  const [variants, setVariants] = useState<ExamArchive['variants']>([]);
  const [selectedVariantCode, setSelectedVariantCode] = useState<string>('');

  // Step 4 Creation Method states
  const [creationMethod, setCreationMethod] = useState<CreationMethod>('pick-bank');
  const [showMathLiveModal, setShowMathLiveModal] = useState(false);
  const [draftQ, setDraftQ] = useState<{
    type: QuestionType;
    level: CognitiveLevel;
    competency: GeoCompetency;
    chapter: string;
    knowledgeUnit: string;
    stem: string;
    optA: string;
    optB: string;
    optC: string;
    optD: string;
    correctIndex: number;
    shortAns: string;
    shortUnit: string;
    solution: string;
    points: number;
    formulaLatex: string;
    includeTable: boolean;
  }>({
    type: 'mcq',
    level: 'Biết',
    competency: 'Nhận thức khoa học địa lí',
    chapter: 'Chương 1. Địa lí tự nhiên',
    knowledgeUnit: 'Vị trí địa lí và phạm vi lãnh thổ',
    stem: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctIndex: 0,
    shortAns: '',
    shortUnit: 'người/km²',
    solution: '',
    points: 0.25,
    formulaLatex: '',
    includeTable: false,
  });

  // Step 4 Method 4 (Import)
  const [pasteText, setPasteText] = useState('');
  const [importWarnings, setImportWarnings] = useState<string[]>([]);

  // Step 6 Shuffle options
  const [shuffleQs, setShuffleQs] = useState(true);
  const [shuffleOpts, setShuffleOpts] = useState(true);
  const [shuffleTfSubs, setShuffleTfSubs] = useState(true);
  const [preserveSections, setPreserveSections] = useState(true);
  const [customCodesText, setCustomCodesText] = useState('');
  const [shuffleWarnings, setShuffleWarnings] = useState<string[]>([]);

  // Question Bank filters
  const [bankSearch, setBankSearch] = useState('');
  const [bankGrade, setBankGrade] = useState<GradeLevel | 'all'>('all');
  const [bankType, setBankType] = useState<QuestionType | 'all'>('all');
  const [bankLevel, setBankLevel] = useState<CognitiveLevel | 'all'>('all');

  // Toast / status message
  const [toast, setToast] = useState('');
  const [exportBusy, setExportBusy] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const refreshData = async () => {
    const [qs, stds, archs] = await Promise.all([
      db.questions.toArray(),
      db.standards.toArray(),
      db.examArchives.orderBy('updatedAt').reverse().toArray(),
    ]);
    setBankQuestions(qs);
    setStandards(stds);
    setArchives(archs);
  };

  useEffect(() => {
    refreshData();
  }, []);

  const chaptersForGrade = useMemo(
    () => CurriculumManager.getChaptersByGrade(config.grade),
    [config.grade]
  );

  const matrixSummary = useMemo(
    () => computeMatrixSummary(matrixRows, config),
    [matrixRows, config]
  );

  const validationReport = useMemo(
    () => validateExamPackage(config, matrixRows, examQuestions, variants),
    [config, matrixRows, examQuestions, variants]
  );

  const currentArchiveObj: ExamArchive = useMemo(
    () => ({
      id: currentArchiveId,
      title: examTitle,
      config,
      matrixRows,
      questions: examQuestions,
      variants,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [currentArchiveId, examTitle, config, matrixRows, examQuestions, variants]
  );

  const loadArchiveIntoWizard = (arch: ExamArchive, targetStep = 1) => {
    setCurrentArchiveId(arch.id);
    setExamTitle(arch.title);
    setConfig({ ...arch.config });
    setMatrixRows(arch.matrixRows.map((r) => ({ ...r })));
    setExamQuestions(arch.questions.map((q) => ({ ...q })));
    setVariants(arch.variants.map((v) => ({ ...v })));
    setSelectedVariantCode(arch.variants[0]?.code ?? '');
    setActiveTab('wizard');
    setStep(targetStep);
    notify(`Đã mở hồ sơ "${arch.title}".`);
  };

  const startFreshExam = (presetId?: string) => {
    const preset = EXAM_FORMAT_REGISTRY.find((p) => p.id === presetId) ?? EXAM_FORMAT_REGISTRY[0];
    const nextCfg: ExamConfig = {
      ...createDefaultConfig(preset.id === 'fmt-thpt-2026' ? 12 : config.grade),
      examType: preset.examType,
      durationMinutes: preset.durationMinutes,
      standardId: preset.standardId,
      isReferenceOnly: preset.id === 'fmt-thpt-2026',
    };
    const gradeChaps = CurriculumManager.getChaptersByGrade(nextCfg.grade).slice(0, 3);
    const seedRows: MatrixRow[] = gradeChaps.map((ch, idx) => ({
      id: `mrow-new-${idx + 1}`,
      tt: idx + 1,
      chapter: ch.chapterTitle,
      knowledgeUnit: ch.lessons[0]?.title ?? 'Nội dung trọng tâm',
      requiredOutcome: ch.lessons[0]?.requiredOutcomes[0] ?? 'Trình bày và phân tích được kiến thức trọng tâm.',
      mcq: {
        biet: idx === 0 ? Math.ceil(preset.mcqCount * 0.25) : Math.floor(preset.mcqCount * 0.15),
        hieu: idx === 1 ? Math.ceil(preset.mcqCount * 0.2) : Math.floor(preset.mcqCount * 0.15),
        vanDung: idx === 2 ? Math.max(1, Math.floor(preset.mcqCount * 0.1)) : 0,
      },
      tfItems:
        idx < 2
          ? { biet: 1, hieu: 2, vanDung: 1 }
          : { biet: 0, hieu: 0, vanDung: 0 },
      tfQuestions: idx < 2 ? 1 : 0,
      shortAnswer: {
        biet: 0,
        hieu: idx === 0 ? 1 : 0,
        vanDung: idx === 1 ? 1 : idx === 2 ? 2 : 0,
      },
      essay: {
        biet: 0,
        hieu: preset.essayCount > 0 && idx === 0 ? 1 : 0,
        vanDung: preset.essayCount > 1 && idx === 2 ? 1 : 0,
      },
      competencyCodes: ['NT', 'TH', 'VD'],
      questionIds: [],
    }));

    setCurrentArchiveId(`exam-${Date.now()}`);
    setExamTitle(`${preset.examType} – Địa lí ${nextCfg.grade} (${nextCfg.schoolYear})`);
    setConfig(nextCfg);
    setMatrixRows(seedRows);
    setExamQuestions([]);
    setVariants([]);
    setSelectedVariantCode('');
    setActiveTab('wizard');
    setStep(1);
  };

  const saveCurrentArchive = async () => {
    const record: ExamArchive = {
      ...currentArchiveObj,
      updatedAt: new Date().toISOString(),
    };
    await db.examArchives.put(record);
    await refreshData();
    notify('Đã lưu trọn bộ hồ sơ đề thi (Ma trận + Đặc tả + Đề gốc + Mã đề) vào kho lưu trữ cục bộ.');
  };

  const markVariantsStale = (nextQs: QuestionItem[]) => {
    setExamQuestions(nextQs);
    if (variants.length > 0) {
      setVariants((prev) => prev.map((v) => ({ ...v, needsUpdate: true })));
    }
  };

  // Auto-generate exam from Matrix using Question Bank
  const autoBuildQuestionsFromMatrix = () => {
    const pool = bankQuestions.filter((q) => q.grade === config.grade);
    const chosen: QuestionItem[] = [];
    const usedIds = new Set<string>();

    const pickByType = (type: QuestionType, needed: number) => {
      const candidates = pool.filter((q) => q.type === type && !usedIds.has(q.id));
      for (let i = 0; i < Math.min(needed, candidates.length); i++) {
        usedIds.add(candidates[i].id);
        chosen.push(candidates[i]);
      }
      // If grade pool lacks enough, pull from adjacent grades with transparent notice
      if (candidates.length < needed) {
        const extra = bankQuestions.filter((q) => q.type === type && !usedIds.has(q.id));
        for (let i = 0; i < Math.min(needed - candidates.length, extra.length); i++) {
          usedIds.add(extra[i].id);
          chosen.push(extra[i]);
        }
      }
    };

    pickByType('mcq', matrixSummary.totalMcq.total);
    pickByType('true_false', matrixSummary.totalTfItems.totalQuestions);
    pickByType('short_answer', matrixSummary.totalShort.total);
    pickByType('essay', matrixSummary.totalEssay.total);

    markVariantsStale(chosen);
    notify(`Đã tự động chọn ${chosen.length} câu hỏi khớp cơ cấu ma trận. Giáo viên kiểm tra và chỉnh sửa trước khi trộn đề.`);
  };

  const handleAddManualQuestion = async () => {
    if (!draftQ.stem.trim()) {
      notify('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    const now = new Date().toISOString();
    const newItem: QuestionItem = {
      id: `q-custom-${Date.now()}`,
      grade: config.grade,
      textbookSeries: 'Kết nối tri thức với cuộc sống (GDPT 2018)',
      chapter: draftQ.chapter,
      lesson: draftQ.knowledgeUnit,
      topic: draftQ.chapter,
      knowledgeUnit: draftQ.knowledgeUnit,
      requiredOutcome: 'Theo ma trận và bản đặc tả giáo viên thiết lập.',
      level: draftQ.level,
      competency: draftQ.competency,
      type: draftQ.type,
      stem: draftQ.stem.trim(),
      options:
        draftQ.type === 'mcq'
          ? [
              draftQ.optA || 'Phương án A',
              draftQ.optB || 'Phương án B',
              draftQ.optC || 'Phương án C',
              draftQ.optD || 'Phương án D',
            ]
          : undefined,
      correctOptionIndex: draftQ.type === 'mcq' ? draftQ.correctIndex : undefined,
      subItems:
        draftQ.type === 'true_false'
          ? [
              { id: `tf-${Date.now()}-a`, label: 'a', text: draftQ.optA || 'Nhận định a', isCorrect: true, level: 'Biết' },
              { id: `tf-${Date.now()}-b`, label: 'b', text: draftQ.optB || 'Nhận định b', isCorrect: true, level: 'Hiểu' },
              { id: `tf-${Date.now()}-c`, label: 'c', text: draftQ.optC || 'Nhận định c', isCorrect: false, level: 'Hiểu' },
              { id: `tf-${Date.now()}-d`, label: 'd', text: draftQ.optD || 'Nhận định d', isCorrect: true, level: 'Vận dụng' },
            ]
          : undefined,
      shortAnswerValue: draftQ.type === 'short_answer' ? draftQ.shortAns || '0' : undefined,
      shortAnswerUnit: draftQ.type === 'short_answer' ? draftQ.shortUnit : undefined,
      roundingRule: draftQ.type === 'short_answer' ? 'Làm tròn 1 chữ số thập phân.' : undefined,
      dataTable: draftQ.includeTable
        ? {
            title: 'Bảng số liệu minh họa (Giáo viên tùy chỉnh số liệu thực)',
            unit: 'nghìn tấn',
            headers: ['Năm', '2015', '2020', '2023'],
            rows: [['Sản lượng', 45091, 42765, 43498]],
            source: 'Niên giám thống kê Việt Nam (GSO)',
          }
        : undefined,
      formulaLatex: draftQ.formulaLatex || undefined,
      solution: draftQ.solution || 'Đáp án được xác nhận bởi giáo viên biên soạn.',
      gradingGuide: `Đạt đủ ý được ${draftQ.points} điểm.`,
      points: draftQ.points,
      source: 'Giáo viên tự biên soạn',
      dataYear: '2026',
      originType: 'Tự biên soạn',
      reviewStatus: 'Đã kiểm duyệt',
      usageCount: 1,
      createdAt: now,
      updatedAt: now,
    };

    markVariantsStale([...examQuestions, newItem]);
    await db.questions.put(newItem);
    await refreshData();
    setDraftQ((prev) => ({ ...prev, stem: '', optA: '', optB: '', optC: '', optD: '', solution: '', formulaLatex: '' }));
    notify('Đã thêm câu hỏi mới vào đề thi và lưu vào Ngân hàng câu hỏi.');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await importExamFile(file, config.grade);
    setImportWarnings(res.warnings);
    if (res.questions.length > 0) {
      markVariantsStale([...examQuestions, ...res.questions]);
      notify(`Đã nhập ${res.questions.length} câu hỏi từ tệp ${file.name}. Vui lòng rà soát ở bước 5.`);
    }
    e.target.value = '';
  };

  const handleParsePastedText = () => {
    const res = parseTextToQuestions(pasteText, config.grade);
    setImportWarnings(res.warnings);
    if (res.questions.length > 0) {
      markVariantsStale([...examQuestions, ...res.questions]);
      setPasteText('');
      notify(`Đã tách được ${res.questions.length} câu hỏi từ văn bản dán vào.`);
    }
  };

  const handleRunShuffle = () => {
    if (examQuestions.length === 0) {
      notify('Đề gốc chưa có câu hỏi nào để trộn.');
      return;
    }
    const customCodes =
      config.codeFormat === 'custom'
        ? customCodesText
            .split(/[,;\s]+/)
            .map((c) => c.trim())
            .filter(Boolean)
        : undefined;
    const res = generateShuffledVariants(examQuestions, {
      numCodes: config.numCodes,
      codeFormat: config.codeFormat,
      customCodes,
      shuffleQuestions: shuffleQs,
      shuffleOptions: shuffleOpts,
      shuffleTrueFalseSubItems: shuffleTfSubs,
      preserveSections,
      baseSeed: 202600 + examQuestions.length * 13,
    });
    setVariants(res.variants);
    setShuffleWarnings(res.warnings);
    setSelectedVariantCode(res.variants[0]?.code ?? '');
    notify(`Đã trộn thành công ${res.variants.length} mã đề chuẩn hóa kèm đáp án đồng bộ.`);
  };

  const handleVerifyStandardUpload = async (std: AssessmentStandard, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const updated: AssessmentStandard = {
      ...std,
      status: 'Đang có hiệu lực',
      verifiedDate: new Date().toISOString().slice(0, 10),
      uploadedOriginalName: file.name,
      notes: `${std.notes} [Đã đối chiếu tệp văn bản gốc: ${file.name}]`,
    };
    await db.standards.put(updated);
    await refreshData();
    notify(`Đã ghi nhận tệp đối chiếu "${file.name}" cho tiêu chuẩn ${std.code}.`);
    e.target.value = '';
  };

  const handleBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'GEO SMART 2D & 3D',
      questions: bankQuestions,
      archives,
      standards,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GeoSmart_Backup_NganHang_HoSo_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify('Đã xuất tệp sao lưu toàn bộ Ngân hàng câu hỏi và Hồ sơ đề thi (JSON).');
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.questions)) await db.questions.bulkPut(parsed.questions);
      if (Array.isArray(parsed.archives)) await db.examArchives.bulkPut(parsed.archives);
      if (Array.isArray(parsed.standards)) await db.standards.bulkPut(parsed.standards);
      await refreshData();
      notify('Đã khôi phục dữ liệu sao lưu thành công.');
    } catch {
      notify('Tệp JSON sao lưu không hợp lệ.');
    }
    e.target.value = '';
  };

  const filteredBank = useMemo(() => {
    const kw = bankSearch.trim().toLowerCase();
    return bankQuestions.filter((q) => {
      if (bankGrade !== 'all' && q.grade !== bankGrade) return false;
      if (bankType !== 'all' && q.type !== bankType) return false;
      if (bankLevel !== 'all' && q.level !== bankLevel) return false;
      if (kw && !`${q.stem} ${q.chapter} ${q.knowledgeUnit}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [bankQuestions, bankSearch, bankGrade, bankType, bankLevel]);

  // Duplicate detection in Question Bank
  const duplicateQuestionIds = useMemo(() => {
    const seen = new Map<string, string>();
    const dupes = new Set<string>();
    for (const q of bankQuestions) {
      const k = q.stem.trim().toLowerCase();
      if (seen.has(k)) {
        dupes.add(q.id);
        dupes.add(seen.get(k)!);
      } else {
        seen.set(k, q.id);
      }
    }
    return dupes;
  }, [bankQuestions]);

  const activeVariant = useMemo(
    () => variants.find((v) => v.code === selectedVariantCode) ?? variants[0],
    [variants, selectedVariantCode]
  );

  const wizardSteps = [
    { n: 1, label: '1/7 Thiết lập đề' },
    { n: 2, label: '2/7 Ma trận đề' },
    { n: 3, label: '3/7 Bản đặc tả' },
    { n: 4, label: '4/7 Tạo đề gốc' },
    { n: 5, label: '5/7 Kiểm tra' },
    { n: 6, label: '6/7 Trộn mã đề' },
    { n: 7, label: '7/7 Xuất hồ sơ' },
  ];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Top Navigation Tabs */}
      <div className="mb-6 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold text-teal-700">
              Phân hệ 12 – 20 · Kiểm tra, Đánh giá, Ma trận, Đặc tả, Trộn đề & Xuất Word/PDF/Excel/ZIP
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Trung tâm Tạo đề, Ma trận & Trộn đề Địa lí THPT 2026
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'overview', label: 'Tổng quan' },
                { id: 'wizard', label: `Quy trình 7 bước (${step}/7)` },
                { id: 'bank', label: `Ngân hàng (${bankQuestions.length})` },
                { id: 'archives', label: `Hồ sơ mẫu & đã lưu (${archives.length})` },
                { id: 'omr', label: 'Phiếu OMR A4' },
                { id: 'standards', label: 'Tiêu chuẩn 2026' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-[15px] font-semibold transition-colors ${
                  activeTab === t.id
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
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-[15px] font-semibold text-emerald-900 border border-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            {toast}
          </div>
        )}
      </div>

      {/* ==================== TAB 1: OVERVIEW (4 LARGE BUTTONS) ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => startFreshExam('fmt-periodic-cv7991')}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-[#0B3B60] hover:shadow-md"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#0B3B60]">
                  <FileText className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">1. Tạo đề kiểm tra</h2>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Khởi tạo nhanh đề 15 phút, giữa kì, cuối kì chuẩn CV 7991 hoặc đề ôn thi THPT 2026 theo 7 bước có hướng dẫn.
                </p>
              </div>
              <span className="mt-4 text-[15px] font-semibold text-[#0B3B60]">Bắt đầu ngay →</span>
            </button>

            <button
              onClick={() => {
                if (matrixRows.length === 0 && archives[0]) {
                  loadArchiveIntoWizard(archives[0], 2);
                } else {
                  setActiveTab('wizard');
                  setStep(2);
                }
              }}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-teal-700 hover:shadow-md"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <FileSpreadsheet className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">2. Tạo ma trận và đặc tả</h2>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Lập ma trận CV 7991/2026 tự động tính tổng số câu, tổng điểm, tỉ lệ Biết–Hiểu–Vận dụng và đồng bộ bản đặc tả.
                </p>
              </div>
              <span className="mt-4 text-[15px] font-semibold text-teal-700">Mở bảng ma trận →</span>
            </button>

            <button
              onClick={() => {
                if (examQuestions.length === 0 && archives[0]) {
                  loadArchiveIntoWizard(archives[0], 6);
                } else {
                  setActiveTab('wizard');
                  setStep(6);
                }
              }}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-amber-600 hover:shadow-md"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Shuffle className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">3. Trộn đề có sẵn</h2>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Nhập đề Word/Excel hoặc lấy đề có sẵn để trộn 2–40 mã đề chuẩn Fisher-Yates, xuất trọn bộ Word, PDF, Excel, ZIP.
                </p>
              </div>
              <span className="mt-4 text-[15px] font-semibold text-amber-700">Vào trộn mã đề →</span>
            </button>

            <button
              onClick={() => setActiveTab('archives')}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-slate-700 hover:shadow-md"
            >
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">4. Mở hồ sơ đã lưu</h2>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Sẵn có {archives.length} hồ sơ hoàn chỉnh (12 đề mẫu 2026–2027 lớp 10–11–12 + 1 đề thi thử TN THPT 2026).
                </p>
              </div>
              <span className="mt-4 text-[15px] font-semibold text-slate-800">Xem kho hồ sơ →</span>
            </button>
          </div>

          {/* Quick-open THPT 2026 + Periodic 2026-2027 showcase */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Bộ 13 Hồ sơ Đề mẫu Năm học 2026–2027 & Định hướng Tốt nghiệp THPT 2026
                </h3>
                <p className="mt-1 text-[15px] text-slate-600">
                  Mỗi hồ sơ có sẵn Ma trận, Bản đặc tả, Đề gốc, 4 Mã đề đã trộn và Đáp án. Nhấp để mở vào quy trình 7 bước hoặc tải ngay gói ZIP 10 thư mục.
                </p>
              </div>
              <button
                onClick={() => startFreshExam('fmt-thpt-2026')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
              >
                <Sparkles className="h-4 w-4" />
                Tạo mới đề định hướng THPT 2026
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {archives.slice(0, 6).map((arch) => (
                <div
                  key={arch.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div>
                    <div className="text-[15px] font-semibold text-teal-700">
                      Địa lí {arch.config.grade} · {arch.config.durationMinutes} phút · {arch.questions.length} câu ·{' '}
                      {arch.variants.length} mã đề
                    </div>
                    <h4 className="mt-1 text-[15px] font-bold text-slate-900">{arch.title}</h4>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => loadArchiveIntoWizard(arch, 1)}
                      className="min-h-[40px] flex-1 rounded-lg bg-[#0B3B60] px-3 py-1.5 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                    >
                      Mở chỉnh sửa
                    </button>
                    <button
                      onClick={() => exportCompleteExamZip(arch)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <FileArchive className="h-4 w-4" />
                      ZIP
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: 7-STEP GUIDED WIZARD ==================== */}
      {activeTab === 'wizard' && (
        <div className="space-y-5">
          {/* Stepper Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {wizardSteps.map((s) => (
                  <button
                    key={s.n}
                    onClick={() => setStep(s.n)}
                    className={`min-h-[42px] rounded-lg px-3 py-1.5 text-[15px] font-semibold transition-colors ${
                      step === s.n
                        ? 'bg-[#0B3B60] text-white'
                        : step > s.n
                          ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <button
                onClick={saveCurrentArchive}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-1.5 text-[15px] font-semibold text-white hover:bg-teal-800"
              >
                <Save className="h-4 w-4" />
                Lưu hồ sơ
              </button>
            </div>
          </div>

          {/* STEP 1: CONFIG */}
          {step === 1 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <h2 className="text-xl font-bold text-slate-900">Bước 1/7 · Thiết lập thông tin đề kiểm tra</h2>
                <div className="flex flex-wrap gap-2">
                  {EXAM_FORMAT_REGISTRY.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => startFreshExam(p.id)}
                      className="min-h-[40px] rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-[15px] font-semibold text-[#0B3B60] hover:bg-sky-100"
                    >
                      Mẫu: {p.examType}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <label className="block md:col-span-2">
                  <span className="text-[15px] font-semibold text-slate-700">Tên hồ sơ đề kiểm tra</span>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 text-[15px]"
                  />
                </label>
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Khối lớp</span>
                  <select
                    value={config.grade}
                    onChange={(e) => setConfig({ ...config, grade: Number(e.target.value) as GradeLevel })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                  >
                    <option value={10}>Địa lí 10</option>
                    <option value={11}>Địa lí 11</option>
                    <option value={12}>Địa lí 12</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Trường / Sở GD&ĐT</span>
                  <input
                    type="text"
                    value={config.schoolName}
                    onChange={(e) => setConfig({ ...config, schoolName: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 text-[15px]"
                  />
                </label>
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Tổ chuyên môn</span>
                  <input
                    type="text"
                    value={config.departmentName}
                    onChange={(e) => setConfig({ ...config, departmentName: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 text-[15px]"
                  />
                </label>
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Năm học</span>
                  <input
                    type="text"
                    value={config.schoolYear}
                    onChange={(e) => setConfig({ ...config, schoolYear: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 text-[15px]"
                  />
                </label>

                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Loại kì kiểm tra</span>
                  <select
                    value={config.examType}
                    onChange={(e) => setConfig({ ...config, examType: e.target.value as ExamConfig['examType'] })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                  >
                    <option value="Kiểm tra thường xuyên">Kiểm tra thường xuyên (15 phút)</option>
                    <option value="Kiểm tra giữa học kì I">Kiểm tra giữa học kì I</option>
                    <option value="Kiểm tra cuối học kì I">Kiểm tra cuối học kì I</option>
                    <option value="Kiểm tra giữa học kì II">Kiểm tra giữa học kì II</option>
                    <option value="Kiểm tra cuối học kì II">Kiểm tra cuối học kì II</option>
                    <option value="Đề ôn thi tốt nghiệp THPT 2026">Đề ôn thi tốt nghiệp THPT 2026</option>
                    <option value="Đề thi thử tốt nghiệp THPT 2026">Đề thi thử tốt nghiệp THPT 2026</option>
                    <option value="Đề tùy chỉnh">Đề tùy chỉnh</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Thời gian làm bài (phút)</span>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={config.durationMinutes}
                    onChange={(e) => setConfig({ ...config, durationMinutes: Number(e.target.value) || 45 })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 font-mono text-[15px]"
                  />
                </label>
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Tiêu chuẩn áp dụng</span>
                  <select
                    value={config.standardId}
                    onChange={(e) => setConfig({ ...config, standardId: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                  >
                    {standards.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} ({s.status})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  Tiếp sang Bước 2/7: Ma trận đề →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: MATRIX BUILDER (WITH HORIZONTAL SCROLL & FULLSCREEN) */}
          {step === 2 && (
            <div
              className={
                fullscreenMatrix
                  ? 'fixed inset-0 z-50 overflow-auto bg-white p-6'
                  : 'rounded-xl border border-slate-200 bg-white p-5 space-y-4'
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Bước 2/7 · Ma trận đề kiểm tra (Chuẩn CV 7991 & THPT 2026)
                  </h2>
                  <p className="text-[15px] text-slate-600">
                    Tổng: <strong>{matrixSummary.totalQuestions} câu</strong> ({matrixSummary.totalResponseItems} lệnh hỏi) ·{' '}
                    <strong>{matrixSummary.totalPoints} điểm</strong> · Tỉ lệ Biết {matrixSummary.byLevel.bietPct}% · Hiểu{' '}
                    {matrixSummary.byLevel.hieuPct}% · Vận dụng {matrixSummary.byLevel.vanDungPct}%
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const nextNum = matrixRows.length + 1;
                      const chap = chaptersForGrade[matrixRows.length % Math.max(1, chaptersForGrade.length)];
                      setMatrixRows([
                        ...matrixRows,
                        {
                          id: `mrow-${Date.now()}`,
                          tt: nextNum,
                          chapter: chap?.chapterTitle ?? `Chương ${nextNum}`,
                          knowledgeUnit: chap?.lessons[0]?.title ?? 'Đơn vị kiến thức mới',
                          requiredOutcome: chap?.lessons[0]?.requiredOutcomes[0] ?? 'Yêu cầu cần đạt tương ứng.',
                          mcq: { biet: 1, hieu: 1, vanDung: 0 },
                          tfItems: { biet: 0, hieu: 0, vanDung: 0 },
                          tfQuestions: 0,
                          shortAnswer: { biet: 0, hieu: 0, vanDung: 1 },
                          essay: { biet: 0, hieu: 0, vanDung: 0 },
                          competencyCodes: ['NT', 'TH'],
                          questionIds: [],
                        },
                      ]);
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-[15px] font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm dòng ma trận
                  </button>
                  {examQuestions.length > 0 && (
                    <button
                      onClick={() => {
                        setMatrixRows(buildMatrixFromQuestions(examQuestions));
                        notify('Đã đồng bộ ngược Ma trận từ danh sách câu hỏi hiện có.');
                      }}
                      className="min-h-[42px] rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-[15px] font-semibold text-teal-900 hover:bg-teal-100"
                    >
                      Đồng bộ ngược từ Đề gốc
                    </button>
                  )}
                  <button
                    onClick={() => setFullscreenMatrix((v) => !v)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {fullscreenMatrix ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    {fullscreenMatrix ? 'Thu gọn' : 'Xem toàn màn hình'}
                  </button>
                </div>
              </div>

              {matrixSummary.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[15px] text-amber-900 space-y-1">
                  {matrixSummary.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Horizontally scrollable matrix table */}
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-[1060px] w-full border-collapse text-[15px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-10">TT</th>
                      <th rowSpan={2} className="border border-slate-200 px-2.5 py-2 text-left min-w-[160px]">Chủ đề / Chương</th>
                      <th rowSpan={2} className="border border-slate-200 px-2.5 py-2 text-left min-w-[180px]">Đơn vị kiến thức</th>
                      <th colSpan={3} className="border border-slate-200 px-2 py-1.5 text-center bg-sky-50">Nhiều lựa chọn (câu)</th>
                      <th colSpan={4} className="border border-slate-200 px-2 py-1.5 text-center bg-teal-50">Đúng – Sai (số câu & ý)</th>
                      <th colSpan={3} className="border border-slate-200 px-2 py-1.5 text-center bg-amber-50">Trả lời ngắn</th>
                      <th colSpan={3} className="border border-slate-200 px-2 py-1.5 text-center bg-indigo-50">Tự luận</th>
                      <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center">Điểm</th>
                      <th rowSpan={2} className="border border-slate-200 px-2 py-2 text-center w-10">Xóa</th>
                    </tr>
                    <tr className="bg-slate-50 text-[15px] font-semibold text-slate-600">
                      <th className="border border-slate-200 px-1 py-1">Biết</th>
                      <th className="border border-slate-200 px-1 py-1">Hiểu</th>
                      <th className="border border-slate-200 px-1 py-1">VD</th>
                      <th className="border border-slate-200 px-1 py-1">Số câu</th>
                      <th className="border border-slate-200 px-1 py-1">Biết</th>
                      <th className="border border-slate-200 px-1 py-1">Hiểu</th>
                      <th className="border border-slate-200 px-1 py-1">VD</th>
                      <th className="border border-slate-200 px-1 py-1">Biết</th>
                      <th className="border border-slate-200 px-1 py-1">Hiểu</th>
                      <th className="border border-slate-200 px-1 py-1">VD</th>
                      <th className="border border-slate-200 px-1 py-1">Biết</th>
                      <th className="border border-slate-200 px-1 py-1">Hiểu</th>
                      <th className="border border-slate-200 px-1 py-1">VD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows.map((row, idx) => {
                      const updateRow = (patch: Partial<MatrixRow>) => {
                        setMatrixRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
                      };
                      const numInput = (val: number, onChange: (v: number) => void) => (
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={val}
                          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
                          className="w-11 rounded border border-slate-200 px-1 py-1 text-center font-mono text-[15px]"
                        />
                      );
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="border border-slate-200 px-2 py-1.5 text-center font-mono">{idx + 1}</td>
                          <td className="border border-slate-200 px-2 py-1.5">
                            <input
                              type="text"
                              value={row.chapter}
                              onChange={(e) => updateRow({ chapter: e.target.value })}
                              className="w-full rounded border border-slate-200 px-2 py-1 text-[15px]"
                            />
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5">
                            <input
                              type="text"
                              value={row.knowledgeUnit}
                              onChange={(e) => updateRow({ knowledgeUnit: e.target.value })}
                              className="w-full rounded border border-slate-200 px-2 py-1 text-[15px]"
                            />
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.mcq.biet, (v) => updateRow({ mcq: { ...row.mcq, biet: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.mcq.hieu, (v) => updateRow({ mcq: { ...row.mcq, hieu: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.mcq.vanDung, (v) => updateRow({ mcq: { ...row.mcq, vanDung: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center bg-teal-50/40">
                            {numInput(row.tfQuestions, (v) => updateRow({ tfQuestions: v }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.tfItems.biet, (v) => updateRow({ tfItems: { ...row.tfItems, biet: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.tfItems.hieu, (v) => updateRow({ tfItems: { ...row.tfItems, hieu: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.tfItems.vanDung, (v) => updateRow({ tfItems: { ...row.tfItems, vanDung: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.shortAnswer.biet, (v) => updateRow({ shortAnswer: { ...row.shortAnswer, biet: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.shortAnswer.hieu, (v) => updateRow({ shortAnswer: { ...row.shortAnswer, hieu: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.shortAnswer.vanDung, (v) => updateRow({ shortAnswer: { ...row.shortAnswer, vanDung: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.essay.biet, (v) => updateRow({ essay: { ...row.essay, biet: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.essay.hieu, (v) => updateRow({ essay: { ...row.essay, hieu: v } }))}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            {numInput(row.essay.vanDung, (v) => updateRow({ essay: { ...row.essay, vanDung: v } }))}
                          </td>
                          <td className="border border-slate-200 px-2 py-1.5 text-center font-mono font-bold text-[#0B3B60]">
                            {computeRowPoints(row, config)}
                          </td>
                          <td className="border border-slate-200 p-1 text-center">
                            <button
                              onClick={() => setMatrixRows((prev) => prev.filter((_, i) => i !== idx))}
                              className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-100 font-bold text-slate-900">
                      <td colSpan={3} className="border border-slate-200 px-3 py-2 text-right">
                        Tổng số câu / ý:
                      </td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalMcq.biet}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalMcq.hieu}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalMcq.vanDung}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalTfItems.totalQuestions}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalTfItems.biet}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalTfItems.hieu}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalTfItems.vanDung}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalShort.biet}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalShort.hieu}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalShort.vanDung}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalEssay.biet}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalEssay.hieu}</td>
                      <td className="border border-slate-200 text-center font-mono">{matrixSummary.totalEssay.vanDung}</td>
                      <td className="border border-slate-200 text-center font-mono text-[#0B3B60]">
                        {matrixSummary.totalPoints}
                      </td>
                      <td className="border border-slate-200" />
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(1)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ← Bước 1
                </button>
                <button
                  onClick={() => {
                    setFullscreenMatrix(false);
                    setStep(3);
                  }}
                  className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  Tiếp sang Bước 3/7: Bản đặc tả →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SPECIFICATION BUILDER */}
          {step === 3 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Bước 3/7 · Bản đặc tả đồng bộ trực tiếp với Ma trận</h2>
                  <p className="text-[15px] text-slate-600">
                    Chỉnh sửa Yêu cầu cần đạt theo 3 mức độ (Biết · Hiểu · Vận dụng) và năng lực Địa lí (NT · TH · VD) cho từng dòng ma trận.
                  </p>
                </div>
                <button
                  onClick={() => exportMatrixWord(currentArchiveObj, 'spec')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-[15px] font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Xuất Bản đặc tả (Word ngang)
                </button>
              </div>

              <div className="space-y-3">
                {matrixRows.map((row, idx) => (
                  <div key={row.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-slate-900">
                        {idx + 1}. {row.chapter} — {row.knowledgeUnit}
                      </div>
                      <div className="font-mono text-[15px] text-teal-700">
                        MCQ: {row.mcq.biet + row.mcq.hieu + row.mcq.vanDung} · Đ/S: {row.tfQuestions} câu · TLN:{' '}
                        {row.shortAnswer.biet + row.shortAnswer.hieu + row.shortAnswer.vanDung} · TL:{' '}
                        {row.essay.biet + row.essay.hieu + row.essay.vanDung} ({computeRowPoints(row, config)}đ)
                      </div>
                    </div>
                    <label className="mt-2 block">
                      <span className="text-[15px] font-semibold text-slate-600">Yêu cầu cần đạt (Theo CT GDPT 2018):</span>
                      <textarea
                        rows={2}
                        value={row.requiredOutcome}
                        onChange={(e) =>
                          setMatrixRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, requiredOutcome: e.target.value } : r))
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-[15px]"
                      />
                    </label>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-[15px] font-semibold text-slate-700"
                >
                  ← Bước 2
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  Tiếp sang Bước 4/7: Tạo đề gốc →
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: 4 CREATION METHODS */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-xl font-bold text-slate-900">
                  Bước 4/7 · Xây dựng Đề gốc ({examQuestions.length} câu ·{' '}
                  {examQuestions.reduce((s, q) => s + q.points, 0).toFixed(2)} điểm)
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      { id: 'auto-matrix', label: 'Phương thức 3: Tự động theo Ma trận' },
                      { id: 'pick-bank', label: 'Phương thức 2: Chọn từ Ngân hàng' },
                      { id: 'manual', label: 'Phương thức 1: Soạn trực tiếp + MathLive' },
                      { id: 'import-file', label: 'Phương thức 4: Nhập Word / Excel / Văn bản' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setCreationMethod(m.id)}
                      className={`min-h-[46px] rounded-lg border px-3 py-2 text-left text-[15px] font-semibold transition-colors ${
                        creationMethod === m.id
                          ? 'border-[#0B3B60] bg-[#0B3B60] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Method 3: Auto from Matrix */}
                {creationMethod === 'auto-matrix' && (
                  <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                    <p className="text-[15px] text-slate-800">
                      Hệ thống sẽ tự động lấy câu hỏi từ Ngân hàng Địa lí {config.grade} khớp với tổng số câu ở Ma trận Bước 2 ({matrixSummary.totalMcq.total} MCQ · {matrixSummary.totalTfItems.totalQuestions} Đúng/Sai · {matrixSummary.totalShort.total} Trả lời ngắn · {matrixSummary.totalEssay.total} Tự luận).
                    </p>
                    <button
                      onClick={autoBuildQuestionsFromMatrix}
                      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
                    >
                      <Sparkles className="h-4 w-4" />
                      Tự động sinh Đề gốc từ Ma trận
                    </button>
                  </div>
                )}

                {/* Method 2: Pick from Bank */}
                {creationMethod === 'pick-bank' && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={bankSearch}
                        onChange={(e) => setBankSearch(e.target.value)}
                        placeholder="Tìm câu hỏi theo từ khóa, chương..."
                        className="min-h-[42px] flex-1 rounded-lg border border-slate-300 px-3 text-[15px]"
                      />
                      <select
                        value={String(bankGrade)}
                        onChange={(e) => setBankGrade(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel))}
                        className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                      >
                        <option value="all">Mọi lớp</option>
                        <option value="10">Lớp 10</option>
                        <option value="11">Lớp 11</option>
                        <option value="12">Lớp 12</option>
                      </select>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      {filteredBank.slice(0, 30).map((q) => {
                        const already = examQuestions.some((eq) => eq.id === q.id);
                        return (
                          <div
                            key={q.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-[15px]"
                          >
                            <div>
                              <span className="font-semibold text-teal-700">
                                Lớp {q.grade} · {q.type.toUpperCase()} · {q.level} · {q.points}đ
                              </span>
                              <p className="mt-0.5 text-[15px] text-slate-800">{q.stem}</p>
                            </div>
                            <button
                              disabled={already}
                              onClick={() => markVariantsStale([...examQuestions, q])}
                              className="min-h-[40px] shrink-0 rounded-lg bg-[#0B3B60] px-3.5 py-1.5 text-[15px] font-semibold text-white hover:bg-[#092d4a] disabled:bg-slate-200 disabled:text-slate-500"
                            >
                              {already ? 'Đã chọn' : '+ Thêm vào đề'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Method 1: Manual Editor + MathLive + Table */}
                {creationMethod === 'manual' && (
                  <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <select
                        value={draftQ.type}
                        onChange={(e) => {
                          const t = e.target.value as QuestionType;
                          setDraftQ({ ...draftQ, type: t, points: t === 'true_false' ? 1 : t === 'essay' ? 1.5 : 0.25 });
                        }}
                        className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                      >
                        <option value="mcq">Nhiều lựa chọn (MCQ)</option>
                        <option value="true_false">Đúng – Sai (4 ý)</option>
                        <option value="short_answer">Trả lời ngắn</option>
                        <option value="essay">Tự luận</option>
                      </select>
                      <select
                        value={draftQ.level}
                        onChange={(e) => setDraftQ({ ...draftQ, level: e.target.value as CognitiveLevel })}
                        className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                      >
                        <option value="Biết">Mức: Biết</option>
                        <option value="Hiểu">Mức: Hiểu</option>
                        <option value="Vận dụng">Mức: Vận dụng</option>
                      </select>
                      <input
                        type="number"
                        step="0.25"
                        value={draftQ.points}
                        onChange={(e) => setDraftQ({ ...draftQ, points: Number(e.target.value) || 0.25 })}
                        className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-[15px]"
                        placeholder="Điểm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowMathLiveModal((v) => !v)}
                        className="min-h-[42px] rounded-lg border border-[#0B3B60] bg-white px-3 text-[15px] font-semibold text-[#0B3B60] hover:bg-sky-50"
                      >
                        ∑ Chèn công thức MathLive
                      </button>
                    </div>

                    {showMathLiveModal && (
                      <FormulaEditorWidget
                        compact
                        initialLatex={draftQ.formulaLatex || '\\text{MĐDS} = \\frac{\\text{Dân số}}{\\text{Diện tích}}'}
                        onApply={(ltx) => {
                          setDraftQ((prev) => ({ ...prev, formulaLatex: ltx }));
                          setShowMathLiveModal(false);
                        }}
                        onCancel={() => setShowMathLiveModal(false)}
                      />
                    )}

                    <textarea
                      rows={3}
                      value={draftQ.stem}
                      onChange={(e) => setDraftQ({ ...draftQ, stem: e.target.value })}
                      placeholder="Nhập nội dung câu hỏi..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-[15px]"
                    />

                    {(draftQ.type === 'mcq' || draftQ.type === 'true_false') && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          value={draftQ.optA}
                          onChange={(e) => setDraftQ({ ...draftQ, optA: e.target.value })}
                          placeholder={draftQ.type === 'mcq' ? 'Phương án A' : 'Ý a)'}
                          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                        />
                        <input
                          value={draftQ.optB}
                          onChange={(e) => setDraftQ({ ...draftQ, optB: e.target.value })}
                          placeholder={draftQ.type === 'mcq' ? 'Phương án B' : 'Ý b)'}
                          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                        />
                        <input
                          value={draftQ.optC}
                          onChange={(e) => setDraftQ({ ...draftQ, optC: e.target.value })}
                          placeholder={draftQ.type === 'mcq' ? 'Phương án C' : 'Ý c)'}
                          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                        />
                        <input
                          value={draftQ.optD}
                          onChange={(e) => setDraftQ({ ...draftQ, optD: e.target.value })}
                          placeholder={draftQ.type === 'mcq' ? 'Phương án D' : 'Ý d)'}
                          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                        />
                      </div>
                    )}

                    {draftQ.type === 'mcq' && (
                      <div className="flex items-center gap-3 text-[15px]">
                        <span className="font-semibold text-slate-700">Đáp án đúng:</span>
                        {['A', 'B', 'C', 'D'].map((L, i) => (
                          <button
                            key={L}
                            type="button"
                            onClick={() => setDraftQ({ ...draftQ, correctIndex: i })}
                            className={`h-9 w-9 rounded-lg font-bold ${
                              draftQ.correctIndex === i
                                ? 'bg-teal-700 text-white'
                                : 'border border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {L}
                          </button>
                        ))}
                      </div>
                    )}

                    {draftQ.type === 'short_answer' && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          value={draftQ.shortAns}
                          onChange={(e) => setDraftQ({ ...draftQ, shortAns: e.target.value })}
                          placeholder="Giá trị đáp án (VD: 303)"
                          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-[15px]"
                        />
                        <input
                          value={draftQ.shortUnit}
                          onChange={(e) => setDraftQ({ ...draftQ, shortUnit: e.target.value })}
                          placeholder="Đơn vị (VD: người/km²)"
                          className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-[15px] text-slate-700">
                        <input
                          type="checkbox"
                          checked={draftQ.includeTable}
                          onChange={(e) => setDraftQ({ ...draftQ, includeTable: e.target.checked })}
                        />
                        Đính kèm bảng số liệu địa lí mẫu (có nguồn GSO)
                      </label>
                      <button
                        type="button"
                        onClick={handleAddManualQuestion}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                      >
                        <Plus className="h-4 w-4" />
                        Thêm câu vào đề gốc
                      </button>
                    </div>
                  </div>
                )}

                {/* Method 4: Import Word/Excel/Text */}
                {creationMethod === 'import-file' && (
                  <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]">
                        <Upload className="h-4 w-4" />
                        Chọn tệp Word (.docx) / Excel (.xlsx, .csv) / Text
                        <input
                          type="file"
                          accept=".docx,.xlsx,.xls,.csv,.txt,.pdf"
                          onChange={handleFileImport}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[15px] text-slate-600">
                        Hỗ trợ tách tự động theo mẫu "Câu 1.", phương án A. B. C. D. và ý Đúng/Sai a) b) c) d).
                      </span>
                    </div>
                    <textarea
                      rows={5}
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      placeholder={'Hoặc dán trực tiếp nội dung đề thi vào đây:\nCâu 1. Điểm cực Bắc trên đất liền Việt Nam thuộc tỉnh nào?\nA. Hà Giang\nB. Cao Bằng\nC. Lạng Sơn\nD. Lào Cai\nĐáp án: A'}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-[15px]"
                    />
                    <button
                      onClick={handleParsePastedText}
                      className="min-h-[42px] rounded-lg bg-teal-700 px-4 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
                    >
                      Tách câu hỏi từ văn bản dán vào
                    </button>
                    {importWarnings.length > 0 && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[15px] text-amber-900 space-y-1">
                        {importWarnings.map((w, i) => (
                          <div key={i}>• {w}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Current Exam Questions List */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">
                    Danh sách câu hỏi trong Đề gốc ({examQuestions.length} câu)
                  </h3>
                  {examQuestions.length > 0 && (
                    <button
                      onClick={() => markVariantsStale([])}
                      className="text-[15px] font-semibold text-red-600 hover:underline"
                    >
                      Xóa toàn bộ câu trong đề
                    </button>
                  )}
                </div>
                {examQuestions.length === 0 ? (
                  <p className="text-[15px] text-slate-500">
                    Đề gốc hiện chưa có câu hỏi nào. Hãy dùng 1 trong 4 phương thức bên trên để thêm câu hỏi.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {examQuestions.map((q, idx) => (
                      <div
                        key={`${q.id}-${idx}`}
                        className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                      >
                        <div>
                          <div className="text-[15px] font-semibold text-teal-700">
                            Câu {idx + 1} · {q.type.toUpperCase()} · {q.level} · {q.points} điểm · {q.chapter}
                          </div>
                          <p className="mt-1 text-[15px] font-medium text-slate-900">{q.stem}</p>
                        </div>
                        <button
                          onClick={() => markVariantsStale(examQuestions.filter((_, i) => i !== idx))}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-4 flex justify-between pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setStep(3)}
                    className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-[15px] font-semibold text-slate-700"
                  >
                    ← Bước 3
                  </button>
                  <button
                    onClick={() => setStep(5)}
                    className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                  >
                    Tiếp sang Bước 5/7: Kiểm tra tự động →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: EXAM VALIDATOR */}
          {step === 5 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Bước 5/7 · Kiểm tra & Rà soát Tự động (ExamValidator)</h2>
                  <p className="mt-1 text-[15px] text-slate-600">{validationReport.disclaimer}</p>
                </div>
                <div
                  className={`rounded-xl px-4 py-2.5 text-[15px] font-bold ${
                    validationReport.status === 'Đạt kiểm tra tự động'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : validationReport.status === 'Cần rà soát'
                        ? 'bg-amber-50 text-amber-900 border border-amber-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  Trạng thái: {validationReport.status}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <div className="text-[15px] text-slate-500">Số câu hỏi</div>
                  <div className="font-mono text-2xl font-bold text-slate-900">{validationReport.stats.questionCount}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <div className="text-[15px] text-slate-500">Điểm thực tế / Cấu hình</div>
                  <div className="font-mono text-2xl font-bold text-[#0B3B60]">
                    {validationReport.stats.actualPoints} / {validationReport.stats.expectedPoints}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <div className="text-[15px] text-slate-500">Lỗi nghiêm trọng</div>
                  <div className="font-mono text-2xl font-bold text-red-600">{validationReport.errors.length}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <div className="text-[15px] text-slate-500">Cảnh báo cần rà soát</div>
                  <div className="font-mono text-2xl font-bold text-amber-600">{validationReport.warnings.length}</div>
                </div>
              </div>

              {validationReport.errors.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 space-y-1.5">
                  <div className="font-bold text-red-900">Lỗi nghiêm trọng cần xử lí:</div>
                  {validationReport.errors.map((e) => (
                    <div key={e.id} className="text-[15px] text-red-800">
                      • [{e.category}] {e.message}
                    </div>
                  ))}
                </div>
              )}

              {validationReport.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
                  <div className="font-bold text-amber-900">Cảnh báo rà soát:</div>
                  {validationReport.warnings.map((w) => (
                    <div key={w.id} className="text-[15px] text-amber-900">
                      • [{w.category}] {w.message}
                    </div>
                  ))}
                </div>
              )}

              {validationReport.errors.length === 0 && validationReport.warnings.length === 0 && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-[15px] font-semibold text-emerald-800">
                  <ClipboardCheck className="h-5 w-5" />
                  Đề gốc vượt qua toàn bộ kiểm tra cấu trúc, trùng lặp, tổng điểm và đối chiếu ma trận!
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(4)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-[15px] font-semibold text-slate-700"
                >
                  ← Bước 4
                </button>
                <button
                  onClick={() => setStep(6)}
                  className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  Tiếp sang Bước 6/7: Trộn mã đề →
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: SHUFFLE ENGINE */}
          {step === 6 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-xl font-bold text-slate-900">Bước 6/7 · Trộn đề thi & Quản lí mã đề (Fisher-Yates có hạt giống)</h2>
                <p className="mt-1 text-[15px] text-slate-600">
                  Hỗ trợ tạo 2, 4, 6, 8, 12, 24 đến 40 mã đề chuẩn hóa; giữ nguyên cấu trúc 3 phần THPT, giữ cụm câu hỏi cùng ngữ liệu, tự động khóa phương án phụ thuộc thứ tự và sinh bảng đáp án chính xác cho từng mã đề.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Số lượng mã đề (2 – 40)</span>
                  <select
                    value={config.numCodes}
                    onChange={(e) => setConfig({ ...config, numCodes: Number(e.target.value) })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                  >
                    {[2, 4, 6, 8, 12, 24, 40].map((n) => (
                      <option key={n} value={n}>
                        {n} mã đề
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[15px] font-semibold text-slate-700">Định dạng mã đề</span>
                  <select
                    value={config.codeFormat}
                    onChange={(e) => setConfig({ ...config, codeFormat: e.target.value as ExamConfig['codeFormat'] })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
                  >
                    <option value="3digits">3 chữ số (101, 102, 103...)</option>
                    <option value="4digits">4 chữ số (1001, 1002, 1003...)</option>
                    <option value="custom">Tự nhập danh sách mã đề</option>
                  </select>
                </label>
                <div className="flex items-end">
                  <button
                    onClick={handleRunShuffle}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
                  >
                    <Shuffle className="h-4 w-4" />
                    Trộn ngay {config.numCodes} mã đề
                  </button>
                </div>
              </div>

              {config.codeFormat === 'custom' && (
                <input
                  type="text"
                  value={customCodesText}
                  onChange={(e) => setCustomCodesText(e.target.value)}
                  placeholder="Nhập các mã đề cách nhau bằng dấu phẩy (ví dụ: 201, 202, 203, 204)"
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 text-[15px]"
                />
              )}

              <div className="flex flex-wrap gap-5 text-[15px] text-slate-700">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={shuffleQs} onChange={(e) => setShuffleQs(e.target.checked)} />
                  Trộn thứ tự câu hỏi
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={shuffleOpts} onChange={(e) => setShuffleOpts(e.target.checked)} />
                  Trộn phương án A–B–C–D
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={shuffleTfSubs} onChange={(e) => setShuffleTfSubs(e.target.checked)} />
                  Trộn 4 ý Đúng/Sai a–d
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={preserveSections} onChange={(e) => setPreserveSections(e.target.checked)} />
                  Giữ đúng thứ tự Phần I – II – III – IV
                </label>
              </div>

              {shuffleWarnings.length > 0 && (
                <div className="rounded-lg bg-amber-50 p-3 text-[15px] text-amber-900">
                  {shuffleWarnings.map((w, i) => (
                    <div key={i}>• {w}</div>
                  ))}
                </div>
              )}

              {variants.length > 0 && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold text-slate-700">Xem đáp án theo mã đề:</span>
                    {variants.slice(0, 16).map((v) => (
                      <button
                        key={v.code}
                        onClick={() => setSelectedVariantCode(v.code)}
                        className={`min-h-[38px] rounded-lg px-3 py-1 font-mono text-[15px] font-bold ${
                          activeVariant?.code === v.code
                            ? 'bg-[#0B3B60] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {v.code}
                      </button>
                    ))}
                  </div>

                  {activeVariant && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-slate-900">
                          Bảng đáp án Mã đề <span className="font-mono text-[#0B3B60]">{activeVariant.code}</span> (Seed: {activeVariant.seed})
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => exportExamWord(currentArchiveObj, activeVariant)}
                            className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1 text-[15px] font-semibold text-slate-800 hover:bg-slate-100"
                          >
                            Tải Word mã {activeVariant.code}
                          </button>
                          <button
                            onClick={() => exportExamPdf(currentArchiveObj, activeVariant)}
                            className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1 text-[15px] font-semibold text-slate-800 hover:bg-slate-100"
                          >
                            Tải PDF mã {activeVariant.code}
                          </button>
                        </div>
                      </div>

                      {Object.keys(activeVariant.answerKey.mcq).length > 0 && (
                        <div>
                          <div className="text-[15px] font-bold uppercase text-slate-500">Phần I – Nhiều lựa chọn</div>
                          <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[15px]">
                            {Object.entries(activeVariant.answerKey.mcq).map(([k, v]) => (
                              <span key={k} className="rounded bg-white px-2.5 py-1 border border-slate-200">
                                {k}: <strong>{v}</strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {Object.keys(activeVariant.answerKey.tf).length > 0 && (
                        <div>
                          <div className="text-[15px] font-bold uppercase text-slate-500">Phần II – Đúng / Sai</div>
                          <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[15px]">
                            {Object.entries(activeVariant.answerKey.tf).map(([k, v]) => (
                              <span key={k} className="rounded bg-white px-2.5 py-1 border border-slate-200">
                                Câu {k}: a-{v.a} · b-{v.b} · c-{v.c} · d-{v.d}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {Object.keys(activeVariant.answerKey.shortAnswer).length > 0 && (
                        <div>
                          <div className="text-[15px] font-bold uppercase text-slate-500">Phần III – Trả lời ngắn</div>
                          <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[15px]">
                            {Object.entries(activeVariant.answerKey.shortAnswer).map(([k, v]) => (
                              <span key={k} className="rounded bg-white px-2.5 py-1 border border-slate-200">
                                Câu {k}: <strong>{v}</strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(5)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-[15px] font-semibold text-slate-700"
                >
                  ← Bước 5
                </button>
                <button
                  onClick={() => setStep(7)}
                  className="min-h-[44px] rounded-lg bg-[#0B3B60] px-6 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  Tiếp sang Bước 7/7: Xuất Word · PDF · Excel · ZIP →
                </button>
              </div>
            </div>
          )}

          {/* STEP 7: EXPORT HUB */}
          {step === 7 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-xl font-bold text-slate-900">Bước 7/7 · Xuất trọn bộ Hồ sơ (Word · PDF · Excel · ZIP 10 thư mục)</h2>
                <p className="mt-1 text-[15px] text-slate-600">
                  Toàn bộ tệp được tạo trực tiếp trên trình duyệt không cần mạng: Đề thi Word (A4 dọc, Times New Roman), Ma trận & Bản đặc tả Word (A4 ngang), PDF in ấn, Excel tổng hợp đáp án & gói ZIP 10 thư mục chuẩn nộp Tổ chuyên môn.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  disabled={exportBusy}
                  onClick={async () => {
                    setExportBusy(true);
                    await exportCompleteExamZip(currentArchiveObj);
                    setExportBusy(false);
                    notify('Đã xuất gói ZIP đầy đủ 10 thư mục (01_Ma_tran → 10_Tieu_chuan_va_nguon).');
                  }}
                  className="min-w-0 flex min-h-[76px] items-center gap-3 rounded-xl bg-[#0B3B60] p-4 text-left text-white hover:bg-[#092d4a] sm:col-span-2 lg:col-span-3"
                >
                  <FileArchive className="h-8 w-8 shrink-0 text-sky-300" />
                  <div>
                    <div className="text-lg font-bold">Xuất trọn bộ gói ZIP đầy đủ (10 thư mục chuẩn)</div>
                    <div className="text-[15px] text-sky-100">
                      Gồm 01_Ma_tran · 02_Ban_dac_ta · 03_De_goc · 04_Cac_ma_de · 05_Dap_an · 06_Huong_dan_cham · 07_Phieu_tra_loi · 08_Du_lieu_cham_thi · 09_Bao_cao_kiem_tra · 10_Tieu_chuan_va_nguon
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => exportExamWord(currentArchiveObj)}
                  className="flex min-h-[60px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
                >
                  <FileText className="h-6 w-6 text-[#0B3B60]" />
                  <div>
                    <div className="font-bold text-slate-900">Đề gốc Word (.docx)</div>
                    <div className="text-[15px] text-slate-500">Khổ A4 dọc · Times New Roman</div>
                  </div>
                </button>

                <button
                  onClick={() => exportMatrixWord(currentArchiveObj, 'matrix')}
                  className="flex min-h-[60px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
                >
                  <FileText className="h-6 w-6 text-teal-700" />
                  <div>
                    <div className="font-bold text-slate-900">Ma trận Word (.docx)</div>
                    <div className="text-[15px] text-slate-500">Khổ A4 ngang · Khung CV 7991</div>
                  </div>
                </button>

                <button
                  onClick={() => exportMatrixWord(currentArchiveObj, 'spec')}
                  className="flex min-h-[60px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
                >
                  <FileText className="h-6 w-6 text-teal-700" />
                  <div>
                    <div className="font-bold text-slate-900">Bản đặc tả Word (.docx)</div>
                    <div className="text-[15px] text-slate-500">Khổ A4 ngang · Đồng bộ ma trận</div>
                  </div>
                </button>

                <button
                  onClick={() => exportExamPdf(currentArchiveObj)}
                  className="flex min-h-[60px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
                >
                  <Download className="h-6 w-6 text-rose-700" />
                  <div>
                    <div className="font-bold text-slate-900">Xuất Đề gốc PDF (.pdf)</div>
                    <div className="text-[15px] text-slate-500">Sẵn sàng in ấn trực tiếp</div>
                  </div>
                </button>

                <button
                  onClick={() => exportExamExcel(currentArchiveObj)}
                  className="flex min-h-[60px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
                >
                  <FileSpreadsheet className="h-6 w-6 text-emerald-700" />
                  <div>
                    <div className="font-bold text-slate-900">Excel Ma trận & Đáp án (.xlsx)</div>
                    <div className="text-[15px] text-slate-500">Nhiều sheet tách riêng từng mã đề</div>
                  </div>
                </button>

                <button
                  onClick={() => setActiveTab('omr')}
                  className="flex min-h-[60px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-[#0B3B60] hover:bg-white"
                >
                  <ClipboardCheck className="h-6 w-6 text-amber-700" />
                  <div>
                    <div className="font-bold text-slate-900">In Phiếu trả lời OMR A4</div>
                    <div className="text-[15px] text-slate-500">Mở trình tạo phiếu & khóa chấm</div>
                  </div>
                </button>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  onClick={() => setStep(6)}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-[15px] font-semibold text-slate-700"
                >
                  ← Bước 6
                </button>
                <button
                  onClick={saveCurrentArchive}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-6 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
                >
                  <Save className="h-4 w-4" />
                  Lưu hoàn tất vào Kho hồ sơ
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: QUESTION BANK MANAGER ==================== */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                  <Database className="h-5 w-5 text-[#0B3B60]" />
                  Ngân hàng Câu hỏi Địa lí 10 · 11 · 12 ({filteredBank.length}/{bankQuestions.length} câu)
                </h2>
                <p className="text-[15px] text-slate-600">
                  Đầy đủ siêu dữ liệu lớp, chương, bài, yêu cầu cần đạt, mức độ (Biết/Hiểu/Vận dụng), 3 năng lực Địa lí và phát hiện trùng lặp ({duplicateQuestionIds.size} câu trùng).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleBackupJson}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Sao lưu JSON
                </button>
                <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  Khôi phục JSON
                  <input type="file" accept=".json" onChange={handleRestoreJson} className="hidden" />
                </label>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Tìm kiếm nội dung câu hỏi..."
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 pl-9 pr-3 text-[15px]"
                />
              </div>
              <select
                value={String(bankGrade)}
                onChange={(e) => setBankGrade(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel))}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
              >
                <option value="all">Tất cả khối lớp</option>
                <option value="10">Địa lí 10</option>
                <option value="11">Địa lí 11</option>
                <option value="12">Địa lí 12</option>
              </select>
              <select
                value={bankType}
                onChange={(e) => setBankType(e.target.value as QuestionType | 'all')}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
              >
                <option value="all">Tất cả dạng câu hỏi</option>
                <option value="mcq">Nhiều lựa chọn (MCQ)</option>
                <option value="true_false">Đúng – Sai</option>
                <option value="short_answer">Trả lời ngắn</option>
                <option value="essay">Tự luận</option>
              </select>
              <select
                value={bankLevel}
                onChange={(e) => setBankLevel(e.target.value as CognitiveLevel | 'all')}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
              >
                <option value="all">Tất cả mức độ</option>
                <option value="Biết">Biết</option>
                <option value="Hiểu">Hiểu</option>
                <option value="Vận dụng">Vận dụng</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredBank.map((q) => (
              <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="text-[15px] font-medium text-slate-600">
                    <span className="font-bold text-[#0B3B60]">Địa lí {q.grade}</span> · {q.chapter} ·{' '}
                    <span className="font-semibold text-teal-700">{q.type.toUpperCase()}</span> · Mức: {q.level} ·{' '}
                    {q.competency} · {q.points}đ
                    {duplicateQuestionIds.has(q.id) && (
                      <span className="ml-2 font-bold text-amber-700">[Cảnh báo trùng nội dung]</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      title="Đánh dấu yêu thích"
                      onClick={async () => {
                        await db.questions.update(q.id, { favorite: !q.favorite });
                        await refreshData();
                      }}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${
                        q.favorite ? 'text-amber-500' : 'text-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      <Star className="h-4 w-4" fill={q.favorite ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      title="Xóa khỏi ngân hàng"
                      onClick={async () => {
                        await db.questions.delete(q.id);
                        await refreshData();
                        notify('Đã xóa câu hỏi khỏi ngân hàng cục bộ.');
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-[15px] font-semibold text-slate-900">{q.stem}</p>
                <p className="mt-1 text-[15px] text-slate-600">
                  <strong>Nguồn & Trạng thái:</strong> {q.source} ({q.dataYear}) · {q.originType} · {q.reviewStatus}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: ARCHIVES ==================== */}
      {activeTab === 'archives' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <Archive className="h-5 w-5 text-[#0B3B60]" />
                Kho Hồ sơ Đề thi Đã lưu ({archives.length} hồ sơ)
              </h2>
              <p className="text-[15px] text-slate-600">
                Gồm đầy đủ 12 hồ sơ đề mẫu định kì năm học 2026–2027 (Lớp 10, 11, 12 × Giữa kì I, Cuối kì I, Giữa kì II, Cuối kì II), 1 hồ sơ đề thi thử Tốt nghiệp THPT 2026 và các đề giáo viên tự tạo.
              </p>
            </div>
            <button
              onClick={() => startFreshExam('fmt-periodic-cv7991')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
            >
              <Plus className="h-4 w-4" />
              Tạo hồ sơ mới
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {archives.map((arch) => (
              <div key={arch.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[15px] font-semibold text-teal-700">
                      Địa lí {arch.config.grade} · {arch.config.schoolYear} · {arch.config.durationMinutes} phút ·{' '}
                      {arch.questions.length} câu · {arch.variants.length} mã đề
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">{arch.title}</h3>
                    {arch.config.isReferenceOnly && (
                      <div className="mt-1 text-[15px] font-medium text-amber-700">
                        Trạng thái: Hồ sơ tham khảo năm 2026 (dùng luyện tập & tham khảo cấu trúc)
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => loadArchiveIntoWizard(arch, 1)}
                    className="min-h-[40px] rounded-lg bg-[#0B3B60] px-3.5 py-1.5 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                  >
                    Mở vào Quy trình 7 bước
                  </button>
                  <button
                    onClick={() => exportCompleteExamZip(arch)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <FileArchive className="h-4 w-4" />
                    Tải ZIP 10 thư mục
                  </button>
                  <button
                    onClick={async () => {
                      const clone: ExamArchive = {
                        ...arch,
                        id: `exam-clone-${Date.now()}`,
                        title: `${arch.title} (Bản sao)`,
                        isSample: false,
                        updatedAt: new Date().toISOString(),
                      };
                      await db.examArchives.put(clone);
                      await refreshData();
                      notify('Đã nhân bản hồ sơ đề thi.');
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-4 w-4" />
                    Nhân bản
                  </button>
                  {!arch.isSample && (
                    <button
                      onClick={async () => {
                        await db.examArchives.delete(arch.id);
                        await refreshData();
                        notify('Đã xóa hồ sơ đề thi.');
                      }}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-red-200 px-3 py-1.5 text-[15px] font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: OMR ANSWER SHEET ==================== */}
      {activeTab === 'omr' && <AnswerSheetBuilder archive={currentArchiveObj} />}

      {/* ==================== TAB 6: ASSESSMENT STANDARDS 2026 ==================== */}
      {activeTab === 'standards' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              Sổ đăng kí Tiêu chuẩn Kiểm tra, Đánh giá (AssessmentStandardRegistry)
            </h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Minh bạch trạng thái pháp lí của từng văn bản (Công văn 7991, Thông tư 22/2021, định dạng THPT 2026 tham khảo và mục rà soát Thông tư 89/2026). Văn bản chưa đối chiếu bản gốc luôn được đánh dấu <strong>Chờ xác minh văn bản gốc</strong> và cho phép giáo viên tải tệp văn bản gốc để xác minh.
            </p>
          </div>

          <div className="space-y-3">
            {standards.map((std) => (
              <div key={std.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[15px] font-semibold text-slate-500">
                      {std.code} · Số hiệu: {std.documentNumber} · Phạm vi: {std.locality}
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">{std.name}</h3>
                  </div>
                  <span
                    className={`rounded-lg px-3 py-1.5 text-[15px] font-bold ${
                      std.status === 'Đang có hiệu lực'
                        ? 'bg-emerald-50 text-emerald-800'
                        : std.status === 'Tham khảo năm 2026'
                          ? 'bg-sky-50 text-[#0B3B60]'
                          : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    {std.status}
                  </span>
                </div>
                <p className="mt-2 text-[15px] text-slate-700">{std.structureSummary}</p>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  <strong>Quy tắc tính điểm:</strong> {std.scoringRules}
                </p>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  <strong>Ghi chú xác minh:</strong> {std.notes}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-[15px]">
                  <span className="text-slate-500">
                    Ngày ban hành: {std.issuedDate} · Ngày xác minh gần nhất: {std.verifiedDate}
                  </span>
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 font-semibold text-slate-800 hover:bg-slate-100">
                    <Upload className="h-4 w-4" />
                    Tải văn bản gốc (.pdf/.docx) để xác minh
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc,.txt"
                      onChange={(e) => handleVerifyStandardUpload(std, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
