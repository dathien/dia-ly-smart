import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts';
import * as XLSX from 'xlsx';
import { Download, Plus, Sparkles, Trash2, Upload } from 'lucide-react';

type GeoChartType =
  | 'bar_single'
  | 'bar_grouped'
  | 'bar_stacked'
  | 'line'
  | 'pie'
  | 'area'
  | 'combo_bar_line'
  | 'population_pyramid';

type TaskIntent =
  | 'compare_scale'
  | 'trend_over_time'
  | 'structure_single'
  | 'structure_change'
  | 'two_units_combo'
  | 'age_sex_pyramid';

const CHART_LABELS: Record<GeoChartType, string> = {
  bar_single: 'Cột đơn',
  bar_grouped: 'Cột ghép',
  bar_stacked: 'Cột chồng',
  line: 'Đường (Diễn biến / Tốc độ)',
  pie: 'Tròn (Cơ cấu)',
  area: 'Miền (Chuyển dịch cơ cấu)',
  combo_bar_line: 'Kết hợp Cột & Đường (2 trục đơn vị)',
  population_pyramid: 'Tháp dân số',
};

const PALETTES: Record<string, string[]> = {
  ocean: ['#0B3B60', '#0284C7', '#0F766E', '#D97706', '#64748B'],
  terrain: ['#9A5B25', '#15803D', '#0E639C', '#EAB308', '#DC2626'],
  vivid: ['#1D4ED8', '#059669', '#EA580C', '#7C3AED', '#DB2777'],
};

interface ChartDataset {
  title: string;
  unit: string;
  secondaryUnit?: string;
  source: string;
  categories: string[];
  series: { name: string; values: number[] }[];
}

const PRESET_DATASETS: Record<string, { chartType: GeoChartType; intent: TaskIntent; data: ChartDataset }> = {
  xnk_vn: {
    chartType: 'bar_grouped',
    intent: 'compare_scale',
    data: {
      title: 'Trị giá xuất khẩu và nhập khẩu hàng hóa Việt Nam (2019–2023)',
      unit: 'Tỉ USD',
      source: 'Niên giám thống kê Việt Nam 2023 (GSO)',
      categories: ['2019', '2020', '2021', '2022', '2023'],
      series: [
        { name: 'Xuất khẩu', values: [264.2, 282.6, 336.2, 371.3, 354.7] },
        { name: 'Nhập khẩu', values: [253.7, 262.7, 332.9, 358.9, 326.4] },
      ],
    },
  },
  climate_hn: {
    chartType: 'combo_bar_line',
    intent: 'two_units_combo',
    data: {
      title: 'Biểu đồ nhiệt độ và lượng mưa trung bình các tháng tại Hà Nội',
      unit: 'mm',
      secondaryUnit: '°C',
      source: 'QCVN 02:2022/BXD',
      categories: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'],
      series: [
        { name: 'Lượng mưa (mm)', values: [19, 26, 44, 90, 188, 240, 288, 318, 265, 131, 43, 24] },
        { name: 'Nhiệt độ (°C)', values: [16.4, 17.0, 20.2, 23.7, 27.3, 28.8, 28.9, 28.2, 27.2, 24.6, 21.4, 18.2] },
      ],
    },
  },
  gdp_structure: {
    chartType: 'area',
    intent: 'structure_change',
    data: {
      title: 'Chuyển dịch cơ cấu GDP phân theo khu vực kinh tế (%)',
      unit: '%',
      source: 'Tổng hợp số liệu giáo dục tham chiếu GSO',
      categories: ['2010', '2015', '2019', '2021', '2023'],
      series: [
        { name: 'Nông – lâm – thủy sản', values: [18.9, 17.0, 14.0, 12.6, 12.0] },
        { name: 'Công nghiệp – xây dựng', values: [38.2, 33.3, 34.5, 37.5, 37.1] },
        { name: 'Dịch vụ & Thuế SP', values: [42.9, 49.7, 51.5, 49.9, 50.9] },
      ],
    },
  },
  pyramid_vn: {
    chartType: 'population_pyramid',
    intent: 'age_sex_pyramid',
    data: {
      title: 'Tháp dân số minh họa theo nhóm tuổi và giới tính (%)',
      unit: '% tổng dân số',
      source: 'Tham chiếu cơ cấu dân số Việt Nam (GSO 2023)',
      categories: ['0–14 tuổi', '15–29 tuổi', '30–44 tuổi', '45–59 tuổi', '60–74 tuổi', '≥ 75 tuổi'],
      series: [
        { name: 'Nam', values: [12.1, 11.4, 11.8, 8.9, 4.7, 1.1] },
        { name: 'Nữ', values: [11.1, 10.9, 11.6, 9.2, 5.5, 1.7] },
      ],
    },
  },
};

export const ChartBuilderView: React.FC = () => {
  const [chartType, setChartType] = useState<GeoChartType>('bar_grouped');
  const [intent, setIntent] = useState<TaskIntent>('compare_scale');
  const [paletteKey, setPaletteKey] = useState<string>('ocean');
  const [showDataLabels, setShowDataLabels] = useState(true);
  const [dataset, setDataset] = useState<ChartDataset>(PRESET_DATASETS.xnk_vn.data);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const chartDomRef = useRef<HTMLDivElement | null>(null);
  const chartInstRef = useRef<echarts.ECharts | null>(null);

  // Smart recommendation based on task requirement & data nature (not just row/col count)
  const recommendedChart = useMemo<{ type: GeoChartType; reason: string }>(() => {
    if (intent === 'age_sex_pyramid') {
      return { type: 'population_pyramid', reason: 'Đề bài yêu cầu phân tích cơ cấu dân số theo nhóm tuổi và giới tính → Tháp dân số là chuẩn xác nhất.' };
    }
    if (intent === 'two_units_combo') {
      return { type: 'combo_bar_line', reason: 'Số liệu gồm 2 đại lượng khác đơn vị đo (ví dụ lượng mưa mm và nhiệt độ °C) → Biểu đồ kết hợp Cột và Đường (2 trục tung).' };
    }
    if (intent === 'structure_single') {
      return { type: 'pie', reason: 'Thể hiện cơ cấu tỉ trọng (%) của 1–2 mốc năm → Biểu đồ Tròn.' };
    }
    if (intent === 'structure_change') {
      return dataset.categories.length >= 4
        ? { type: 'area', reason: 'Thể hiện sự chuyển dịch cơ cấu (%) liên tục qua từ 4 mốc thời gian trở lên → Biểu đồ Miền.' }
        : { type: 'bar_stacked', reason: 'Cơ cấu qua ít mốc thời gian hoặc các đối tượng rời rạc → Biểu đồ Cột chồng.' };
    }
    if (intent === 'trend_over_time') {
      return { type: 'line', reason: 'Đề bài yêu cầu thể hiện tốc độ tăng trưởng (%) hoặc diễn biến liên tục qua nhiều năm → Biểu đồ Đường.' };
    }
    return dataset.series.length > 1
      ? { type: 'bar_grouped', reason: 'So sánh quy mô giá trị tuyệt đối của nhiều chỉ tiêu cùng đơn vị → Biểu đồ Cột ghép.' }
      : { type: 'bar_single', reason: 'So sánh quy mô giá trị tuyệt đối của một chỉ tiêu → Biểu đồ Cột đơn.' };
  }, [intent, dataset.categories.length, dataset.series.length]);

  // Automatic analytical commentary
  const autoAnalysis = useMemo(() => {
    if (dataset.series.length === 0 || dataset.categories.length === 0) return [];
    const lines: string[] = [];
    dataset.series.forEach((s) => {
      const first = s.values[0] ?? 0;
      const last = s.values[s.values.length - 1] ?? 0;
      const maxVal = Math.max(...s.values);
      const minVal = Math.min(...s.values);
      const maxCat = dataset.categories[s.values.indexOf(maxVal)];
      const diff = Number((last - first).toFixed(2));
      const pct = first !== 0 ? (((last - first) / Math.abs(first)) * 100).toFixed(1) : '—';
      lines.push(
        `• ${s.name}: biến động từ ${first} (${dataset.categories[0]}) đến ${last} (${dataset.categories[dataset.categories.length - 1]}) ${dataset.unit} (${diff >= 0 ? 'tăng' : 'giảm'} ${Math.abs(diff)} ${dataset.unit}, tương đương ${pct}%). Đạt mức cao nhất vào ${maxCat} (${maxVal}) và thấp nhất là ${minVal}.`
      );
    });
    return lines;
  }, [dataset]);

  // Render crisp 2D ECharts visualization
  useEffect(() => {
    const dom = chartDomRef.current;
    if (!dom) return;
    if (!chartInstRef.current) {
      chartInstRef.current = echarts.init(dom, undefined, { renderer: 'svg' });
    }
    const inst = chartInstRef.current;
    const colors = PALETTES[paletteKey] ?? PALETTES.ocean;

    let option: echarts.EChartsOption;

    if (chartType === 'pie') {
      const firstSeries = dataset.series[0];
      const pieData =
        dataset.series.length > 1
          ? dataset.series.map((s) => ({ name: s.name, value: s.values[s.values.length - 1] ?? 0 }))
          : dataset.categories.map((c, idx) => ({ name: c, value: firstSeries?.values[idx] ?? 0 }));
      option = {
        color: colors,
        title: { text: dataset.title, left: 'center', textStyle: { fontSize: 16, fontFamily: 'Be Vietnam Pro' } },
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 6 },
        series: [
          {
            type: 'pie',
            radius: ['0%', '62%'],
            center: ['50%', '50%'],
            label: { show: showDataLabels, formatter: '{b}: {d}%', fontSize: 14 },
            data: pieData,
          },
        ],
      };
    } else if (chartType === 'population_pyramid') {
      const sLeft = dataset.series[0] ?? { name: 'Nam', values: [] };
      const sRight = dataset.series[1] ?? { name: 'Nữ', values: [] };
      option = {
        color: [colors[0], colors[3]],
        title: { text: dataset.title, left: 'center', textStyle: { fontSize: 16, fontFamily: 'Be Vietnam Pro' } },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: unknown) => {
            const list = params as { seriesName: string; value: number; name: string }[];
            return `${list[0]?.name}<br/>` + list.map((p) => `${p.seriesName}: ${Math.abs(p.value)}%`).join('<br/>');
          },
        },
        legend: { bottom: 6 },
        grid: { left: 80, right: 35, top: 55, bottom: 52 },
        xAxis: {
          type: 'value',
          axisLabel: { formatter: (v: number) => `${Math.abs(v)}%`, fontSize: 13 },
        },
        yAxis: { type: 'category', data: dataset.categories, axisLabel: { fontSize: 13 } },
        series: [
          {
            name: sLeft.name,
            type: 'bar',
            stack: 'pyr',
            label: { show: showDataLabels, position: 'left', formatter: (p: { value?: unknown }) => `${Math.abs(Number(p.value ?? 0))}%` },
            data: sLeft.values.map((v) => -Math.abs(v)),
          },
          {
            name: sRight.name,
            type: 'bar',
            stack: 'pyr',
            label: { show: showDataLabels, position: 'right', formatter: '{c}%' },
            data: sRight.values.map((v) => Math.abs(v)),
          },
        ],
      };
    } else if (chartType === 'combo_bar_line') {
      const sBar = dataset.series[0] ?? { name: 'Cột', values: [] };
      const sLine = dataset.series[1] ?? { name: 'Đường', values: [] };
      option = {
        color: [colors[1], colors[3]],
        title: { text: dataset.title, left: 'center', textStyle: { fontSize: 16, fontFamily: 'Be Vietnam Pro' } },
        tooltip: { trigger: 'axis' },
        legend: { bottom: 6 },
        grid: { left: 58, right: 58, top: 62, bottom: 52 },
        xAxis: { type: 'category', data: dataset.categories, axisLabel: { fontSize: 13 } },
        yAxis: [
          { type: 'value', name: dataset.unit, axisLabel: { fontSize: 13 } },
          { type: 'value', name: dataset.secondaryUnit || 'Đơn vị 2', axisLabel: { fontSize: 13 } },
        ],
        series: [
          {
            name: sBar.name,
            type: 'bar',
            yAxisIndex: 0,
            label: { show: showDataLabels, position: 'top', fontSize: 12 },
            data: sBar.values,
          },
          {
            name: sLine.name,
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            symbolSize: 8,
            label: { show: showDataLabels, position: 'top', fontSize: 12 },
            data: sLine.values,
          },
        ],
      };
    } else {
      const isLine = chartType === 'line' || chartType === 'area';
      const isStacked = chartType === 'bar_stacked' || chartType === 'area';
      option = {
        color: colors,
        title: { text: dataset.title, left: 'center', textStyle: { fontSize: 16, fontFamily: 'Be Vietnam Pro' } },
        tooltip: { trigger: 'axis' },
        legend: { bottom: 6 },
        grid: { left: 60, right: 24, top: 60, bottom: 52 },
        xAxis: { type: 'category', data: dataset.categories, boundaryGap: !isLine, axisLabel: { fontSize: 13 } },
        yAxis: { type: 'value', name: dataset.unit, axisLabel: { fontSize: 13 } },
        series: (chartType === 'bar_single' ? dataset.series.slice(0, 1) : dataset.series).map((s) => ({
          name: s.name,
          type: isLine ? 'line' : 'bar',
          stack: isStacked ? 'total' : undefined,
          areaStyle: chartType === 'area' ? { opacity: 0.72 } : undefined,
          label: { show: showDataLabels, position: isStacked ? 'inside' : 'top', fontSize: 12 },
          data: s.values,
        })),
      };
    }

    inst.setOption(option, true);
    let rafId = 0;
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => inst.resize());
    };
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    if (chartDomRef.current) ro.observe(chartDomRef.current);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };
  }, [chartType, dataset, paletteKey, showDataLabels]);

  useEffect(() => {
    return () => {
      chartInstRef.current?.dispose();
      chartInstRef.current = null;
    };
  }, []);

  const exportSVG = () => {
    const inst = chartInstRef.current;
    if (!inst) return;
    const url = inst.getDataURL({ type: 'svg', backgroundColor: '#ffffff' });
    const a = document.createElement('a');
    a.href = url;
    a.download = `BieuDo_DiaLi_${Date.now()}.svg`;
    a.click();
  };

  const exportPNG = () => {
    // Render temporary canvas-based ECharts for crisp PNG export
    const tempDiv = document.createElement('div');
    tempDiv.style.width = '960px';
    tempDiv.style.height = '540px';
    tempDiv.style.position = 'fixed';
    tempDiv.style.left = '-9999px';
    document.body.appendChild(tempDiv);
    const tempChart = echarts.init(tempDiv, undefined, { renderer: 'canvas' });
    const currentOpt = chartInstRef.current?.getOption();
    if (currentOpt) {
      tempChart.setOption(currentOpt as echarts.EChartsOption);
      const url = tempChart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#ffffff' });
      const a = document.createElement('a');
      a.href = url;
      a.download = `BieuDo_DiaLi_${Date.now()}.png`;
      a.click();
    }
    tempChart.dispose();
    document.body.removeChild(tempDiv);
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const aoa = [
      [dataset.title],
      [`Đơn vị: ${dataset.unit}`, `Nguồn: ${dataset.source}`],
      ['Đối tượng / Năm', ...dataset.series.map((s) => s.name)],
      ...dataset.categories.map((cat, ci) => [cat, ...dataset.series.map((s) => s.values[ci] ?? 0)]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'SoLieu_BieuDo');
    XLSX.writeFile(wb, `BangSoLieu_DiaLi_${Date.now()}.xlsx`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    if (rows.length >= 2 && rows[0].length >= 2) {
      const headers = rows[0].slice(1).map(String);
      const body = rows.slice(1).filter((r) => r.length >= 2);
      const categories = body.map((r) => String(r[0]));
      const series = headers.map((h, si) => ({
        name: h,
        values: body.map((r) => Number(String(r[si + 1] ?? 0).replace(',', '.')) || 0),
      }));
      setDataset((d) => ({ ...d, categories, series }));
      setPasteNotice(`Đã nhập thành công ${categories.length} dòng từ tệp ${file.name}.`);
      setTimeout(() => setPasteNotice(null), 4000);
    }
  };

  const updateCell = (sIdx: number, cIdx: number, raw: string) => {
    const num = Number(raw.replace(',', '.'));
    if (Number.isNaN(num)) return;
    setDataset((prev) => ({
      ...prev,
      series: prev.series.map((s, si) =>
        si === sIdx ? { ...s, values: s.values.map((v, ci) => (ci === cIdx ? num : v)) } : s
      ),
    }));
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold text-[#0F1E2E]">Vẽ và Phân tích Biểu đồ Địa lí (2D chuẩn thống kê)</h1>
            <p className="mt-1 text-[15px] text-slate-700">
              Hỗ trợ đủ 8 dạng biểu đồ Địa lí THPT, nhập trực tiếp hoặc từ Excel/CSV, gợi ý dạng biểu đồ theo yêu cầu đề bài, tự động nhận xét và xuất PNG / SVG / Excel.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportPNG}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-medium text-white hover:bg-[#0E5A8A]"
            >
              <Download className="h-4 w-4" />
              Xuất PNG
            </button>
            <button
              onClick={exportSVG}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[15px] font-medium text-slate-800 hover:bg-slate-50"
            >
              Xuất SVG
            </button>
            <button
              onClick={exportExcel}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[15px] font-medium text-slate-800 hover:bg-slate-50"
            >
              Xuất Excel
            </button>
          </div>
        </div>

        {/* Preset datasets */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <span className="text-[15px] font-semibold text-slate-700">Bộ số liệu mẫu:</span>
          {[
            { k: 'xnk_vn', label: 'Xuất nhập khẩu VN (GSO 2023)' },
            { k: 'climate_hn', label: 'Nhiệt độ – Mưa Hà Nội' },
            { k: 'gdp_structure', label: 'Chuyển dịch cơ cấu GDP' },
            { k: 'pyramid_vn', label: 'Tháp dân số Việt Nam' },
          ].map((p) => (
            <button
              key={p.k}
              onClick={() => {
                const preset = PRESET_DATASETS[p.k];
                setDataset(preset.data);
                setChartType(preset.chartType);
                setIntent(preset.intent);
              }}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-[15px] font-medium text-slate-800 hover:bg-sky-50"
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Data Editor & Smart Recommender */}
        <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
            <label className="block text-[15px] font-semibold text-[#0B3B60]">
              Mục tiêu đề bài (Gợi ý dạng biểu đồ chuẩn)
            </label>
            <select
              value={intent}
              onChange={(e) => setIntent(e.target.value as TaskIntent)}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-sky-300 bg-white px-3 text-[15px]"
            >
              <option value="compare_scale">So sánh quy mô giá trị tuyệt đối</option>
              <option value="trend_over_time">Thể hiện tốc độ tăng trưởng / diễn biến qua nhiều năm</option>
              <option value="structure_single">Thể hiện cơ cấu (%) tại 1–2 mốc năm</option>
              <option value="structure_change">Thể hiện chuyển dịch cơ cấu (%) qua nhiều năm</option>
              <option value="two_units_combo">Thể hiện 2 đại lượng khác đơn vị (VD: Mưa & Nhiệt độ)</option>
              <option value="age_sex_pyramid">Phân tích cơ cấu dân số theo tuổi và giới tính</option>
            </select>
            <p className="mt-2 text-[15px] text-slate-700">{recommendedChart.reason}</p>
            <button
              onClick={() => setChartType(recommendedChart.type)}
              className="mt-2.5 inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#0B3B60] px-3.5 py-1.5 text-[15px] font-semibold text-white hover:bg-[#0E5A8A]"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              Áp dụng gợi ý: {CHART_LABELS[recommendedChart.type]}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[15px] font-medium text-slate-800">
              Dạng biểu đồ
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value as GeoChartType)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
              >
                {Object.entries(CHART_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[15px] font-medium text-slate-800">
              Bảng màu
              <select
                value={paletteKey}
                onChange={(e) => setPaletteKey(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
              >
                <option value="ocean">Xanh đại dương – Thiên nhiên</option>
                <option value="terrain">Địa hình – Đất – Xanh</option>
                <option value="vivid">Tương phản trình chiếu</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <label className="block text-[15px] font-medium text-slate-800">
              Tên biểu đồ
              <input
                type="text"
                value={dataset.title}
                onChange={(e) => setDataset((d) => ({ ...d, title: e.target.value }))}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
              />
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block text-[15px] font-medium text-slate-700">
                Đơn vị trục chính
                <input
                  type="text"
                  value={dataset.unit}
                  onChange={(e) => setDataset((d) => ({ ...d, unit: e.target.value }))}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
                />
              </label>
              <label className="block text-[15px] font-medium text-slate-700">
                Nguồn số liệu
                <input
                  type="text"
                  value={dataset.source}
                  onChange={(e) => setDataset((d) => ({ ...d, source: e.target.value }))}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
                />
              </label>
            </div>
          </div>

          {/* Editable Data Grid */}
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-slate-800">Bảng số liệu (nhập trực tiếp)</span>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[15px] font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4 shrink-0" />
                  Nhập Excel/CSV
                  <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
                </label>
                <button
                  onClick={() =>
                    setDataset((d) => ({
                      ...d,
                      categories: [...d.categories, `Mốc ${d.categories.length + 1}`],
                      series: d.series.map((s) => ({ ...s, values: [...s.values, 0] })),
                    }))
                  }
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[15px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  Thêm hàng
                </button>
              </div>
            </div>
            {pasteNotice && <div className="mb-2 rounded-md bg-emerald-50 px-3 py-1.5 text-[15px] text-emerald-800">{pasteNotice}</div>}

            <div className="geo-scroll overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-[15px]">
                <thead>
                  <tr className="bg-slate-50 text-left">
                    <th className="border-b border-slate-200 px-2 py-2">Mốc / Đối tượng</th>
                    {dataset.series.map((s, si) => (
                      <th key={si} className="border-b border-slate-200 px-2 py-2">
                        <input
                          value={s.name}
                          onChange={(e) =>
                            setDataset((d) => ({
                              ...d,
                              series: d.series.map((it, idx) => (idx === si ? { ...it, name: e.target.value } : it)),
                            }))
                          }
                          className="w-24 rounded border border-slate-200 bg-white px-1.5 py-1 font-semibold"
                        />
                      </th>
                    ))}
                    <th className="border-b border-slate-200 px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {dataset.categories.map((cat, ci) => (
                    <tr key={ci} className="border-b border-slate-100">
                      <td className="px-2 py-1.5">
                        <input
                          value={cat}
                          onChange={(e) =>
                            setDataset((d) => ({
                              ...d,
                              categories: d.categories.map((c, idx) => (idx === ci ? e.target.value : c)),
                            }))
                          }
                          className="w-20 rounded border border-slate-200 px-1.5 py-1"
                        />
                      </td>
                      {dataset.series.map((s, si) => (
                        <td key={si} className="px-2 py-1.5">
                          <input
                            type="number"
                            step="any"
                            value={s.values[ci] ?? 0}
                            onChange={(e) => updateCell(si, ci, e.target.value)}
                            className="w-20 rounded border border-slate-200 px-1.5 py-1 font-mono tabular-nums"
                          />
                        </td>
                      ))}
                      <td className="px-1 py-1.5 text-center">
                        {dataset.categories.length > 2 && (
                          <button
                            onClick={() =>
                              setDataset((d) => ({
                                ...d,
                                categories: d.categories.filter((_, idx) => idx !== ci),
                                series: d.series.map((s) => ({ ...s, values: s.values.filter((_, idx) => idx !== ci) })),
                              }))
                            }
                            aria-label="Xóa hàng"
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right: ECharts 2D Canvas + Auto Analysis */}
        <section className="min-w-0 space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-[#0B3B60]">Xem trước biểu đồ 2D</span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[15px] text-slate-700">
                <input
                  type="checkbox"
                  checked={showDataLabels}
                  onChange={(e) => setShowDataLabels(e.target.checked)}
                  className="h-4 w-4 accent-[#0B3B60]"
                />
                Hiển thị giá trị trên biểu đồ
              </label>
            </div>
            <div ref={chartDomRef} className="h-[360px] w-full sm:h-[420px]" />
            <div className="mt-2 text-right text-[15px] italic text-slate-600">Nguồn: {dataset.source}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-[17px] font-bold text-[#0F1E2E]">Gợi ý nhận xét và phân tích bảng số liệu</h2>
            <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-slate-700">
              {autoAnalysis.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
