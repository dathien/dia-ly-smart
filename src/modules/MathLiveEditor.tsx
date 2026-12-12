import React, { useEffect, useRef, useState } from 'react';
import { MathfieldElement } from 'mathlive';
import { Check, Copy, Edit3, Plus, RotateCcw, Sigma, Trash2, X } from 'lucide-react';

// Point MathLive explicitly to static public assets so fonts & sounds load reliably
// in Vite dev (where pre-bundled deps live under /node_modules/.vite/deps/),
// production builds, and offline PWA mode.
const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const ASSET_ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';
MathfieldElement.fontsDirectory = `${ASSET_ORIGIN}${BASE_URL}/mathlive/fonts`;
MathfieldElement.soundsDirectory = `${ASSET_ORIGIN}${BASE_URL}/mathlive/sounds`;

interface GeoSymbolButton {
  label: string;
  title: string;
  latex: string;
}

const GEO_SYMBOL_GROUPS: { group: string; items: GeoSymbolButton[] }[] = [
  {
    group: 'Cấu trúc toán học',
    items: [
      { label: 'a / b', title: 'Chèn phân số', latex: '\\frac{#@}{#?}' },
      { label: 'x²', title: 'Lũy thừa', latex: '^{#?}' },
      { label: 'xₙ', title: 'Chỉ số dưới', latex: '_{#?}' },
      { label: '√x', title: 'Căn bậc hai', latex: '\\sqrt{#?}' },
      { label: '×', title: 'Dấu nhân', latex: '\\times ' },
      { label: '≈', title: 'Xấp xỉ', latex: '\\approx ' },
      { label: '≤', title: 'Nhỏ hơn hoặc bằng', latex: '\\le ' },
      { label: '≥', title: 'Lớn hơn hoặc bằng', latex: '\\ge ' },
    ],
  },
  {
    group: 'Tọa độ & Đơn vị Địa lí',
    items: [
      { label: '%', title: 'Phần trăm', latex: '\\%' },
      { label: '‰', title: 'Phần nghìn (sinh/tử)', latex: '\\text{‰}' },
      { label: '°', title: 'Độ tọa độ / nhiệt độ', latex: '^\\circ' },
      { label: '′', title: 'Phút tọa độ', latex: "'" },
      { label: '″', title: 'Giây tọa độ', latex: "''" },
      { label: '°C', title: 'Độ C', latex: '^\\circ\\text{C}' },
      { label: 'km²', title: 'Kilômét vuông', latex: '\\text{km}^2' },
      { label: 'người/km²', title: 'Mật độ dân số', latex: '\\text{người/km}^2' },
      { label: 'tạ/ha', title: 'Năng suất cây trồng', latex: '\\text{tạ/ha}' },
      { label: 'USD/người', title: 'GDP bình quân đầu người', latex: '\\text{USD/người}' },
      { label: '°B (N)', title: 'Vĩ độ Bắc', latex: '^\\circ\\text{B}' },
      { label: '°N (S)', title: 'Vĩ độ Nam', latex: '^\\circ\\text{N}' },
      { label: '°Đ (E)', title: 'Kinh độ Đông', latex: '^\\circ\\text{Đ}' },
      { label: '°T (W)', title: 'Kinh độ Tây', latex: '^\\circ\\text{T}' },
    ],
  },
];

const GEO_PRESET_FORMULAS: { name: string; latex: string; note: string }[] = [
  {
    name: 'Mật độ dân số',
    latex: '\\text{MĐDS} = \\frac{\\text{Dân số (người)}}{\\text{Diện tích (km}^2\\text{)}}',
    note: 'Đơn vị: người/km²',
  },
  {
    name: 'Tỉ suất gia tăng tự nhiên',
    latex: 'T_g = \\frac{S - T}{10}\\ (\\%)',
    note: 'S, T tính bằng ‰',
  },
  {
    name: 'Tốc độ tăng trưởng (năm gốc 100%)',
    latex: 'I_t = \\frac{Y_t}{Y_0} \\times 100\\%',
    note: 'Vẽ biểu đồ đường',
  },
  {
    name: 'Năng suất cây trồng',
    latex: '\\text{Năng suất} = \\frac{\\text{Sản lượng (tấn)} \\times 10}{\\text{Diện tích (ha)}}',
    note: 'Đơn vị: tạ/ha',
  },
  {
    name: 'Tọa độ cực Bắc Việt Nam',
    latex: '23^\\circ 23\'\\text{B} - 105^\\circ 20\'\\text{Đ}',
    note: 'Lũng Cú – Hà Giang',
  },
  {
    name: 'Tính giờ múi quốc tế',
    latex: 'T_m = T_0 + (m_2 - m_1)',
    note: 'Mỗi múi rộng 15° kinh tuyến',
  },
];

export interface FormulaEditorProps {
  initialLatex?: string;
  onApply?: (latex: string) => void;
  onCancel?: () => void;
  compact?: boolean;
}

/**
 * Reusable visual MathLive formula editor component.
 * Mounts MathfieldElement imperatively via useRef to guarantee React 19 + TS7 compatibility.
 * Never forces users to type raw LaTeX by default.
 */
export const FormulaEditorWidget: React.FC<FormulaEditorProps> = ({
  initialLatex = '\\text{MĐDS} = \\frac{\\text{Dân số}}{\\text{Diện tích}}',
  onApply,
  onCancel,
  compact = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const [value, setValue] = useState(initialLatex);
  const [showAdvancedLatex, setShowAdvancedLatex] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const mf = new MathfieldElement();
    mf.value = initialLatex;
    mf.style.width = '100%';
    mf.style.minHeight = compact ? '56px' : '74px';
    mf.style.fontSize = compact ? '20px' : '24px';
    mf.style.padding = '10px 14px';
    mf.style.borderRadius = '10px';
    mf.style.border = '1.5px solid #cbd5e1';
    mf.style.backgroundColor = '#ffffff';
    mf.style.color = '#0f172a';

    const handleInput = () => {
      setValue(mf.value);
    };
    mf.addEventListener('input', handleInput);
    host.appendChild(mf);
    mfRef.current = mf;

    return () => {
      mf.removeEventListener('input', handleInput);
      mfRef.current = null;
      host.innerHTML = '';
    };
  }, [compact]);

  useEffect(() => {
    if (mfRef.current && mfRef.current.value !== initialLatex) {
      mfRef.current.value = initialLatex;
      setValue(initialLatex);
    }
  }, [initialLatex]);

  const insertLatex = (snippet: string) => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.focus();
    mf.executeCommand(['insert', snippet]);
    setValue(mf.value);
  };

  const setPreset = (latex: string) => {
    const mf = mfRef.current;
    if (mf) {
      mf.value = latex;
      mf.focus();
    }
    setValue(latex);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
          <Sigma className="h-5 w-5 text-[#0B3B60]" />
          Soạn công thức trực quan (MathLive)
        </div>
        <button
          type="button"
          onClick={() => setPreset('')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[15px] font-medium text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Xóa trắng
        </button>
      </div>

      {/* Visual Mathfield */}
      <div ref={hostRef} className="w-full" />

      {/* Symbol buttons */}
      <div className="mt-4 space-y-3">
        {GEO_SYMBOL_GROUPS.map((grp) => (
          <div key={grp.group}>
            <div className="mb-1.5 text-[15px] font-semibold text-slate-600">{grp.group}</div>
            <div className="flex flex-wrap gap-1.5">
              {grp.items.map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  title={btn.title}
                  onClick={() => insertLatex(btn.latex)}
                  className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[15px] font-medium text-slate-800 hover:border-[#0B3B60] hover:bg-sky-50 hover:text-[#0B3B60]"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Presets */}
      <div className="mt-4 border-t border-slate-100 pt-3">
        <div className="mb-2 text-[15px] font-semibold text-slate-600">Chèn nhanh công thức Địa lí mẫu</div>
        <div className="flex flex-wrap gap-2">
          {GEO_PRESET_FORMULAS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setPreset(p.latex)}
              className="min-h-[40px] rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-[15px] font-medium text-teal-900 hover:bg-teal-100"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Optional toggle for advanced LaTeX inspection (hidden by default) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowAdvancedLatex((v) => !v)}
          className="text-[15px] font-medium text-slate-500 underline hover:text-slate-800"
        >
          {showAdvancedLatex ? 'Ẩn mã công thức nền' : 'Tùy chọn nâng cao: Xem mã công thức'}
        </button>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[15px] font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
              Hủy
            </button>
          )}
          {onApply && (
            <button
              type="button"
              onClick={() => onApply(value)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B3B60] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
            >
              <Check className="h-4 w-4" />
              Áp dụng công thức
            </button>
          )}
        </div>
      </div>

      {showAdvancedLatex && (
        <div className="mt-2 rounded-lg bg-slate-900 p-3 font-mono text-[15px] text-sky-200 break-all">
          {value || '(Trống)'}
        </div>
      )}
    </div>
  );
};

interface SavedFormula {
  id: string;
  label: string;
  latex: string;
}

const STORAGE_KEY = 'geosmart_saved_formulas_v1';

export const MathLiveEditorView: React.FC = () => {
  const [savedList, setSavedList] = useState<SavedFormula[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [
      { id: 'f1', label: 'Mật độ dân số', latex: GEO_PRESET_FORMULAS[0].latex },
      { id: 'f2', label: 'Tỉ suất gia tăng tự nhiên', latex: GEO_PRESET_FORMULAS[1].latex },
      { id: 'f3', label: 'Tọa độ điểm cực Bắc Việt Nam', latex: GEO_PRESET_FORMULAS[4].latex },
    ];
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState('Công thức mới');
  const [draftLatex, setDraftLatex] = useState(GEO_PRESET_FORMULAS[0].latex);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const persist = (next: SavedFormula[]) => {
    setSavedList(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleApply = (latex: string) => {
    if (!latex.trim()) return;
    if (editingId) {
      persist(
        savedList.map((item) =>
          item.id === editingId ? { ...item, label: draftLabel.trim() || 'Công thức Địa lí', latex } : item
        )
      );
      setEditingId(null);
    } else {
      persist([
        { id: `fm-${Date.now()}`, label: draftLabel.trim() || `Công thức #${savedList.length + 1}`, latex },
        ...savedList,
      ]);
    }
    setDraftLabel('Công thức mới');
  };

  const handleEditItem = (item: SavedFormula) => {
    setEditingId(item.id);
    setDraftLabel(item.label);
    setDraftLatex(item.latex);
  };

  const handleDelete = (id: string) => {
    persist(savedList.filter((i) => i.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const copyFormula = (item: SavedFormula) => {
    navigator.clipboard?.writeText(item.latex);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-slate-200 pb-4">
        <p className="text-[15px] font-semibold text-teal-700">Phân hệ 9 · Trình soạn thảo công thức trực quan</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
          Trình soạn thảo Công thức & Kí hiệu Địa lí (MathLive)
        </h1>
        <p className="mt-1 text-[15px] text-slate-600">
          Soạn trực quan phân số, lũy thừa, đơn vị địa lí (‰, °C, km², người/km², tạ/ha, tọa độ địa lí) mà không cần nhớ mã LaTeX. Nhấp trực tiếp vào công thức đã lưu để chỉnh sửa lại.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <label className="block">
              <span className="text-[15px] font-semibold text-slate-800">
                {editingId ? 'Đang chỉnh sửa công thức:' : 'Tên công thức / ghi chú:'}
              </span>
              <input
                type="text"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                placeholder="Ví dụ: Công thức tính tỉ trọng ngành kinh tế"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-[15px] text-slate-900 focus:border-[#0B3B60] focus:outline-none"
              />
            </label>
          </div>

          <FormulaEditorWidget
            initialLatex={draftLatex}
            onApply={handleApply}
            onCancel={
              editingId
                ? () => {
                    setEditingId(null);
                    setDraftLabel('Công thức mới');
                  }
                : undefined
            }
          />
        </div>

        <aside className="min-w-0 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Kho công thức đã lưu ({savedList.length})
              </h2>
              <button
                onClick={() => {
                  setEditingId(null);
                  setDraftLabel('Công thức mới');
                  setDraftLatex('');
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Plus className="h-4 w-4" />
                Tạo mới
              </button>
            </div>
            <p className="mb-3 text-[15px] text-slate-500">
              Nhấp nút Sửa trên bất kì công thức nào để mở lại trong MathLive hoặc sao chép dán vào đề kiểm tra.
            </p>
            <div className="space-y-3">
              {savedList.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    editingId === item.id
                      ? 'border-[#0B3B60] bg-sky-50/60'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => handleEditItem(item)}
                      className="text-left text-[15px] font-bold text-slate-900 hover:text-[#0B3B60]"
                    >
                      {item.label}
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => handleEditItem(item)}
                        title="Sửa trực quan"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-[#0B3B60]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => copyFormula(item)}
                        title="Sao chép"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-teal-700"
                      >
                        {copiedId === item.id ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        title="Xóa"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <StaticFormulaPreview latex={item.latex} />
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

const StaticFormulaPreview: React.FC<{ latex: string }> = ({ latex }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = '';
    const mf = new MathfieldElement();
    mf.readOnly = true;
    mf.value = latex;
    mf.style.fontSize = '18px';
    mf.style.backgroundColor = 'transparent';
    mf.style.border = 'none';
    mf.style.pointerEvents = 'none';
    el.appendChild(mf);
    return () => {
      el.innerHTML = '';
    };
  }, [latex]);

  return <div ref={ref} className="mt-2 overflow-x-auto py-1" />;
};
