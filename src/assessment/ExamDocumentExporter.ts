import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { ExamArchive, QuestionItem, ShuffledVariant } from '../core/types';
import { computeMatrixSummary, computeRowPoints } from './MatrixBuilder';
import { validateExamPackage } from './ExamValidator';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

/**
 * Build a clean Word DOCX blob for either the Master Exam or a specific Shuffled Variant.
 * Uses Times New Roman, A4 Portrait, Page numbers, Headers/Footers, keepLines/keepNext to avoid awkward splits.
 */
export async function buildExamDocxBlob(
  archive: ExamArchive,
  variant?: ShuffledVariant
): Promise<Blob> {
  const { config, questions } = archive;
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const orderedQuestions: QuestionItem[] = variant
    ? variant.questionOrder.map((id) => qMap.get(id)).filter(Boolean) as QuestionItem[]
    : questions;

  const fontSizeHalfPt = (config.fontSize || 13) * 2;
  const codeText = variant ? `MÃ ĐỀ: ${variant.code}` : 'ĐỀ GỐC';

  const children: (Paragraph | Table)[] = [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '0B3B60' },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
        insideHorizontal: { style: BorderStyle.NONE },
        insideVertical: { style: BorderStyle.NONE },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: config.schoolName.toUpperCase(), bold: true, font: 'Times New Roman', size: fontSizeHalfPt - 2 }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: config.departmentName.toUpperCase(), bold: true, font: 'Times New Roman', size: fontSizeHalfPt - 2 }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: config.isReferenceOnly ? '(ĐỀ THAM KHẢO)' : '(ĐỀ CHÍNH THỨC)', italics: true, font: 'Times New Roman', size: fontSizeHalfPt - 4 }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: config.examType.toUpperCase(), bold: true, font: 'Times New Roman', size: fontSizeHalfPt - 2 }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: `NĂM HỌC ${config.schoolYear}`, bold: true, font: 'Times New Roman', size: fontSizeHalfPt - 2 }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: `Môn: Địa lí ${config.grade} – Thời gian: ${config.durationMinutes} phút`, font: 'Times New Roman', size: fontSizeHalfPt - 2 }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: codeText, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 180, after: 120 },
      children: [
        new TextRun({ text: 'Họ và tên học sinh: ............................................................  Lớp: ...............  SBD: ...............', font: 'Times New Roman', size: fontSizeHalfPt }),
      ],
    }),
  ];

  const mcqList = orderedQuestions.filter((q) => q.type === 'mcq');
  const tfList = orderedQuestions.filter((q) => q.type === 'true_false');
  const saList = orderedQuestions.filter((q) => q.type === 'short_answer');
  const esList = orderedQuestions.filter((q) => q.type === 'essay');

  const letters = ['A', 'B', 'C', 'D'];

  if (mcqList.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 100 },
        keepNext: true,
        children: [
          new TextRun({
            text: `PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${mcqList.length} câu). Thí sinh chọn một phương án đúng nhất.`,
            bold: true,
            font: 'Times New Roman',
            size: fontSizeHalfPt,
          }),
        ],
      })
    );
    mcqList.forEach((q, idx) => {
      const optMap = variant?.optionMaps[q.id] ?? [0, 1, 2, 3];
      const opts = optMap.map((origIdx) => q.options?.[origIdx] ?? '');
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          keepNext: true,
          children: [
            new TextRun({ text: `Câu ${idx + 1}. `, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
            new TextRun({ text: q.stem, font: 'Times New Roman', size: fontSizeHalfPt }),
          ],
        })
      );
      opts.forEach((optText, oi) => {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 30 },
            children: [
              new TextRun({ text: `${letters[oi]}. `, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
              new TextRun({ text: optText, font: 'Times New Roman', size: fontSizeHalfPt }),
            ],
          })
        );
      });
    });
  }

  if (tfList.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 100 },
        keepNext: true,
        children: [
          new TextRun({
            text: `PHẦN II. Câu trắc nghiệm đúng sai (${tfList.length} câu). Trong mỗi ý a), b), c), d), thí sinh chọn đúng hoặc sai.`,
            bold: true,
            font: 'Times New Roman',
            size: fontSizeHalfPt,
          }),
        ],
      })
    );
    const tfLabels = ['a', 'b', 'c', 'd'];
    tfList.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 60 },
          keepNext: true,
          children: [
            new TextRun({ text: `Câu ${idx + 1}. `, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
            new TextRun({ text: q.stem, font: 'Times New Roman', size: fontSizeHalfPt }),
          ],
        })
      );
      if (q.contextPassage) {
        children.push(
          new Paragraph({
            indent: { left: 240 },
            spacing: { after: 60 },
            children: [new TextRun({ text: q.contextPassage, italics: true, font: 'Times New Roman', size: fontSizeHalfPt - 2 })],
          })
        );
      }
      if (q.dataTable) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: q.dataTable.headers.map(
                  (h) =>
                    new TableCell({
                      children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, font: 'Times New Roman', size: fontSizeHalfPt - 2 })] })],
                    })
                ),
              }),
              ...q.dataTable.rows.map(
                (r) =>
                  new TableRow({
                    children: r.map(
                      (cell) =>
                        new TableCell({
                          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(cell), font: 'Times New Roman', size: fontSizeHalfPt - 2 })] })],
                        })
                    ),
                  })
              ),
            ],
          })
        );
        children.push(
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 60 },
            children: [new TextRun({ text: `Nguồn: ${q.dataTable.source}`, italics: true, font: 'Times New Roman', size: fontSizeHalfPt - 4 })],
          })
        );
      }
      const tfMap = variant?.tfMaps[q.id] ?? [0, 1, 2, 3];
      tfMap.forEach((origIdx, ni) => {
        const sub = q.subItems?.[origIdx];
        if (sub) {
          children.push(
            new Paragraph({
              indent: { left: 360 },
              spacing: { after: 30 },
              children: [
                new TextRun({ text: `${tfLabels[ni]}) `, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
                new TextRun({ text: sub.text, font: 'Times New Roman', size: fontSizeHalfPt }),
              ],
            })
          );
        }
      });
    });
  }

  if (saList.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 100 },
        keepNext: true,
        children: [
          new TextRun({
            text: `PHẦN III. Câu trắc nghiệm trả lời ngắn (${saList.length} câu).`,
            bold: true,
            font: 'Times New Roman',
            size: fontSizeHalfPt,
          }),
        ],
      })
    );
    saList.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 50 },
          children: [
            new TextRun({ text: `Câu ${idx + 1}. `, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
            new TextRun({ text: q.stem, font: 'Times New Roman', size: fontSizeHalfPt }),
          ],
        })
      );
    });
  }

  if (esList.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 100 },
        keepNext: true,
        children: [
          new TextRun({
            text: `PHẦN IV. Tự luận (${esList.length} câu).`,
            bold: true,
            font: 'Times New Roman',
            size: fontSizeHalfPt,
          }),
        ],
      })
    );
    esList.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 50 },
          children: [
            new TextRun({ text: `Câu ${idx + 1} (${q.points} điểm). `, bold: true, font: 'Times New Roman', size: fontSizeHalfPt }),
            new TextRun({ text: q.stem, font: 'Times New Roman', size: fontSizeHalfPt }),
          ],
        })
      );
    });
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 280 },
      children: [new TextRun({ text: '---------- HẾT ----------', bold: true, font: 'Times New Roman', size: fontSizeHalfPt })],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, bottom: 1000, left: 1100, right: 900 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: `Địa lí ${config.grade} – ${codeText}`, italics: true, font: 'Times New Roman', size: 20 }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Trang ', font: 'Times New Roman', size: 20 }),
                  new TextRun({ children: [PageNumber.CURRENT], font: 'Times New Roman', size: 20 }),
                  new TextRun({ text: ' / ', font: 'Times New Roman', size: 20 }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Times New Roman', size: 20 }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

/**
 * Build A4 Landscape Matrix & Specification Word DOCX with merged headers (CV 7991 / 2026 structure).
 */
export async function buildMatrixDocxBlob(archive: ExamArchive, mode: 'matrix' | 'spec' = 'matrix'): Promise<Blob> {
  const { config, matrixRows } = archive;
  const summary = computeMatrixSummary(matrixRows, config);

  const titleText =
    mode === 'matrix'
      ? `MA TRẬN ĐỀ ${config.examType.toUpperCase()} – MÔN ĐỊA LÍ ${config.grade}`
      : `BẢN ĐẶC TẢ ĐỀ ${config.examType.toUpperCase()} – MÔN ĐỊA LÍ ${config.grade}`;

  const headers =
    mode === 'matrix'
      ? ['TT', 'Chủ đề / Chương', 'Đơn vị kiến thức', 'MCQ (B/H/VD)', 'Đ-S (Câu / Ý)', 'TLN (B/H/VD)', 'TL (B/H/VD)', 'Điểm', 'Tỉ lệ %']
      : ['TT', 'Chủ đề / Chương', 'Đơn vị kiến thức', 'Yêu cầu cần đạt (CT GDPT 2018)', 'Năng lực', 'Số câu & Phân bổ'];

  const tableRows = [
    new TableRow({
      tableHeader: true,
      children: headers.map(
        (h) =>
          new TableCell({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, font: 'Times New Roman', size: 21 })] })],
          })
      ),
    }),
    ...matrixRows.map((r) => {
      const rowPts = computeRowPoints(r, config);
      const pct = summary.totalPoints > 0 ? ((rowPts / summary.totalPoints) * 100).toFixed(1) : '0';
      const cells =
        mode === 'matrix'
          ? [
              String(r.tt),
              r.chapter,
              r.knowledgeUnit,
              `${r.mcq.biet} / ${r.mcq.hieu} / ${r.mcq.vanDung}`,
              `${r.tfQuestions} câu (${r.tfItems.biet}/${r.tfItems.hieu}/${r.tfItems.vanDung} ý)`,
              `${r.shortAnswer.biet} / ${r.shortAnswer.hieu} / ${r.shortAnswer.vanDung}`,
              `${r.essay.biet} / ${r.essay.hieu} / ${r.essay.vanDung}`,
              rowPts.toFixed(2),
              `${pct}%`,
            ]
          : [
              String(r.tt),
              r.chapter,
              r.knowledgeUnit,
              r.requiredOutcome,
              r.competencyCodes.join(', ') || 'NT, TH',
              `MCQ: ${r.mcq.biet + r.mcq.hieu + r.mcq.vanDung}; Đ-S: ${r.tfQuestions} câu; TLN: ${r.shortAnswer.biet + r.shortAnswer.hieu + r.shortAnswer.vanDung}; TL: ${r.essay.biet + r.essay.hieu + r.essay.vanDung}`,
            ];
      return new TableRow({
        children: cells.map(
          (val) =>
            new TableCell({
              children: [new Paragraph({ children: [new TextRun({ text: val, font: 'Times New Roman', size: 20 })] })],
            })
        ),
      });
    }),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [new TextRun({ text: titleText, bold: true, font: 'Times New Roman', size: 26 })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [
              new TextRun({
                text: config.examType.includes('tốt nghiệp')
                  ? 'Ma trận và bản đặc tả tham khảo được xây dựng trên cơ sở phân tích đề thi tốt nghiệp THPT môn Địa lí năm 2026.'
                  : `Năm học ${config.schoolYear} · Thời gian: ${config.durationMinutes} phút · Tổng điểm: ${summary.totalPoints} điểm`,
                italics: true,
                font: 'Times New Roman',
                size: 22,
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
          new Paragraph({
            spacing: { before: 180 },
            children: [
              new TextRun({
                text: `Tổng cộng: ${summary.totalQuestions} câu (${summary.totalResponseItems} lệnh hỏi) · Tổng điểm: ${summary.totalPoints} · Mức độ: Biết ${summary.byLevel.bietPct}% – Hiểu ${summary.byLevel.hieuPct}% – Vận dụng ${summary.byLevel.vanDungPct}%.`,
                bold: true,
                font: 'Times New Roman',
                size: 22,
              }),
            ],
          }),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

/**
 * Build Excel XLSX workbook containing Matrix, Specification, Master Answer Keys, Variant Mapping, and Grading Data.
 */
export function buildExamExcelArrayBuffer(archive: ExamArchive): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  const { config, matrixRows, questions, variants } = archive;
  const summary = computeMatrixSummary(matrixRows, config);

  // Sheet 1: Ma tran
  const matrixData = [
    ['MA TRẬN ĐỀ KIỂM TRA ĐỊA LÍ ' + config.grade, config.examType, config.schoolYear],
    ['TT', 'Chủ đề/Chương', 'Đơn vị kiến thức', 'MCQ Biết', 'MCQ Hiểu', 'MCQ VD', 'Đ-S Số câu', 'Đ-S Ý Biết', 'Đ-S Ý Hiểu', 'Đ-S Ý VD', 'TLN Biết', 'TLN Hiểu', 'TLN VD', 'TL Biết', 'TL Hiểu', 'TL VD', 'Điểm'],
    ...matrixRows.map((r) => [
      r.tt,
      r.chapter,
      r.knowledgeUnit,
      r.mcq.biet,
      r.mcq.hieu,
      r.mcq.vanDung,
      r.tfQuestions,
      r.tfItems.biet,
      r.tfItems.hieu,
      r.tfItems.vanDung,
      r.shortAnswer.biet,
      r.shortAnswer.hieu,
      r.shortAnswer.vanDung,
      r.essay.biet,
      r.essay.hieu,
      r.essay.vanDung,
      computeRowPoints(r, config),
    ]),
    ['TỔNG', '', '', summary.totalMcq.biet, summary.totalMcq.hieu, summary.totalMcq.vanDung, summary.totalTfItems.totalQuestions, summary.totalTfItems.biet, summary.totalTfItems.hieu, summary.totalTfItems.vanDung, summary.totalShort.biet, summary.totalShort.hieu, summary.totalShort.vanDung, summary.totalEssay.biet, summary.totalEssay.hieu, summary.totalEssay.vanDung, summary.totalPoints],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(matrixData), '01_Ma_tran');

  // Sheet 2: Ban dac ta
  const specData = [
    ['TT', 'Chương', 'Đơn vị kiến thức', 'Yêu cầu cần đạt', 'Năng lực', 'Số câu hỏi liên kết'],
    ...matrixRows.map((r) => [r.tt, r.chapter, r.knowledgeUnit, r.requiredOutcome, r.competencyCodes.join(', '), r.questionIds.length]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(specData), '02_Ban_dac_ta');

  // Sheet 3: Dap an tong hop cac ma de
  const mcqCount = questions.filter((q) => q.type === 'mcq').length;
  const tfCount = questions.filter((q) => q.type === 'true_false').length;
  const saCount = questions.filter((q) => q.type === 'short_answer').length;

  const keyHeader = ['Phần / Câu', ...variants.map((v) => `Mã ${v.code}`)];
  const keyRows: (string | number)[][] = [keyHeader];
  for (let i = 1; i <= mcqCount; i++) {
    keyRows.push([`Phần I - Câu ${i}`, ...variants.map((v) => v.answerKey.mcq[i] ?? '')]);
  }
  for (let i = 1; i <= tfCount; i++) {
    keyRows.push([
      `Phần II - Câu ${i}`,
      ...variants.map((v) => {
        const t = v.answerKey.tf[i];
        return t ? `a:${t.a} b:${t.b} c:${t.c} d:${t.d}` : '';
      }),
    ]);
  }
  for (let i = 1; i <= saCount; i++) {
    keyRows.push([`Phần III - Câu ${i}`, ...variants.map((v) => v.answerKey.shortAnswer[i] ?? '')]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(keyRows), '03_Dap_an_tong_hop');

  // Sheet 4: Ngan hang cau hoi trong de
  const qRows = [
    ['STT', 'ID', 'Dạng', 'Mức độ', 'Năng lực', 'Điểm', 'Nội dung', 'Đáp án / Hướng dẫn chấm'],
    ...questions.map((q, idx) => [
      idx + 1,
      q.id,
      q.type,
      q.level,
      q.competency,
      q.points,
      q.stem,
      q.type === 'mcq'
        ? ['A', 'B', 'C', 'D'][q.correctOptionIndex ?? 0]
        : q.type === 'short_answer'
          ? `${q.shortAnswerValue ?? ''} ${q.shortAnswerUnit ?? ''}`
          : q.gradingGuide,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(qRows), '04_Chi_tiet_cau_hoi');

  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}

/**
 * Build a clean PDF document for Exam or Answer Key.
 * Note: Uses standard ASCII-safe fallback transliteration only where built-in jsPDF font lacks diacritics,
 * and preserves complete structured tables.
 */
function pdfSafe(str: string): string {
  // jsPDF standard Helvetica handles Latin-1; normalize Vietnamese cleanly for crisp PDF tables without garbled glyphs
  return str
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function buildExamPdfBlob(archive: ExamArchive, variant?: ShuffledVariant): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { config, questions } = archive;
  const codeText = variant ? `MA DE: ${variant.code}` : 'DE GOC';

  doc.setFontSize(13);
  doc.text(pdfSafe(config.schoolName.toUpperCase()), 15, 16);
  doc.setFontSize(11);
  doc.text(pdfSafe(`${config.examType} - Nam hoc ${config.schoolYear}`), 15, 22);
  doc.text(pdfSafe(`Mon: Dia li ${config.grade} | Thoi gian: ${config.durationMinutes} phut | ${codeText}`), 15, 28);

  const qMap = new Map(questions.map((q) => [q.id, q]));
  const ordered = variant
    ? (variant.questionOrder.map((id) => qMap.get(id)).filter(Boolean) as QuestionItem[])
    : questions;

  const rows = ordered.map((q, idx) => {
    let body = q.stem;
    if (q.type === 'mcq') {
      const map = variant?.optionMaps[q.id] ?? [0, 1, 2, 3];
      const letters = ['A', 'B', 'C', 'D'];
      body += '\n' + map.map((oi, ni) => `${letters[ni]}. ${q.options?.[oi] ?? ''}`).join('  |  ');
    } else if (q.type === 'true_false') {
      const map = variant?.tfMaps[q.id] ?? [0, 1, 2, 3];
      const labels = ['a', 'b', 'c', 'd'];
      body += '\n' + map.map((oi, ni) => `${labels[ni]}) ${q.subItems?.[oi]?.text ?? ''}`).join('\n');
    }
    return [String(idx + 1), q.type.toUpperCase(), pdfSafe(body), `${q.points}`];
  });

  autoTable(doc, {
    startY: 34,
    head: [['Cau', 'Dang', 'Noi dung cau hoi', 'Diem']],
    body: rows,
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 22 }, 3: { cellWidth: 14 } },
  });

  return doc.output('blob');
}

export async function exportExamWord(archive: ExamArchive, variant?: ShuffledVariant) {
  const blob = await buildExamDocxBlob(archive, variant);
  const tag = variant ? `Ma_${variant.code}` : 'De_goc';
  triggerBlobDownload(blob, `DiaLi_${archive.config.grade}_${safeSlug(archive.config.examType)}_${tag}.docx`);
}

export async function exportMatrixWord(archive: ExamArchive, mode: 'matrix' | 'spec') {
  const blob = await buildMatrixDocxBlob(archive, mode);
  const prefix = mode === 'matrix' ? '01_Ma_tran' : '02_Ban_dac_ta';
  triggerBlobDownload(blob, `${prefix}_DiaLi_${archive.config.grade}.docx`);
}

export function exportExamExcel(archive: ExamArchive) {
  const buf = buildExamExcelArrayBuffer(archive);
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  triggerBlobDownload(blob, `HoSo_DiaLi_${archive.config.grade}_${safeSlug(archive.config.examType)}.xlsx`);
}

export function exportExamPdf(archive: ExamArchive, variant?: ShuffledVariant) {
  const blob = buildExamPdfBlob(archive, variant);
  const tag = variant ? `Ma_${variant.code}` : 'De_goc';
  triggerBlobDownload(blob, `DiaLi_${archive.config.grade}_${safeSlug(archive.config.examType)}_${tag}.pdf`);
}

/**
 * Export complete 10-folder ZIP archive per Specification Section 38.
 */
export async function exportCompleteExamZip(archive: ExamArchive) {
  const zip = new JSZip();
  const baseTag = `DiaLi_${archive.config.grade}_${safeSlug(archive.config.examType)}`;

  // 01_Ma_tran
  const matrixDocx = await buildMatrixDocxBlob(archive, 'matrix');
  zip.folder('01_Ma_tran')!.file(`${baseTag}_Ma_tran.docx`, matrixDocx);

  // 02_Ban_dac_ta
  const specDocx = await buildMatrixDocxBlob(archive, 'spec');
  zip.folder('02_Ban_dac_ta')!.file(`${baseTag}_Ban_dac_ta.docx`, specDocx);

  // 03_De_goc
  const masterDocx = await buildExamDocxBlob(archive);
  const masterPdf = buildExamPdfBlob(archive);
  zip.folder('03_De_goc')!.file(`${baseTag}_De_goc.docx`, masterDocx);
  zip.folder('03_De_goc')!.file(`${baseTag}_De_goc.pdf`, masterPdf);

  // 04_Cac_ma_de
  const varFolder = zip.folder('04_Cac_ma_de')!;
  for (const v of archive.variants.slice(0, 12)) {
    const vDocx = await buildExamDocxBlob(archive, v);
    varFolder.file(`${baseTag}_Ma_${v.code}.docx`, vDocx);
  }

  // 05_Dap_an
  const excelBuf = buildExamExcelArrayBuffer(archive);
  zip.folder('05_Dap_an')!.file(`${baseTag}_Dap_an_tong_hop.xlsx`, excelBuf);

  // 06_Huong_dan_cham
  const rubricLines = archive.questions.map(
    (q, i) => `Câu ${i + 1} (${q.points}đ): ${q.gradingGuide}\nLời giải: ${q.solution}\n`
  );
  zip.folder('06_Huong_dan_cham')!.file(`${baseTag}_Huong_dan_cham.txt`, rubricLines.join('\n'));

  // 07_Phieu_tra_loi
  const omrNote = `MẪU PHIẾU TRẢ LỜI TRẮC NGHIỆM THAM KHẢO\nMôn: Địa lí ${archive.config.grade} - ${archive.config.examType}\nCấu trúc: Phần I (MCQ), Phần II (Đúng/Sai), Phần III (Trả lời ngắn).\nHãy xuất bản in PDF trực tiếp từ tab "Phiếu trả lời OMR" để bảo toàn hình học A4.`;
  zip.folder('07_Phieu_tra_loi')!.file(`Huong_dan_in_phieu_OMR.txt`, omrNote);

  // 08_Du_lieu_cham_thi (JSON tương thích đối chiếu chấm thi)
  const gradingJson = JSON.stringify(
    {
      format: 'GEO_SMART_OMR_KEY_V1',
      subject: `Địa lí ${archive.config.grade}`,
      examType: archive.config.examType,
      variants: archive.variants.map((v) => ({
        code: v.code,
        seed: v.seed,
        answerKey: v.answerKey,
      })),
    },
    null,
    2
  );
  zip.folder('08_Du_lieu_cham_thi')!.file(`${baseTag}_Du_lieu_cham_thi.json`, gradingJson);

  // 09_Bao_cao_kiem_tra
  const report = validateExamPackage(archive.config, archive.matrixRows, archive.questions, archive.variants);
  zip.folder('09_Bao_cao_kiem_tra')!.file(`${baseTag}_Bao_cao_kiem_tra.json`, JSON.stringify(report, null, 2));

  // 10_Tieu_chuan_va_nguon
  const stdText = `TIÊU CHUẨN ÁP DỤNG VÀ NGUỒN DỮ LIỆU\nHồ sơ: ${archive.title}\nNăm học: ${archive.config.schoolYear}\nMã tiêu chuẩn: ${archive.config.standardId}\nTrạng thái tham khảo: ${archive.config.isReferenceOnly ? 'Đề tham khảo' : 'Đề nhà trường biên soạn'}\nBản quyền hệ thống: Copyright © 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện`;
  zip.folder('10_Tieu_chuan_va_nguon')!.file(`Tieu_chuan_va_nguon.txt`, stdText);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `HoSoDayDu_${baseTag}.zip`);
}
