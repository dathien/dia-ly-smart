import { ExamArchive, ExamConfig, GradeLevel, QuestionItem } from '../core/types';
import { buildMatrixFromQuestions } from '../assessment/MatrixBuilder';
import { generateShuffledVariants } from '../assessment/ExamShuffleEngine';
import { QUESTION_BANK_SEED } from './questionBankSeed';

/**
 * Generates all 12 sample exam archives for school year 2026–2027
 * (Grades 10, 11, 12 × Giữa HK I, Cuối HK I, Giữa HK II, Cuối HK II)
 * PLUS 1 complete THPT 2026 Graduation Practice Exam (28 questions / 40 response items).
 * Clearly labeled as "Đề tham khảo" per pedagogical transparency rules.
 */
function buildPeriodicQuestionSet(grade: GradeLevel, termIdx: number): QuestionItem[] {
  const gradePool = QUESTION_BANK_SEED.filter((q) => q.grade === grade);
  const mcqs = gradePool.filter((q) => q.type === 'mcq');
  const tfs = gradePool.filter((q) => q.type === 'true_false');
  const sas = gradePool.filter((q) => q.type === 'short_answer');
  const essays = gradePool.filter((q) => q.type === 'essay');

  const selected: QuestionItem[] = [];

  // Select 12 MCQ (3.0 pts) - rotate cleanly within grade pool, adjusting stem label only when expanding bank coverage
  const targetMcq = 12;
  for (let i = 0; i < targetMcq; i++) {
    const base = mcqs[(i + termIdx * 2) % mcqs.length] ?? QUESTION_BANK_SEED[i % 10];
    selected.push({
      ...base,
      id: `s${grade}-t${termIdx}-mcq-${i + 1}`,
      points: 0.25,
    });
  }

  // 2 True/False (2.0 pts, 8 sub-items)
  for (let i = 0; i < 2; i++) {
    const base = tfs[(i + termIdx) % tfs.length] ?? QUESTION_BANK_SEED.find((q) => q.type === 'true_false')!;
    selected.push({
      ...base,
      id: `s${grade}-t${termIdx}-tf-${i + 1}`,
      points: 1.0,
      subItems: (base.subItems ?? []).map((s, si) => ({
        ...s,
        id: `s${grade}-t${termIdx}-tf-${i + 1}-${si}`,
      })),
    });
  }

  // 4 Short Answer (2.0 pts)
  for (let i = 0; i < 4; i++) {
    const base = sas[(i + termIdx) % sas.length] ?? QUESTION_BANK_SEED.find((q) => q.type === 'short_answer')!;
    selected.push({
      ...base,
      id: `s${grade}-t${termIdx}-sa-${i + 1}`,
      points: 0.5,
    });
  }

  // 2 Essay (3.0 pts)
  for (let i = 0; i < 2; i++) {
    const base = essays[i % essays.length] ?? QUESTION_BANK_SEED.find((q) => q.type === 'essay')!;
    selected.push({
      ...base,
      id: `s${grade}-t${termIdx}-es-${i + 1}`,
      points: 1.5,
    });
  }

  return selected;
}

function buildThpt2026GraduationSet(): QuestionItem[] {
  const g12Mcq = QUESTION_BANK_SEED.filter((q) => q.grade === 12 && q.type === 'mcq');
  const g11Mcq = QUESTION_BANK_SEED.filter((q) => q.grade === 11 && q.type === 'mcq');
  const g12Tf = QUESTION_BANK_SEED.filter((q) => q.grade === 12 && q.type === 'true_false');
  const g12Sa = QUESTION_BANK_SEED.filter((q) => q.grade === 12 && q.type === 'short_answer');

  const selected: QuestionItem[] = [];
  // Part I: 18 MCQ × 0.25 = 4.5 pts (12 from Grade 12 + 6 from Grade 11)
  const mcqCombo = [...g12Mcq.slice(0, 12), ...g11Mcq.slice(0, 6)];
  mcqCombo.forEach((base, idx) => {
    selected.push({
      ...base,
      id: `thpt2026-p1-${idx + 1}`,
      points: 0.25,
    });
  });

  // Part II: 4 True/False × 1.0 = 4.0 pts (16 sub-items)
  g12Tf.slice(0, 4).forEach((base, idx) => {
    selected.push({
      ...base,
      id: `thpt2026-p2-${idx + 1}`,
      points: 1.0,
      subItems: (base.subItems ?? []).map((s, si) => ({
        ...s,
        id: `thpt2026-p2-${idx + 1}-${si}`,
      })),
    });
  });

  // Part III: 6 Short Answer × 0.25 = 1.5 pts
  g12Sa.slice(0, 6).forEach((base, idx) => {
    selected.push({
      ...base,
      id: `thpt2026-p3-${idx + 1}`,
      points: 0.25,
    });
  });

  return selected;
}

export function generateSampleExamArchives2026(): ExamArchive[] {
  const archives: ExamArchive[] = [];
  const grades: GradeLevel[] = [10, 11, 12];
  const terms: {
    key: string;
    examType: ExamConfig['examType'];
    semester: ExamConfig['semester'];
    shortName: string;
  }[] = [
    { key: 'ghk1', examType: 'Kiểm tra giữa học kì I', semester: 'Học kì I', shortName: 'Giữa học kì I' },
    { key: 'chk1', examType: 'Kiểm tra cuối học kì I', semester: 'Học kì I', shortName: 'Cuối học kì I' },
    { key: 'ghk2', examType: 'Kiểm tra giữa học kì II', semester: 'Học kì II', shortName: 'Giữa học kì II' },
    { key: 'chk2', examType: 'Kiểm tra cuối học kì II', semester: 'Học kì II', shortName: 'Cuối học kì II' },
  ];

  const created = '2026-08-20T09:00:00.000Z';

  for (const grade of grades) {
    terms.forEach((term, tIdx) => {
      const questions = buildPeriodicQuestionSet(grade, tIdx);
      const matrixRows = buildMatrixFromQuestions(questions);
      const config: ExamConfig = {
        schoolName: 'TRƯỜNG THPT MẪU – ĐỊA LÍ THÔNG MINH',
        departmentName: 'TỔ ĐỊA LÍ',
        schoolYear: '2026–2027',
        subject: 'Địa lí',
        grade,
        examType: term.examType,
        semester: term.semester,
        durationMinutes: 45,
        totalPoints: 10,
        numCodes: 4,
        codeFormat: '3digits',
        standardId: 'std-cv7991-2024',
        selectedChapters: Array.from(new Set(questions.map((q) => q.chapter))),
        paperSize: 'A4',
        fontSize: 13,
        isReferenceOnly: true,
      };
      const { variants } = generateShuffledVariants(questions, {
        numCodes: 4,
        codeFormat: '3digits',
        shuffleQuestions: true,
        shuffleOptions: true,
        shuffleTrueFalseSubItems: true,
        preserveSections: true,
        baseSeed: 202600 + grade * 100 + tIdx * 17,
      });

      archives.push({
        id: `sample-${grade}-${term.key}-2026`,
        title: `Đề tham khảo ${term.shortName} – Địa lí ${grade} (2026–2027)`,
        config,
        matrixRows,
        questions,
        variants,
        version: 1,
        createdAt: created,
        updatedAt: created,
        isSample: true,
        sampleLabel: 'Hồ sơ mẫu tham khảo 2026–2027 (CV 7991)',
      });
    });
  }

  // + 1 Complete THPT 2026 Graduation Practice Exam Archive
  const thptQuestions = buildThpt2026GraduationSet();
  const thptMatrix = buildMatrixFromQuestions(thptQuestions);
  const thptConfig: ExamConfig = {
    schoolName: 'BỘ HỒ SƠ LUYỆN THI TỐT NGHIỆP THPT',
    departmentName: 'TỔ CHUYÊN MÔN ĐỊA LÍ',
    schoolYear: '2026–2027',
    subject: 'Địa lí',
    grade: 12,
    examType: 'Đề ôn thi tốt nghiệp THPT 2026',
    semester: 'Cả năm',
    durationMinutes: 50,
    totalPoints: 10,
    numCodes: 4,
    codeFormat: '4digits',
    standardId: 'std-thpt-2026-ref',
    selectedChapters: Array.from(new Set(thptQuestions.map((q) => q.chapter))),
    paperSize: 'A4',
    fontSize: 13,
    isReferenceOnly: true,
  };
  const { variants: thptVariants } = generateShuffledVariants(thptQuestions, {
    numCodes: 4,
    codeFormat: '4digits',
    shuffleQuestions: true,
    shuffleOptions: true,
    shuffleTrueFalseSubItems: true,
    preserveSections: true,
    baseSeed: 202699,
  });

  archives.unshift({
    id: 'sample-thpt-2026-grad',
    title: 'Đề tham khảo Luyện thi Tốt nghiệp THPT môn Địa lí định hướng năm 2026 (28 câu · 40 lệnh hỏi)',
    config: thptConfig,
    matrixRows: thptMatrix,
    questions: thptQuestions,
    variants: thptVariants,
    version: 1,
    createdAt: created,
    updatedAt: created,
    isSample: true,
    sampleLabel: 'Đề tham khảo định hướng TN THPT 2026',
  });

  return archives;
}
