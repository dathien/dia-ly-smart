import { ExamConfig, MatrixRow, QuestionItem, ShuffledVariant } from '../core/types';
import { computeMatrixSummary } from './MatrixBuilder';

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'suggestion';
  category: string;
  message: string;
  questionId?: string;
}

export interface ValidationReport {
  status: 'Đạt kiểm tra tự động' | 'Cần rà soát' | 'Có lỗi nghiêm trọng';
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  suggestions: ValidationIssue[];
  stats: {
    questionCount: number;
    expectedPoints: number;
    actualPoints: number;
    matrixMatch: boolean;
  };
  disclaimer: string;
}

/**
 * ExamValidator
 * Performs comprehensive automated checks on exam structure, duplicates, answer keys,
 * missing units/sources, order-dependent options, matrix/specification sync, and variant integrity.
 */
export function validateExamPackage(
  config: ExamConfig,
  matrixRows: MatrixRow[],
  questions: QuestionItem[],
  variants: ShuffledVariant[]
): ValidationReport {
  const issues: ValidationIssue[] = [];
  let issueIdx = 1;

  const push = (
    severity: ValidationIssue['severity'],
    category: string,
    message: string,
    questionId?: string
  ) => {
    issues.push({ id: `val-${issueIdx++}`, severity, category, message, questionId });
  };

  if (questions.length === 0) {
    push('error', 'Cấu trúc đề', 'Đề kiểm tra hiện chưa có câu hỏi nào.');
  }

  // Check duplicates
  const stemSeen = new Map<string, string>();
  let actualPoints = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const label = `Câu ${i + 1} (${q.id})`;
    actualPoints += q.points;

    const normStem = q.stem.trim().toLowerCase();
    if (!normStem) {
      push('error', 'Nội dung câu hỏi', `${label} đang để trống nội dung câu dẫn.`, q.id);
    } else if (stemSeen.has(normStem)) {
      push('error', 'Trùng lặp câu hỏi', `${label} có nội dung trùng lặp với ${stemSeen.get(normStem)}.`, q.id);
    } else {
      stemSeen.set(normStem, label);
    }

    if (q.type === 'mcq') {
      const opts = q.options ?? [];
      if (opts.length !== 4) {
        push('error', 'Phương án trắc nghiệm', `${label} cần đủ 4 phương án A, B, C, D.`, q.id);
      }
      const uniqueOpts = new Set(opts.map((o) => o.trim().toLowerCase()));
      if (uniqueOpts.size < opts.length) {
        push('error', 'Trùng phương án', `${label} có phương án trả lời bị trùng nhau.`, q.id);
      }
      if (q.correctOptionIndex === undefined || q.correctOptionIndex < 0 || q.correctOptionIndex >= opts.length) {
        push('error', 'Thiếu đáp án', `${label} chưa thiết lập đáp án đúng.`, q.id);
      }
      if (opts.some((o) => /(cả a và b|tất cả các phương án)/i.test(o))) {
        push(
          'warning',
          'Phụ thuộc thứ tự',
          `${label} có phương án phụ thuộc thứ tự; hệ thống trộn đề sẽ tự động khóa phương án câu này.`,
          q.id
        );
      }
    }

    if (q.type === 'true_false') {
      const subs = q.subItems ?? [];
      if (subs.length !== 4) {
        push('error', 'Câu Đúng/Sai', `${label} cần đủ 4 ý a), b), c), d).`, q.id);
      }
    }

    if (q.type === 'short_answer') {
      if (!q.shortAnswerValue || !q.shortAnswerValue.trim()) {
        push('error', 'Thiếu đáp án ngắn', `${label} chưa có giá trị đáp án số.`, q.id);
      }
      if (!q.roundingRule) {
        push('warning', 'Quy tắc làm tròn', `${label} nên ghi rõ quy tắc làm tròn (hàng đơn vị / hàng phần mười).`, q.id);
      }
      if (!q.shortAnswerUnit) {
        push('warning', 'Đơn vị tính', `${label} chưa khai báo rõ đơn vị kết quả.`, q.id);
      }
    }

    if (q.type === 'interactive') {
      push(
        'warning',
        'Xuất đề giấy',
        `${label} là câu hỏi tương tác trực tuyến; cần chuyển đổi hoặc thay thế trước khi in đề giấy.`,
        q.id
      );
    }

    if (q.dataTable && !q.dataTable.source) {
      push('warning', 'Nguồn số liệu', `${label} có bảng số liệu nhưng thiếu trích dẫn nguồn.`, q.id);
    }

    if (!q.solution || !q.solution.trim()) {
      push('suggestion', 'Lời giải chi tiết', `${label} chưa có phần giải thích chi tiết cho học sinh.`, q.id);
    }
  }

  actualPoints = Number(actualPoints.toFixed(2));
  if (Math.abs(actualPoints - config.totalPoints) > 0.05) {
    push(
      'error',
      'Tổng điểm',
      `Tổng điểm thực tế của đề (${actualPoints} điểm) khác tổng điểm thiết lập (${config.totalPoints} điểm).`
    );
  }

  // Matrix comparison
  const mSum = computeMatrixSummary(matrixRows, config);
  const actualMcq = questions.filter((q) => q.type === 'mcq').length;
  const actualTf = questions.filter((q) => q.type === 'true_false').length;
  const actualSa = questions.filter((q) => q.type === 'short_answer').length;
  const actualEs = questions.filter((q) => q.type === 'essay').length;

  let matrixMatch = true;
  if (matrixRows.length > 0) {
    if (actualMcq !== mSum.totalMcq.total) {
      matrixMatch = false;
      push('warning', 'Đối chiếu ma trận', `Số câu Nhiều lựa chọn thực tế (${actualMcq}) khác ma trận (${mSum.totalMcq.total}).`);
    }
    if (actualTf !== mSum.totalTfItems.totalQuestions) {
      matrixMatch = false;
      push('warning', 'Đối chiếu ma trận', `Số câu Đúng/Sai thực tế (${actualTf}) khác ma trận (${mSum.totalTfItems.totalQuestions}).`);
    }
    if (actualSa !== mSum.totalShort.total) {
      matrixMatch = false;
      push('warning', 'Đối chiếu ma trận', `Số câu Trả lời ngắn thực tế (${actualSa}) khác ma trận (${mSum.totalShort.total}).`);
    }
    if (actualEs !== mSum.totalEssay.total) {
      matrixMatch = false;
      push('warning', 'Đối chiếu ma trận', `Số câu Tự luận thực tế (${actualEs}) khác ma trận (${mSum.totalEssay.total}).`);
    }
  }

  // Variant check
  const staleVariants = variants.filter((v) => v.needsUpdate);
  if (staleVariants.length > 0) {
    push(
      'warning',
      'Mã đề đã trộn',
      `Có ${staleVariants.length} mã đề cần trộn lại vì đề gốc đã được chỉnh sửa sau lần trộn gần nhất.`
    );
  }

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const suggestions = issues.filter((i) => i.severity === 'suggestion');

  const status =
    errors.length > 0
      ? 'Có lỗi nghiêm trọng'
      : warnings.length > 0
        ? 'Cần rà soát'
        : 'Đạt kiểm tra tự động';

  return {
    status,
    errors,
    warnings,
    suggestions,
    stats: {
      questionCount: questions.length,
      expectedPoints: config.totalPoints,
      actualPoints,
      matrixMatch,
    },
    disclaimer:
      'Kiểm tra tự động xác minh cấu trúc, tổng điểm, trùng lặp và ánh xạ đáp án; giáo viên cần trực tiếp rà soát nội dung chuyên môn và tính chính xác lí thuyết trước khi sử dụng chính thức.',
  };
}
