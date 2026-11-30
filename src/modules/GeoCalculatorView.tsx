import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';

interface CalcField {
  key: string;
  label: string;
  unit: string;
  defaultVal: string;
  placeholder?: string;
}

interface CalcResult {
  valueText: string;
  unit: string;
  steps: string[];
  error?: string;
}

interface GeoFormulaDef {
  id: string;
  number: number;
  category: 'Dân cư' | 'Kinh tế' | 'Khí hậu' | 'Bản đồ & Múi giờ';
  name: string;
  formulaDisplay: string;
  roundingRule: string;
  exampleSummary: string;
  fields: CalcField[];
  compute: (vals: Record<string, number>) => CalcResult;
  practice: {
    prompt: string;
    expectedAnswer: number;
    tolerance: number;
    unit: string;
    hint: string;
  };
}

function parseVNNumber(raw: string): number {
  const normalized = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

function fmtVN(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

const GEO_FORMULAS: GeoFormulaDef[] = [
  {
    id: 'pop-density',
    number: 1,
    category: 'Dân cư',
    name: 'Mật độ dân số',
    formulaDisplay: 'MĐDS = Dân số (người) / Diện tích (km²)',
    roundingRule: 'Thường làm tròn đến hàng đơn vị (người/km²).',
    exampleSummary: 'Việt Nam năm 2023: 100 309 200 người / 331 345 km² ≈ 303 người/km².',
    fields: [
      { key: 'pop', label: 'Số dân', unit: 'nghìn người', defaultVal: '100309,2' },
      { key: 'area', label: 'Diện tích lãnh thổ', unit: 'km²', defaultVal: '331345' },
    ],
    compute: ({ pop, area }) => {
      if (area <= 0) return { valueText: '—', unit: 'người/km²', steps: [], error: 'Diện tích phải lớn hơn 0 (tránh chia cho 0).' };
      const popPeople = pop * 1000;
      const res = popPeople / area;
      return {
        valueText: fmtVN(res, 0),
        unit: 'người/km²',
        steps: [
          `Bước 1: Đổi dân số sang đơn vị người: ${fmtVN(pop, 2)} × 1 000 = ${fmtVN(popPeople, 0)} người.`,
          `Bước 2: Chia cho diện tích: ${fmtVN(popPeople, 0)} / ${fmtVN(area, 1)} = ${fmtVN(res, 2)} người/km².`,
          `Bước 3: Làm tròn hàng đơn vị → ${fmtVN(res, 0)} người/km².`,
        ],
      };
    },
    practice: {
      prompt: 'Đồng bằng sông Hồng có dân số 23 732 nghìn người và diện tích 21 278 km². Tính mật độ dân số (làm tròn hàng đơn vị).',
      expectedAnswer: 1115,
      tolerance: 2,
      unit: 'người/km²',
      hint: 'Đổi 23 732 nghìn người = 23 732 000 người, rồi chia cho 21 278.',
    },
  },
  {
    id: 'birth-rate',
    number: 2,
    category: 'Dân cư',
    name: 'Tỉ suất sinh thô (S)',
    formulaDisplay: 'S = (Số trẻ sinh ra sống trong năm / Dân số trung bình) × 1 000 (‰)',
    roundingRule: 'Làm tròn 1 chữ số thập phân (‰).',
    exampleSummary: '1 420 000 trẻ sinh sống trên 100 300 000 dân → S ≈ 14,2‰.',
    fields: [
      { key: 'births', label: 'Số trẻ sinh ra sống', unit: 'người', defaultVal: '1420000' },
      { key: 'pop', label: 'Dân số trung bình', unit: 'người', defaultVal: '100300000' },
    ],
    compute: ({ births, pop }) => {
      if (pop <= 0) return { valueText: '—', unit: '‰', steps: [], error: 'Dân số trung bình phải lớn hơn 0.' };
      const res = (births / pop) * 1000;
      return {
        valueText: fmtVN(res, 1),
        unit: '‰',
        steps: [
          `Bước 1: Tính tỉ lệ sinh trên 1 người: ${fmtVN(births, 0)} / ${fmtVN(pop, 0)} = ${fmtVN(births / pop, 6)}.`,
          `Bước 2: Nhân với 1 000 để ra đơn vị phần nghìn (‰): ${fmtVN(res, 2)}‰ → ${fmtVN(res, 1)}‰.`,
        ],
      };
    },
    practice: {
      prompt: 'Một quốc gia có dân số trung bình 50 000 000 người, trong năm có 800 000 trẻ sinh ra sống. Tính tỉ suất sinh thô (‰).',
      expectedAnswer: 16,
      tolerance: 0.2,
      unit: '‰',
      hint: '(800 000 / 50 000 000) × 1 000.',
    },
  },
  {
    id: 'death-rate',
    number: 3,
    category: 'Dân cư',
    name: 'Tỉ suất tử thô (T)',
    formulaDisplay: 'T = (Số người chết trong năm / Dân số trung bình) × 1 000 (‰)',
    roundingRule: 'Làm tròn 1 chữ số thập phân (‰).',
    exampleSummary: '570 000 người chết trên 100 300 000 dân → T ≈ 5,7‰.',
    fields: [
      { key: 'deaths', label: 'Số người chết trong năm', unit: 'người', defaultVal: '570000' },
      { key: 'pop', label: 'Dân số trung bình', unit: 'người', defaultVal: '100300000' },
    ],
    compute: ({ deaths, pop }) => {
      if (pop <= 0) return { valueText: '—', unit: '‰', steps: [], error: 'Dân số trung bình phải lớn hơn 0.' };
      const res = (deaths / pop) * 1000;
      return {
        valueText: fmtVN(res, 1),
        unit: '‰',
        steps: [
          `Bước 1: Chia số người chết cho dân số trung bình: ${fmtVN(deaths, 0)} / ${fmtVN(pop, 0)}.`,
          `Bước 2: Nhân 1 000 → ${fmtVN(res, 1)}‰.`,
        ],
      };
    },
    practice: {
      prompt: 'Dân số trung bình là 20 000 000 người, số người chết trong năm là 140 000 người. Tính tỉ suất tử thô (‰).',
      expectedAnswer: 7,
      tolerance: 0.2,
      unit: '‰',
      hint: '(140 000 / 20 000 000) × 1 000.',
    },
  },
  {
    id: 'natural-increase',
    number: 4,
    category: 'Dân cư',
    name: 'Tỉ suất gia tăng dân số tự nhiên (Tg)',
    formulaDisplay: 'Tg (%) = (S − T) / 10   (với S, T tính bằng ‰)',
    roundingRule: 'Làm tròn 2 chữ số thập phân (%).',
    exampleSummary: 'S = 14,2‰ và T = 5,7‰ → Tg = (14,2 − 5,7) / 10 = 0,85%.',
    fields: [
      { key: 's', label: 'Tỉ suất sinh thô (S)', unit: '‰', defaultVal: '14,2' },
      { key: 't', label: 'Tỉ suất tử thô (T)', unit: '‰', defaultVal: '5,7' },
    ],
    compute: ({ s, t }) => {
      const diff = s - t;
      const pct = diff / 10;
      return {
        valueText: fmtVN(pct, 2),
        unit: '%',
        steps: [
          `Bước 1: Hiệu số sinh − tử theo phần nghìn: ${fmtVN(s, 1)} − ${fmtVN(t, 1)} = ${fmtVN(diff, 1)}‰.`,
          `Bước 2: Đổi từ ‰ sang % bằng cách chia cho 10: ${fmtVN(diff, 1)} / 10 = ${fmtVN(pct, 2)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Một nước có S = 18,4‰ và T = 6,4‰. Tính tỉ suất gia tăng tự nhiên (%).',
      expectedAnswer: 1.2,
      tolerance: 0.05,
      unit: '%',
      hint: 'Lấy (18,4 − 6,4) chia cho 10.',
    },
  },
  {
    id: 'mechanical-increase',
    number: 5,
    category: 'Dân cư',
    name: 'Tỉ suất gia tăng dân số cơ học',
    formulaDisplay: 'GTCH (%) = (Tỉ suất nhập cư − Tỉ suất xuất cư) / 10',
    roundingRule: 'Có thể âm hoặc dương; làm tròn 2 chữ số thập phân (%).',
    exampleSummary: 'Nhập cư 12,5‰, xuất cư 4,5‰ → Gia tăng cơ học = +0,80%.',
    fields: [
      { key: 'imm', label: 'Tỉ suất nhập cư', unit: '‰', defaultVal: '12,5' },
      { key: 'emi', label: 'Tỉ suất xuất cư', unit: '‰', defaultVal: '4,5' },
    ],
    compute: ({ imm, emi }) => {
      const diff = imm - emi;
      const pct = diff / 10;
      return {
        valueText: fmtVN(pct, 2),
        unit: '%',
        steps: [
          `Bước 1: Hiệu suất di cư thuần: ${fmtVN(imm, 1)} − ${fmtVN(emi, 1)} = ${fmtVN(diff, 1)}‰.`,
          `Bước 2: Đổi sang %: ${fmtVN(diff, 1)} / 10 = ${fmtVN(pct, 2)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Một vùng có tỉ suất nhập cư 15‰ và tỉ suất xuất cư 7‰. Tính tỉ suất gia tăng cơ học (%).',
      expectedAnswer: 0.8,
      tolerance: 0.05,
      unit: '%',
      hint: '(15 − 7) / 10.',
    },
  },
  {
    id: 'urban-rate',
    number: 6,
    category: 'Dân cư',
    name: 'Tỉ lệ dân thành thị',
    formulaDisplay: 'Tỉ lệ dân thành thị (%) = (Dân số thành thị / Tổng số dân) × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%).',
    exampleSummary: 'Việt Nam 2023: 38 200 / 100 309 × 100 ≈ 38,1%.',
    fields: [
      { key: 'urban', label: 'Dân số thành thị', unit: 'nghìn người', defaultVal: '38200' },
      { key: 'total', label: 'Tổng số dân', unit: 'nghìn người', defaultVal: '100309' },
    ],
    compute: ({ urban, total }) => {
      if (total <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Tổng số dân phải lớn hơn 0.' };
      if (urban > total) return { valueText: '—', unit: '%', steps: [], error: 'Dân số thành thị không thể lớn hơn tổng số dân.' };
      const res = (urban / total) * 100;
      return {
        valueText: fmtVN(res, 1),
        unit: '%',
        steps: [
          `Bước 1: Chia dân số thành thị cho tổng dân số: ${fmtVN(urban, 1)} / ${fmtVN(total, 1)} = ${fmtVN(urban / total, 4)}.`,
          `Bước 2: Nhân 100% → ${fmtVN(res, 1)}% (tỉ lệ dân nông thôn = ${fmtVN(100 - res, 1)}%).`,
        ],
      };
    },
    practice: {
      prompt: 'Tổng dân số là 90 triệu người, trong đó dân thành thị là 36 triệu người. Tính tỉ lệ dân thành thị (%).',
      expectedAnswer: 40,
      tolerance: 0.2,
      unit: '%',
      hint: '(36 / 90) × 100.',
    },
  },
  {
    id: 'pop-structure',
    number: 7,
    category: 'Dân cư',
    name: 'Cơ cấu dân số (theo nhóm tuổi / giới tính)',
    formulaDisplay: 'Tỉ trọng thành phần (%) = (Giá trị thành phần / Tổng số dân) × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%), tổng các nhóm = 100%.',
    exampleSummary: 'Nhóm 0–14 tuổi: 22,5 triệu / 100,3 triệu → 22,4%.',
    fields: [
      { key: 'part', label: 'Số dân nhóm thành phần', unit: 'nghìn người', defaultVal: '22500' },
      { key: 'total', label: 'Tổng số dân', unit: 'nghìn người', defaultVal: '100309' },
    ],
    compute: ({ part, total }) => {
      if (total <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Tổng số dân phải lớn hơn 0.' };
      const res = (part / total) * 100;
      return {
        valueText: fmtVN(res, 1),
        unit: '%',
        steps: [
          `Bước 1: Lấy số dân nhóm thành phần chia cho tổng số dân.`,
          `Bước 2: (${fmtVN(part, 1)} / ${fmtVN(total, 1)}) × 100 = ${fmtVN(res, 1)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Số dân trong độ tuổi lao động là 68 triệu trên tổng 100 triệu dân. Tính tỉ trọng nhóm tuổi này (%).',
      expectedAnswer: 68,
      tolerance: 0.2,
      unit: '%',
      hint: '(68 / 100) × 100.',
    },
  },
  {
    id: 'econ-structure',
    number: 8,
    category: 'Kinh tế',
    name: 'Cơ cấu kinh tế (Tỉ trọng ngành trong GDP)',
    formulaDisplay: 'Tỉ trọng ngành (%) = (Giá trị ngành / Tổng GDP) × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%), đảm bảo tổng 3 khu vực = 100%.',
    exampleSummary: 'Dịch vụ 183,2 tỉ USD / 430,0 tỉ USD → 42,6%.',
    fields: [
      { key: 'sector', label: 'Giá trị của ngành', unit: 'tỉ đồng hoặc tỉ USD', defaultVal: '183,2' },
      { key: 'total', label: 'Tổng GDP', unit: 'cùng đơn vị', defaultVal: '430' },
    ],
    compute: ({ sector, total }) => {
      if (total <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Tổng GDP phải lớn hơn 0.' };
      const res = (sector / total) * 100;
      return {
        valueText: fmtVN(res, 1),
        unit: '%',
        steps: [
          `Bước 1: Đảm bảo giá trị ngành và tổng GDP cùng đơn vị.`,
          `Bước 2: (${fmtVN(sector, 2)} / ${fmtVN(total, 2)}) × 100 = ${fmtVN(res, 1)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Tổng GDP đạt 400 tỉ USD, trong đó khu vực Công nghiệp – Xây dựng đạt 152 tỉ USD. Tính tỉ trọng (%).',
      expectedAnswer: 38,
      tolerance: 0.2,
      unit: '%',
      hint: '(152 / 400) × 100.',
    },
  },
  {
    id: 'growth-index',
    number: 9,
    category: 'Kinh tế',
    name: 'Tốc độ tăng trưởng (lấy năm gốc = 100%)',
    formulaDisplay: 'Chỉ số năm sau (%) = (Giá trị năm sau / Giá trị năm gốc) × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%). Dùng để vẽ biểu đồ đường tốc độ tăng trưởng.',
    exampleSummary: 'Năm gốc 2015 = 162 tỉ USD; Năm 2023 = 354 tỉ USD → 218,5%.',
    fields: [
      { key: 'base', label: 'Giá trị năm gốc', unit: 'đơn vị gốc', defaultVal: '162' },
      { key: 'curr', label: 'Giá trị năm tính', unit: 'cùng đơn vị', defaultVal: '354' },
    ],
    compute: ({ base, curr }) => {
      if (base <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Giá trị năm gốc phải lớn hơn 0.' };
      const res = (curr / base) * 100;
      return {
        valueText: fmtVN(res, 1),
        unit: '%',
        steps: [
          `Bước 1: Quy ước năm gốc = 100%.`,
          `Bước 2: Tính tốc độ tăng trưởng = (${fmtVN(curr, 2)} / ${fmtVN(base, 2)}) × 100 = ${fmtVN(res, 1)}%.`,
          `Nhận xét: Tăng thêm ${fmtVN(res - 100, 1)}% (gấp ${fmtVN(curr / base, 2)} lần) so với năm gốc.`,
        ],
      };
    },
    practice: {
      prompt: 'Sản lượng điện năm gốc là 160 tỉ kWh, năm sau là 280 tỉ kWh. Tính tốc độ tăng trưởng (%) lấy năm gốc = 100%.',
      expectedAnswer: 175,
      tolerance: 0.3,
      unit: '%',
      hint: '(280 / 160) × 100.',
    },
  },
  {
    id: 'growth-delta',
    number: 10,
    category: 'Kinh tế',
    name: 'Mức tăng trưởng / Tỉ lệ tăng thêm (%)',
    formulaDisplay: 'Tỉ lệ tăng thêm (%) = [(Giá trị sau − Giá trị trước) / Giá trị trước] × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%).',
    exampleSummary: 'Tăng từ 200 lên 250 → tăng thêm 25,0%.',
    fields: [
      { key: 'prev', label: 'Giá trị năm trước', unit: 'đơn vị', defaultVal: '200' },
      { key: 'next', label: 'Giá trị năm sau', unit: 'đơn vị', defaultVal: '250' },
    ],
    compute: ({ prev, next }) => {
      if (prev <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Giá trị năm trước phải lớn hơn 0.' };
      const diff = next - prev;
      const pct = (diff / prev) * 100;
      return {
        valueText: fmtVN(pct, 1),
        unit: '%',
        steps: [
          `Bước 1: Lượng tăng tuyệt đối: ${fmtVN(next, 2)} − ${fmtVN(prev, 2)} = ${fmtVN(diff, 2)}.`,
          `Bước 2: Tỉ lệ tăng thêm: (${fmtVN(diff, 2)} / ${fmtVN(prev, 2)}) × 100 = ${fmtVN(pct, 1)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Kim ngạch xuất khẩu tăng từ 300 tỉ USD lên 345 tỉ USD. Tính tỉ lệ tăng thêm (%).',
      expectedAnswer: 15,
      tolerance: 0.2,
      unit: '%',
      hint: '((345 − 300) / 300) × 100.',
    },
  },
  {
    id: 'crop-yield',
    number: 11,
    category: 'Kinh tế',
    name: 'Năng suất cây trồng',
    formulaDisplay: 'Năng suất (tạ/ha) = [Sản lượng (tấn) × 10] / Diện tích (ha)',
    roundingRule: 'Lưu ý quy đổi 1 tấn = 10 tạ; 1 nghìn ha = 1 000 ha. Làm tròn 1 chữ số thập phân.',
    exampleSummary: 'Lúa Việt Nam: 43,5 triệu tấn / 7,12 triệu ha ≈ 61,1 tạ/ha.',
    fields: [
      { key: 'prod', label: 'Sản lượng', unit: 'nghìn tấn', defaultVal: '43500' },
      { key: 'area', label: 'Diện tích gieo trồng', unit: 'nghìn ha', defaultVal: '7120' },
    ],
    compute: ({ prod, area }) => {
      if (area <= 0) return { valueText: '—', unit: 'tạ/ha', steps: [], error: 'Diện tích phải lớn hơn 0.' };
      const yieldTonHa = prod / area;
      const yieldTaHa = yieldTonHa * 10;
      return {
        valueText: fmtVN(yieldTaHa, 1),
        unit: 'tạ/ha',
        steps: [
          `Bước 1: Đổi cùng bậc nghìn (nghìn tấn / nghìn ha = tấn/ha): ${fmtVN(prod, 1)} / ${fmtVN(area, 1)} = ${fmtVN(yieldTonHa, 2)} tấn/ha.`,
          `Bước 2: Đổi từ tấn/ha sang tạ/ha (× 10): ${fmtVN(yieldTaHa, 1)} tạ/ha.`,
        ],
      };
    },
    practice: {
      prompt: 'Sản lượng lúa đạt 24 000 nghìn tấn trên diện tích 3 800 nghìn ha. Tính năng suất lúa (tạ/ha, làm tròn 1 chữ số thập phân).',
      expectedAnswer: 63.2,
      tolerance: 0.2,
      unit: 'tạ/ha',
      hint: '(24 000 / 3 800) × 10.',
    },
  },
  {
    id: 'crop-output',
    number: 12,
    category: 'Kinh tế',
    name: 'Sản lượng nông sản',
    formulaDisplay: 'Sản lượng (tấn) = [Năng suất (tạ/ha) × Diện tích (ha)] / 10',
    roundingRule: 'Chia 10 để đổi từ tạ sang tấn.',
    exampleSummary: 'Năng suất 62 tạ/ha trên 150 nghìn ha → 930 nghìn tấn.',
    fields: [
      { key: 'yld', label: 'Năng suất', unit: 'tạ/ha', defaultVal: '62' },
      { key: 'area', label: 'Diện tích', unit: 'nghìn ha', defaultVal: '150' },
    ],
    compute: ({ yld, area }) => {
      const outputThousandTon = (yld * area) / 10;
      return {
        valueText: fmtVN(outputThousandTon, 1),
        unit: 'nghìn tấn',
        steps: [
          `Bước 1: Đổi năng suất sang tấn/ha: ${fmtVN(yld, 1)} / 10 = ${fmtVN(yld / 10, 2)} tấn/ha.`,
          `Bước 2: Nhân với diện tích (${fmtVN(area, 1)} nghìn ha) = ${fmtVN(outputThousandTon, 1)} nghìn tấn.`,
        ],
      };
    },
    practice: {
      prompt: 'Năng suất lúa 60 tạ/ha, diện tích 200 nghìn ha. Tính sản lượng (nghìn tấn).',
      expectedAnswer: 1200,
      tolerance: 2,
      unit: 'nghìn tấn',
      hint: '(60 × 200) / 10.',
    },
  },
  {
    id: 'food-per-capita',
    number: 13,
    category: 'Kinh tế',
    name: 'Bình quân lương thực theo đầu người',
    formulaDisplay: 'BQLT (kg/người) = [Sản lượng (tấn) × 1 000] / Số dân (người)',
    roundingRule: 'Đổi sản lượng ra kg (1 tấn = 1 000 kg), làm tròn hàng đơn vị hoặc 1 số thập phân.',
    exampleSummary: '48 triệu tấn lương thực / 100,3 triệu dân ≈ 478,6 kg/người.',
    fields: [
      { key: 'prod', label: 'Sản lượng lương thực', unit: 'nghìn tấn', defaultVal: '48000' },
      { key: 'pop', label: 'Số dân', unit: 'nghìn người', defaultVal: '100309' },
    ],
    compute: ({ prod, pop }) => {
      if (pop <= 0) return { valueText: '—', unit: 'kg/người', steps: [], error: 'Số dân phải lớn hơn 0.' };
      const res = (prod * 1000) / pop;
      return {
        valueText: fmtVN(res, 1),
        unit: 'kg/người',
        steps: [
          `Bước 1: Đổi sản lượng sang nghìn kg (× 1 000): ${fmtVN(prod, 1)} × 1 000 = ${fmtVN(prod * 1000, 0)} nghìn kg.`,
          `Bước 2: Chia cho dân số (${fmtVN(pop, 1)} nghìn người) = ${fmtVN(res, 1)} kg/người.`,
        ],
      };
    },
    practice: {
      prompt: 'Sản lượng lương thực đạt 45 000 nghìn tấn, dân số 100 000 nghìn người. Tính bình quân lương thực (kg/người).',
      expectedAnswer: 450,
      tolerance: 1,
      unit: 'kg/người',
      hint: '(45 000 × 1 000) / 100 000.',
    },
  },
  {
    id: 'gdp-per-capita',
    number: 14,
    category: 'Kinh tế',
    name: 'GDP bình quân đầu người',
    formulaDisplay: 'GDP/người (USD) = [Tổng GDP (tỉ USD) × 1 000] / Dân số (triệu người)',
    roundingRule: 'Làm tròn hàng đơn vị (USD/người).',
    exampleSummary: 'Việt Nam 2023: 430 tỉ USD / 100,3 triệu người ≈ 4 287 USD/người.',
    fields: [
      { key: 'gdp', label: 'Tổng GDP', unit: 'tỉ USD', defaultVal: '430' },
      { key: 'pop', label: 'Số dân', unit: 'triệu người', defaultVal: '100,3' },
    ],
    compute: ({ gdp, pop }) => {
      if (pop <= 0) return { valueText: '—', unit: 'USD/người', steps: [], error: 'Số dân phải lớn hơn 0.' };
      const res = (gdp * 1000) / pop;
      return {
        valueText: fmtVN(res, 0),
        unit: 'USD/người',
        steps: [
          `Bước 1: Đổi tỉ USD sang triệu USD (× 1 000): ${fmtVN(gdp, 1)} × 1 000 = ${fmtVN(gdp * 1000, 0)} triệu USD.`,
          `Bước 2: Chia cho số dân (${fmtVN(pop, 2)} triệu người) = ${fmtVN(res, 0)} USD/người.`,
        ],
      };
    },
    practice: {
      prompt: 'Một quốc gia có GDP = 420 tỉ USD và dân số 100 triệu người. Tính GDP bình quân đầu người (USD/người).',
      expectedAnswer: 4200,
      tolerance: 5,
      unit: 'USD/người',
      hint: '(420 × 1 000) / 100.',
    },
  },
  {
    id: 'trade-balance',
    number: 15,
    category: 'Kinh tế',
    name: 'Cán cân xuất nhập khẩu',
    formulaDisplay: 'Cán cân XNK = Giá trị Xuất khẩu − Giá trị Nhập khẩu',
    roundingRule: 'Dương (>0): Xuất siêu · Âm (<0): Nhập siêu. Làm tròn 1 chữ số thập phân.',
    exampleSummary: 'XK 354,7 tỉ USD − NK 326,4 tỉ USD = +28,3 tỉ USD (Xuất siêu).',
    fields: [
      { key: 'exp', label: 'Trị giá Xuất khẩu', unit: 'tỉ USD', defaultVal: '354,7' },
      { key: 'imp', label: 'Trị giá Nhập khẩu', unit: 'tỉ USD', defaultVal: '326,4' },
    ],
    compute: ({ exp, imp }) => {
      const bal = exp - imp;
      const status = bal > 0 ? 'Xuất siêu' : bal < 0 ? 'Nhập siêu' : 'Cân bằng';
      return {
        valueText: `${bal > 0 ? '+' : ''}${fmtVN(bal, 1)}`,
        unit: `tỉ USD (${status})`,
        steps: [
          `Bước 1: Cán cân XNK = ${fmtVN(exp, 1)} − ${fmtVN(imp, 1)} = ${fmtVN(bal, 1)} tỉ USD.`,
          `Kết luận: ${status}.`,
        ],
      };
    },
    practice: {
      prompt: 'Xuất khẩu đạt 355,5 tỉ USD và nhập khẩu đạt 327,5 tỉ USD. Tính cán cân XNK (tỉ USD).',
      expectedAnswer: 28,
      tolerance: 0.2,
      unit: 'tỉ USD',
      hint: '355,5 − 327,5.',
    },
  },
  {
    id: 'total-trade',
    number: 16,
    category: 'Kinh tế',
    name: 'Tổng kim ngạch xuất nhập khẩu',
    formulaDisplay: 'Tổng kim ngạch XNK = Giá trị Xuất khẩu + Giá trị Nhập khẩu',
    roundingRule: 'Làm tròn 1 chữ số thập phân.',
    exampleSummary: '354,7 + 326,4 = 681,1 tỉ USD.',
    fields: [
      { key: 'exp', label: 'Trị giá Xuất khẩu', unit: 'tỉ USD', defaultVal: '354,7' },
      { key: 'imp', label: 'Trị giá Nhập khẩu', unit: 'tỉ USD', defaultVal: '326,4' },
    ],
    compute: ({ exp, imp }) => {
      const total = exp + imp;
      return {
        valueText: fmtVN(total, 1),
        unit: 'tỉ USD',
        steps: [`Tổng kim ngạch XNK = ${fmtVN(exp, 1)} + ${fmtVN(imp, 1)} = ${fmtVN(total, 1)} tỉ USD.`],
      };
    },
    practice: {
      prompt: 'Xuất khẩu 354 tỉ USD, nhập khẩu 326 tỉ USD. Tính tổng kim ngạch XNK (tỉ USD).',
      expectedAnswer: 680,
      tolerance: 0.5,
      unit: 'tỉ USD',
      hint: '354 + 326.',
    },
  },
  {
    id: 'export-share',
    number: 17,
    category: 'Kinh tế',
    name: 'Tỉ trọng xuất khẩu trong tổng XNK',
    formulaDisplay: 'Tỉ trọng XK (%) = [XK / (XK + NK)] × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%).',
    exampleSummary: '354,7 / 681,1 × 100 ≈ 52,1%.',
    fields: [
      { key: 'exp', label: 'Trị giá Xuất khẩu', unit: 'tỉ USD', defaultVal: '354,7' },
      { key: 'imp', label: 'Trị giá Nhập khẩu', unit: 'tỉ USD', defaultVal: '326,4' },
    ],
    compute: ({ exp, imp }) => {
      const total = exp + imp;
      if (total <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Tổng kim ngạch phải lớn hơn 0.' };
      const res = (exp / total) * 100;
      return {
        valueText: fmtVN(res, 1),
        unit: '%',
        steps: [
          `Bước 1: Tổng kim ngạch = ${fmtVN(exp, 1)} + ${fmtVN(imp, 1)} = ${fmtVN(total, 1)} tỉ USD.`,
          `Bước 2: Tỉ trọng XK = (${fmtVN(exp, 1)} / ${fmtVN(total, 1)}) × 100 = ${fmtVN(res, 1)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Xuất khẩu 260 tỉ USD, nhập khẩu 240 tỉ USD. Tính tỉ trọng xuất khẩu (%).',
      expectedAnswer: 52,
      tolerance: 0.2,
      unit: '%',
      hint: '(260 / 500) × 100.',
    },
  },
  {
    id: 'import-share',
    number: 18,
    category: 'Kinh tế',
    name: 'Tỉ trọng nhập khẩu trong tổng XNK',
    formulaDisplay: 'Tỉ trọng NK (%) = [NK / (XK + NK)] × 100',
    roundingRule: 'Làm tròn 1 chữ số thập phân (%).',
    exampleSummary: '326,4 / 681,1 × 100 ≈ 47,9%.',
    fields: [
      { key: 'exp', label: 'Trị giá Xuất khẩu', unit: 'tỉ USD', defaultVal: '354,7' },
      { key: 'imp', label: 'Trị giá Nhập khẩu', unit: 'tỉ USD', defaultVal: '326,4' },
    ],
    compute: ({ exp, imp }) => {
      const total = exp + imp;
      if (total <= 0) return { valueText: '—', unit: '%', steps: [], error: 'Tổng kim ngạch phải lớn hơn 0.' };
      const res = (imp / total) * 100;
      return {
        valueText: fmtVN(res, 1),
        unit: '%',
        steps: [
          `Bước 1: Tổng kim ngạch = ${fmtVN(total, 1)} tỉ USD.`,
          `Bước 2: Tỉ trọng NK = (${fmtVN(imp, 1)} / ${fmtVN(total, 1)}) × 100 = ${fmtVN(res, 1)}%.`,
        ],
      };
    },
    practice: {
      prompt: 'Xuất khẩu 260 tỉ USD, nhập khẩu 240 tỉ USD. Tính tỉ trọng nhập khẩu (%).',
      expectedAnswer: 48,
      tolerance: 0.2,
      unit: '%',
      hint: '(240 / 500) × 100.',
    },
  },
  {
    id: 'temp-amplitude',
    number: 19,
    category: 'Khí hậu',
    name: 'Biên độ nhiệt độ năm',
    formulaDisplay: 'Biên độ nhiệt năm = Nhiệt độ tháng cao nhất − Nhiệt độ tháng thấp nhất (°C)',
    roundingRule: 'Làm tròn 1 chữ số thập phân (°C).',
    exampleSummary: 'Hà Nội: 28,9 °C (tháng 7) − 16,4 °C (tháng 1) = 12,5 °C.',
    fields: [
      { key: 'tmax', label: 'Nhiệt độ tháng cao nhất', unit: '°C', defaultVal: '28,9' },
      { key: 'tmin', label: 'Nhiệt độ tháng thấp nhất', unit: '°C', defaultVal: '16,4' },
    ],
    compute: ({ tmax, tmin }) => {
      if (tmax < tmin) return { valueText: '—', unit: '°C', steps: [], error: 'Nhiệt độ cao nhất không được nhỏ hơn nhiệt độ thấp nhất.' };
      const res = tmax - tmin;
      return {
        valueText: fmtVN(res, 1),
        unit: '°C',
        steps: [`Biên độ nhiệt = ${fmtVN(tmax, 1)} − (${fmtVN(tmin, 1)}) = ${fmtVN(res, 1)} °C.`],
      };
    },
    practice: {
      prompt: 'Trạm Đà Nẵng có tháng nóng nhất 29,2 °C và tháng lạnh nhất 21,3 °C. Tính biên độ nhiệt năm (°C).',
      expectedAnswer: 7.9,
      tolerance: 0.1,
      unit: '°C',
      hint: '29,2 − 21,3.',
    },
  },
  {
    id: 'mean-temp',
    number: 20,
    category: 'Khí hậu',
    name: 'Nhiệt độ trung bình năm (12 tháng)',
    formulaDisplay: 'T_tb = (T₁ + T₂ + ... + T₁₂) / 12 (°C)',
    roundingRule: 'Làm tròn 1 chữ số thập phân (°C). Nhập 12 giá trị cách nhau bởi dấu chấm phẩy (;).',
    exampleSummary: 'Hà Nội (Láng): tổng 12 tháng = 282,4 °C → trung bình 23,5 °C.',
    fields: [
      {
        key: 'series',
        label: '12 nhiệt độ tháng (cách nhau bằng dấu ;)',
        unit: '°C',
        defaultVal: '16,4; 17,0; 20,2; 23,7; 27,3; 28,8; 28,9; 28,2; 27,2; 24,6; 21,4; 18,2',
      },
    ],
    compute: () => ({ valueText: '—', unit: '°C', steps: [] }),
    practice: {
      prompt: 'Tổng nhiệt độ trung bình 12 tháng của một trạm khí tượng là 324 °C. Tính nhiệt độ trung bình năm (°C).',
      expectedAnswer: 27,
      tolerance: 0.1,
      unit: '°C',
      hint: '324 / 12.',
    },
  },
  {
    id: 'total-rainfall',
    number: 21,
    category: 'Khí hậu',
    name: 'Tổng lượng mưa năm (12 tháng)',
    formulaDisplay: 'R_năm = R₁ + R₂ + ... + R₁₂ (mm)',
    roundingRule: 'Làm tròn hàng đơn vị hoặc 1 chữ số thập phân (mm).',
    exampleSummary: 'Hà Nội (Láng): tổng 12 tháng ≈ 1 676 mm.',
    fields: [
      {
        key: 'series',
        label: '12 lượng mưa tháng (cách nhau bằng dấu ;)',
        unit: 'mm',
        defaultVal: '18,6; 26,2; 43,8; 90,1; 188,5; 239,9; 288,2; 318,0; 265,4; 130,7; 43,4; 23,4',
      },
    ],
    compute: () => ({ valueText: '—', unit: 'mm', steps: [] }),
    practice: {
      prompt: 'Một trạm có 6 tháng mùa mưa tổng 1 620 mm và 6 tháng mùa khô tổng 240 mm. Tính tổng lượng mưa cả năm (mm).',
      expectedAnswer: 1860,
      tolerance: 2,
      unit: 'mm',
      hint: '1 620 + 240.',
    },
  },
  {
    id: 'map-scale',
    number: 22,
    category: 'Bản đồ & Múi giờ',
    name: 'Tính tỉ lệ bản đồ',
    formulaDisplay: 'Mẫu số tỉ lệ M = [Khoảng cách thực tế (km) × 100 000] / Khoảng cách bản đồ (cm)',
    roundingRule: 'Đổi 1 km = 100 000 cm; biểu diễn dạng 1 : M.',
    exampleSummary: '2 cm trên bản đồ ứng với 120 km thực tế → tỉ lệ 1 : 6 000 000.',
    fields: [
      { key: 'mapCm', label: 'Khoảng cách trên bản đồ', unit: 'cm', defaultVal: '2' },
      { key: 'realKm', label: 'Khoảng cách thực tế', unit: 'km', defaultVal: '120' },
    ],
    compute: ({ mapCm, realKm }) => {
      if (mapCm <= 0) return { valueText: '—', unit: '', steps: [], error: 'Khoảng cách trên bản đồ phải lớn hơn 0.' };
      const realCm = realKm * 100000;
      const denom = realCm / mapCm;
      return {
        valueText: `1 : ${fmtVN(denom, 0)}`,
        unit: '',
        steps: [
          `Bước 1: Đổi khoảng cách thực tế ra cm: ${fmtVN(realKm, 1)} km × 100 000 = ${fmtVN(realCm, 0)} cm.`,
          `Bước 2: Mẫu số tỉ lệ = ${fmtVN(realCm, 0)} / ${fmtVN(mapCm, 1)} = ${fmtVN(denom, 0)}.`,
          `Kết quả: Tỉ lệ bản đồ là 1 : ${fmtVN(denom, 0)}.`,
        ],
      };
    },
    practice: {
      prompt: 'Khoảng cách trên bản đồ là 5 cm, ngoài thực tế là 50 km. Mẫu số tỉ lệ bản đồ là bao nhiêu?',
      expectedAnswer: 1000000,
      tolerance: 10,
      unit: '(1 : M)',
      hint: '(50 × 100 000) / 5.',
    },
  },
  {
    id: 'real-distance',
    number: 23,
    category: 'Bản đồ & Múi giờ',
    name: 'Khoảng cách thực tế từ bản đồ',
    formulaDisplay: 'Khoảng cách thực tế (km) = [Khoảng cách bản đồ (cm) × Mẫu số tỉ lệ] / 100 000',
    roundingRule: 'Chia 100 000 để đổi từ cm sang km.',
    exampleSummary: 'Đo 4,5 cm trên bản đồ 1 : 6 000 000 → 270 km thực tế.',
    fields: [
      { key: 'mapCm', label: 'Khoảng cách trên bản đồ', unit: 'cm', defaultVal: '4,5' },
      { key: 'denom', label: 'Mẫu số tỉ lệ bản đồ', unit: '(1 : M)', defaultVal: '6000000' },
    ],
    compute: ({ mapCm, denom }) => {
      if (denom <= 0) return { valueText: '—', unit: 'km', steps: [], error: 'Mẫu số tỉ lệ phải lớn hơn 0.' };
      const km = (mapCm * denom) / 100000;
      return {
        valueText: fmtVN(km, 1),
        unit: 'km',
        steps: [
          `Bước 1: Nhân khoảng cách bản đồ với mẫu số tỉ lệ: ${fmtVN(mapCm, 1)} × ${fmtVN(denom, 0)} = ${fmtVN(mapCm * denom, 0)} cm.`,
          `Bước 2: Chia cho 100 000 để đổi sang km → ${fmtVN(km, 1)} km.`,
        ],
      };
    },
    practice: {
      prompt: 'Trên bản đồ tỉ lệ 1 : 2 000 000, khoảng cách giữa hai thành phố đo được 6 cm. Tính khoảng cách thực tế (km).',
      expectedAnswer: 120,
      tolerance: 0.5,
      unit: 'km',
      hint: '(6 × 2 000 000) / 100 000.',
    },
  },
  {
    id: 'local-time',
    number: 24,
    category: 'Bản đồ & Múi giờ',
    name: 'Tính giờ địa phương theo kinh độ',
    formulaDisplay: 'Chênh lệch phút = (Kinh độ B − Kinh độ A) × 4 phút (Kinh độ Đông +, Tây −)',
    roundingRule: 'Mỗi 1° kinh tuyến chênh nhau đúng 4 phút; đi về phía Đông cộng thêm giờ.',
    exampleSummary: 'Kinh tuyến gốc 0° lúc 12:00 → Hà Nội (105,8°Đ) là 19 giờ 03 phút.',
    fields: [
      { key: 'lonA', label: 'Kinh độ điểm gốc A (Đông +, Tây −)', unit: 'độ', defaultVal: '0' },
      { key: 'hourA', label: 'Giờ tại điểm A (0–23,99)', unit: 'giờ', defaultVal: '12' },
      { key: 'lonB', label: 'Kinh độ điểm cần tính B (Đông +, Tây −)', unit: 'độ', defaultVal: '105,8' },
    ],
    compute: ({ lonA, hourA, lonB }) => {
      const diffDeg = lonB - lonA;
      const diffMin = diffDeg * 4;
      const totalMin = ((hourA * 60 + diffMin) % 1440 + 1440) % 1440;
      const hh = Math.floor(totalMin / 60);
      const mm = Math.round(totalMin % 60);
      return {
        valueText: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
        unit: 'giờ địa phương',
        steps: [
          `Bước 1: Chênh lệch kinh độ: ${fmtVN(lonB, 1)}° − (${fmtVN(lonA, 1)}°) = ${fmtVN(diffDeg, 1)}°.`,
          `Bước 2: Chênh lệch thời gian (4 phút/1°): ${fmtVN(diffDeg, 1)} × 4 = ${fmtVN(diffMin, 1)} phút (${fmtVN(diffMin / 60, 2)} giờ).`,
          `Bước 3: Giờ địa phương tại B = ${String(hh).padStart(2, '0')} giờ ${String(mm).padStart(2, '0')} phút.`,
        ],
      };
    },
    practice: {
      prompt: 'Khi tại kinh tuyến 0° là 10 giờ 00, giờ địa phương tại kinh tuyến 105°Đ là mấy giờ?',
      expectedAnswer: 17,
      tolerance: 0.1,
      unit: 'giờ',
      hint: '105° × 4 phút = 420 phút = 7 giờ → 10 + 7 = 17 giờ.',
    },
  },
  {
    id: 'timezone-calc',
    number: 25,
    category: 'Bản đồ & Múi giờ',
    name: 'Tính giờ múi quốc tế (UTC)',
    formulaDisplay: 'Tm = T_gốc + (Múi giờ nơi đến − Múi giờ nơi gốc)',
    roundingRule: 'Nếu kết quả ≥ 24 → trừ 24 (sang ngày hôm sau); nếu < 0 → cộng 24 (lùi về ngày hôm trước).',
    exampleSummary: 'Hà Nội (UTC+7) lúc 20:00 → Luân Đôn (UTC+0) là 13:00 cùng ngày.',
    fields: [
      { key: 'tzA', label: 'Múi giờ nơi gốc (VD: Việt Nam +7)', unit: 'UTC', defaultVal: '7' },
      { key: 'hourA', label: 'Giờ tại nơi gốc (0–23)', unit: 'giờ', defaultVal: '20' },
      { key: 'tzB', label: 'Múi giờ nơi cần tính (VD: New York −5)', unit: 'UTC', defaultVal: '-5' },
    ],
    compute: ({ tzA, hourA, tzB }) => {
      const diff = tzB - tzA;
      let target = hourA + diff;
      let dayNote = 'cùng ngày';
      if (target >= 24) {
        target -= 24;
        dayNote = 'ngày hôm sau';
      } else if (target < 0) {
        target += 24;
        dayNote = 'ngày hôm trước';
      }
      return {
        valueText: `${fmtVN(target, 0)} giờ`,
        unit: `(${dayNote})`,
        steps: [
          `Bước 1: Chênh lệch múi giờ = (${fmtVN(tzB, 0)}) − (${fmtVN(tzA, 0)}) = ${fmtVN(diff, 0)} giờ.`,
          `Bước 2: Giờ tại nơi cần tính = ${fmtVN(hourA, 0)} + (${fmtVN(diff, 0)}) → ${fmtVN(target, 0)} giờ (${dayNote}).`,
        ],
      };
    },
    practice: {
      prompt: 'Khi Hà Nội (múi giờ +7) đang là 19 giờ, Tô-ky-ô (múi giờ +9) đang là mấy giờ cùng ngày?',
      expectedAnswer: 21,
      tolerance: 0.1,
      unit: 'giờ',
      hint: '19 + (9 − 7) = 21 giờ.',
    },
  },
];

export const GeoCalculatorView: React.FC = () => {
  const [category, setCategory] = useState<'Tất cả' | GeoFormulaDef['category']>('Tất cả');
  const [selectedId, setSelectedId] = useState<string>(GEO_FORMULAS[0].id);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [practiceAns, setPracticeAns] = useState('');
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);

  const visibleFormulas = useMemo(
    () => (category === 'Tất cả' ? GEO_FORMULAS : GEO_FORMULAS.filter((f) => f.category === category)),
    [category]
  );

  const activeFormula = useMemo(
    () => GEO_FORMULAS.find((f) => f.id === selectedId) ?? GEO_FORMULAS[0],
    [selectedId]
  );

  const getFieldValue = (field: CalcField) => inputs[`${activeFormula.id}:${field.key}`] ?? field.defaultVal;

  const setFieldValue = (fieldKey: string, val: string) => {
    setInputs((prev) => ({ ...prev, [`${activeFormula.id}:${fieldKey}`]: val }));
  };

  const resetCurrent = () => {
    const next = { ...inputs };
    activeFormula.fields.forEach((f) => {
      delete next[`${activeFormula.id}:${f.key}`];
    });
    setInputs(next);
  };

  const result = useMemo<CalcResult>(() => {
    if (activeFormula.id === 'mean-temp' || activeFormula.id === 'total-rainfall') {
      const raw = getFieldValue(activeFormula.fields[0]);
      const parts = raw
        .split(';')
        .map((s) => parseVNNumber(s))
        .filter((n) => Number.isFinite(n));
      if (parts.length === 0) {
        return { valueText: '—', unit: activeFormula.id === 'mean-temp' ? '°C' : 'mm', steps: [], error: 'Vui lòng nhập dãy số hợp lệ, ngăn cách bằng dấu chấm phẩy (;).' };
      }
      const sum = parts.reduce((acc, v) => acc + v, 0);
      if (activeFormula.id === 'mean-temp') {
        const avg = sum / parts.length;
        return {
          valueText: fmtVN(avg, 1),
          unit: '°C',
          steps: [
            `Bước 1: Đếm được ${parts.length} tháng hợp lệ; tổng nhiệt độ = ${fmtVN(sum, 1)} °C.`,
            `Bước 2: Nhiệt độ trung bình = ${fmtVN(sum, 1)} / ${parts.length} = ${fmtVN(avg, 2)} → ${fmtVN(avg, 1)} °C.`,
          ],
        };
      }
      return {
        valueText: fmtVN(sum, 1),
        unit: 'mm',
        steps: [
          `Bước 1: Đếm được ${parts.length} tháng hợp lệ.`,
          `Bước 2: Tổng lượng mưa = ${fmtVN(sum, 1)} mm (trung bình ${fmtVN(sum / parts.length, 1)} mm/tháng).`,
        ],
      };
    }

    const parsed: Record<string, number> = {};
    for (const f of activeFormula.fields) {
      const val = parseVNNumber(getFieldValue(f));
      if (!Number.isFinite(val)) {
        return {
          valueText: '—',
          unit: '',
          steps: [],
          error: `Giá trị "${f.label}" chưa phải số hợp lệ (hỗ trợ dấu phẩy thập phân kiểu Việt Nam, ví dụ 14,2).`,
        };
      }
      parsed[f.key] = val;
    }
    return activeFormula.compute(parsed);
  }, [activeFormula, inputs]);

  const checkPractice = () => {
    const val = parseVNNumber(practiceAns);
    if (!Number.isFinite(val)) {
      setPracticeStatus('wrong');
      return;
    }
    const ok = Math.abs(val - activeFormula.practice.expectedAnswer) <= activeFormula.practice.tolerance;
    setPracticeStatus(ok ? 'correct' : 'wrong');
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[15px] font-semibold text-teal-700">Phân hệ 8 · Xử lí số liệu & Công thức Địa lí THPT</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Công cụ Tính toán Địa lí (Đủ 25 Công thức chuẩn)
          </h1>
          <p className="mt-1 text-[15px] text-slate-600">
            Hỗ trợ dấu phẩy thập phân tiếng Việt (ví dụ <span className="font-mono">14,2</span>), tự động kiểm tra chia cho 0, hiển thị từng bước tính và bài tập thực hành ngay.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['Tất cả', 'Dân cư', 'Kinh tế', 'Khí hậu', 'Bản đồ & Múi giờ'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                const first = cat === 'Tất cả' ? GEO_FORMULAS[0] : GEO_FORMULAS.find((f) => f.category === cat);
                if (first) {
                  setSelectedId(first.id);
                  setPracticeAns('');
                  setPracticeStatus('idle');
                  setShowHint(false);
                }
              }}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-[15px] font-medium transition-colors ${
                category === cat
                  ? 'bg-[#0B3B60] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Formula catalog (25 items) */}
        <aside className="min-w-0 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between px-2 py-1">
              <span className="text-[15px] font-semibold text-slate-800">
                Danh mục công thức ({visibleFormulas.length}/25)
              </span>
            </div>
            <div className="max-h-[640px] space-y-1 overflow-y-auto pr-1">
              {visibleFormulas.map((f) => {
                const active = f.id === activeFormula.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => {
                      setSelectedId(f.id);
                      setPracticeAns('');
                      setPracticeStatus('idle');
                      setShowHint(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors ${
                      active
                        ? 'bg-[#0B3B60] font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[15px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {f.number}
                    </span>
                    <span className="leading-snug">{f.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Active calculator workbench */}
        <section className="min-w-0 space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[15px] font-medium text-teal-700">
                  Công thức số {activeFormula.number} · Nhóm {activeFormula.category}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{activeFormula.name}</h2>
              </div>
              <button
                onClick={resetCurrent}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-[15px] font-medium text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
                Nạp lại ví dụ mẫu
              </button>
            </div>

            <div className="mt-4 rounded-lg bg-slate-50 p-4">
              <div className="text-[15px] font-semibold uppercase tracking-wide text-slate-500">Công thức chuẩn</div>
              <div className="mt-1 font-mono text-[16px] font-semibold text-[#0B3B60]">
                {activeFormula.formulaDisplay}
              </div>
              <div className="mt-2 text-[15px] text-slate-600">
                <strong>Quy tắc làm tròn & lưu ý:</strong> {activeFormula.roundingRule}
              </div>
              <div className="mt-1 text-[15px] text-slate-600">
                <strong>Ví dụ minh họa:</strong> {activeFormula.exampleSummary}
              </div>
            </div>

            {/* Inputs */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {activeFormula.fields.map((field) => (
                <label
                  key={field.key}
                  className={activeFormula.fields.length === 1 ? 'sm:col-span-2 block' : 'block'}
                >
                  <span className="block text-[15px] font-semibold text-slate-800">
                    {field.label} <span className="font-normal text-slate-500">({field.unit})</span>
                  </span>
                  <input
                    type="text"
                    value={getFieldValue(field)}
                    onChange={(e) => setFieldValue(field.key, e.target.value)}
                    placeholder={field.placeholder ?? field.defaultVal}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-[16px] text-slate-900 focus:border-[#0B3B60] focus:outline-none focus:ring-2 focus:ring-[#0B3B60]/20"
                  />
                </label>
              ))}
            </div>

            {/* Output */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
              {result.error ? (
                <div className="rounded-lg bg-red-50 p-3.5 text-[15px] font-medium text-red-700">
                  {result.error}
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-slate-700">
                      <Calculator className="h-5 w-5 text-teal-700" />
                      Kết quả tính toán:
                    </span>
                    <div className="font-mono text-2xl font-bold text-[#0B3B60] tabular-nums">
                      {result.valueText}{' '}
                      <span className="text-base font-semibold text-teal-700">{result.unit}</span>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3">
                    {result.steps.map((step, i) => (
                      <p key={i} className="text-[15px] text-slate-700">
                        {step}
                      </p>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Interactive Practice Box */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
              <Sparkles className="h-5 w-5 text-amber-600" />
              Bài tập thực hành nhanh (Chuẩn dạng Phần III – Trả lời ngắn)
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
              {activeFormula.practice.prompt}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={practiceAns}
                onChange={(e) => {
                  setPracticeAns(e.target.value);
                  setPracticeStatus('idle');
                }}
                placeholder={`Nhập kết quả (${activeFormula.practice.unit})`}
                className="min-h-[44px] flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-[16px] text-slate-900 focus:border-[#0B3B60] focus:outline-none"
              />
              <button
                onClick={checkPractice}
                className="min-h-[44px] rounded-lg bg-teal-700 px-5 py-2 text-[15px] font-semibold text-white hover:bg-teal-800"
              >
                Kiểm tra đáp án
              </button>
              <button
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[15px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <HelpCircle className="h-4 w-4" />
                {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
            </div>

            {showHint && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-[15px] text-amber-900">
                <strong>Gợi ý cách bấm máy:</strong> {activeFormula.practice.hint}
              </p>
            )}

            {practiceStatus === 'correct' && (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-[15px] font-semibold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                Chính xác! Đáp án chuẩn là {fmtVN(activeFormula.practice.expectedAnswer, 2)}{' '}
                {activeFormula.practice.unit}.
              </div>
            )}
            {practiceStatus === 'wrong' && (
              <div className="mt-3 rounded-lg bg-red-50 p-3 text-[15px] font-medium text-red-800">
                Chưa chính xác. Hãy kiểm tra lại bước đổi đơn vị hoặc xem gợi ý bên trên.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
