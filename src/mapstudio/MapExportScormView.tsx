import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  CheckCircle2,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Info,
  PackageCheck,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { db } from '../core/db';
import {
  exportHtmlZip,
  exportLearningLogsExcel,
  exportProjectBundleJson,
  exportProjectCsv,
  exportProjectGeoJson,
  exportProjectPdf,
  exportScormPackage,
  exportStandaloneHtml,
} from './MapExportScormManager';
import { STARTER_MAP_PROJECTS } from './mapLibraryData';
import { MapAuthoringProject, MapLearningLogRecord } from './types';

interface MapExportScormViewProps {
  selectedProject?: MapAuthoringProject | null;
  onRetryGames?: () => void;
  onRetryBlankMaps?: () => void;
}

const MapExportScormView: React.FC<MapExportScormViewProps> = ({
  selectedProject,
  onRetryGames,
  onRetryBlankMaps,
}) => {
  const [projects, setProjects] = useState<MapAuthoringProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>(selectedProject?.id ?? '');
  const [scormVersion, setScormVersion] = useState<'1.2' | '2004'>('1.2');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  // Learning Tracker logs
  const [logs, setLogs] = useState<MapLearningLogRecord[]>([]);

  const loadData = useCallback(async () => {
    try {
      let projRows = await db.mapProjects.orderBy('updatedAt').reverse().toArray();
      if (projRows.length === 0) {
        await db.mapProjects.bulkPut(STARTER_MAP_PROJECTS);
        projRows = await db.mapProjects.orderBy('updatedAt').reverse().toArray();
      }
      setProjects(projRows);
      setActiveProjectId((curr) => curr || selectedProject?.id || projRows[0]?.id || '');

      const logRows = await db.mapLearningLogs.orderBy('completedAt').reverse().toArray();
      setLogs(logRows);
    } catch {
      setProjects(STARTER_MAP_PROJECTS);
      setActiveProjectId((curr) => curr || STARTER_MAP_PROJECTS[0]?.id || '');
    }
  }, [selectedProject?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedProject?.id) setActiveProjectId(selectedProject.id);
  }, [selectedProject]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const runAsyncExport = async (label: string, fn: () => Promise<void> | void) => {
    setBusy(true);
    setExportStatus(null);
    try {
      await fn();
      setExportStatus(`Đã tạo và tải xuống thành công: ${label}`);
    } catch {
      setExportStatus(`Không thể xuất ${label}. Vui lòng thử lại.`);
    } finally {
      setBusy(false);
    }
  };

  const logStats = useMemo(() => {
    const totalAttempts = logs.length;
    const scoredLogs = logs.filter((l) => typeof l.score === 'number' && typeof l.maxScore === 'number' && l.maxScore > 0);
    const avgPct =
      scoredLogs.length > 0
        ? Math.round(
            (scoredLogs.reduce((acc, l) => acc + (l.score! / l.maxScore!) * 100, 0) / scoredLogs.length)
          )
        : 0;
    const wrongFreq = new Map<string, number>();
    logs.forEach((l) => {
      (l.wrongItems ?? []).forEach((item) => {
        wrongFreq.set(item, (wrongFreq.get(item) ?? 0) + 1);
      });
    });
    const topWrong = Array.from(wrongFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    return { totalAttempts, avgPct, topWrong };
  }, [logs]);

  const handleClearLogs = async () => {
    await db.mapLearningLogs.clear();
    setLogs([]);
    setExportStatus('Đã xóa nhật ký học tập bản đồ trên thiết bị này.');
  };

  return (
    <div className="space-y-6">
      {/* SECTION A: EXPORT & SCORM PACKAGER */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Xuất học liệu số &amp; Đóng gói SCORM 1.2 / SCORM 2004
            </h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Xuất trực tiếp bản đồ tương tác thành 1 tệp HTML độc lập, gói HTML ZIP, gói SCORM chuẩn LMS (Moodle/Canvas/Olm), PDF, GeoJSON, CSV và tệp dự án <code>.geomap.json</code>.
            </p>
          </div>
        </div>

        {/* Project Picker */}
        <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-12">
          <div className="md:col-span-7">
            <label className="block text-[15px] font-bold text-slate-800">Chọn dự án bản đồ cần xuất học liệu:</label>
            <select
              value={activeProject?.id ?? ''}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] font-semibold text-slate-900"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  [Lớp {p.grade}] {p.title} ({p.features.length} đối tượng – {p.reviewStatus})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-[15px] font-bold text-slate-800">Chuẩn gói SCORM LMS:</label>
            <div className="mt-1.5 flex gap-2">
              <button
                type="button"
                onClick={() => setScormVersion('1.2')}
                className={`flex-1 rounded-xl border px-3 py-2.5 text-[15px] font-bold ${
                  scormVersion === '1.2'
                    ? 'border-sky-700 bg-sky-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                SCORM 1.2 (Khuyên dùng Moodle)
              </button>
              <button
                type="button"
                onClick={() => setScormVersion('2004')}
                className={`flex-1 rounded-xl border px-3 py-2.5 text-[15px] font-bold ${
                  scormVersion === '2004'
                    ? 'border-sky-700 bg-sky-700 text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                SCORM 2004
              </button>
            </div>
          </div>
        </div>

        {exportStatus && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] font-semibold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>{exportStatus}</span>
          </div>
        )}

        {/* Export Cards Grid */}
        {activeProject && (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {/* 1. SCORM Package */}
            <div className="flex flex-col justify-between rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-bold text-emerald-950">
                  <PackageCheck className="h-5 w-5 text-emerald-700" />
                  Gói SCORM {scormVersion} (.zip)
                </div>
                <p className="mt-1.5 text-[15px] text-slate-700">
                  Chứa đầy đủ <code>imsmanifest.xml</code> ở thư mục gốc, <code>scorm-adapter.js</code> kết nối chuẩn{' '}
                  {scormVersion === '1.2' ? 'API (LMSInitialize/Commit)' : 'API_1484_11 (progress_measure)'}, lưu trạng thái{' '}
                  <code>suspend_data</code> và không gửi điểm giả khi bài ở chế độ khám phá.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAsyncExport(`Gói SCORM ${scormVersion} (.zip)`, () =>
                    exportScormPackage(activeProject, scormVersion)
                  )
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-[15px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Tải gói SCORM {scormVersion}
              </button>
            </div>

            {/* 2. Standalone Single HTML */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <FileCode2 className="h-5 w-5 text-sky-700" />
                  1 tệp HTML độc lập (.html)
                </div>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Nhúng toàn bộ giao diện, mã tương tác, ảnh &amp; dữ liệu vào duy nhất 1 tệp HTML — nhấp đúp mở ngay trên trình duyệt không cần Internet hay máy chủ.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAsyncExport('Tệp HTML độc lập (.html)', () => exportStandaloneHtml(activeProject))
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-[15px] font-bold text-white hover:bg-sky-800"
              >
                <Download className="h-4 w-4" />
                Tải 1 tệp HTML độc lập
              </button>
            </div>

            {/* 3. HTML ZIP Package */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Archive className="h-5 w-5 text-indigo-700" />
                  Gói Web HTML ZIP (.zip)
                </div>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Cấu trúc sạch gồm <code>index.html</code>, <code>styles.css</code>, <code>app.js</code>,{' '}
                  <code>map-data.json</code> và hướng dẫn chạy HTTP nội bộ để nhúng vào website trường học.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAsyncExport('Gói HTML ZIP', () => exportHtmlZip(activeProject))}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-[15px] font-bold text-indigo-900 hover:bg-indigo-100"
              >
                <Download className="h-4 w-4" />
                Tải gói HTML ZIP
              </button>
            </div>

            {/* 4. Printable PDF Worksheet */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <FileText className="h-5 w-5 text-rose-700" />
                  Phiếu học liệu in PDF (.pdf)
                </div>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Bảng tổng hợp toàn bộ địa danh, tọa độ WGS84, thuyết minh và hệ thống câu hỏi – đáp án phục vụ in ấn lớp học.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAsyncExport('Phiếu học liệu PDF', () => exportProjectPdf(activeProject))}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[15px] font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Xuất PDF học liệu
              </button>
            </div>

            {/* 5. GIS GeoJSON & CSV */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <FileJson className="h-5 w-5 text-amber-700" />
                  Dữ liệu GIS (GeoJSON &amp; CSV)
                </div>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Xuất lớp đối tượng tọa độ chuẩn WGS84 để mở tiếp trên QGIS, Google Earth hoặc xử lý bảng tính Excel.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => runAsyncExport('GeoJSON', () => exportProjectGeoJson(activeProject))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[15px] font-bold text-slate-800 hover:bg-slate-50"
                >
                  Tải .geojson
                </button>
                <button
                  type="button"
                  onClick={() => runAsyncExport('CSV', () => exportProjectCsv(activeProject))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[15px] font-bold text-slate-800 hover:bg-slate-50"
                >
                  Tải .csv
                </button>
              </div>
            </div>

            {/* 6. Full Project Bundle .geomap.json */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <GraduationCap className="h-5 w-5 text-sky-700" />
                  Tệp dự án nguồn (.geomap.json)
                </div>
                <p className="mt-1.5 text-[15px] text-slate-600">
                  Chia sẻ trọn vẹn dự án (kèm ảnh, âm thanh, câu hỏi, cấu hình kiểm duyệt) cho đồng nghiệp nhập lại vào GEO MAP STUDIO.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  runAsyncExport('Tệp dự án .geomap.json', () => exportProjectBundleJson(activeProject))
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[15px] font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Tải .geomap.json
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SECTION B: LEARNING PROGRESS TRACKER (HONEST LOCAL DEVICE SCOPE) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-6 w-6 text-sky-700" />
              <h2 className="text-xl font-bold text-slate-900">
                Theo dõi tiến độ học bản đồ &amp; Thống kê kỹ năng
              </h2>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[15px] text-slate-600">
              <Info className="h-4 w-4 shrink-0 text-sky-700" />
              <span>
                Dữ liệu lưu cục bộ trên trình duyệt thiết bị này (IndexedDB). Khi tải gói SCORM lên Moodle/LMS, điểm số đồng bộ trực tiếp về hệ thống LMS của nhà trường.
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Làm mới
            </button>
            <button
              type="button"
              disabled={logs.length === 0}
              onClick={() => exportLearningLogsExcel(logs)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-[15px] font-bold text-white hover:bg-emerald-800 disabled:opacity-45"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Xuất bảng Excel (.xlsx)
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={handleClearLogs}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[15px] font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Xóa nhật ký
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[15px] font-semibold text-slate-600">Tổng lượt thực hành bản đồ</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{logStats.totalAttempts} lượt</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[15px] font-semibold text-slate-600">Tỉ lệ chính xác trung bình</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">{logStats.avgPct}%</div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${logStats.avgPct}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[15px] font-semibold text-slate-600">Luyện lại nhanh</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {onRetryBlankMaps && (
                <button
                  type="button"
                  onClick={onRetryBlankMaps}
                  className="rounded-lg bg-sky-700 px-3 py-1.5 text-[15px] font-semibold text-white hover:bg-sky-800"
                >
                  Ôn Bản đồ câm
                </button>
              )}
              {onRetryGames && (
                <button
                  type="button"
                  onClick={onRetryGames}
                  className="rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-[15px] font-semibold text-sky-900 hover:bg-sky-50"
                >
                  Chơi 20 thử thách
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Frequently Missed Places */}
        {logStats.topWrong.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="text-[15px] font-bold text-amber-950">Địa danh / nội dung học sinh hay nhầm cần ôn tập lại:</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {logStats.topWrong.map(([name, count]) => (
                <span
                  key={name}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1 text-[15px] font-semibold text-amber-900"
                >
                  {name} ({count} lần)
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Log History Table */}
        <div className="mt-4 overflow-x-auto">
          {logs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-[15px] text-slate-600">
              Chưa có lượt làm bài nào được ghi nhận. Hãy trải nghiệm <strong>Bản đồ câm</strong> hoặc{' '}
              <strong>20 Thử thách bản đồ</strong> để hệ thống tự động thống kê tiến độ tại đây.
            </p>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="px-3 py-2.5 font-bold">Hoạt động / Bản đồ</th>
                  <th className="px-3 py-2.5 font-bold">Hình thức</th>
                  <th className="px-3 py-2.5 font-bold">Điểm số</th>
                  <th className="px-3 py-2.5 font-bold">Thời gian</th>
                  <th className="px-3 py-2.5 font-bold">Ngày thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.slice(0, 25).map((log, i) => (
                  <tr key={log.id ?? i} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{log.mapTitle}</td>
                    <td className="px-3 py-2.5 text-slate-700">{log.activityType}</td>
                    <td className="px-3 py-2.5 font-bold text-emerald-700">
                      {log.score !== undefined && log.maxScore !== undefined
                        ? `${log.score}/${log.maxScore}`
                        : 'Hoàn thành'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{log.durationSeconds} giây</td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {new Date(log.completedAt).toLocaleString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default MapExportScormView;
