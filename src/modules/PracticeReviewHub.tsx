import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Clock, Play, RotateCcw, Shuffle, Target, XCircle } from 'lucide-react';
import { db } from '../core/db';
import { ExamArchive, GradeLevel, NavIntent, QuestionItem } from '../core/types';
import { scoreTrueFalseNonlinear } from '../data/assessmentStandards';

type PracticeMode = 'grade-drill' | 'thpt-2026-mock' | 'calc-drill' | 'wrong-review';

interface AttemptHistory {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  elapsedSec: number;
  date: string;
}

const WRONG_KEY = 'geosmart_wrong_qids_v1';
const HIST_KEY = 'geosmart_practice_hist_v1';

interface PracticeReviewHubProps {
  navIntent?: NavIntent;
}

export const PracticeReviewHub: React.FC<PracticeReviewHubProps> = ({ navIntent }) => {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [archives, setArchives] = useState<ExamArchive[]>([]);
  const [mode, setMode] = useState<PracticeMode>(navIntent?.practiceMode ?? 'grade-drill');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>(navIntent?.grade ?? 12);
  const [shuffleOn, setShuffleOn] = useState(true);

  useEffect(() => {
    if (navIntent?.practiceMode) setMode(navIntent.practiceMode);
    if (navIntent?.grade) setGradeFilter(navIntent.grade);
  }, [navIntent?.practiceMode, navIntent?.grade, navIntent?.nonce]);

  // Active session state
  const [sessionQuestions, setSessionQuestions] = useState<QuestionItem[] | null>(null);
  const [sessionLabel, setSessionLabel] = useState('');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, Record<string, boolean>>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [totalDurationSec, setTotalDurationSec] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const [wrongIds, setWrongIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(WRONG_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [history, setHistory] = useState<AttemptHistory[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    Promise.all([db.questions.toArray(), db.examArchives.toArray()]).then(([qs, archs]) => {
      setQuestions(qs);
      setArchives(archs);
    });
  }, []);

  useEffect(() => {
    if (!sessionQuestions || submitted || timeLeftSec <= 0) return;
    const timer = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionQuestions, submitted, timeLeftSec]);

  const startSession = (list: QuestionItem[], label: string, durationMinutes: number) => {
    let chosen = [...list];
    if (shuffleOn) {
      chosen = chosen.sort(() => Math.random() - 0.5);
    }
    setSessionQuestions(chosen);
    setSessionLabel(label);
    setMcqAnswers({});
    setTfAnswers({});
    setShortAnswers({});
    setSubmitted(false);
    setTotalDurationSec(durationMinutes * 60);
    setTimeLeftSec(durationMinutes * 60);
  };

  const startByMode = () => {
    if (mode === 'thpt-2026-mock') {
      const thpt = archives.find((a) => a.id === 'sample-thpt-2026-grad');
      if (thpt && thpt.questions.length > 0) {
        startSession(thpt.questions, 'Đề thi thử định hướng Tốt nghiệp THPT 2026 (50 phút)', 50);
        return;
      }
    }
    if (mode === 'calc-drill') {
      const list = questions.filter((q) => q.type === 'short_answer');
      startSession(list, 'Luyện tập kĩ năng tính toán & Trả lời ngắn Địa lí', 20);
      return;
    }
    if (mode === 'wrong-review') {
      const list = questions.filter((q) => wrongIds.includes(q.id));
      if (list.length > 0) {
        startSession(list, 'Ôn tập lại các câu từng làm sai', 20);
      }
      return;
    }
    const list =
      gradeFilter === 'all'
        ? questions.filter((q) => q.type !== 'essay').slice(0, 16)
        : questions.filter((q) => q.grade === gradeFilter && q.type !== 'essay');
    startSession(
      list,
      gradeFilter === 'all' ? 'Ôn tập tổng hợp Địa lí 10 · 11 · 12' : `Ôn tập trọng tâm Địa lí ${gradeFilter}`,
      25
    );
  };

  const evaluation = useMemo(() => {
    if (!sessionQuestions) return null;
    let earned = 0;
    let max = 0;
    const wrongNow: string[] = [];
    const perQuestion: Record<string, { earned: number; max: number; isFull: boolean }> = {};

    for (const q of sessionQuestions) {
      if (q.type === 'essay') continue;
      max += q.points;
      if (q.type === 'mcq') {
        const ok = mcqAnswers[q.id] === q.correctOptionIndex;
        const pts = ok ? q.points : 0;
        earned += pts;
        if (!ok) wrongNow.push(q.id);
        perQuestion[q.id] = { earned: pts, max: q.points, isFull: ok };
      } else if (q.type === 'true_false') {
        const subs = q.subItems ?? [];
        let correctSubs = 0;
        subs.forEach((s) => {
          const userVal = tfAnswers[q.id]?.[s.label];
          if (userVal !== undefined && userVal === s.isCorrect) {
            correctSubs += 1;
          }
        });
        const pts = scoreTrueFalseNonlinear(correctSubs, q.points);
        earned += pts;
        if (correctSubs < 4) wrongNow.push(q.id);
        perQuestion[q.id] = { earned: pts, max: q.points, isFull: correctSubs === 4 };
      } else if (q.type === 'short_answer') {
        const raw = (shortAnswers[q.id] ?? '').trim().replace(',', '.');
        const expected = (q.shortAnswerValue ?? '').trim().replace(',', '.');
        const numUser = Number(raw);
        const numExp = Number(expected);
        const tol = q.tolerance ?? 0.1;
        const ok =
          raw !== '' &&
          ((Number.isFinite(numUser) && Number.isFinite(numExp) && Math.abs(numUser - numExp) <= tol) ||
            raw.toLowerCase() === expected.toLowerCase());
        const pts = ok ? q.points : 0;
        earned += pts;
        if (!ok) wrongNow.push(q.id);
        perQuestion[q.id] = { earned: pts, max: q.points, isFull: ok };
      }
    }

    return {
      earned: Number(earned.toFixed(2)),
      max: Number(max.toFixed(2)),
      wrongNow,
      perQuestion,
    };
  }, [sessionQuestions, mcqAnswers, tfAnswers, shortAnswers]);

  const handleSubmit = () => {
    if (!evaluation) return;
    setSubmitted(true);
    const mergedWrong = Array.from(new Set([...wrongIds, ...evaluation.wrongNow]));
    setWrongIds(mergedWrong);
    try {
      localStorage.setItem(WRONG_KEY, JSON.stringify(mergedWrong));
      const newHist: AttemptHistory[] = [
        {
          id: `att-${Date.now()}`,
          label: sessionLabel,
          score: evaluation.earned,
          maxScore: evaluation.max,
          elapsedSec: Math.max(1, totalDurationSec - timeLeftSec),
          date: new Date().toLocaleString('vi-VN'),
        },
        ...history.slice(0, 14),
      ];
      setHistory(newHist);
      localStorage.setItem(HIST_KEY, JSON.stringify(newHist));
    } catch {
      // ignore
    }
  };

  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (sessionQuestions) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="sticky top-[68px] z-20 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm">
          <div>
            <h1 className="text-lg font-bold text-slate-900">{sessionLabel}</h1>
            <p className="text-[15px] text-slate-500">
              {sessionQuestions.length} câu hỏi · Tự động chấm điểm theo thang phi tuyến 2026
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 font-mono text-[15px] font-bold text-[#0B3B60] tabular-nums">
              <Clock className="h-4 w-4" />
              {fmtTime(timeLeftSec)}
            </div>
            {!submitted ? (
              <button
                onClick={handleSubmit}
                className="min-h-[44px] rounded-lg bg-teal-700 px-5 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
              >
                Nộp bài & Chấm điểm
              </button>
            ) : (
              <button
                onClick={() => setSessionQuestions(null)}
                className="min-h-[44px] rounded-lg bg-[#0B3B60] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
              >
                ← Về sảnh ôn tập
              </button>
            )}
          </div>
        </div>

        {submitted && evaluation && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-emerald-950">
                  Kết quả bài làm: {evaluation.earned} / {evaluation.max} điểm
                </h2>
                <p className="mt-1 text-[15px] text-emerald-900">
                  Thời gian làm bài: {fmtTime(Math.max(1, totalDurationSec - timeLeftSec))} · Số câu cần ôn lại:{' '}
                  {evaluation.wrongNow.length} câu (đã tự động lưu vào kho câu làm sai).
                </p>
              </div>
              <button
                onClick={() => {
                  const retryList = sessionQuestions.filter((q) => evaluation.wrongNow.includes(q.id));
                  if (retryList.length > 0) {
                    startSession(retryList, 'Làm lại các câu chưa đạt điểm tối đa', 15);
                  }
                }}
                disabled={evaluation.wrongNow.length === 0}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-[15px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                Làm lại câu sai ({evaluation.wrongNow.length})
              </button>
            </div>
          </div>
        )}

        <div className="space-y-5">
          {sessionQuestions.map((q, idx) => {
            const evalItem = evaluation?.perQuestion[q.id];
            return (
              <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[15px] font-medium text-slate-500">
                  <span>
                    Câu {idx + 1} · {q.chapter} · Mức độ: {q.level} · {q.points} điểm
                  </span>
                  {submitted && evalItem && (
                    <span
                      className={`font-mono font-bold ${
                        evalItem.isFull ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      Đạt {evalItem.earned}/{evalItem.max} đ
                    </span>
                  )}
                </div>

                {q.contextPassage && (
                  <p className="mb-3 rounded-lg bg-slate-50 p-3 text-[15px] italic text-slate-700">
                    {q.contextPassage}
                  </p>
                )}

                <p className="text-[16px] font-semibold leading-relaxed text-slate-900">{q.stem}</p>

                {q.dataTable && (
                  <div className="my-3 overflow-x-auto rounded-lg border border-slate-200">
                    <div className="bg-slate-50 px-3 py-2 text-[15px] font-semibold text-slate-800">
                      {q.dataTable.title} ({q.dataTable.unit})
                    </div>
                    <table className="w-full text-left text-[15px]">
                      <thead className="border-y border-slate-200 bg-slate-50">
                        <tr>
                          {q.dataTable.headers.map((h, hi) => (
                            <th key={hi} className="px-3 py-2 font-semibold text-slate-700">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {q.dataTable.rows.map((row, ri) => (
                          <tr key={ri} className="border-b border-slate-100">
                            {row.map((cell, ci) => (
                              <td key={ci} className="px-3 py-2 font-mono text-slate-800">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="px-3 py-1.5 text-[15px] text-slate-500">Nguồn: {q.dataTable.source}</div>
                  </div>
                )}

                {/* MCQ */}
                {q.type === 'mcq' && q.options && (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt, oi) => {
                      const chosen = mcqAnswers[q.id] === oi;
                      const isCorrect = q.correctOptionIndex === oi;
                      let cls = 'border-slate-200 bg-white hover:border-[#0B3B60]';
                      if (!submitted && chosen) cls = 'border-[#0B3B60] bg-sky-50 font-semibold text-[#0B3B60]';
                      if (submitted) {
                        if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-950';
                        else if (chosen) cls = 'border-red-400 bg-red-50 text-red-900';
                      }
                      return (
                        <button
                          key={oi}
                          disabled={submitted}
                          onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                          className={`flex min-h-[44px] items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-[15px] ${cls}`}
                        >
                          <span>
                            <strong className="mr-1.5 font-mono">{['A', 'B', 'C', 'D'][oi]}.</strong>
                            {opt}
                          </span>
                          {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                          {submitted && chosen && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-red-600" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* True / False */}
                {q.type === 'true_false' && q.subItems && (
                  <div className="mt-4 space-y-2.5">
                    {q.subItems.map((sub) => {
                      const val = tfAnswers[q.id]?.[sub.label];
                      return (
                        <div
                          key={sub.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                        >
                          <span className="flex-1 text-[15px] text-slate-800">
                            <strong className="mr-1.5 font-mono">{sub.label})</strong>
                            {sub.text}
                          </span>
                          <div className="flex items-center gap-2">
                            {([true, false] as const).map((boolVal) => {
                              const active = val === boolVal;
                              return (
                                <button
                                  key={String(boolVal)}
                                  disabled={submitted}
                                  onClick={() =>
                                    setTfAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: { ...(prev[q.id] ?? {}), [sub.label]: boolVal },
                                    }))
                                  }
                                  className={`min-h-[40px] min-w-[68px] rounded-lg border px-3 py-1 text-[15px] font-semibold ${
                                    active
                                      ? 'border-[#0B3B60] bg-[#0B3B60] text-white'
                                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  {boolVal ? 'Đúng' : 'Sai'}
                                </button>
                              );
                            })}
                            {submitted && (
                              <span
                                className={`ml-1 font-mono text-[15px] font-bold ${
                                  val === sub.isCorrect ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                ĐA: {sub.isCorrect ? 'Đ' : 'S'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Short Answer */}
                {q.type === 'short_answer' && (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      disabled={submitted}
                      value={shortAnswers[q.id] ?? ''}
                      onChange={(e) => setShortAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder={`Nhập đáp án số (${q.shortAnswerUnit ?? 'tối đa 4 kí tự'})`}
                      className="min-h-[44px] w-64 rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-[16px] text-slate-900 focus:border-[#0B3B60] focus:outline-none"
                    />
                    {q.roundingRule && <span className="text-[15px] text-slate-500">{q.roundingRule}</span>}
                    {submitted && (
                      <span className="font-mono text-[15px] font-bold text-emerald-700">
                        Đáp án chuẩn: {q.shortAnswerValue} {q.shortAnswerUnit ?? ''}
                      </span>
                    )}
                  </div>
                )}

                {submitted && (
                  <div className="mt-4 rounded-lg bg-sky-50/70 p-3.5 text-[15px] text-slate-800">
                    <strong>Giải thích chi tiết:</strong> {q.solution || q.gradingGuide}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-slate-200 pb-4">
        <p className="text-[15px] font-semibold text-teal-700">Phân hệ 11 · Luyện tập & Thi thử Tốt nghiệp THPT 2026</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
          Ôn tập & Luyện thi Địa lí THPT
        </h1>
        <p className="mt-1 text-[15px] text-slate-600">
          Luyện theo lớp, luyện câu tính toán trả lời ngắn, làm đề thi thử 50 phút định hướng Tốt nghiệp THPT 2026 (28 câu / 40 lệnh hỏi, chấm điểm phi tuyến chuẩn Phần II) và ôn lại câu làm sai.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                {
                  id: 'thpt-2026-mock',
                  title: 'Thi thử Tốt nghiệp THPT 2026',
                  desc: 'Đủ 28 câu (40 lệnh hỏi) · 50 phút · Phần I MCQ, Phần II Đúng/Sai phi tuyến, Phần III Trả lời ngắn.',
                  accent: 'text-[#0B3B60]',
                },
                {
                  id: 'grade-drill',
                  title: 'Ôn tập theo Khối lớp (10 · 11 · 12)',
                  desc: 'Chọn khối lớp để ôn tập tổng hợp các câu hỏi xác minh từ ngân hàng câu hỏi.',
                  accent: 'text-teal-700',
                },
                {
                  id: 'calc-drill',
                  title: 'Chuyên đề Tính toán & Xử lí số liệu',
                  desc: 'Tập trung 100% câu hỏi Trả lời ngắn tính mật độ, tỉ trọng, năng suất, cán cân XNK, biên độ nhiệt.',
                  accent: 'text-amber-700',
                },
                {
                  id: 'wrong-review',
                  title: `Ôn tập lại câu làm sai (${wrongIds.length} câu)`,
                  desc: 'Tự động gom các câu em từng trả lời chưa chính xác để luyện lại đến khi thành thạo.',
                  accent: 'text-rose-700',
                },
              ] as const
            ).map((card) => (
              <button
                key={card.id}
                onClick={() => setMode(card.id)}
                className={`rounded-xl border p-5 text-left transition-colors ${
                  mode === card.id
                    ? 'border-[#0B3B60] bg-sky-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`text-[16px] font-bold ${card.accent}`}>{card.title}</div>
                <p className="mt-1.5 text-[15px] text-slate-600">{card.desc}</p>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {mode === 'grade-drill' && (
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold text-slate-700">Khối lớp:</span>
                    {([10, 11, 12, 'all'] as const).map((g) => (
                      <button
                        key={String(g)}
                        onClick={() => setGradeFilter(g)}
                        className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-[15px] font-semibold ${
                          gradeFilter === g
                            ? 'bg-[#0B3B60] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {g === 'all' ? 'Tất cả' : `Lớp ${g}`}
                      </button>
                    ))}
                  </div>
                )}

                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[15px] font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={shuffleOn}
                    onChange={(e) => setShuffleOn(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <Shuffle className="h-4 w-4 text-slate-500" />
                  Đảo thứ tự câu hỏi
                </label>
              </div>

              <button
                onClick={startByMode}
                disabled={mode === 'wrong-review' && wrongIds.length === 0}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#0B3B60] px-6 py-2.5 text-[15px] font-semibold text-white hover:bg-[#092d4a] disabled:opacity-40"
              >
                <Play className="h-4 w-4" />
                Bắt đầu làm bài ngay
              </button>
            </div>
          </div>

          {/* Quick sample exams from 2026-2027 archive */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <BookOpenCheck className="h-5 w-5 text-teal-700" />
              Làm nhanh bộ đề kiểm tra định kì 2026–2027 ({archives.length} đề sẵn có)
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {archives.slice(0, 8).map((arch) => (
                <button
                  key={arch.id}
                  onClick={() => startSession(arch.questions, arch.title, arch.config.durationMinutes)}
                  className="flex min-h-[52px] items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-left text-[15px] hover:border-[#0B3B60] hover:bg-slate-50"
                >
                  <span className="font-medium text-slate-800">{arch.title}</span>
                  <span className="shrink-0 font-mono text-[15px] text-teal-700">
                    {arch.config.durationMinutes}p
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Local Attempt History */}
        <aside className="min-w-0 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Target className="h-5 w-5 text-[#0B3B60]" />
              Lịch sử luyện tập gần đây
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-[15px] text-slate-500">
                Chưa có bài nộp nào. Hoàn thành một bài luyện tập để theo dõi tiến độ điểm số theo thời gian.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {history.map((h) => (
                  <div key={h.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold text-slate-900">{h.label}</span>
                      <span className="shrink-0 font-mono text-[15px] font-bold text-teal-700 tabular-nums">
                        {h.score}/{h.maxScore}
                      </span>
                    </div>
                    <div className="mt-1 text-[15px] text-slate-500">
                      {h.date} · Thời gian {fmtTime(h.elapsedSec)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
