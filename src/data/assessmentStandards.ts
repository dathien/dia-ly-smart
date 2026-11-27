import { AssessmentStandard } from '../core/types';

/**
 * AssessmentStandardRegistry & ExamFormatRegistry
 * Quản lí minh bạch các văn bản pháp quy, mẫu ma trận, bản đặc tả và cấu trúc đề
 * áp dụng cho năm học 2026–2027 và kì thi Tốt nghiệp THPT năm 2026.
 * Tuyệt đối không gán nhãn "chính thức" cho tài liệu chưa đối chiếu văn bản gốc.
 */
export const INITIAL_ASSESSMENT_STANDARDS: AssessmentStandard[] = [
  {
    id: 'std-cv7991-2024',
    code: 'CV-7991-GDTrH',
    name: 'Hướng dẫn xây dựng ma trận, bản đặc tả và đề kiểm tra định kì (Công văn 7991)',
    documentNumber: '7991/BGDĐT-GDTrH',
    issuedDate: '2024-12-17',
    effectiveDate: '2024-12-17',
    schoolYear: '2025–2026 & tham chiếu 2026–2027',
    grades: [10, 11, 12],
    examType: 'Kiểm tra định kì (Giữa kì, Cuối kì)',
    locality: 'Toàn quốc (Bộ GD&ĐT)',
    structureSummary:
      'Tỉ lệ tham khảo: Trắc nghiệm khách quan ~70% (Nhiều lựa chọn 30%, Đúng–Sai 20%, Trả lời ngắn 20%) + Tự luận ~30%. Mức độ tham khảo: Biết 40% – Hiểu 30% – Vận dụng 30%. Linh hoạt điều chỉnh theo kế hoạch Sở GD&ĐT và nhà trường.',
    matrixTemplateName: 'Phụ lục 1 – Khung ma trận đề kiểm tra định kì (CV 7991)',
    specTemplateName: 'Phụ lục 2 – Khung bản đặc tả đề kiểm tra định kì (CV 7991)',
    scoringRules:
      'Nhiều lựa chọn: 0,25 đ/câu; Đúng–Sai: quy tắc phi tuyến (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ) hoặc phân bổ quy ước theo hướng dẫn tổ chuyên môn; Trả lời ngắn & Tự luận theo thang điểm chi tiết.',
    sourceUrl: 'https://moet.gov.vn/',
    verifiedDate: '2026-01-15',
    status: 'Đang có hiệu lực',
    notes:
      'Làm khung tham chiếu chuẩn cho kiểm tra giữa kì và cuối kì. Cho phép giáo viên điều chỉnh tỉ lệ phù hợp văn bản hướng dẫn mới nhất của Sở GD&ĐT địa phương.',
  },
  {
    id: 'std-tt22-2021',
    code: 'TT-22-2021',
    name: 'Quy định về đánh giá học sinh trung học cơ sở và học sinh trung học phổ thông',
    documentNumber: '22/2021/TT-BGDĐT',
    issuedDate: '2021-07-20',
    effectiveDate: '2021-09-05',
    schoolYear: 'Áp dụng hiện hành',
    grades: [10, 11, 12],
    examType: 'Kiểm tra thường xuyên và định kì',
    locality: 'Toàn quốc (Bộ GD&ĐT)',
    structureSummary:
      'Quy định hình thức kiểm tra thường xuyên (miệng, viết, thực hành, dự án học tập) và định kì (giữa kì, cuối kì) đánh giá theo năng lực và phẩm chất CT GDPT 2018.',
    matrixTemplateName: 'Áp dụng kết hợp khung CV 7991',
    specTemplateName: 'Áp dụng kết hợp khung CV 7991',
    scoringRules: 'Thang điểm 10, đánh giá bằng điểm số kết hợp nhận xét.',
    sourceUrl: 'https://vbpl.vn/',
    verifiedDate: '2026-01-15',
    status: 'Đang có hiệu lực',
    notes: 'Cơ sở pháp lí cốt lõi về kiểm tra, đánh giá học sinh THPT theo Chương trình GDPT 2018.',
  },
  {
    id: 'std-thpt-2026-ref',
    code: 'THPT-2026-DL',
    name: 'Cấu trúc tham chiếu đề thi Tốt nghiệp THPT môn Địa lí định hướng năm 2026',
    documentNumber: 'QĐ cấu trúc định dạng đề thi TN THPT từ năm 2025 & tham chiếu 2026',
    issuedDate: '2024-12-29',
    effectiveDate: '2025-01-01',
    schoolYear: '2025–2026 & 2026–2027',
    grades: [12],
    examType: 'Đề ôn thi / thi thử Tốt nghiệp THPT 2026',
    locality: 'Toàn quốc (Bộ GD&ĐT)',
    structureSummary:
      'Thời gian 50 phút · Tổng 10 điểm · 28 câu (40 lệnh hỏi): Phần I (18 câu MCQ × 0,25 = 4,5đ) · Phần II (4 câu Đúng/Sai × 4 ý = 16 ý, tối đa 4,0đ) · Phần III (6 câu Trả lời ngắn × 0,25 = 1,5đ).',
    matrixTemplateName: 'Ma trận tham khảo phân tích đề thi TN THPT 2026',
    specTemplateName: 'Bản đặc tả tham khảo phân tích đề thi TN THPT 2026',
    scoringRules:
      'Phần I: 0,25đ/câu. Phần II (phi tuyến): 0 ý = 0đ; 1 ý = 0,10đ; 2 ý = 0,25đ; 3 ý = 0,50đ; 4 ý = 1,00đ. Phần III: 0,25đ/câu (tối đa 4 kí tự gồm số, dấu trừ, dấu phẩy thập phân).',
    sourceUrl: 'https://moet.gov.vn/',
    verifiedDate: '2026-06-30',
    status: 'Tham khảo năm 2026',
    notes:
      'Ma trận và bản đặc tả tham khảo được xây dựng trên cơ sở định dạng đề thi tốt nghiệp THPT môn Địa lí. Giáo viên có thể tải lên đề thi chính thức & đáp án năm 2026 bản gốc để xác minh nâng cấp trạng thái chính thức.',
  },
  {
    id: 'std-tt89-2026-pending',
    code: 'TT-89-2026-CHECK',
    name: 'Rà soát văn bản tham chiếu: Thông tư 89/2026/TT-BGDĐT (Cần đối chiếu bản gốc)',
    documentNumber: '89/2026/TT-BGDĐT (Chưa đối chiếu văn bản gốc)',
    issuedDate: 'Chờ xác minh',
    effectiveDate: 'Chờ xác minh',
    schoolYear: '2026–2027',
    grades: [10, 11, 12],
    examType: 'Kiểm tra, đánh giá (Chờ xác minh)',
    locality: 'Bộ GD&ĐT',
    structureSummary:
      'Chưa áp dụng tự động. Theo nguyên tắc minh bạch, chỉ kích hoạt nội dung, số hiệu và ngày hiệu lực sau khi giáo viên đối chiếu và tải bản gốc từ moet.gov.vn / vbpl.vn / vanban.chinhphu.vn.',
    matrixTemplateName: 'Chờ xác minh văn bản gốc',
    specTemplateName: 'Chờ xác minh văn bản gốc',
    scoringRules: 'Chưa áp dụng cho đến khi được xác minh.',
    sourceUrl: 'https://vanban.chinhphu.vn/',
    verifiedDate: 'Chưa xác minh',
    status: 'Chờ xác minh văn bản gốc',
    notes:
      'Văn bản được nêu trong tài liệu tham chiếu cần rà soát. Hãy dùng nút "Tải văn bản gốc để xác minh" trong mục Tiêu chuẩn để cập nhật chính xác.',
  },
];

export interface ExamFormatPreset {
  id: string;
  label: string;
  examType:
    | 'Kiểm tra thường xuyên'
    | 'Kiểm tra giữa học kì I'
    | 'Kiểm tra cuối học kì I'
    | 'Kiểm tra giữa học kì II'
    | 'Kiểm tra cuối học kì II'
    | 'Đề ôn thi tốt nghiệp THPT 2026'
    | 'Đề tùy chỉnh';
  durationMinutes: number;
  mcqCount: number;
  tfCount: number;
  shortAnswerCount: number;
  essayCount: number;
  mcqPointsEach: number;
  tfMaxPointsEach: number;
  shortAnswerPointsEach: number;
  essayTotalPoints: number;
  standardId: string;
  description: string;
}

export const EXAM_FORMAT_REGISTRY: ExamFormatPreset[] = [
  {
    id: 'fmt-periodic-cv7991',
    label: 'Kiểm tra định kì chuẩn CV 7991 (45 phút · 10 điểm)',
    examType: 'Kiểm tra giữa học kì I',
    durationMinutes: 45,
    mcqCount: 12,
    tfCount: 2,
    shortAnswerCount: 4,
    essayCount: 2,
    mcqPointsEach: 0.25,
    tfMaxPointsEach: 1.0,
    shortAnswerPointsEach: 0.5,
    essayTotalPoints: 3.0,
    standardId: 'std-cv7991-2024',
    description: '12 MCQ (3,0đ) + 2 Đúng/Sai 8 ý (2,0đ) + 4 Trả lời ngắn (2,0đ) + 2 Tự luận (3,0đ) = 10,0 điểm.',
  },
  {
    id: 'fmt-thpt-2026',
    label: 'Đề định hướng Tốt nghiệp THPT 2026 (50 phút · 28 câu · 40 lệnh hỏi)',
    examType: 'Đề ôn thi tốt nghiệp THPT 2026',
    durationMinutes: 50,
    mcqCount: 18,
    tfCount: 4,
    shortAnswerCount: 6,
    essayCount: 0,
    mcqPointsEach: 0.25,
    tfMaxPointsEach: 1.0,
    shortAnswerPointsEach: 0.25,
    essayTotalPoints: 0,
    standardId: 'std-thpt-2026-ref',
    description: 'Phần I: 18 MCQ (4,5đ) · Phần II: 4 Đúng/Sai 16 ý phi tuyến (4,0đ) · Phần III: 6 Trả lời ngắn (1,5đ).',
  },
  {
    id: 'fmt-quick-15m',
    label: 'Kiểm tra thường xuyên 15 phút (10 điểm)',
    examType: 'Kiểm tra thường xuyên',
    durationMinutes: 15,
    mcqCount: 8,
    tfCount: 1,
    shortAnswerCount: 2,
    essayCount: 0,
    mcqPointsEach: 0.5,
    tfMaxPointsEach: 2.0,
    shortAnswerPointsEach: 2.0,
    essayTotalPoints: 0,
    standardId: 'std-tt22-2021',
    description: '8 MCQ (4,0đ) + 1 Đúng/Sai (2,0đ) + 2 Trả lời ngắn (4,0đ) = 10,0 điểm.',
  },
];

export function scoreTrueFalseNonlinear(correctSubItems: number, maxPoints = 1.0): number {
  const ratioMap: Record<number, number> = {
    0: 0,
    1: 0.1,
    2: 0.25,
    3: 0.5,
    4: 1.0,
  };
  const ratio = ratioMap[Math.max(0, Math.min(4, correctSubItems))] ?? 0;
  return Number((ratio * maxPoints).toFixed(2));
}
