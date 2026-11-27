import React, { useState } from 'react';
import jsPDF from 'jspdf';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { ExamArchive } from '../core/types';

type SheetPreset = 'thpt-2026' | 'mcq-20' | 'mcq-40' | 'mcq-50' | 'mcq-60' | 'mcq-100';

interface AnswerSheetBuilderProps {
  archive?: ExamArchive;
}

function pdfAscii(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

/**
 * AnswerSheetBuilder (Subsystem 19)
 * Generates A4 print-ready OMR Answer Sheets (THPT 2026 3-part format & 20/40/50/60/100 MCQ grids)
 * with 4 alignment corner fiducials, SBD (6 digits), Ma de (3/4 digits), and Cham Thi compatible CSV/JSON key export.
 */
export const AnswerSheetBuilder: React.FC<AnswerSheetBuilderProps> = ({ archive }) => {
  const [preset, setPreset] = useState<SheetPreset>('thpt-2026');
  const [schoolTitle, setSchoolTitle] = useState(archive?.config.schoolName ?? 'TRƯỜNG THPT MẪU');
  const [examTitle, setExamTitle] = useState(
    archive ? `${archive.config.examType} – Môn Địa lí ${archive.config.grade}` : 'KÌ THI THỬ TỐT NGHIỆP THPT NĂM 2026 – MÔN ĐỊA LÍ'
  );
  const [codeDigits, setCodeDigits] = useState<3 | 4>(archive?.config.codeFormat === '4digits' ? 4 : 3);
  const [statusMsg, setStatusMsg] = useState('');

  const mcqCount =
    preset === 'thpt-2026'
      ? 18
      : preset === 'mcq-20'
        ? 20
        : preset === 'mcq-40'
          ? 40
          : preset === 'mcq-50'
            ? 50
            : preset === 'mcq-60'
              ? 60
              : 100;

  const exportOmrPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = 210;
    const H = 297;

    // 4 OMR corner fiducial markers
    doc.setFillColor(15, 23, 42);
    doc.rect(8, 8, 5, 5, 'F');
    doc.rect(W - 13, 8, 5, 5, 'F');
    doc.rect(8, H - 13, 5, 5, 'F');
    doc.rect(W - 13, H - 13, 5, 5, 'F');

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('PHIEU TRA LOI TRAC NGHIEM (MAU THAM KHAO A4)', W / 2, 16, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(pdfAscii(`${schoolTitle} | ${examTitle}`), W / 2, 22, { align: 'center' });

    // Student info box (Left) + SBD & Ma de bubble grids (Right)
    doc.setDrawColor(71, 85, 105);
    doc.rect(14, 27, 100, 56);
    doc.setFontSize(9);
    doc.text('1. Ho va ten thi sinh: ...........................................', 17, 35);
    doc.text('2. Lop / Phong thi: ................................................', 17, 43);
    doc.text('3. Ngay thi: ......../......../2026', 17, 51);
    doc.text('4. Mon thi: DIA LI THPT', 17, 59);
    doc.text('Chu ky thi sinh: ..................   Giam thi: ................', 17, 74);

    // SBD Grid (6 columns x 10 digits)
    doc.rect(118, 27, 46, 56);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('SO BAO DANH (6 SO)', 141, 31.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    for (let c = 0; c < 6; c++) {
      const cx = 123 + c * 7;
      doc.rect(cx - 2.5, 33, 5, 4.5);
      for (let d = 0; d <= 9; d++) {
        const cy = 41 + d * 4.2;
        doc.circle(cx, cy, 1.5);
        doc.setFontSize(6);
        doc.text(String(d), cx, cy + 0.7, { align: 'center' });
      }
    }

    // Ma de Grid (3 or 4 columns x 10 digits)
    doc.rect(167, 27, 29, 56);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('MA DE', 181.5, 31.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    const colGap = codeDigits === 4 ? 6.2 : 7.8;
    const startX = codeDigits === 4 ? 172.2 : 173.7;
    for (let c = 0; c < codeDigits; c++) {
      const cx = startX + c * colGap;
      doc.rect(cx - 2.3, 33, 4.6, 4.5);
      for (let d = 0; d <= 9; d++) {
        const cy = 41 + d * 4.2;
        doc.circle(cx, cy, 1.5);
        doc.setFontSize(6);
        doc.text(String(d), cx, cy + 0.7, { align: 'center' });
      }
    }

    // Part I: MCQ Grid
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(
      preset === 'thpt-2026'
        ? 'PHAN I. CAU TRAC NGHIEM NHIEU PHUONG AN LUA CHON (18 CAU)'
        : `PHAN TRAC NGHIEM NHIEU LUA CHON (${mcqCount} CAU)`,
      14,
      90
    );

    const cols = mcqCount <= 20 ? 2 : mcqCount <= 60 ? 3 : 4;
    const rowsPerCol = Math.ceil(mcqCount / cols);
    const colWidth = (W - 28) / cols;
    const letters = ['A', 'B', 'C', 'D'];

    doc.setFont('helvetica', 'normal');
    for (let q = 1; q <= mcqCount; q++) {
      const col = Math.floor((q - 1) / rowsPerCol);
      const row = (q - 1) % rowsPerCol;
      const x0 = 16 + col * colWidth;
      const y0 = 96 + row * (mcqCount > 60 ? 5.6 : 6.4);
      if (y0 > 278) continue;
      doc.setFontSize(8);
      doc.text(`${q}.`, x0, y0 + 1);
      letters.forEach((L, li) => {
        const bx = x0 + 9 + li * 7.5;
        doc.circle(bx, y0, 2);
        doc.setFontSize(6.5);
        doc.text(L, bx, y0 + 0.8, { align: 'center' });
      });
    }

    if (preset === 'thpt-2026') {
      // Part II: 4 True/False questions (a,b,c,d -> Dung / Sai)
      const yPart2 = 162;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('PHAN II. CAU TRAC NGHIEM DUNG SAI (4 CAU - MOI CAU 4 Y a, b, c, d)', 14, yPart2);
      const tfLabels = ['a)', 'b)', 'c)', 'd)'];
      for (let q = 0; q < 4; q++) {
        const bx = 14 + q * 46;
        doc.rect(bx, yPart2 + 3, 43, 30);
        doc.setFontSize(8.5);
        doc.text(`Cau ${q + 1}`, bx + 4, yPart2 + 8);
        doc.setFontSize(7);
        doc.text('Dung   Sai', bx + 20, yPart2 + 8);
        tfLabels.forEach((lbl, li) => {
          const ry = yPart2 + 13.5 + li * 5.2;
          doc.setFontSize(8);
          doc.text(lbl, bx + 5, ry + 0.8);
          doc.circle(bx + 23.5, ry, 1.8);
          doc.circle(bx + 34, ry, 1.8);
        });
      }

      // Part III: 6 Short Answer boxes (4 characters each: -, ,, 0..9)
      const yPart3 = 203;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text('PHAN III. CAU TRAC NGHIEM TRA LOI NGAN (6 CAU - TOI DA 4 KI TU)', 14, yPart3);
      const chars = ['-', ',', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
      for (let q = 0; q < 6; q++) {
        const bx = 14 + q * 30.8;
        doc.rect(bx, yPart3 + 3, 28.8, 72);
        doc.setFontSize(8);
        doc.text(`Cau ${q + 1}`, bx + 14.4, yPart3 + 7.5, { align: 'center' });
        for (let c = 0; c < 4; c++) {
          const cx = bx + 4.8 + c * 6.4;
          doc.rect(cx - 2.4, yPart3 + 9, 4.8, 4.5);
          chars.forEach((ch, ci) => {
            const cy = yPart3 + 17 + ci * 4.7;
            doc.circle(cx, cy, 1.45);
            doc.setFontSize(5.5);
            doc.text(ch, cx, cy + 0.7, { align: 'center' });
          });
        }
      }
    }

    doc.setFontSize(7.5);
    doc.setTextColor(100);
    doc.text(
      'Mau phieu tham khao A4 tu GEO SMART 2D & 3D - Giao vien doi chieu mau chinh thuc cua So GD&DT/Bo GD&DT truoc khi dung thi that.',
      W / 2,
      H - 7,
      { align: 'center' }
    );

    doc.save(`Phieu_OMR_${preset}_A4.pdf`);
    setStatusMsg('Đã xuất phiếu trả lời OMR chuẩn khổ A4 (PDF) sẵn sàng in ấn.');
  };

  const exportGradingKeyCsv = () => {
    const lines = ['MaDe,Phan,Cau,DapAn'];
    const variants = archive?.variants ?? [];
    if (variants.length > 0) {
      for (const v of variants) {
        Object.entries(v.answerKey.mcq).forEach(([qNum, ans]) => lines.push(`${v.code},I_MCQ,${qNum},${ans}`));
        Object.entries(v.answerKey.tf).forEach(([qNum, ans]) =>
          lines.push(`${v.code},II_TF,${qNum},${ans.a}-${ans.b}-${ans.c}-${ans.d}`)
        );
        Object.entries(v.answerKey.shortAnswer).forEach(([qNum, ans]) =>
          lines.push(`${v.code},III_SA,${qNum},"${ans}"`)
        );
      }
    } else {
      lines.push('101,I_MCQ,1,A');
      lines.push('101,II_TF,1,D-D-S-D');
      lines.push('101,III_SA,1,303');
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    triggerDownload(blob, `DapAn_ChamThi_${archive?.config.grade ?? 12}.csv`);
    setStatusMsg('Đã xuất bảng khóa đáp án CSV tương thích phần mềm chấm trắc nghiệm (CHẤM THI PRO / bảng tính).');
  };

  const exportGradingKeyJson = () => {
    const payload = {
      schema: 'GEO_SMART_OMR_KEY_2026_V1',
      preset,
      examTitle,
      schoolTitle,
      isReferenceTemplate: true,
      variants: archive?.variants.map((v) => ({ code: v.code, seed: v.seed, answerKey: v.answerKey })) ?? [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `DuLieu_ChamThi_${preset}.json`);
    setStatusMsg('Đã xuất tệp dữ liệu khóa chấm JSON cho từng mã đề.');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Phiếu Trả lời Trắc nghiệm (Chuẩn in A4 & OMR)</h2>
            <p className="mt-1 text-[15px] text-slate-600">
              Hỗ trợ mẫu THPT 2026 (Phần I MCQ · Phần II Đúng/Sai a–d · Phần III Trả lời ngắn 4 ô tô) và các mẫu 20 · 40 · 50 · 60 · 100 câu có 4 điểm định vị góc in A4.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportOmrPdf}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
            >
              <Printer className="h-4 w-4" />
              Xuất Phiếu OMR (PDF A4)
            </button>
            <button
              onClick={exportGradingKeyCsv}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-teal-700 bg-teal-50 px-4 py-2 text-[15px] font-semibold text-teal-900 hover:bg-teal-100"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Khóa chấm CSV
            </button>
            <button
              onClick={exportGradingKeyJson}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Khóa chấm JSON
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Chọn mẫu phiếu</span>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as SheetPreset)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
            >
              <option value="thpt-2026">Phiếu 3 phần định hướng THPT 2026 (18 MCQ + 4 Đ/S + 6 TLN)</option>
              <option value="mcq-20">Phiếu 20 câu Nhiều lựa chọn</option>
              <option value="mcq-40">Phiếu 40 câu Nhiều lựa chọn</option>
              <option value="mcq-50">Phiếu 50 câu Nhiều lựa chọn</option>
              <option value="mcq-60">Phiếu 60 câu Nhiều lựa chọn</option>
              <option value="mcq-100">Phiếu 100 câu Nhiều lựa chọn</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Tên đơn vị / Trường</span>
            <input
              type="text"
              value={schoolTitle}
              onChange={(e) => setSchoolTitle(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Số chữ số Mã đề</span>
            <select
              value={codeDigits}
              onChange={(e) => setCodeDigits(Number(e.target.value) as 3 | 4)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px]"
            >
              <option value={3}>3 chữ số (101, 102...)</option>
              <option value={4}>4 chữ số (1001, 1002...)</option>
            </select>
          </label>
        </div>

        <label className="mt-3 block">
          <span className="text-sm font-semibold text-slate-700">Tiêu đề kì thi trên phiếu</span>
          <input
            type="text"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-[15px]"
          />
        </label>

        {statusMsg && (
          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-[15px] font-medium text-emerald-800">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Live A4 Visual Preview */}
      <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 sm:p-6">
        <div className="mx-auto max-w-3xl rounded-lg border border-slate-300 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="h-3.5 w-3.5 bg-slate-900" />
            <div className="text-center">
              <div className="text-base font-bold text-slate-900">PHIẾU TRẢ LỜI TRẮC NGHIỆM (MẪU THAM KHẢO A4)</div>
              <div className="text-sm text-slate-600">
                {schoolTitle} · {examTitle}
              </div>
            </div>
            <span className="h-3.5 w-3.5 bg-slate-900" />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-y border-slate-200 py-3 sm:grid-cols-12">
            <div className="space-y-1 text-sm text-slate-700 sm:col-span-6">
              <div>Họ và tên thí sinh: ...........................................</div>
              <div>Lớp / Phòng thi: ..............................................</div>
              <div>Môn: Địa lí THPT · Ngày thi: ....../....../2026</div>
            </div>
            <div className="rounded border border-slate-300 p-2 text-center text-xs sm:col-span-4">
              <div className="font-bold text-slate-800">SỐ BÁO DANH (6 Ô TÔ)</div>
              <div className="mt-1 grid grid-cols-6 gap-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-5 border border-slate-400" />
                ))}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">0 · 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9</div>
            </div>
            <div className="rounded border border-slate-300 p-2 text-center text-xs sm:col-span-2">
              <div className="font-bold text-slate-800">MÃ ĐỀ ({codeDigits})</div>
              <div className={`mt-1 grid gap-1 ${codeDigits === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
                {Array.from({ length: codeDigits }).map((_, i) => (
                  <div key={i} className="h-5 border border-slate-400" />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-sm font-bold text-slate-900">
              {preset === 'thpt-2026'
                ? 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (18 câu)'
                : `Phần Trắc nghiệm nhiều lựa chọn (${mcqCount} câu)`}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3">
              {Array.from({ length: Math.min(mcqCount, 18) }).map((_, i) => (
                <div key={i} className="flex items-center gap-2 font-mono text-xs text-slate-700">
                  <span className="w-6 font-bold">{i + 1}.</span>
                  {['A', 'B', 'C', 'D'].map((L) => (
                    <span
                      key={L}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-400 text-[10px]"
                    >
                      {L}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            {mcqCount > 18 && (
              <p className="mt-2 text-xs text-slate-500">
                (Bản xem trước hiển thị 18 câu đầu; tệp PDF A4 xuất ra đầy đủ {mcqCount} câu đúng tỷ lệ in ấn).
              </p>
            )}
          </div>

          {preset === 'thpt-2026' && (
            <>
              <div className="mt-5 border-t border-slate-200 pt-3">
                <div className="text-sm font-bold text-slate-900">
                  PHẦN II. Câu trắc nghiệm Đúng Sai (4 câu × 4 ý a, b, c, d)
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[1, 2, 3, 4].map((q) => (
                    <div key={q} className="rounded border border-slate-300 p-2 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>Câu {q}</span>
                        <span>Đ / S</span>
                      </div>
                      {['a', 'b', 'c', 'd'].map((lbl) => (
                        <div key={lbl} className="mt-1 flex items-center justify-between font-mono">
                          <span>{lbl})</span>
                          <span className="flex gap-2">
                            <span className="inline-block h-3.5 w-3.5 rounded-full border border-slate-500" />
                            <span className="inline-block h-3.5 w-3.5 rounded-full border border-slate-500" />
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-200 pt-3">
                <div className="text-sm font-bold text-slate-900">
                  PHẦN III. Câu trắc nghiệm Trả lời ngắn (6 câu · 4 ô kí tự: dấu trừ, dấu phẩy, 0–9)
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {[1, 2, 3, 4, 5, 6].map((q) => (
                    <div key={q} className="rounded border border-slate-300 p-2 text-center text-xs">
                      <div className="font-bold">Câu {q}</div>
                      <div className="mt-1 grid grid-cols-4 gap-0.5">
                        {[0, 1, 2, 3].map((c) => (
                          <div key={c} className="h-5 border border-slate-400" />
                        ))}
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-slate-500">- , 0..9</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-500">
            <span className="h-3.5 w-3.5 bg-slate-900" />
            <span className="inline-flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              Mẫu tham khảo in khổ A4 · Không tự gán nhãn chính thức nếu chưa đối chiếu mẫu Sở/Bộ GD&ĐT 2026
            </span>
            <span className="h-3.5 w-3.5 bg-slate-900" />
          </div>
        </div>
      </div>
    </div>
  );
};
