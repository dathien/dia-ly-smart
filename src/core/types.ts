export type GradeLevel = 10 | 11 | 12;

export type MainRoute =
  | 'home'
  | 'curriculum'
  | 'simulations'
  | 'atlas'
  | 'terrain'
  | 'charts'
  | 'calculator'
  | 'mathlive'
  | 'games'
  | 'practice'
  | 'exam-studio'
  | 'teacher'
  | 'presentation'
  | 'guide';

export interface NavIntent {
  grade?: GradeLevel;
  simMode?: '2d' | '3d' | 'split';
  simFilter?: 'all' | 'favorites' | GradeLevel;
  simId?: string;
  atlasScope?: 'vietnam' | 'world' | 'gis';
  studioSection?: string;
  practiceMode?: 'grade-drill' | 'thpt-2026-mock' | 'calc-drill' | 'wrong-review';
  examTab?: 'overview' | 'wizard' | 'bank' | 'standards' | 'archives' | 'omr';
  examStep?: number;
  teacherTab?: 'classroom' | 'lesson-plan' | 'worksheet' | 'presets';
  chartMode?: 'draw' | 'analyze';
  nonce?: number;
}

export type CognitiveLevel = 'Biết' | 'Hiểu' | 'Vận dụng';

export type GeoCompetency =
  | 'Nhận thức khoa học địa lí'
  | 'Tìm hiểu địa lí'
  | 'Vận dụng kiến thức, kĩ năng đã học';

export type QuestionType =
  | 'mcq'
  | 'true_false'
  | 'short_answer'
  | 'essay'
  | 'interactive';

export type VerificationStatus =
  | 'Đã xác minh theo CT GDPT 2018'
  | 'Đang có hiệu lực'
  | 'Tham khảo năm 2026'
  | 'Chờ xác minh văn bản gốc'
  | 'Hết hiệu lực';

export type ImplementationStatus =
  | 'Đạt'
  | 'Đang kiểm thử'
  | 'Chờ xác minh nguồn'
  | 'Đang triển khai'
  | 'Chưa triển khai'
  | 'Cần sửa';

export interface LessonReinforcementQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonData {
  id: string;
  code: string;
  grade: GradeLevel;
  chapterNumber: number;
  chapterTitle: string;
  title: string;
  isElectiveTopic?: boolean;
  textbookSeries: string;
  verificationStatus: VerificationStatus;
  objectives: string[];
  requiredOutcomes: string[];
  coreKnowledge: {
    heading: string;
    points: string[];
    isExtension?: boolean;
  }[];
  visualSummary: string;
  mapFocus: string;
  simulationIds: string[];
  discoveryActivity: string;
  practiceActivity: string;
  reinforcement: LessonReinforcementQuestion[];
  applicationExercise: string;
  sourceReference: string;
}

export interface ChapterGroup {
  chapterNumber: number;
  chapterTitle: string;
  grade: GradeLevel;
  isElective?: boolean;
  lessons: LessonData[];
}

export interface SimulationMeta {
  id: string;
  title: string;
  grade: GradeLevel;
  chapter: string;
  styleTag?: 'Diorama 3D' | 'Khoa học 3D' | 'Cảnh quan Vùng 3D';
  shortDesc: string;
  objectives: string[];
  outcomes: string[];
  quickGuide: string;
  supports3D: boolean;
  recommendedMode: '2d' | '3d' | 'split';
  controls: Array<
    | 'dayOfYear'
    | 'latitude'
    | 'longitude'
    | 'altitude'
    | 'temperature'
    | 'pressure'
    | 'rainfall'
    | 'windDirection'
    | 'windSpeed'
    | 'waterLevel'
    | 'slope'
    | 'vegetation'
    | 'tectonicType'
    | 'cutawayDepth'
    | 'explodedFactor'
    | 'windMode'
    | 'disasterType'
    | 'mitigationOn'
    | 'lunarPhase'
    | 'endoExoStage'
    | 'showTransportRoutes'
    | 'spatialPlanMode'
    | 'beforeAfterMode'
    | 'countryPreset'
    | 'vietnamRegionPreset'
  >;
  objects: {
    id: string;
    name: string;
    category: string;
    description: string;
    role?: string;
    connections?: string;
    facts: string[];
  }[];
  learningSteps: {
    predict: string;
    observe: string;
    practice: string;
    comment: string;
    explain: string;
    remember: string;
    apply: string;
  };
  scientificNote: string;
}

export interface TrueFalseSubItem {
  id: string;
  label: 'a' | 'b' | 'c' | 'd';
  text: string;
  isCorrect: boolean;
  level: CognitiveLevel;
  locked?: boolean;
}

export interface QuestionItem {
  id: string;
  grade: GradeLevel;
  textbookSeries: string;
  chapter: string;
  lesson: string;
  topic: string;
  knowledgeUnit: string;
  requiredOutcome: string;
  level: CognitiveLevel;
  competency: GeoCompetency;
  type: QuestionType;
  stem: string;
  contextPassage?: string;
  clusterId?: string;
  options?: string[];
  lockedOptions?: number[];
  correctOptionIndex?: number;
  subItems?: TrueFalseSubItem[];
  shortAnswerValue?: string;
  shortAnswerUnit?: string;
  roundingRule?: string;
  tolerance?: number;
  essayRubric?: { step: string; points: number }[];
  solution: string;
  gradingGuide: string;
  points: number;
  dataTable?: { title: string; unit: string; headers: string[]; rows: (string | number)[][]; source: string };
  formulaLatex?: string;
  assetNote?: string;
  source: string;
  dataYear: string;
  originType: 'Chính thức' | 'Tham khảo' | 'Tự biên soạn';
  reviewStatus: 'Đã kiểm duyệt' | 'Chờ duyệt' | 'Cần sửa';
  favorite?: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssessmentStandard {
  id: string;
  code: string;
  name: string;
  documentNumber: string;
  issuedDate: string;
  effectiveDate: string;
  expiryDate?: string;
  schoolYear: string;
  grades: GradeLevel[];
  examType: string;
  locality: string;
  structureSummary: string;
  matrixTemplateName: string;
  specTemplateName: string;
  scoringRules: string;
  sourceUrl: string;
  verifiedDate: string;
  status: VerificationStatus;
  notes: string;
  uploadedOriginalName?: string;
}

export interface MatrixRow {
  id: string;
  tt: number;
  chapter: string;
  knowledgeUnit: string;
  requiredOutcome: string;
  mcq: { biet: number; hieu: number; vanDung: number };
  tfItems: { biet: number; hieu: number; vanDung: number };
  tfQuestions: number;
  shortAnswer: { biet: number; hieu: number; vanDung: number };
  essay: { biet: number; hieu: number; vanDung: number };
  competencyCodes: string[];
  questionIds: string[];
}

export interface ExamConfig {
  schoolName: string;
  departmentName: string;
  schoolYear: string;
  subject: string;
  grade: GradeLevel;
  examType:
    | 'Kiểm tra thường xuyên'
    | 'Kiểm tra giữa học kì I'
    | 'Kiểm tra cuối học kì I'
    | 'Kiểm tra giữa học kì II'
    | 'Kiểm tra cuối học kì II'
    | 'Kiểm tra chuyên đề'
    | 'Kiểm tra chung Sở GD&ĐT'
    | 'Đề ôn thi tốt nghiệp THPT 2026'
    | 'Đề thi thử tốt nghiệp THPT 2026'
    | 'Đề tùy chỉnh';
  semester: 'Học kì I' | 'Học kì II' | 'Cả năm';
  durationMinutes: number;
  totalPoints: number;
  numCodes: number;
  codeFormat: '3digits' | '4digits' | 'custom';
  standardId: string;
  selectedChapters: string[];
  paperSize: 'A4';
  fontSize: number;
  isReferenceOnly: boolean;
}

export interface ShuffledVariant {
  code: string;
  seed: number;
  questionOrder: string[];
  optionMaps: Record<string, number[]>; // questionId -> mapping from new index to original index
  tfMaps: Record<string, number[]>; // questionId -> mapping for a,b,c,d
  answerKey: {
    mcq: Record<number, string>;
    tf: Record<number, { a: string; b: string; c: string; d: string }>;
    shortAnswer: Record<number, string>;
  };
  needsUpdate?: boolean;
}

export interface ExamArchive {
  id: string;
  title: string;
  config: ExamConfig;
  matrixRows: MatrixRow[];
  questions: QuestionItem[];
  variants: ShuffledVariant[];
  version: number;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
  sampleLabel?: string;
}

export interface ClassroomRecord {
  id: string;
  name: string;
  grade: GradeLevel;
  schoolYear: string;
  teacherName: string;
  joinCode: string;
  students: {
    id: string;
    studentCode: string;
    fullName: string;
    parentCode: string;
    avgScore: number;
    completedCount: number;
  }[];
  createdAt: string;
}

export interface AssignmentRecord {
  id: string;
  classroomId: string;
  title: string;
  examArchiveId?: string;
  grade: GradeLevel;
  durationMinutes: number;
  dueDate: string;
  assignedCodes: string[];
  allowReviewSolution: boolean;
  allowParentView: boolean;
  isOfficialExam: boolean;
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  classroomId: string;
  studentId: string;
  studentName: string;
  examCode: string;
  answers: Record<string, string>;
  score: number;
  maxScore: number;
  elapsedSeconds: number;
  tabSwitchCount: number;
  activityLog: { time: string; event: string }[];
  submittedAt: string;
}

export interface LessonPlanRecord {
  id: string;
  title: string;
  grade: GradeLevel;
  chapter: string;
  lessonTitle: string;
  simulationIds: string[];
  atlasLayers: string[];
  chartNote: string;
  objectives: string;
  activities: string;
  worksheetTasks: string;
  assessmentGuide: string;
  updatedAt: string;
}

export interface GameScoreRecord {
  id?: number;
  gameId: string;
  difficulty: 'Dễ' | 'Trung bình' | 'Khó';
  score: number;
  maxScore: number;
  playedAt: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  grade: GradeLevel;
  completed: boolean;
  quizScore?: number;
  lastVisitedAt: string;
}

export interface OfflinePackageRecord {
  id: string;
  scope: 'grade' | 'module';
  label: string;
  grade?: GradeLevel;
  status: 'Chưa tải' | 'Đang tải' | 'Sẵn sàng offline' | 'Cần cập nhật' | 'Cần kết nối mạng';
  sizeKB: number;
  updatedAt?: string;
}
