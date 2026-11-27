import { ExamConfig, MatrixRow, QuestionItem } from '../core/types';

export interface MatrixSummary {
  totalMcq: { biet: number; hieu: number; vanDung: number; total: number; points: number };
  totalTfItems: { biet: number; hieu: number; vanDung: number; totalItems: number; totalQuestions: number; points: number };
  totalShort: { biet: number; hieu: number; vanDung: number; total: number; points: number };
  totalEssay: { biet: number; hieu: number; vanDung: number; total: number; points: number };
  byLevel: {
    bietCount: number;
    hieuCount: number;
    vanDungCount: number;
    bietPoints: number;
    hieuPoints: number;
    vanDungPoints: number;
    bietPct: number;
    hieuPct: number;
    vanDungPct: number;
  };
  totalQuestions: number;
  totalResponseItems: number;
  totalPoints: number;
  warnings: string[];
}

export function getScoringWeights(config: ExamConfig) {
  const isThpt = config.examType.includes('tốt nghiệp');
  if (isThpt) {
    return {
      mcqPoint: 0.25,
      tfQuestionPoint: 1.0,
      tfItemNominalPoint: 0.25, // Quy ước phân bổ ma trận (khác chấm phi tuyến 0.1/0.25/0.5/1.0)
      shortPoint: 0.25,
      essayPoint: 0,
    };
  }
  return {
    mcqPoint: 0.25,
    tfQuestionPoint: 1.0,
    tfItemNominalPoint: 0.25,
    shortPoint: 0.5,
    essayPoint: 1.5,
  };
}

export function computeMatrixSummary(rows: MatrixRow[], config: ExamConfig): MatrixSummary {
  const w = getScoringWeights(config);
  const totalMcq = { biet: 0, hieu: 0, vanDung: 0, total: 0, points: 0 };
  const totalTfItems = { biet: 0, hieu: 0, vanDung: 0, totalItems: 0, totalQuestions: 0, points: 0 };
  const totalShort = { biet: 0, hieu: 0, vanDung: 0, total: 0, points: 0 };
  const totalEssay = { biet: 0, hieu: 0, vanDung: 0, total: 0, points: 0 };

  for (const r of rows) {
    totalMcq.biet += r.mcq.biet;
    totalMcq.hieu += r.mcq.hieu;
    totalMcq.vanDung += r.mcq.vanDung;

    totalTfItems.biet += r.tfItems.biet;
    totalTfItems.hieu += r.tfItems.hieu;
    totalTfItems.vanDung += r.tfItems.vanDung;
    totalTfItems.totalQuestions += r.tfQuestions;

    totalShort.biet += r.shortAnswer.biet;
    totalShort.hieu += r.shortAnswer.hieu;
    totalShort.vanDung += r.shortAnswer.vanDung;

    totalEssay.biet += r.essay.biet;
    totalEssay.hieu += r.essay.hieu;
    totalEssay.vanDung += r.essay.vanDung;
  }

  totalMcq.total = totalMcq.biet + totalMcq.hieu + totalMcq.vanDung;
  totalMcq.points = Number((totalMcq.total * w.mcqPoint).toFixed(2));

  totalTfItems.totalItems = totalTfItems.biet + totalTfItems.hieu + totalTfItems.vanDung;
  totalTfItems.points = Number((totalTfItems.totalQuestions * w.tfQuestionPoint).toFixed(2));

  totalShort.total = totalShort.biet + totalShort.hieu + totalShort.vanDung;
  totalShort.points = Number((totalShort.total * w.shortPoint).toFixed(2));

  totalEssay.total = totalEssay.biet + totalEssay.hieu + totalEssay.vanDung;
  totalEssay.points = Number((totalEssay.total * w.essayPoint).toFixed(2));

  const bietPoints = Number(
    (
      totalMcq.biet * w.mcqPoint +
      totalTfItems.biet * w.tfItemNominalPoint +
      totalShort.biet * w.shortPoint +
      totalEssay.biet * w.essayPoint
    ).toFixed(2)
  );
  const hieuPoints = Number(
    (
      totalMcq.hieu * w.mcqPoint +
      totalTfItems.hieu * w.tfItemNominalPoint +
      totalShort.hieu * w.shortPoint +
      totalEssay.hieu * w.essayPoint
    ).toFixed(2)
  );
  const vanDungPoints = Number(
    (
      totalMcq.vanDung * w.mcqPoint +
      totalTfItems.vanDung * w.tfItemNominalPoint +
      totalShort.vanDung * w.shortPoint +
      totalEssay.vanDung * w.essayPoint
    ).toFixed(2)
  );

  const totalPoints = Number(
    (totalMcq.points + totalTfItems.points + totalShort.points + totalEssay.points).toFixed(2)
  );

  const denom = totalPoints > 0 ? totalPoints : 1;
  const bietPct = Number(((bietPoints / denom) * 100).toFixed(1));
  const hieuPct = Number(((hieuPoints / denom) * 100).toFixed(1));
  const vanDungPct = Number(((vanDungPoints / denom) * 100).toFixed(1));

  const totalQuestions =
    totalMcq.total + totalTfItems.totalQuestions + totalShort.total + totalEssay.total;
  const totalResponseItems =
    totalMcq.total + totalTfItems.totalItems + totalShort.total + totalEssay.total;

  const warnings: string[] = [];
  if (Math.abs(totalPoints - config.totalPoints) > 0.05) {
    warnings.push(
      `Tổng điểm ma trận (${totalPoints} điểm) chưa khớp tổng điểm cấu hình (${config.totalPoints} điểm).`
    );
  }
  if (totalTfItems.totalQuestions * 4 !== totalTfItems.totalItems) {
    warnings.push(
      `Số ý Đúng/Sai (${totalTfItems.totalItems} ý) chưa khớp số câu Đúng/Sai (${totalTfItems.totalQuestions} câu × 4 = ${totalTfItems.totalQuestions * 4} ý).`
    );
  }
  if (config.examType.includes('tốt nghiệp')) {
    if (totalMcq.total !== 18 || totalTfItems.totalQuestions !== 4 || totalShort.total !== 6) {
      warnings.push(
        'Cấu trúc tham chiếu Tốt nghiệp THPT 2026 gồm 18 câu Phần I, 4 câu (16 ý) Phần II và 6 câu Phần III.'
      );
    }
  }
  if (rows.length === 0) {
    warnings.push('Ma trận chưa có nội dung kiến thức nào.');
  }

  return {
    totalMcq,
    totalTfItems,
    totalShort,
    totalEssay,
    byLevel: {
      bietCount: totalMcq.biet + totalTfItems.biet + totalShort.biet + totalEssay.biet,
      hieuCount: totalMcq.hieu + totalTfItems.hieu + totalShort.hieu + totalEssay.hieu,
      vanDungCount: totalMcq.vanDung + totalTfItems.vanDung + totalShort.vanDung + totalEssay.vanDung,
      bietPoints,
      hieuPoints,
      vanDungPoints,
      bietPct,
      hieuPct,
      vanDungPct,
    },
    totalQuestions,
    totalResponseItems,
    totalPoints,
    warnings,
  };
}

export function computeRowPoints(row: MatrixRow, config: ExamConfig): number {
  const w = getScoringWeights(config);
  const mcq = (row.mcq.biet + row.mcq.hieu + row.mcq.vanDung) * w.mcqPoint;
  const tf = row.tfQuestions * w.tfQuestionPoint;
  const sa = (row.shortAnswer.biet + row.shortAnswer.hieu + row.shortAnswer.vanDung) * w.shortPoint;
  const es = (row.essay.biet + row.essay.hieu + row.essay.vanDung) * w.essayPoint;
  return Number((mcq + tf + sa + es).toFixed(2));
}

/**
 * Reverse-build a synchronized Matrix from an existing list of Questions.
 */
export function buildMatrixFromQuestions(questions: QuestionItem[]): MatrixRow[] {
  const map = new Map<string, MatrixRow>();
  let tt = 1;

  for (const item of questions) {
    const key = `${item.chapter}::${item.knowledgeUnit}`;
    if (!map.has(key)) {
      map.set(key, {
        id: `mrow-${tt}`,
        tt: tt++,
        chapter: item.chapter,
        knowledgeUnit: item.knowledgeUnit,
        requiredOutcome: item.requiredOutcome,
        mcq: { biet: 0, hieu: 0, vanDung: 0 },
        tfItems: { biet: 0, hieu: 0, vanDung: 0 },
        tfQuestions: 0,
        shortAnswer: { biet: 0, hieu: 0, vanDung: 0 },
        essay: { biet: 0, hieu: 0, vanDung: 0 },
        competencyCodes: [],
        questionIds: [],
      });
    }
    const row = map.get(key)!;
    row.questionIds.push(item.id);
    const compCode =
      item.competency === 'Nhận thức khoa học địa lí'
        ? 'NT'
        : item.competency === 'Tìm hiểu địa lí'
          ? 'TH'
          : 'VD';
    if (!row.competencyCodes.includes(compCode)) {
      row.competencyCodes.push(compCode);
    }

    const lvlKey = item.level === 'Biết' ? 'biet' : item.level === 'Hiểu' ? 'hieu' : 'vanDung';
    if (item.type === 'mcq') {
      row.mcq[lvlKey] += 1;
    } else if (item.type === 'true_false') {
      row.tfQuestions += 1;
      for (const sub of item.subItems ?? []) {
        const sl = sub.level === 'Biết' ? 'biet' : sub.level === 'Hiểu' ? 'hieu' : 'vanDung';
        row.tfItems[sl] += 1;
      }
    } else if (item.type === 'short_answer') {
      row.shortAnswer[lvlKey] += 1;
    } else if (item.type === 'essay') {
      row.essay[lvlKey] += 1;
    }
  }

  return Array.from(map.values());
}
