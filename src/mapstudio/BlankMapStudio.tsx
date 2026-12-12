import React, { useCallback, useMemo, useRef, useState } from 'react';
import type { Feature, FeatureCollection, LineString } from 'geojson';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CheckCircle2,
  ClipboardCheck,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  MapPin,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  Type,
  XCircle,
} from 'lucide-react';
import { VietnamMapLibre, ExtraMapMarker, VietnamMapLibreHandle } from '../components/VietnamMapLibre';
import { db } from '../core/db';
import { BLANK_MAP_PRESETS } from './mapGamesData';
import { normalizeViText } from './mapLibraryData';
import { BlankMapPreset, BlankMapTargetItem } from './types';

type BlankMode = 'fill-name' | 'drag-drop' | 'click-location' | 'teacher-key';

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

function matchesTargetName(input: string, target: BlankMapTargetItem): boolean {
  const clean = normalizeViText(input);
  if (!clean || clean.length < 2) return false;
  const candidates = [target.name, ...target.aliases].map(normalizeViText);
  return candidates.some((c) => c === clean || (clean.length >= 4 && (c.includes(clean) || clean.includes(c))));
}

function stripVietnameseForPdf(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[–—]/g, '-')
    .replace(/[′]/g, "'");
}

interface BlankMapStudioProps {
  onBackToHub?: () => void;
}

const BlankMapStudio: React.FC<BlankMapStudioProps> = () => {
  const mapRef = useRef<VietnamMapLibreHandle | null>(null);
  const startedAtRef = useRef<number>(Date.now());

  const [presetId, setPresetId] = useState<string>(BLANK_MAP_PRESETS[0].id);
  const [blankMode, setBlankMode] = useState<BlankMode>('fill-name');

  // Layer hiding controls
  const [hideNames, setHideNames] = useState<boolean>(true);
  const [hideBuiltInMarkers, setHideBuiltInMarkers] = useState<boolean>(true);
  const [showRivers, setShowRivers] = useState<boolean>(true);
  const [showRegions, setShowRegions] = useState<boolean>(false);
  const [showHints, setShowHints] = useState<boolean>(true);

  // Fill-name state
  const [typedAnswers, setTypedAnswers] = useState<Record<string, string>>({});

  // Drag-drop state
  const [assignedLabels, setAssignedLabels] = useState<Record<string, string>>({});
  const [selectedBankLabel, setSelectedBankLabel] = useState<string | null>(null);
  const [draggingLabel, setDraggingLabel] = useState<string | null>(null);

  // Click-location state
  const [clickTargetIdx, setClickTargetIdx] = useState<number>(0);
  const [clickResults, setClickResults] = useState<
    Record<string, { lat: number; lon: number; errorKm: number; correct: boolean }>
  >({});

  // Grading & teacher manual review state
  const [graded, setGraded] = useState<boolean>(false);
  const [manualOverrides, setManualOverrides] = useState<Record<string, boolean>>({});
  const [teacherNote, setTeacherNote] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const preset: BlankMapPreset = useMemo(
    () => BLANK_MAP_PRESETS.find((p) => p.id === presetId) ?? BLANK_MAP_PRESETS[0],
    [presetId]
  );

  // Deterministic shuffled bank of names for Drag-Drop mode
  const shuffledLabelBank = useMemo(() => {
    const names = preset.targets.map((t) => t.name);
    return [...names].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [preset]);

  const enabledLayers = useMemo(() => {
    const s = new Set<string>(['bien-dao', 'dia-hinh']);
    if (showRivers) s.add('song-ngoi');
    if (showRegions) s.add('hanh-chinh');
    return s;
  }, [showRivers, showRegions]);

  const resetAttempt = useCallback((nextPresetId?: string) => {
    if (nextPresetId) setPresetId(nextPresetId);
    setTypedAnswers({});
    setAssignedLabels({});
    setSelectedBankLabel(null);
    setClickTargetIdx(0);
    setClickResults({});
    setGraded(false);
    setManualOverrides({});
    setSavedNotice(null);
    startedAtRef.current = Date.now();
  }, []);

  const currentClickTarget = preset.targets[clickTargetIdx] ?? null;

  const handleMapClick = useCallback(
    (pt: { lat: number; lon: number }) => {
      if (blankMode !== 'click-location' || !currentClickTarget || graded) return;
      const errKm = haversineKm(pt.lat, pt.lon, currentClickTarget.lat, currentClickTarget.lon);
      const isCorrect = errKm <= preset.toleranceKm;
      setClickResults((prev) => ({
        ...prev,
        [currentClickTarget.id]: {
          lat: pt.lat,
          lon: pt.lon,
          errorKm: Math.round(errKm),
          correct: isCorrect,
        },
      }));
      if (clickTargetIdx < preset.targets.length - 1) {
        setClickTargetIdx((idx) => idx + 1);
      }
    },
    [blankMode, currentClickTarget, graded, preset.toleranceKm, preset.targets.length, clickTargetIdx]
  );

  const evaluateTarget = useCallback(
    (target: BlankMapTargetItem): boolean => {
      if (manualOverrides[target.id] !== undefined) {
        return manualOverrides[target.id];
      }
      if (blankMode === 'fill-name') {
        return matchesTargetName(typedAnswers[target.id] ?? '', target);
      }
      if (blankMode === 'drag-drop') {
        return assignedLabels[target.id] === target.name;
      }
      if (blankMode === 'click-location') {
        return Boolean(clickResults[target.id]?.correct);
      }
      return true;
    },
    [blankMode, typedAnswers, assignedLabels, clickResults, manualOverrides]
  );

  const scoreSummary = useMemo(() => {
    const maxScore = preset.targets.reduce((acc, t) => acc + t.points, 0);
    let score = 0;
    let correctCount = 0;
    const wrongItems: string[] = [];
    for (const t of preset.targets) {
      if (evaluateTarget(t)) {
        score += t.points;
        correctCount += 1;
      } else {
        wrongItems.push(t.name);
      }
    }
    return {
      score,
      maxScore,
      correctCount,
      total: preset.targets.length,
      wrongItems,
    };
  }, [preset.targets, evaluateTarget]);

  const handleGradeAndSave = async () => {
    setGraded(true);
    const durationSeconds = Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000));
    try {
      await db.mapLearningLogs.add({
        mapId: preset.id,
        mapTitle: preset.title,
        grade: preset.grade,
        mode: 'blank-map',
        activityType: `Bản đồ câm (${blankMode === 'fill-name' ? 'Điền tên' : blankMode === 'drag-drop' ? 'Kéo thả nhãn' : 'Nhấp chọn vị trí'})`,
        score: scoreSummary.score,
        maxScore: scoreSummary.maxScore,
        correctCount: scoreSummary.correctCount,
        wrongCount: scoreSummary.total - scoreSummary.correctCount,
        wrongItems: scoreSummary.wrongItems,
        durationSeconds,
        completedAt: new Date().toISOString(),
      });
      setSavedNotice('Đã chấm bài và lưu kết quả vào nhật ký học tập trên thiết bị.');
    } catch {
      setSavedNotice('Đã chấm bài hoàn tất.');
    }
  };

  const handleExportPdf = (includeAnswerKey: boolean) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    doc.setFontSize(15);
    doc.text(stripVietnameseForPdf('PHIEU THUC HANH BAN DO CAM - GEO MAP STUDIO'), 14, 16);
    doc.setFontSize(11);
    doc.text(stripVietnameseForPdf(`Chu de: ${preset.title}`), 14, 24);
    doc.text(stripVietnameseForPdf(`Bai hoc: ${preset.lessonRef} | Lop ${preset.grade}`), 14, 30);
    doc.text(stripVietnameseForPdf('Ho va ten hoc sinh: ...........................................   Lop: ...........'), 14, 38);

    // Optional embedded map snapshot
    const snapshot = mapRef.current?.capturePng();
    let tableStartY = 44;
    if (snapshot && snapshot.startsWith('data:image/')) {
      try {
        doc.addImage(snapshot, 'PNG', 14, 42, 182, 92);
        tableStartY = 139;
      } catch {
        tableStartY = 44;
      }
    }

    const rows = preset.targets.map((t, idx) => [
      String(idx + 1),
      stripVietnameseForPdf(t.category),
      `${t.lat.toFixed(2)}N, ${t.lon.toFixed(2)}E`,
      stripVietnameseForPdf(t.hint),
      includeAnswerKey ? stripVietnameseForPdf(t.name) : '................................',
      String(t.points),
    ]);

    autoTable(doc, {
      startY: tableStartY,
      head: [['STT', 'Nhom', 'Toa do WGS84', 'Goi y dia li', includeAnswerKey ? 'Dap an chuan' : 'Dien ten dia danh', 'Diem']],
      body: rows,
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 76, 129] },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 250;
    doc.setFontSize(9);
    doc.text(stripVietnameseForPdf(`Nguon du lieu: ${preset.source}`), 14, Math.min(282, finalY + 8));
    if (teacherNote.trim()) {
      doc.text(stripVietnameseForPdf(`Ghi chu giao vien: ${teacherNote.trim()}`), 14, Math.min(288, finalY + 14));
    }

    doc.save(`${preset.id}${includeAnswerKey ? '-dap-an' : '-phieu-bai-tap'}.pdf`);
  };

  // Markers displayed on the map
  const extraMarkers: ExtraMapMarker[] = useMemo(() => {
    const markers: ExtraMapMarker[] = [];

    if (blankMode === 'click-location') {
      // Show user click pins; reveal true targets only after clicking or grading
      preset.targets.forEach((t, idx) => {
        const res = clickResults[t.id];
        if (res) {
          markers.push({
            id: `click-${t.id}`,
            badge: `${idx + 1}`,
            label: `${idx + 1}. Bạn chọn (${res.errorKm} km)`,
            lat: res.lat,
            lon: res.lon,
            color: res.correct ? '#059669' : '#dc2626',
            showLabel: true,
          });
          markers.push({
            id: `true-${t.id}`,
            badge: '✓',
            label: t.name,
            lat: t.lat,
            lon: t.lon,
            color: '#0284c7',
            showLabel: true,
          });
        } else if (graded) {
          markers.push({
            id: `missed-${t.id}`,
            badge: `${idx + 1}`,
            label: t.name,
            lat: t.lat,
            lon: t.lon,
            color: '#d97706',
            showLabel: true,
          });
        }
      });
      return markers;
    }

    // Fill-name, Drag-drop, Teacher-key: display numbered pins on map
    preset.targets.forEach((t, idx) => {
      const assigned = blankMode === 'drag-drop' ? assignedLabels[t.id] : typedAnswers[t.id];
      const isOk = graded ? evaluateTarget(t) : false;
      const showActualName = blankMode === 'teacher-key' || graded || !hideNames;
      markers.push({
        id: t.id,
        badge: `${idx + 1}`,
        label: showActualName
          ? `${idx + 1}. ${t.name}`
          : assigned
          ? `${idx + 1}. ${assigned}`
          : `Vị trí ${idx + 1}`,
        lat: t.lat,
        lon: t.lon,
        color:
          blankMode === 'teacher-key'
            ? '#0284c7'
            : graded
            ? isOk
              ? '#059669'
              : '#dc2626'
            : assigned
            ? '#2563eb'
            : '#d97706',
        showLabel: showActualName || Boolean(assigned),
        onClick: () => {
          if (blankMode === 'drag-drop' && selectedBankLabel && !graded) {
            setAssignedLabels((prev) => ({ ...prev, [t.id]: selectedBankLabel }));
            setSelectedBankLabel(null);
          } else {
            mapRef.current?.flyTo(t.lon, t.lat, preset.atlasScope === 'world' ? 3.2 : 6.4);
          }
        },
      });
    });

    return markers;
  }, [
    blankMode,
    preset.targets,
    preset.atlasScope,
    clickResults,
    graded,
    assignedLabels,
    typedAnswers,
    hideNames,
    evaluateTarget,
    selectedBankLabel,
  ]);

  // Connecting lines between student click and real target in click-location mode
  const errorLinesGeoJson: FeatureCollection | null = useMemo(() => {
    if (blankMode !== 'click-location') return null;
    const features: Feature<LineString>[] = [];
    preset.targets.forEach((t) => {
      const res = clickResults[t.id];
      if (!res) return;
      features.push({
        type: 'Feature',
        properties: { color: res.correct ? '#059669' : '#dc2626' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [res.lon, res.lat],
            [t.lon, t.lat],
          ],
        },
      });
    });
    return features.length > 0 ? { type: 'FeatureCollection', features } : null;
  }, [blankMode, preset.targets, clickResults]);

  const usedBankLabels = useMemo(() => new Set(Object.values(assignedLabels)), [assignedLabels]);

  return (
    <div className="space-y-5">
      {/* Header & Preset Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-slate-900">Bản đồ câm thông minh</h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Ẩn tên địa danh, rèn kỹ năng định vị lãnh thổ Việt Nam &amp; Thế giới, tự động chấm điểm và xuất phiếu PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportPdf(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Xuất phiếu PDF (HS)
            </button>
            <button
              type="button"
              onClick={() => handleExportPdf(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-[15px] font-semibold text-sky-800 hover:bg-sky-100"
            >
              <Download className="h-4 w-4" />
              Xuất PDF đáp án (GV)
            </button>
          </div>
        </div>

        {/* Preset Cards Strip (Responsive Grid - Zero horizontal overflow) */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {BLANK_MAP_PRESETS.map((p) => {
            const active = p.id === preset.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => resetAttempt(p.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-200'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[15px] font-semibold text-sky-800">
                  <span>Địa lí lớp {p.grade}</span>
                  <span className="text-slate-500">{p.targets.length} địa danh</span>
                </div>
                <div className="mt-1 text-[15px] font-bold leading-snug text-slate-900">{p.title}</div>
                <div className="mt-1 text-[15px] text-slate-600">{p.lessonRef}</div>
              </button>
            );
          })}
        </div>

        {/* Mode Selector & Layer Visibility Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'fill-name', label: 'Điền tên địa danh', icon: Type },
                { id: 'drag-drop', label: 'Kéo thả nhãn', icon: Sparkles },
                { id: 'click-location', label: 'Nhấp chọn vị trí', icon: MousePointerClick },
                { id: 'teacher-key', label: 'Chế độ đáp án GV', icon: GraduationCap },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = blankMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setBlankMode(m.id);
                    setGraded(false);
                    setSavedNotice(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition ${
                    active
                      ? 'bg-sky-700 text-white shadow-sm'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[15px] text-slate-700">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={hideNames}
                onChange={(e) => setHideNames(e.target.checked)}
                className="h-4 w-4 accent-sky-700"
              />
              {hideNames ? <EyeOff className="h-4 w-4 text-amber-700" /> : <Eye className="h-4 w-4 text-sky-700" />}
              Ẩn tên địa danh
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={hideBuiltInMarkers}
                onChange={(e) => setHideBuiltInMarkers(e.target.checked)}
                className="h-4 w-4 accent-sky-700"
              />
              Ẩn ký hiệu gốc
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showRivers}
                onChange={(e) => setShowRivers(e.target.checked)}
                className="h-4 w-4 accent-sky-700"
              />
              Sông ngòi
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showRegions}
                onChange={(e) => setShowRegions(e.target.checked)}
                className="h-4 w-4 accent-sky-700"
              />
              Ranh giới vùng
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={showHints}
                onChange={(e) => setShowHints(e.target.checked)}
                className="h-4 w-4 accent-sky-700"
              />
              Gợi ý địa lí
            </label>
          </div>
        </div>
      </div>

      {/* Main Split: Live Blank Map + Interactive Answer Sheet */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Top: Live Map */}
        <div className="space-y-3 lg:col-span-7">
          {blankMode === 'click-location' && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
              {currentClickTarget && !graded ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[15px] font-semibold text-amber-900">
                      Mục tiêu {clickTargetIdx + 1}/{preset.targets.length}: Hãy nhấp trực tiếp trên bản đồ vào vị trí:
                    </div>
                    <div className="mt-1 text-lg font-bold text-slate-900">{currentClickTarget.name}</div>
                    {showHints && (
                      <div className="mt-0.5 text-[15px] text-slate-700">Gợi ý: {currentClickTarget.hint}</div>
                    )}
                  </div>
                  <div className="text-[15px] font-semibold text-amber-800">
                    Sai số cho phép: ≤ {preset.toleranceKm} km
                  </div>
                </div>
              ) : (
                <div className="text-[15px] font-semibold text-emerald-800">
                  Đã đánh dấu xong các mục tiêu trên bản đồ. Bấm &quot;Chấm điểm bản đồ câm&quot; để xem tổng kết!
                </div>
              )}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="w-full">
              <VietnamMapLibre
                mapHandleRef={mapRef}
                mode="physical"
                atlasScope={preset.atlasScope}
                enabledLayers={enabledLayers}
                hideBuiltInLabels={hideNames && blankMode !== 'teacher-key'}
                hideBuiltInMarkers={hideBuiltInMarkers && blankMode !== 'teacher-key'}
                extraMarkers={extraMarkers}
                extraGeoJson={errorLinesGeoJson}
                onMapClickCoord={handleMapClick}
                hideModeSwitch={false}
                heightClass="h-[460px] sm:h-[540px]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-[15px] text-slate-600">
              <span>Nguồn chuẩn: {preset.source}</span>
              <span>Hệ tọa độ WGS84 (EPSG:4326)</span>
            </div>
          </div>
        </div>

        {/* Right: Student Worksheet & Grading Panel */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900">
                {blankMode === 'fill-name' && 'Phiếu điền tên địa danh'}
                {blankMode === 'drag-drop' && 'Ngân hàng nhãn kéo thả'}
                {blankMode === 'click-location' && 'Danh sách mục tiêu định vị'}
                {blankMode === 'teacher-key' && 'Đáp án & Bảng kiểm giáo viên'}
              </h3>
              <button
                type="button"
                onClick={() => resetAttempt()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Làm lại
              </button>
            </div>

            {/* Label Bank for Drag-Drop Mode */}
            {blankMode === 'drag-drop' && (
              <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
                <div className="text-[15px] font-semibold text-sky-900">
                  Kéo thẻ bên dưới thả vào ô số, hoặc nhấn chọn thẻ rồi nhấn vào ô số tương ứng:
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {shuffledLabelBank.map((label) => {
                    const used = usedBankLabels.has(label);
                    const selected = selectedBankLabel === label;
                    return (
                      <button
                        key={label}
                        type="button"
                        draggable={!graded}
                        onDragStart={() => setDraggingLabel(label)}
                        onDragEnd={() => setDraggingLabel(null)}
                        onClick={() => !graded && setSelectedBankLabel(selected ? null : label)}
                        className={`rounded-lg border px-3 py-2 text-[15px] font-semibold transition ${
                          selected
                            ? 'border-sky-700 bg-sky-700 text-white shadow-sm'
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
            )}

            {/* Targets List */}
            <div className="mt-4 max-h-[430px] space-y-3 overflow-y-auto pr-1">
              {preset.targets.map((target, idx) => {
                const isCorrect = graded ? evaluateTarget(target) : null;
                const clickInfo = clickResults[target.id];

                return (
                  <div
                    key={target.id}
                    onDragOver={(e) => {
                      if (blankMode === 'drag-drop' && !graded) e.preventDefault();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (blankMode === 'drag-drop' && draggingLabel && !graded) {
                        setAssignedLabels((prev) => ({ ...prev, [target.id]: draggingLabel }));
                        setDraggingLabel(null);
                      }
                    }}
                    className={`rounded-xl border p-3.5 transition ${
                      graded
                        ? isCorrect
                          ? 'border-emerald-300 bg-emerald-50/70'
                          : 'border-rose-300 bg-rose-50/70'
                        : blankMode === 'click-location' && idx === clickTargetIdx
                        ? 'border-amber-400 bg-amber-50/60'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          mapRef.current?.flyTo(
                            target.lon,
                            target.lat,
                            preset.atlasScope === 'world' ? 3.2 : 6.4
                          )
                        }
                        className="inline-flex items-center gap-2 text-left text-[15px] font-bold text-slate-900 hover:text-sky-700"
                      >
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-700 text-[15px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span>
                          {blankMode === 'click-location' || blankMode === 'teacher-key'
                            ? target.name
                            : `${target.category} #${idx + 1}`}
                        </span>
                      </button>
                      <span className="shrink-0 text-[15px] font-semibold text-slate-500">
                        {target.points} điểm
                      </span>
                    </div>

                    {showHints && (
                      <p className="mt-1.5 flex items-start gap-1.5 text-[15px] text-slate-600">
                        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{target.hint}</span>
                      </p>
                    )}

                    {/* Fill-name input */}
                    {blankMode === 'fill-name' && (
                      <div className="mt-2.5">
                        <input
                          type="text"
                          value={typedAnswers[target.id] ?? ''}
                          disabled={graded}
                          onChange={(e) =>
                            setTypedAnswers((prev) => ({ ...prev, [target.id]: e.target.value }))
                          }
                          placeholder="Nhập tên địa danh (không phân biệt dấu)..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px] text-slate-900 focus:border-sky-600 focus:outline-none disabled:bg-slate-100"
                        />
                      </div>
                    )}

                    {/* Drag-drop slot */}
                    {blankMode === 'drag-drop' && (
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={graded}
                          onClick={() => {
                            if (selectedBankLabel) {
                              setAssignedLabels((prev) => ({ ...prev, [target.id]: selectedBankLabel }));
                              setSelectedBankLabel(null);
                            } else if (assignedLabels[target.id]) {
                              setAssignedLabels((prev) => {
                                const next = { ...prev };
                                delete next[target.id];
                                return next;
                              });
                            }
                          }}
                          className={`flex-1 rounded-lg border-2 border-dashed px-3 py-2 text-left text-[15px] font-semibold ${
                            assignedLabels[target.id]
                              ? 'border-sky-500 bg-white text-sky-900'
                              : 'border-slate-300 bg-white/80 text-slate-500'
                          }`}
                        >
                          {assignedLabels[target.id]
                            ? `Đã gắn: ${assignedLabels[target.id]} (nhấn để gỡ)`
                            : selectedBankLabel
                            ? `Nhấn để gắn "${selectedBankLabel}" vào vị trí ${idx + 1}`
                            : 'Kéo thả nhãn vào đây'}
                        </button>
                      </div>
                    )}

                    {/* Click-location status */}
                    {blankMode === 'click-location' && (
                      <div className="mt-2 flex items-center justify-between gap-2 text-[15px]">
                        {clickInfo ? (
                          <span className={clickInfo.correct ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                            Sai số: {clickInfo.errorKm} km ({clickInfo.correct ? 'Đạt' : `Vượt ${preset.toleranceKm} km`})
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setClickTargetIdx(idx)}
                            className="inline-flex items-center gap-1.5 font-semibold text-sky-700 hover:underline"
                          >
                            <Crosshair className="h-4 w-4" />
                            Chọn để nhấp trên bản đồ
                          </button>
                        )}
                      </div>
                    )}

                    {/* Teacher key info */}
                    {blankMode === 'teacher-key' && (
                      <div className="mt-2 flex items-center gap-2 text-[15px] font-semibold text-sky-800">
                        <MapPin className="h-4 w-4" />
                        Tọa độ chuẩn: {target.lat.toFixed(3)}°B, {target.lon.toFixed(3)}°Đ
                      </div>
                    )}

                    {/* Graded Result + Manual Review Toggle */}
                    {graded && blankMode !== 'teacher-key' && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2 text-[15px]">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span className="text-emerald-800">Chính xác: {target.name}</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-rose-600" />
                              <span className="text-rose-800">Đáp án chuẩn: {target.name}</span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setManualOverrides((prev) => ({
                              ...prev,
                              [target.id]: !isCorrect,
                            }))
                          }
                          className="text-[15px] font-medium text-sky-700 underline hover:text-sky-900"
                        >
                          {isCorrect ? 'GV chấm lại: Sai' : 'GV công nhận: Đúng'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Grading CTA & Result Summary */}
            {blankMode !== 'teacher-key' && (
              <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleGradeAndSave}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-[15px] font-bold text-white shadow-sm hover:bg-emerald-800"
                >
                  <ClipboardCheck className="h-5 w-5" />
                  Chấm điểm bản đồ câm &amp; Lưu tiến độ
                </button>

                {graded && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-[15px]">
                    <div className="flex items-center justify-between font-bold text-emerald-900">
                      <span>Kết quả: {scoreSummary.correctCount}/{scoreSummary.total} địa danh đúng</span>
                      <span className="text-lg">
                        {scoreSummary.score}/{scoreSummary.maxScore} điểm
                      </span>
                    </div>
                    {savedNotice && <p className="mt-1 text-emerald-800">{savedNotice}</p>}
                    <div className="mt-2.5">
                      <label className="block font-semibold text-slate-700">Nhận xét của giáo viên (in vào phiếu PDF):</label>
                      <input
                        type="text"
                        value={teacherNote}
                        onChange={(e) => setTeacherNote(e.target.value)}
                        placeholder="Ví dụ: Nắm chắc vị trí Hoàng Sa – Trường Sa, cần ôn thêm dãy núi Tây Bắc."
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px] text-slate-900"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlankMapStudio;
