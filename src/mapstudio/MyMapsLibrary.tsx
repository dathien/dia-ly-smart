import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Folder,
  FolderOpen,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { db } from '../core/db';
import { exportProjectBundleJson } from './MapExportScormManager';
import { normalizeViText, STARTER_MAP_PROJECTS } from './mapLibraryData';
import { MapAuthoringProject } from './types';

interface MyMapsLibraryProps {
  onEditProject: (project: MapAuthoringProject) => void;
  onCreateNew: () => void;
  onExportProject: (project: MapAuthoringProject) => void;
}

const MyMapsLibrary: React.FC<MyMapsLibraryProps> = ({
  onEditProject,
  onCreateNew,
  onExportProject,
}) => {
  const [projects, setProjects] = useState<MapAuthoringProject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [gradeFilter, setGradeFilter] = useState<'all' | '10' | '11' | '12'>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [renameTarget, setRenameTarget] = useState<{ id: string; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MapAuthoringProject | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      let rows = await db.mapProjects.orderBy('updatedAt').reverse().toArray();
      if (rows.length === 0) {
        await db.mapProjects.bulkPut(STARTER_MAP_PROJECTS);
        rows = await db.mapProjects.orderBy('updatedAt').reverse().toArray();
      }
      setProjects(rows);
    } catch {
      setProjects(STARTER_MAP_PROJECTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const folders = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => {
      if (p.folder?.trim()) set.add(p.folder.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [projects]);

  const filtered = useMemo(() => {
    const q = normalizeViText(searchQuery);
    return projects.filter((p) => {
      if (gradeFilter !== 'all' && String(p.grade) !== gradeFilter) return false;
      if (folderFilter !== 'all' && p.folder !== folderFilter) return false;
      if (onlyFavorites && !p.favorite) return false;
      if (q) {
        const hay = normalizeViText(`${p.title} ${p.chapter} ${p.lesson} ${p.folder} ${p.description}`);
        return hay.includes(q);
      }
      return true;
    });
  }, [projects, gradeFilter, folderFilter, onlyFavorites, searchQuery]);

  const handleToggleFavorite = async (project: MapAuthoringProject) => {
    const updated: MapAuthoringProject = { ...project, favorite: !project.favorite };
    await db.mapProjects.put(updated);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDuplicate = async (project: MapAuthoringProject) => {
    const now = new Date().toISOString();
    const copy: MapAuthoringProject = {
      ...structuredClone(project),
      id: `proj-${Date.now()}`,
      title: `${project.title} (Bản sao)`,
      reviewStatus: 'Bản nháp',
      createdAt: now,
      updatedAt: now,
    };
    await db.mapProjects.put(copy);
    setNotice(`Đã nhân bản dự án "${copy.title}".`);
    await loadProjects();
  };

  const handleConfirmRename = async () => {
    if (!renameTarget || !renameTarget.title.trim()) return;
    const orig = projects.find((p) => p.id === renameTarget.id);
    if (!orig) return;
    const updated: MapAuthoringProject = {
      ...orig,
      title: renameTarget.title.trim(),
      updatedAt: new Date().toISOString(),
    };
    await db.mapProjects.put(updated);
    setRenameTarget(null);
    setNotice('Đã cập nhật tên dự án bản đồ.');
    await loadProjects();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await db.mapProjects.delete(deleteTarget.id);
    setNotice(`Đã xóa dự án "${deleteTarget.title}".`);
    setDeleteTarget(null);
    await loadProjects();
  };

  const handleImportProjectJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incomingList: MapAuthoringProject[] = Array.isArray(parsed?.projects)
        ? parsed.projects
        : parsed?.project
        ? [parsed.project]
        : parsed?.id && parsed?.title
        ? [parsed]
        : [];

      if (incomingList.length === 0) {
        setNotice('Tệp JSON không đúng định dạng dự án .geomap.json.');
        return;
      }

      const now = new Date().toISOString();
      for (const proj of incomingList) {
        await db.mapProjects.put({
          ...proj,
          id: proj.id || `proj-imp-${Date.now()}`,
          updatedAt: now,
        });
      }
      setNotice(`Đã khôi phục thành công ${incomingList.length} dự án bản đồ vào Kho của tôi.`);
      await loadProjects();
    } catch {
      setNotice('Không thể đọc tệp .geomap.json. Vui lòng kiểm tra lại tệp.');
    }
    e.target.value = '';
  };

  const handleBackupAll = () => {
    const payload = {
      schema: 'geo-map-studio-backup-v1',
      exportedAt: new Date().toISOString(),
      projects,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GEO-MAP-STUDIO-SaoLuuKho-${new Date().toISOString().slice(0, 10)}.geomap.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    setNotice(`Đã sao lưu toàn bộ ${projects.length} dự án bản đồ ra tệp .geomap.json.`);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Kho bản đồ của tôi (Lưu trữ cục bộ IndexedDB)</h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Quản lý toàn bộ bản đồ tương tác đã tạo, phân loại thư mục, sao lưu &amp; khôi phục đầy đủ ảnh/âm thanh bằng tệp <code>.geomap.json</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2.5 text-[15px] font-bold text-white hover:bg-sky-800"
            >
              <Plus className="h-4 w-4" />
              Tạo bản đồ mới
            </button>
            <button
              type="button"
              onClick={handleBackupAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Sao lưu tất cả
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-[15px] font-semibold text-sky-900 hover:bg-sky-100">
              <Upload className="h-4 w-4" />
              Nhập .geomap.json
              <input
                type="file"
                accept=".json,.geomap.json"
                onChange={handleImportProjectJson}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <div className="relative min-w-[230px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm dự án bản đồ theo tên, bài học, thư mục..."
              className="w-full rounded-xl border border-slate-300 py-2 pr-4 pl-10 text-[15px]"
            />
          </div>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as 'all' | '10' | '11' | '12')}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700"
          >
            <option value="all">Tất cả khối lớp</option>
            <option value="10">Địa lí 10</option>
            <option value="11">Địa lí 11</option>
            <option value="12">Địa lí 12</option>
          </select>

          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-[15px] font-semibold text-slate-700"
          >
            <option value="all">Tất cả thư mục</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[15px] font-semibold ${
              onlyFavorites
                ? 'border-amber-400 bg-amber-50 text-amber-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Star className={`h-4 w-4 ${onlyFavorites ? 'fill-amber-500 text-amber-500' : ''}`} />
            Yêu thích
          </button>
        </div>

        {notice && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[15px] font-medium text-emerald-900">
            {notice}
          </div>
        )}
      </div>

      {/* Projects Card Grid */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-[15px] text-slate-600">
          Đang tải Kho bản đồ từ IndexedDB...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-2 text-[15px] text-slate-600">Không có bản đồ nào khớp điều kiện lọc hiện tại.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-400"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-sky-800">
                    <Folder className="h-4 w-4 shrink-0" />
                    <span>{proj.folder || 'Chưa phân thư mục'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(proj)}
                    className="rounded-lg p-1 text-slate-400 hover:text-amber-500"
                    title="Đánh dấu yêu thích"
                  >
                    <Star className={`h-5 w-5 ${proj.favorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                  </button>
                </div>

                {renameTarget?.id === proj.id ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={renameTarget.title}
                      onChange={(e) => setRenameTarget({ ...renameTarget, title: e.target.value })}
                      className="flex-1 rounded-lg border border-sky-400 px-2.5 py-1.5 text-[15px]"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmRename}
                      className="rounded-lg bg-sky-700 px-3 py-1.5 text-[15px] font-semibold text-white"
                    >
                      Lưu
                    </button>
                  </div>
                ) : (
                  <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">{proj.title}</h3>
                )}

                <div className="mt-1 text-[15px] font-medium text-slate-700">
                  Địa lí {proj.grade} · {proj.lesson}
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{proj.description}</p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[15px] text-slate-500">
                  <span>{proj.features.length} đối tượng tương tác</span>
                  <span
                    className={
                      proj.reviewStatus === 'Đã kiểm duyệt'
                        ? 'font-semibold text-emerald-700'
                        : 'font-semibold text-amber-700'
                    }
                  >
                    {proj.reviewStatus}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onEditProject(proj)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 py-2 text-[15px] font-bold text-white hover:bg-sky-800"
                  >
                    <Edit3 className="h-4 w-4" />
                    Mở chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportProject(proj)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-[15px] font-bold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-4 w-4" />
                    Xuất / SCORM
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[15px]">
                  <button
                    type="button"
                    onClick={() => setRenameTarget({ id: proj.id, title: proj.title })}
                    className="rounded-lg px-2 py-1 font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Đổi tên
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(proj)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Nhân bản
                  </button>
                  <button
                    type="button"
                    onClick={() => exportProjectBundleJson(proj)}
                    className="rounded-lg px-2 py-1 font-medium text-sky-700 hover:bg-sky-50"
                  >
                    Tải .geomap.json
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Xác nhận xóa dự án bản đồ?</h3>
            <p className="mt-2 text-[15px] text-slate-600">
              Bạn sắp xóa vĩnh viễn bản đồ <strong>&quot;{deleteTarget.title}&quot;</strong> khỏi bộ nhớ IndexedDB của trình duyệt. Hãy tải tệp <code>.geomap.json</code> trước nếu muốn giữ bản sao lưu.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-700 px-4 py-2 text-[15px] font-bold text-white hover:bg-rose-800"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyMapsLibrary;
