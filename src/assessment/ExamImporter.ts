import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { GradeLevel, QuestionItem } from '../core/types';

export interface ImportExamResult {
  questions: QuestionItem[];
  warnings: string[];
  rawTextPreview: string;
}

/**
 * ExamImporter (Method 4)
 * Parses plain text, Word (.docx via mammoth), and Excel/CSV (.xlsx/.csv via SheetJS)
 * into structured QuestionItem objects without auto-confirming unverified answers.
 */
export function parseTextToQuestions(text: string, grade: GradeLevel = 12): ImportExamResult {
  const warnings: string[] = [];
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) {
    return { questions: [], warnings: ['Nội dung nhập vào đang trống.'], rawTextPreview: '' };
  }

  // Split blocks by "Câu 1." or "Câu 1:"
  const blocks = cleaned.split(/(?=(?:^|\n)Câu\s+\d+\s*[.:])/i).filter((b) => b.trim().length > 0);
  const questions: QuestionItem[] = [];
  const now = new Date().toISOString();

  blocks.forEach((block, idx) => {
    const trimmed = block.trim();
    const withoutPrefix = trimmed.replace(/^Câu\s+\d+\s*[.:]\s*/i, '');
    const lines = withoutPrefix
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    // Detect True/False (a), b), c), d))
    const tfMatches = lines.filter((l) => /^[a-d]\)\s+/i.test(l));
    // Detect MCQ (A., B., C., D.)
    const mcqMatches = lines.filter((l) => /^[A-D][.)]\s+/.test(l));

    if (tfMatches.length >= 4) {
      const stemLines = lines.filter((l) => !/^[a-d]\)\s+/i.test(l));
      const subItems = tfMatches.slice(0, 4).map((line, si) => {
        const label = (['a', 'b', 'c', 'd'][si] as 'a' | 'b' | 'c' | 'd');
        const hasTrueTag = /\(Đ\)|\[Đ\]|Đúng$/i.test(line);
        const textClean = line
          .replace(/^[a-d]\)\s+/i, '')
          .replace(/\((Đ|S)\)|\[(Đ|S)\]/gi, '')
          .trim();
        return {
          id: `imp-tf-${Date.now()}-${idx}-${si}`,
          label,
          text: textClean,
          isCorrect: hasTrueTag,
          level: 'Hiểu' as const,
        };
      });
      warnings.push(`Câu ${idx + 1} (Đúng/Sai): Vui lòng kiểm tra và xác nhận lại đáp án Đúng/Sai của từng ý.`);
      questions.push({
        id: `imp-${Date.now()}-${idx + 1}`,
        grade,
        textbookSeries: 'Nhập từ tài liệu ngoài',
        chapter: 'Nội dung nhập vào',
        lesson: 'Chưa phân bài',
        topic: 'Nhập từ tệp',
        knowledgeUnit: 'Chờ gắn đơn vị kiến thức',
        requiredOutcome: 'Chờ liên kết yêu cầu cần đạt',
        level: 'Hiểu',
        competency: 'Nhận thức khoa học địa lí',
        type: 'true_false',
        stem: stemLines.join(' ') || `Câu hỏi Đúng/Sai số ${idx + 1}`,
        subItems,
        solution: '',
        gradingGuide: 'Chấm phi tuyến 0,1 / 0,25 / 0,5 / 1,0 điểm.',
        points: 1.0,
        source: 'Tệp nhập bởi giáo viên',
        dataYear: '2026',
        originType: 'Tự biên soạn',
        reviewStatus: 'Chờ duyệt',
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    } else if (mcqMatches.length >= 4) {
      const stemLines = lines.filter((l) => !/^[A-D][.)]\s+/.test(l) && !/^Đáp án/i.test(l));
      const ansLine = lines.find((l) => /^Đáp án/i.test(l));
      let correctIdx = 0;
      if (ansLine) {
        const m = ansLine.match(/[A-D]/i);
        if (m) correctIdx = ['A', 'B', 'C', 'D'].indexOf(m[0].toUpperCase());
      } else {
        warnings.push(`Câu ${idx + 1}: Không tìm thấy dòng "Đáp án:", tạm đặt phương án A — cần giáo viên xác nhận.`);
      }
      const options = mcqMatches.slice(0, 4).map((l) => l.replace(/^[A-D][.)]\s+/, '').trim());
      questions.push({
        id: `imp-${Date.now()}-${idx + 1}`,
        grade,
        textbookSeries: 'Nhập từ tài liệu ngoài',
        chapter: 'Nội dung nhập vào',
        lesson: 'Chưa phân bài',
        topic: 'Nhập từ tệp',
        knowledgeUnit: 'Chờ gắn đơn vị kiến thức',
        requiredOutcome: 'Chờ liên kết yêu cầu cần đạt',
        level: 'Biết',
        competency: 'Nhận thức khoa học địa lí',
        type: 'mcq',
        stem: stemLines.join(' ') || `Câu hỏi trắc nghiệm số ${idx + 1}`,
        options,
        correctOptionIndex: Math.max(0, correctIdx),
        solution: '',
        gradingGuide: 'Chọn đúng phương án được 0,25 điểm.',
        points: 0.25,
        source: 'Tệp nhập bởi giáo viên',
        dataYear: '2026',
        originType: 'Tự biên soạn',
        reviewStatus: 'Chờ duyệt',
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      const ansLine = lines.find((l) => /^Đáp án/i.test(l));
      const val = ansLine ? ansLine.replace(/^Đáp án\s*[:.]?\s*/i, '').trim() : '';
      questions.push({
        id: `imp-${Date.now()}-${idx + 1}`,
        grade,
        textbookSeries: 'Nhập từ tài liệu ngoài',
        chapter: 'Nội dung nhập vào',
        lesson: 'Chưa phân bài',
        topic: 'Nhập từ tệp',
        knowledgeUnit: 'Chờ gắn đơn vị kiến thức',
        requiredOutcome: 'Chờ liên kết yêu cầu cần đạt',
        level: 'Vận dụng',
        competency: 'Vận dụng kiến thức, kĩ năng đã học',
        type: val && val.length <= 12 ? 'short_answer' : 'essay',
        stem: lines.filter((l) => !/^Đáp án/i.test(l)).join(' '),
        shortAnswerValue: val && val.length <= 12 ? val : undefined,
        solution: '',
        gradingGuide: 'Giáo viên bổ sung thang điểm và hướng dẫn chấm.',
        points: val && val.length <= 12 ? 0.25 : 1.5,
        source: 'Tệp nhập bởi giáo viên',
        dataYear: '2026',
        originType: 'Tự biên soạn',
        reviewStatus: 'Chờ duyệt',
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    }
  });

  if (questions.length === 0) {
    warnings.push('Không nhận diện được mẫu "Câu 1." trong văn bản. Hãy định dạng mỗi câu bắt đầu bằng "Câu 1.", phương án A. B. C. D.');
  }

  return {
    questions,
    warnings,
    rawTextPreview: cleaned.slice(0, 1200),
  };
}

export async function importExamFile(file: File, grade: GradeLevel = 12): Promise<ImportExamResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    const parsed = parseTextToQuestions(res.value, grade);
    if (res.messages.length > 0) {
      parsed.warnings.unshift('Lưu ý khi đọc Word DOCX: công thức hoặc hình ảnh phức tạp cần rà soát lại sau khi nhập.');
    }
    return parsed;
  }

  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    const arrayBuffer = await file.arrayBuffer();
    const wb = XLSX.read(arrayBuffer, { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
    const now = new Date().toISOString();
    const questions: QuestionItem[] = rows.map((r, i) => {
      const stem = String(r['Nội dung'] ?? r['Câu hỏi'] ?? r['stem'] ?? '').trim();
      const optA = String(r['A'] ?? r['PA_A'] ?? '').trim();
      const optB = String(r['B'] ?? r['PA_B'] ?? '').trim();
      const optC = String(r['C'] ?? r['PA_C'] ?? '').trim();
      const optD = String(r['D'] ?? r['PA_D'] ?? '').trim();
      const ans = String(r['Đáp án'] ?? r['Answer'] ?? 'A').trim().toUpperCase();
      const isMcq = Boolean(optA && optB);
      return {
        id: `xlsx-${Date.now()}-${i + 1}`,
        grade,
        textbookSeries: 'Nhập từ Excel/CSV',
        chapter: String(r['Chương'] ?? 'Nội dung nhập Excel'),
        lesson: String(r['Bài'] ?? 'Chưa phân bài'),
        topic: String(r['Chủ đề'] ?? 'Tổng hợp'),
        knowledgeUnit: String(r['Đơn vị kiến thức'] ?? 'Chờ gắn đơn vị kiến thức'),
        requiredOutcome: String(r['Yêu cầu cần đạt'] ?? 'Chờ liên kết yêu cầu cần đạt'),
        level: (['Biết', 'Hiểu', 'Vận dụng'].includes(String(r['Mức độ']))
          ? String(r['Mức độ'])
          : 'Biết') as QuestionItem['level'],
        competency: 'Nhận thức khoa học địa lí',
        type: isMcq ? 'mcq' : 'short_answer',
        stem: stem || `Câu hỏi nhập từ dòng ${i + 2}`,
        options: isMcq ? [optA, optB, optC || 'Phương án C', optD || 'Phương án D'] : undefined,
        correctOptionIndex: isMcq ? Math.max(0, ['A', 'B', 'C', 'D'].indexOf(ans)) : undefined,
        shortAnswerValue: !isMcq ? ans : undefined,
        solution: String(r['Lời giải'] ?? ''),
        gradingGuide: 'Cần giáo viên kiểm tra trước khi xuất bản.',
        points: Number(r['Điểm']) || 0.25,
        source: `Tệp ${file.name}`,
        dataYear: '2026',
        originType: 'Tự biên soạn',
        reviewStatus: 'Chờ duyệt',
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      };
    });
    return {
      questions,
      warnings:
        questions.length > 0
          ? ['Đã nhập từ Excel/CSV. Vui lòng rà soát đáp án, mức độ và yêu cầu cần đạt trước khi xác nhận.']
          : ['Không đọc được dòng câu hỏi hợp lệ. Các cột gợi ý: Nội dung, A, B, C, D, Đáp án, Mức độ, Chương.'],
      rawTextPreview: `Đã đọc ${rows.length} dòng từ bảng tính ${file.name}`,
    };
  }

  if (ext === 'pdf') {
    return {
      questions: [],
      warnings: [
        'Tệp PDF (đặc biệt PDF scan hoặc nhiều cột) có thể sai lệch bố cục khi tách tự động. Hãy sao chép văn bản từ PDF và dán vào ô Văn bản bên dưới để kiểm soát chính xác từng câu.',
      ],
      rawTextPreview: `Tệp PDF đã chọn: ${file.name} (${Math.round(file.size / 1024)} KB)`,
    };
  }

  const txt = await file.text();
  return parseTextToQuestions(txt, grade);
}
