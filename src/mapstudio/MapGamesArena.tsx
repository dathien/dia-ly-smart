import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Feature, FeatureCollection, LineString } from 'geojson';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Crosshair,
  Gamepad2,
  Link2,
  MapPin,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { VietnamMapLibre, ExtraMapMarker, VietnamMapLibreHandle } from '../components/VietnamMapLibre';
import { db } from '../core/db';
import { ALL_20_MAP_GAMES } from './mapGamesData';
import { normalizeViText } from './mapLibraryData';
import { MapGameDefinition, MapGameMechanic, MapGameQuestion } from './types';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const MECHANIC_LABELS: Record<MapGameMechanic, string> = {
  'map-click': 'Nhấp định vị trên bản đồ',
  'drag-drop-label': 'Kéo thả nhãn lên bản đồ',
  'match-pairs': 'Ghép đôi địa lí & bản đồ',
  'fill-blank': 'Điền tên bản đồ câm',
  'region-classify': 'Phân loại theo vùng địa lí',
  'vector-direction': 'Xác định hướng gió / dòng biển / cự li',
  'coordinate-pin': 'Đọc tọa độ & ghim vị trí',
  'map-puzzle': 'Ghép mảnh vùng Bắc – Nam',
  'timed-click': 'Đua tốc độ 60 giây',
  composite: 'Thử thách tổng hợp đa dạng',
};

interface ActiveQuestionResult {
  questionId: string;
  correct: boolean;
  userDetail: string;
  errorKm?: number;
  clickedLat?: number;
  clickedLon?: number;
}

const MapGamesArena: React.FC = () => {
  const mapRef = useRef<VietnamMapLibreHandle | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Hub filters & best scores
  const [gradeFilter, setGradeFilter] = useState<'all' | '10' | '11' | '12'>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [bestScores, setBestScores] = useState<Record<string, { score: number; maxScore: number }>>({});

  // Active game state
  const [activeGame, setActiveGame] = useState<MapGameDefinition | null>(null);
  const [qIndex, setQIndex] = useState<number>(0);
  const [results, setResults] = useState<Record<string, ActiveQuestionResult>>({});
  const [finished, setFinished] = useState<boolean>(false);

  // Per-mechanic interactive state
  const [textInput, setTextInput] = useState<string>('');
  const [dragAssignments, setDragAssignments] = useState<Record<string, string>>({});
  const [selectedDragLabel, setSelectedDragLabel] = useState<string | null>(null);
  const [draggingLabel, setDraggingLabel] = useState<string | null>(null);

  // Match-pairs state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [pairMatches, setPairMatches] = useState<Record<string, string>>({});

  // Timed 60s state
  const [timerStarted, setTimerStarted] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);

  // Load best scores from IndexedDB
  const loadBestScores = useCallback(async () => {
    try {
      const logs = await db.mapLearningLogs.where('mode').equals('game').toArray();
      const map: Record<string, { score: number; maxScore: number }> = {};
      for (const l of logs) {
        const sc = l.score ?? 0;
        const max = l.maxScore ?? 100;
        if (!map[l.mapId] || sc > map[l.mapId].score) {
          map[l.mapId] = { score: sc, maxScore: max };
        }
      }
      setBestScores(map);
    } catch {
      // Ignore read errors
    }
  }, []);

  useEffect(() => {
    loadBestScores();
  }, [loadBestScores]);

  const filteredGames = useMemo(() => {
    const q = normalizeViText(searchText);
    return ALL_20_MAP_GAMES.filter((g) => {
      if (gradeFilter !== 'all' && String(g.grade) !== gradeFilter && g.grade !== '10-12') {
        return false;
      }
      if (q) {
        const hay = normalizeViText(`${g.title} ${g.objective} ${MECHANIC_LABELS[g.mechanic]}`);
        return hay.includes(q);
      }
      return true;
    });
  }, [gradeFilter, searchText]);

  const launchGame = useCallback((game: MapGameDefinition) => {
    setActiveGame(game);
    setQIndex(0);
    setResults({});
    setFinished(false);
    setTextInput('');
    setDragAssignments({});
    setSelectedDragLabel(null);
    setSelectedLeftId(null);
    setPairMatches({});
    setTimerStarted(game.mechanic !== 'timed-click');
    setSecondsLeft(game.timeLimitSec ?? 60);
    startTimeRef.current = Date.now();
  }, []);

  const persistGameResult = useCallback(
    async (game: MapGameDefinition, finalResults: Record<string, ActiveQuestionResult>) => {
      const total = game.questions.length;
      const correctCount = Object.values(finalResults).filter((r) => r.correct).length;
      const score = correctCount * 10;
      const maxScore = total * 10;
      const wrongItems = game.questions
        .filter((q) => !finalResults[q.id]?.correct)
        .map((q) => q.targetName);
      const durationSeconds = Math.max(3, Math.round((Date.now() - startTimeRef.current) / 1000));
      try {
        await db.mapLearningLogs.add({
          mapId: game.id,
          mapTitle: `Trò chơi #${game.number}: ${game.title}`,
          grade: typeof game.grade === 'number' ? game.grade : 12,
          mode: 'game',
          activityType: MECHANIC_LABELS[game.mechanic],
          score,
          maxScore,
          correctCount,
          wrongCount: total - correctCount,
          wrongItems,
          durationSeconds,
          completedAt: new Date().toISOString(),
        });
        await loadBestScores();
      } catch {
        // Ignore
      }
    },
    [loadBestScores]
  );

  // Countdown effect for Game #18 (60 seconds challenge)
  useEffect(() => {
    if (!activeGame || activeGame.mechanic !== 'timed-click' || !timerStarted || finished) return;
    if (secondsLeft <= 0) {
      setFinished(true);
      persistGameResult(activeGame, results);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGame, timerStarted, finished, secondsLeft, persistGameResult, results]);

  const currentQuestion: MapGameQuestion | null = activeGame ? activeGame.questions[qIndex] ?? null : null;

  const effectiveStepMechanic = useMemo((): MapGameMechanic => {
    if (!activeGame) return 'map-click';
    if (activeGame.mechanic === 'composite' && currentQuestion?.category) {
      if (currentQuestion.category === 'fill-blank') return 'fill-blank';
      if (currentQuestion.category === 'region-classify') return 'region-classify';
      return 'map-click';
    }
    return activeGame.mechanic;
  }, [activeGame, currentQuestion]);

  const isBoardLevelMechanic =
    activeGame?.mechanic === 'drag-drop-label' ||
    activeGame?.mechanic === 'map-puzzle' ||
    activeGame?.mechanic === 'match-pairs';

  // Fly map to question location for non-click games
  useEffect(() => {
    if (!activeGame || !currentQuestion) return;
    if (
      effectiveStepMechanic === 'fill-blank' ||
      effectiveStepMechanic === 'region-classify' ||
      effectiveStepMechanic === 'vector-direction'
    ) {
      if (currentQuestion.lat !== undefined && currentQuestion.lon !== undefined) {
        mapRef.current?.flyTo(
          currentQuestion.lon,
          currentQuestion.lat,
          activeGame.atlasScope === 'world' ? 2.5 : 5.4
        );
      }
    }
  }, [activeGame, currentQuestion, effectiveStepMechanic]);

  const finishStepGame = useCallback(
    (nextResults: Record<string, ActiveQuestionResult>) => {
      if (!activeGame) return;
      setFinished(true);
      persistGameResult(activeGame, nextResults);
    },
    [activeGame, persistGameResult]
  );

  const handleMapClick = useCallback(
    (pt: { lat: number; lon: number }) => {
      if (!activeGame || !currentQuestion || finished) return;
      if (
        effectiveStepMechanic !== 'map-click' &&
        effectiveStepMechanic !== 'coordinate-pin' &&
        effectiveStepMechanic !== 'timed-click'
      ) {
        return;
      }
      if (activeGame.mechanic === 'timed-click' && !timerStarted) return;
      if (results[currentQuestion.id]) return;
      if (currentQuestion.lat === undefined || currentQuestion.lon === undefined) return;

      const errKm = Math.round(haversineKm(pt.lat, pt.lon, currentQuestion.lat, currentQuestion.lon));
      const tol = currentQuestion.toleranceKm ?? (activeGame.atlasScope === 'world' ? 1000 : 120);
      const correct = errKm <= tol;

      const nextResults: Record<string, ActiveQuestionResult> = {
        ...results,
        [currentQuestion.id]: {
          questionId: currentQuestion.id,
          correct,
          userDetail: `Sai số ${errKm} km (cho phép ≤ ${tol} km)`,
          errorKm: errKm,
          clickedLat: pt.lat,
          clickedLon: pt.lon,
        },
      };
      setResults(nextResults);

      if (activeGame.mechanic === 'timed-click') {
        if (qIndex < activeGame.questions.length - 1) {
          window.setTimeout(() => setQIndex((i) => i + 1), 650);
        } else {
          window.setTimeout(() => finishStepGame(nextResults), 650);
        }
      }
    },
    [activeGame, currentQuestion, finished, effectiveStepMechanic, timerStarted, results, qIndex, finishStepGame]
  );

  const handleSubmitFillBlank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGame || !currentQuestion || results[currentQuestion.id]) return;
    const clean = normalizeViText(textInput);
    const candidates = [currentQuestion.targetName, ...(currentQuestion.aliases ?? [])].map(normalizeViText);
    const correct =
      clean.length >= 2 &&
      candidates.some((c) => c === clean || (clean.length >= 4 && (c.includes(clean) || clean.includes(c))));

    setResults((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        questionId: currentQuestion.id,
        correct,
        userDetail: textInput.trim() || '(Chưa nhập)',
      },
    }));
  };

  const handleSelectChoice = (choice: string) => {
    if (!activeGame || !currentQuestion || results[currentQuestion.id]) return;
    const expected = currentQuestion.directionExpected ?? currentQuestion.category ?? currentQuestion.targetName;
    const correct = choice === expected;
    setResults((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        questionId: currentQuestion.id,
        correct,
        userDetail: choice,
      },
    }));
  };

  const handleGradeDragDropOrPuzzle = () => {
    if (!activeGame) return;
    const nextResults: Record<string, ActiveQuestionResult> = {};
    for (const q of activeGame.questions) {
      const assigned = dragAssignments[q.id] ?? '';
      nextResults[q.id] = {
        questionId: q.id,
        correct: assigned === q.targetName,
        userDetail: assigned || '(Chưa ghép)',
      };
    }
    setResults(nextResults);
    finishStepGame(nextResults);
  };

  const handleGradePairs = () => {
    if (!activeGame) return;
    const nextResults: Record<string, ActiveQuestionResult> = {};
    for (const q of activeGame.questions) {
      const chosen = pairMatches[q.id] ?? '';
      const expected = q.pairLabel ?? q.targetName;
      nextResults[q.id] = {
        questionId: q.id,
        correct: chosen === expected,
        userDetail: chosen || '(Chưa ghép)',
      };
    }
    setResults(nextResults);
    finishStepGame(nextResults);
  };

  const handleNextQuestion = () => {
    if (!activeGame) return;
    setTextInput('');
    if (qIndex < activeGame.questions.length - 1) {
      setQIndex((i) => i + 1);
    } else {
      finishStepGame(results);
    }
  };

  // Extra markers for live VietnamMapLibre inside active game
  const gameMarkers: ExtraMapMarker[] = useMemo(() => {
    if (!activeGame) return [];
    const markers: ExtraMapMarker[] = [];

    if (activeGame.mechanic === 'drag-drop-label' || activeGame.mechanic === 'map-puzzle') {
      activeGame.questions.forEach((q, idx) => {
        if (q.lat === undefined || q.lon === undefined) return;
        const assigned = dragAssignments[q.id];
        const res = results[q.id];
        markers.push({
          id: q.id,
          badge: `${idx + 1}`,
          label: finished
            ? `${idx + 1}. ${q.targetName}`
            : assigned
            ? `${idx + 1}. ${assigned}`
            : `Vị trí ${idx + 1}`,
          lat: q.lat,
          lon: q.lon,
          color: finished ? (res?.correct ? '#059669' : '#dc2626') : assigned ? '#2563eb' : '#d97706',
          showLabel: finished || Boolean(assigned),
          onClick: () => {
            if (!finished && selectedDragLabel) {
              setDragAssignments((prev) => ({ ...prev, [q.id]: selectedDragLabel }));
              setSelectedDragLabel(null);
            }
          },
        });
      });
      return markers;
    }

    if (activeGame.mechanic === 'match-pairs') {
      activeGame.questions.forEach((q, idx) => {
        if (q.lat === undefined || q.lon === undefined) return;
        const isSel = selectedLeftId === q.id;
        markers.push({
          id: q.id,
          badge: `${idx + 1}`,
          label: q.prompt,
          lat: q.lat,
          lon: q.lon,
          color: isSel ? '#dc2626' : pairMatches[q.id] ? '#059669' : '#0284c7',
          showLabel: true,
          isSelected: isSel,
        });
      });
      return markers;
    }

    // Step-by-step games
    if (currentQuestion) {
      const res = results[currentQuestion.id];
      if (
        effectiveStepMechanic === 'map-click' ||
        effectiveStepMechanic === 'coordinate-pin' ||
        effectiveStepMechanic === 'timed-click'
      ) {
        if (res && res.clickedLat !== undefined && res.clickedLon !== undefined) {
          markers.push({
            id: 'user-pin',
            badge: '●',
            label: `Bạn chọn (${res.errorKm} km)`,
            lat: res.clickedLat,
            lon: res.clickedLon,
            color: res.correct ? '#059669' : '#dc2626',
            showLabel: true,
          });
          if (currentQuestion.lat !== undefined && currentQuestion.lon !== undefined) {
            markers.push({
              id: 'true-pin',
              badge: '✓',
              label: currentQuestion.targetName,
              lat: currentQuestion.lat,
              lon: currentQuestion.lon,
              color: '#0284c7',
              showLabel: true,
            });
          }
        }
      } else if (currentQuestion.lat !== undefined && currentQuestion.lon !== undefined) {
        markers.push({
          id: currentQuestion.id,
          badge: effectiveStepMechanic === 'fill-blank' ? '?' : '★',
          label: res ? currentQuestion.targetName : effectiveStepMechanic === 'fill-blank' ? 'Địa danh cần điền' : 'Khu vực câu hỏi',
          lat: currentQuestion.lat,
          lon: currentQuestion.lon,
          color: res ? (res.correct ? '#059669' : '#dc2626') : '#d97706',
          showLabel: true,
          isSelected: true,
        });
      }
    }

    return markers;
  }, [
    activeGame,
    dragAssignments,
    results,
    finished,
    selectedDragLabel,
    selectedLeftId,
    pairMatches,
    currentQuestion,
    effectiveStepMechanic,
  ]);

  const gameGeoJson: FeatureCollection | null = useMemo(() => {
    if (!currentQuestion) return null;
    const res = results[currentQuestion.id];
    if (
      res &&
      res.clickedLat !== undefined &&
      res.clickedLon !== undefined &&
      currentQuestion.lat !== undefined &&
      currentQuestion.lon !== undefined
    ) {
      const line: Feature<LineString> = {
        type: 'Feature',
        properties: { color: res.correct ? '#059669' : '#dc2626' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [res.clickedLon, res.clickedLat],
            [currentQuestion.lon, currentQuestion.lat],
          ],
        },
      };
      return { type: 'FeatureCollection', features: [line] };
    }
    return null;
  }, [currentQuestion, results]);

  const gameEnabledLayers = useMemo(() => {
    const s = new Set<string>(['bien-dao', 'dia-hinh', 'song-ngoi']);
    if (activeGame?.id === 'game-14-monsoon-directions') {
      s.add('khi-hau');
    }
    if (activeGame?.id === 'game-08-ports-airports-routes') {
      s.add('giao-thong');
    }
    return s;
  }, [activeGame]);

  // =========================================================================
  // HUB VIEW: ALL 20 INTERACTIVE MAP GAMES
  // =========================================================================
  if (!activeGame) {
    const completedGamesCount = Object.keys(bestScores).length;
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Thử thách bản đồ – 20 trò chơi Địa lí tương tác thực thụ
              </h2>
              <p className="mt-1 text-[15px] text-slate-600">
                Nhấp tọa độ tính sai số km, kéo thả nhãn, ghép đôi sông – vùng, bản đồ câm, hướng gió mùa và đua tốc độ 60 giây.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[15px] font-bold text-emerald-900">
              Đã chinh phục: {completedGamesCount} / 20 trò chơi
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'Tất cả (20)' },
                  { id: '10', label: 'Địa lí 10' },
                  { id: '11', label: 'Địa lí 11' },
                  { id: '12', label: 'Địa lí 12' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGradeFilter(f.id)}
                  className={`rounded-xl px-4 py-2 text-[15px] font-semibold transition ${
                    gradeFilter === f.id
                      ? 'bg-sky-700 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm trò chơi theo tên hoặc kỹ năng..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-4 pl-10 text-[15px] text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 20 Games Responsive Card Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filteredGames.map((game) => {
            const best = bestScores[game.id];
            return (
              <div
                key={game.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-400 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[15px] font-semibold text-sky-800">
                    <span>Trò chơi #{game.number}</span>
                    <span className="text-slate-500">
                      {game.grade === '10-12' ? 'Lớp 10–12' : `Lớp ${game.grade}`}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">{game.title}</h3>
                  <div className="mt-1.5 text-[15px] font-medium text-indigo-700">
                    {MECHANIC_LABELS[game.mechanic]}
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{game.objective}</p>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                  {best && (
                    <div className="flex items-center gap-1.5 text-[15px] font-semibold text-emerald-700">
                      <Trophy className="h-4 w-4" />
                      Kỷ lục: {best.score}/{best.maxScore} điểm
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => launchGame(game)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-[15px] font-bold text-white hover:bg-sky-800"
                  >
                    <Play className="h-4 w-4" />
                    Chơi ngay
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE GAME ARENA
  // =========================================================================
  const totalQ = activeGame.questions.length;
  const correctTotal = Object.values(results).filter((r) => r.correct).length;
  const currentRes = currentQuestion ? results[currentQuestion.id] : undefined;

  const sortedDragBank = [...activeGame.questions]
    .map((q) => q.targetName)
    .sort((a, b) => a.localeCompare(b, 'vi'));
  const usedDragLabels = new Set(Object.values(dragAssignments));

  const sortedRightPairs = [...activeGame.questions]
    .map((q) => q.pairLabel ?? q.targetName)
    .sort((a, b) => a.localeCompare(b, 'vi'));

  return (
    <div className="space-y-4">
      {/* Top Game Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveGame(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Danh sách 20 trò chơi
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              #{activeGame.number}. {activeGame.title}
            </h2>
            <p className="text-[15px] text-slate-600">{activeGame.instruction}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeGame.mechanic === 'timed-click' && (
            <div
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[15px] font-bold ${
                secondsLeft <= 15 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              {secondsLeft} giây
            </div>
          )}
          <div className="rounded-xl bg-sky-50 px-4 py-2 text-[15px] font-bold text-sky-900">
            Điểm: {correctTotal * 10} / {totalQ * 10}
          </div>
          <button
            type="button"
            onClick={() => launchGame(activeGame)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Chơi lại
          </button>
        </div>
      </div>

      {/* Finished Summary Banner */}
      {finished && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="h-10 w-10 text-emerald-700" />
              <div>
                <h3 className="text-xl font-bold text-emerald-950">
                  Hoàn thành trò chơi #{activeGame.number}: {correctTotal}/{totalQ} câu chính xác ({correctTotal * 10}/{totalQ * 10} điểm)
                </h3>
                <p className="mt-0.5 text-[15px] text-emerald-800">
                  Kết quả đã được lưu vào Nhật ký học tập GEO MAP STUDIO trên thiết bị này. Nguồn: {activeGame.source}.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchGame(activeGame)}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-[15px] font-bold text-white hover:bg-emerald-800"
              >
                Chơi lại thử thách
              </button>
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                className="rounded-xl border border-emerald-400 bg-white px-5 py-2.5 text-[15px] font-bold text-emerald-900 hover:bg-emerald-100"
              >
                Chọn trò chơi khác
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Play Workspace: Map + Interaction Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live MapLibre Surface */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
          <div className="w-full">
            <VietnamMapLibre
              mapHandleRef={mapRef}
              mode="physical"
              atlasScope={activeGame.atlasScope}
              enabledLayers={gameEnabledLayers}
              hideBuiltInLabels={true}
              hideBuiltInMarkers={true}
              extraMarkers={gameMarkers}
              extraGeoJson={gameGeoJson}
              onMapClickCoord={handleMapClick}
              heightClass="h-[460px] sm:h-[540px]"
            />
          </div>
          <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-[15px] text-slate-600">
            Nguồn đối chiếu: {activeGame.source}
          </div>
        </div>

        {/* Right Interactive Game Controls */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          {/* Timed 60s Start Gate */}
          {activeGame.mechanic === 'timed-click' && !timerStarted && !finished && (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Clock className="h-12 w-12 text-amber-600" />
              <h3 className="mt-3 text-xl font-bold text-slate-900">Sẵn sàng thử thách 60 giây?</h3>
              <p className="mt-2 text-[15px] text-slate-600">
                Xác định nhanh {totalQ} địa danh trọng điểm trên bản đồ Việt Nam trước khi hết giờ.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTimerStarted(true);
                  startTimeRef.current = Date.now();
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-3 text-[15px] font-bold text-white hover:bg-amber-700"
              >
                <Play className="h-5 w-5" />
                Bắt đầu đếm ngược 60 giây
              </button>
            </div>
          )}

          {/* MECHANIC A: DRAG-DROP LABELS / MAP PUZZLE */}
          {(activeGame.mechanic === 'drag-drop-label' || activeGame.mechanic === 'map-puzzle') && (
            <div className="space-y-4">
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
                <div className="flex items-center gap-2 text-[15px] font-bold text-sky-900">
                  <Sparkles className="h-4 w-4" />
                  Thẻ địa danh / mảnh ghép (kéo thả hoặc nhấn chọn):
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {sortedDragBank.map((label) => {
                    const used = usedDragLabels.has(label);
                    const sel = selectedDragLabel === label;
                    return (
                      <button
                        key={label}
                        type="button"
                        draggable={!finished}
                        onDragStart={() => setDraggingLabel(label)}
                        onDragEnd={() => setDraggingLabel(null)}
                        onClick={() => !finished && setSelectedDragLabel(sel ? null : label)}
                        className={`rounded-lg border px-3 py-2 text-[15px] font-semibold transition ${
                          sel
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : used
                            ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                            : 'border-sky-300 bg-white text-slate-800 hover:border-sky-500'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                {activeGame.questions.map((q, idx) => {
                  const assigned = dragAssignments[q.id];
                  const res = results[q.id];
                  return (
                    <div
                      key={q.id}
                      onDragOver={(e) => !finished && e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (!finished && draggingLabel) {
                          setDragAssignments((prev) => ({ ...prev, [q.id]: draggingLabel }));
                          setDraggingLabel(null);
                        }
                      }}
                      className={`rounded-xl border p-3.5 ${
                        finished
                          ? res?.correct
                            ? 'border-emerald-300 bg-emerald-50'
                            : 'border-rose-300 bg-rose-50'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="text-[15px] font-bold text-slate-900">
                        {idx + 1}. {q.prompt}
                      </div>
                      <button
                        type="button"
                        disabled={finished}
                        onClick={() => {
                          if (selectedDragLabel) {
                            setDragAssignments((prev) => ({ ...prev, [q.id]: selectedDragLabel }));
                            setSelectedDragLabel(null);
                          } else if (assigned) {
                            setDragAssignments((prev) => {
                              const next = { ...prev };
                              delete next[q.id];
                              return next;
                            });
                          }
                        }}
                        className="mt-2 w-full rounded-lg border-2 border-dashed border-sky-300 bg-white px-3 py-2 text-left text-[15px] font-semibold text-sky-900"
                      >
                        {assigned
                          ? `Đã ghép: ${assigned}`
                          : selectedDragLabel
                          ? `Nhấn để ghép "${selectedDragLabel}" vào vị trí ${idx + 1}`
                          : 'Thả thẻ vào đây'}
                      </button>
                      {finished && (
                        <p className="mt-1.5 text-[15px] text-slate-700">
                          <strong>Đáp án: {q.targetName}.</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {!finished && (
                <button
                  type="button"
                  onClick={handleGradeDragDropOrPuzzle}
                  className="w-full rounded-xl bg-emerald-700 px-5 py-3 text-[15px] font-bold text-white hover:bg-emerald-800"
                >
                  Kiểm tra kết quả ghép
                </button>
              )}
            </div>
          )}

          {/* MECHANIC B: MATCH PAIRS */}
          {activeGame.mechanic === 'match-pairs' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
                <Link2 className="h-4 w-4 text-sky-700" />
                Chọn 1 mục ở cột trái rồi chọn vùng tương ứng ở cột phải:
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  {activeGame.questions.map((q, idx) => {
                    const sel = selectedLeftId === q.id;
                    const matched = pairMatches[q.id];
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={finished}
                        onClick={() => {
                          setSelectedLeftId(q.id);
                          if (q.lat && q.lon) mapRef.current?.flyTo(q.lon, q.lat, 5.8);
                        }}
                        className={`w-full rounded-xl border p-3 text-left text-[15px] transition ${
                          sel
                            ? 'border-sky-700 bg-sky-50 ring-2 ring-sky-200'
                            : matched
                            ? 'border-emerald-300 bg-emerald-50/60'
                            : 'border-slate-200 bg-white hover:border-slate-400'
                        }`}
                      >
                        <div className="font-bold text-slate-900">
                          {idx + 1}. {q.prompt}
                        </div>
                        {matched && (
                          <div className="mt-1 text-[15px] font-semibold text-emerald-700">→ {matched}</div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  {sortedRightPairs.map((rightLabel) => {
                    const alreadyUsed = Object.values(pairMatches).includes(rightLabel);
                    return (
                      <button
                        key={rightLabel}
                        type="button"
                        disabled={finished || !selectedLeftId}
                        onClick={() => {
                          if (!selectedLeftId) return;
                          setPairMatches((prev) => ({ ...prev, [selectedLeftId]: rightLabel }));
                          setSelectedLeftId(null);
                        }}
                        className={`w-full rounded-xl border p-3 text-left text-[15px] font-semibold transition ${
                          alreadyUsed
                            ? 'border-slate-200 bg-slate-100 text-slate-500'
                            : selectedLeftId
                            ? 'border-indigo-300 bg-indigo-50/70 text-indigo-950 hover:bg-indigo-100'
                            : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {rightLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {finished && (
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  {activeGame.questions.map((q) => (
                    <div key={q.id} className="rounded-lg bg-slate-50 p-2.5 text-[15px]">
                      <strong>
                        {q.prompt} → {q.pairLabel}
                      </strong>
                      : {q.explanation}
                    </div>
                  ))}
                </div>
              )}

              {!finished && (
                <button
                  type="button"
                  onClick={handleGradePairs}
                  className="w-full rounded-xl bg-emerald-700 px-5 py-3 text-[15px] font-bold text-white hover:bg-emerald-800"
                >
                  Chấm bài ghép đôi
                </button>
              )}
            </div>
          )}

          {/* MECHANIC C: STEP-BY-STEP (MAP-CLICK, COORD-PIN, TIMED-CLICK, FILL-BLANK, REGION-CLASSIFY, VECTOR-DIRECTION, COMPOSITE) */}
          {!isBoardLevelMechanic && currentQuestion && (activeGame.mechanic !== 'timed-click' || timerStarted) && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[15px] font-semibold text-sky-800">
                <span>
                  Câu {qIndex + 1} / {totalQ}
                </span>
                <span>{MECHANIC_LABELS[effectiveStepMechanic]}</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[16px] font-bold leading-relaxed text-slate-900">{currentQuestion.prompt}</p>
                {(effectiveStepMechanic === 'map-click' ||
                  effectiveStepMechanic === 'coordinate-pin' ||
                  effectiveStepMechanic === 'timed-click') &&
                  !currentRes && (
                    <div className="mt-2.5 flex items-center gap-2 text-[15px] font-semibold text-amber-800">
                      <Crosshair className="h-4 w-4" />
                      Hãy nhấp trực tiếp lên bản đồ bên trái để ghim vị trí!
                    </div>
                  )}
              </div>

              {/* Fill blank input */}
              {effectiveStepMechanic === 'fill-blank' && !currentRes && (
                <form onSubmit={handleSubmitFillBlank} className="space-y-3">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Nhập tên địa danh đang nhấp nháy trên bản đồ..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-sky-700 px-5 py-3 text-[15px] font-bold text-white hover:bg-sky-800"
                  >
                    Xác nhận địa danh
                  </button>
                </form>
              )}

              {/* Region classify / Vector direction / Distance choices */}
              {(effectiveStepMechanic === 'region-classify' || effectiveStepMechanic === 'vector-direction') &&
                currentQuestion.directionChoices && (
                  <div className="space-y-2.5">
                    {currentQuestion.directionChoices.map((choice) => {
                      const expected =
                        currentQuestion.directionExpected ??
                        currentQuestion.category ??
                        currentQuestion.targetName;
                      const chosen = currentRes?.userDetail === choice;
                      const isRightChoice = choice === expected;
                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={Boolean(currentRes)}
                          onClick={() => handleSelectChoice(choice)}
                          className={`flex w-full items-center gap-2.5 rounded-xl border p-3.5 text-left text-[15px] font-semibold transition ${
                            currentRes
                              ? isRightChoice
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                                : chosen
                                ? 'border-rose-500 bg-rose-50 text-rose-950'
                                : 'border-slate-200 bg-slate-50 text-slate-500'
                              : 'border-slate-300 bg-white text-slate-900 hover:border-sky-500 hover:bg-sky-50'
                          }`}
                        >
                          <Compass className="h-4 w-4 shrink-0 text-sky-700" />
                          <span>{choice}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* Instant feedback & explanation */}
              {currentRes && (
                <div
                  className={`rounded-xl border p-4 text-[15px] ${
                    currentRes.correct
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-rose-300 bg-rose-50 text-rose-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {currentRes.correct ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        Chính xác! (+10 điểm)
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-rose-600" />
                        Chưa chính xác – Đáp án: {currentQuestion.targetName}
                      </>
                    )}
                  </div>
                  <div className="mt-1 font-medium">{currentRes.userDetail}</div>
                  <p className="mt-2 leading-relaxed text-slate-800">{currentQuestion.explanation}</p>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[15px] text-slate-600">
                    <MapPin className="h-4 w-4" />
                    Nguồn: {currentQuestion.source}
                  </div>

                  {activeGame.mechanic !== 'timed-click' && !finished && (
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="mt-3 w-full rounded-xl bg-sky-700 px-5 py-2.5 text-[15px] font-bold text-white hover:bg-sky-800"
                    >
                      {qIndex < totalQ - 1 ? 'Sang câu tiếp theo →' : 'Hoàn thành & Lưu điểm'}
                    </button>
                  )}
                </div>
              )}

              {/* Progress strip */}
              <div className="flex items-center gap-1.5 pt-2">
                {activeGame.questions.map((q, idx) => {
                  const r = results[q.id];
                  return (
                    <div
                      key={q.id}
                      className={`h-2.5 flex-1 rounded-full ${
                        r
                          ? r.correct
                            ? 'bg-emerald-500'
                            : 'bg-rose-500'
                          : idx === qIndex
                          ? 'bg-sky-600'
                          : 'bg-slate-200'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MapGamesArena;
