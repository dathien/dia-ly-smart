import JSZip from 'jszip';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { MapAuthoringProject, MapLearningLogRecord } from './types';

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(text: string): string {
  return escapeHtml(text);
}

function safeFileSlug(title: string): string {
  return (
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'geo-map-studio'
  );
}

function stripVietnameseForPdf(text: string): string {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[–—]/g, '-');
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// =========================================================================
// REAL SCORM 1.2 & SCORM 2004 RUNTIME ADAPTER (NO FAKE SCORES ON EXPLORE)
// =========================================================================

function buildScormAdapterJs(version: '1.2' | '2004'): string {
  if (version === '1.2') {
    return `/* GEO MAP STUDIO - SCORM 1.2 Runtime Adapter (Moodle / LMS Compatible) */
(function (global) {
  function findApi(win) {
    var attempts = 0;
    while (!win.API && win.parent && win.parent !== win && attempts < 10) {
      attempts++;
      win = win.parent;
    }
    return win.API || (win.opener && win.opener.API) || null;
  }

  var api = null;
  var initialized = false;

  var adapter = {
    version: '1.2',
    init: function () {
      api = findApi(window);
      if (api && typeof api.LMSInitialize === 'function') {
        var res = api.LMSInitialize('');
        initialized = res === 'true' || res === true;
      }
      return initialized;
    },
    getSuspendData: function () {
      if (!api || !initialized) return null;
      try {
        var raw = api.LMSGetValue('cmi.suspend_data');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    saveProgress: function (state, opts) {
      opts = opts || {};
      if (!api || !initialized) return false;
      try {
        api.LMSSetValue('cmi.suspend_data', JSON.stringify(state).slice(0, 3800));
        if (opts.graded && typeof opts.scorePct === 'number') {
          api.LMSSetValue('cmi.core.score.min', '0');
          api.LMSSetValue('cmi.core.score.max', '100');
          api.LMSSetValue('cmi.core.score.raw', String(Math.round(opts.scorePct)));
          if (opts.completed) {
            var passed = opts.scorePct >= (opts.passingScorePct || 70);
            api.LMSSetValue('cmi.core.lesson_status', passed ? 'passed' : 'failed');
          } else {
            api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
          }
        } else {
          // Ungraded exploration: NEVER send fake numeric score!
          api.LMSSetValue('cmi.core.lesson_status', opts.completed ? 'completed' : 'incomplete');
        }
        api.LMSCommit('');
        return true;
      } catch (e) {
        return false;
      }
    },
    finish: function () {
      if (api && initialized && typeof api.LMSFinish === 'function') {
        try {
          api.LMSCommit('');
          api.LMSFinish('');
        } catch (e) {}
        initialized = false;
      }
    }
  };

  global.GeoScormAdapter = adapter;
  window.addEventListener('beforeunload', function () {
    adapter.finish();
  });
})(window);
`;
  }

  return `/* GEO MAP STUDIO - SCORM 2004 (4th Ed) Runtime Adapter */
(function (global) {
  function findApi2004(win) {
    var attempts = 0;
    while (!win.API_1484_11 && win.parent && win.parent !== win && attempts < 10) {
      attempts++;
      win = win.parent;
    }
    return win.API_1484_11 || (win.opener && win.opener.API_1484_11) || null;
  }

  var api = null;
  var initialized = false;

  var adapter = {
    version: '2004',
    init: function () {
      api = findApi2004(window);
      if (api && typeof api.Initialize === 'function') {
        var res = api.Initialize('');
        initialized = res === 'true' || res === true;
      }
      return initialized;
    },
    getSuspendData: function () {
      if (!api || !initialized) return null;
      try {
        var raw = api.GetValue('cmi.suspend_data');
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    saveProgress: function (state, opts) {
      opts = opts || {};
      if (!api || !initialized) return false;
      try {
        api.SetValue('cmi.suspend_data', JSON.stringify(state).slice(0, 60000));
        if (typeof opts.progressMeasure === 'number') {
          api.SetValue('cmi.progress_measure', Math.max(0, Math.min(1, opts.progressMeasure)).toFixed(2));
        }
        api.SetValue('cmi.completion_status', opts.completed ? 'completed' : 'incomplete');
        if (opts.graded && typeof opts.scorePct === 'number') {
          var scaled = Math.max(0, Math.min(1, opts.scorePct / 100));
          api.SetValue('cmi.score.min', '0');
          api.SetValue('cmi.score.max', '100');
          api.SetValue('cmi.score.raw', String(Math.round(opts.scorePct)));
          api.SetValue('cmi.score.scaled', scaled.toFixed(2));
          if (opts.completed) {
            var passed = opts.scorePct >= (opts.passingScorePct || 70);
            api.SetValue('cmi.success_status', passed ? 'passed' : 'failed');
          }
        }
        api.Commit('');
        return true;
      } catch (e) {
        return false;
      }
    },
    finish: function () {
      if (api && initialized && typeof api.Terminate === 'function') {
        try {
          api.Commit('');
          api.Terminate('');
        } catch (e) {}
        initialized = false;
      }
    }
  };

  global.GeoScormAdapter = adapter;
  window.addEventListener('beforeunload', function () {
    adapter.finish();
  });
})(window);
`;
}

function buildStandaloneViewerCss(): string {
  return `*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-size: 16px; color: #0f172a; background: #f8fafc; line-height: 1.5; }
.wrap { max-width: 1180px; margin: 0 auto; padding: 18px; }
.header { background: #0f4c81; color: #fff; padding: 18px 22px; border-radius: 16px; margin-bottom: 16px; }
.header h1 { margin: 0; font-size: 22px; }
.header p { margin: 6px 0 0; opacity: 0.92; font-size: 15px; }
.grid { display: grid; grid-template-columns: 1.25fr 1fr; gap: 16px; }
@media (max-width: 860px) { .grid { grid-template-columns: 1fr; } }
.card { background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 16px; }
.stage { position: relative; width: 100%; min-height: 440px; border-radius: 12px; background: linear-gradient(180deg, #dbeafe 0%, #e0f2fe 100%); border: 1px solid #93c5fd; overflow: hidden; }
.stage img { width: 100%; height: 100%; max-height: 480px; object-fit: contain; display: block; }
.pin { position: absolute; transform: translate(-50%, -50%); border: 2px solid #fff; color: #fff; font-weight: 700; font-size: 14px; padding: 4px 10px; border-radius: 999px; cursor: pointer; box-shadow: 0 4px 12px rgba(15,23,42,.25); }
.pin.active { outline: 4px solid #38bdf8; z-index: 5; }
.btn { display: inline-flex; align-items: center; gap: 6px; padding: 10px 14px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; color: #0f172a; font-weight: 600; font-size: 15px; cursor: pointer; }
.btn-primary { background: #0369a1; color: #fff; border-color: #0369a1; }
.btn-success { background: #047857; color: #fff; border-color: #047857; }
.input { width: 100%; padding: 10px 12px; border: 1px solid #94a3b8; border-radius: 10px; font-size: 15px; margin-top: 8px; }
.badge-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.status-box { margin-top: 12px; padding: 12px; border-radius: 12px; background: #ecfdf5; border: 1px solid #6ee7b7; color: #065f46; font-weight: 600; }
.footer { margin-top: 20px; text-align: center; color: #475569; font-size: 15px; padding: 12px 0; }
`;
}

function buildStandaloneViewerJs(inlineProjectJson?: string): string {
  const dataInit = inlineProjectJson
    ? `window.__GEO_PROJECT_DATA__ = ${inlineProjectJson};`
    : `/* Loads map-data.json via fetch when hosted over HTTP/LMS */`;

  return `${dataInit}
(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
  }

  function projectLonLatToPct(lon, lat, scope) {
    if (scope === 'world') {
      return { xPct: ((lon + 180) / 360) * 100, yPct: ((90 - lat) / 180) * 100 };
    }
    // Vietnam + Bien Dong bounding box: lon 101..118, lat 7..24
    var x = ((lon - 101) / 17) * 100;
    var y = ((24 - lat) / 17) * 100;
    return { xPct: Math.max(4, Math.min(96, x)), yPct: Math.max(4, Math.min(96, y)) };
  }

  function initApp(project) {
    var scorm = window.GeoScormAdapter || null;
    if (scorm) scorm.init();

    var saved = (scorm && scorm.getSuspendData()) || {};
    var visited = new Set(saved.visited || []);
    var answers = saved.answers || {};
    var activeId = (project.features[0] && project.features[0].id) || null;

    var stageEl = document.getElementById('map-stage');
    var infoEl = document.getElementById('feature-inspector');
    var progressEl = document.getElementById('progress-banner');

    function syncLms() {
      var total = Math.max(1, project.features.length);
      var visitedRatio = visited.size / total;
      var qFeatures = project.features.filter(function (f) { return f.content && f.content.question; });
      var correct = 0;
      qFeatures.forEach(function (f) {
        if (norm(answers[f.id]) && norm(answers[f.id]) === norm(f.content.answer || '')) correct++;
      });
      var scorePct = qFeatures.length > 0 ? Math.round((correct / qFeatures.length) * 100) : 100;
      var completed = visited.size >= project.features.length && (!project.activityConfig.graded || Object.keys(answers).length >= qFeatures.length);

      progressEl.textContent = 'Đã khám phá: ' + visited.size + '/' + project.features.length + ' địa điểm' +
        (project.activityConfig.graded && qFeatures.length > 0 ? ' · Đúng câu hỏi: ' + correct + '/' + qFeatures.length + ' (' + scorePct + '%)' : '');

      if (scorm) {
        scorm.saveProgress(
          { visited: Array.from(visited), answers: answers },
          {
            graded: Boolean(project.activityConfig && project.activityConfig.graded),
            scorePct: scorePct,
            passingScorePct: (project.activityConfig && project.activityConfig.passingScorePct) || 70,
            progressMeasure: visitedRatio,
            completed: completed
          }
        );
      }
    }

    function speak(text) {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'vi-VN';
      window.speechSynthesis.speak(u);
    }

    function render() {
      stageEl.innerHTML = '';
      if (project.baseMethod === 'textbook-image' && project.baseImageDataUrl) {
        var img = document.createElement('img');
        img.src = project.baseImageDataUrl;
        img.alt = project.title;
        stageEl.appendChild(img);
      } else {
        var label = document.createElement('div');
        label.style.cssText = 'position:absolute;bottom:10px;left:12px;font-size:14px;color:#0c4a6e;font-weight:700;';
        label.textContent = project.baseAtlasScope === 'world'
          ? 'Không gian địa lí Thế giới (WGS84)'
          : 'Lãnh thổ Việt Nam & Biển Đông – Quần đảo Hoàng Sa (Đà Nẵng), Trường Sa (Khánh Hòa)';
        stageEl.appendChild(label);
      }

      project.features.forEach(function (f, idx) {
        var pos = f.relativePoints && f.relativePoints[0]
          ? f.relativePoints[0]
          : f.coords && f.coords[0]
          ? projectLonLatToPct(f.coords[0][0], f.coords[0][1], project.baseAtlasScope)
          : { xPct: 20 + idx * 12, yPct: 30 + idx * 10 };

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pin' + (f.id === activeId ? ' active' : '');
        btn.style.left = pos.xPct + '%';
        btn.style.top = pos.yPct + '%';
        btn.style.backgroundColor = f.color || '#0284c7';
        btn.textContent = (idx + 1) + '. ' + f.title;
        btn.addEventListener('click', function () {
          activeId = f.id;
          visited.add(f.id);
          syncLms();
          render();
        });
        stageEl.appendChild(btn);
      });

      var active = project.features.find(function (f) { return f.id === activeId; });
      if (!active) {
        infoEl.innerHTML = '<p>Nhấn vào một điểm đánh dấu trên bản đồ để xem thuyết minh và câu hỏi.</p>';
        return;
      }

      var c = active.content || {};
      var html = '<h2 style="margin-top:0;font-size:20px">' + esc(active.title) + '</h2>' +
        '<p>' + esc(c.description || '') + '</p>';
      if (c.dataTableText) {
        html += '<p><strong>Số liệu:</strong> ' + esc(c.dataTableText) + '</p>';
      }
      if (c.imageDataUrl) {
        html += '<img src="' + esc(c.imageDataUrl) + '" alt="' + esc(active.title) + '" style="max-width:100%;max-height:220px;border-radius:10px;margin:8px 0;" />';
      }
      if (c.audioDataUrl) {
        html += '<audio controls src="' + esc(c.audioDataUrl) + '" style="width:100%;margin:8px 0;"></audio>';
      }
      html += '<div class="badge-list"><button type="button" id="btn-speak" class="btn">Nghe đọc thuyết minh</button></div>';
      if (c.question) {
        html += '<div style="margin-top:14px;padding:12px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe;">' +
          '<strong>Câu hỏi tương tác:</strong> ' + esc(c.question) +
          '<input id="q-input" class="input" type="text" value="' + esc(answers[active.id] || '') + '" placeholder="Nhập câu trả lời..." />' +
          '<div style="margin-top:8px"><button type="button" id="btn-check-q" class="btn btn-primary">Kiểm tra đáp án</button></div>' +
          '<div id="q-feedback" style="margin-top:8px;font-weight:600"></div></div>';
      }
      if (c.source) {
        html += '<p style="margin-top:12px;color:#475569;font-size:14px;">Nguồn dữ liệu: ' + esc(c.source) + (c.dataYear ? ' (' + esc(c.dataYear) + ')' : '') + '</p>';
      }

      infoEl.innerHTML = html;

      var speakBtn = document.getElementById('btn-speak');
      if (speakBtn) {
        speakBtn.addEventListener('click', function () {
          speak(active.title + '. ' + (c.description || ''));
        });
      }
      var checkBtn = document.getElementById('btn-check-q');
      if (checkBtn) {
        checkBtn.addEventListener('click', function () {
          var val = document.getElementById('q-input').value;
          answers[active.id] = val;
          var ok = norm(val) && norm(val) === norm(c.answer || '');
          var fb = document.getElementById('q-feedback');
          fb.style.color = ok ? '#047857' : '#b91c1c';
          fb.textContent = ok
            ? 'Chính xác! ' + (c.solution || '')
            : 'Chưa chính xác. Đáp án chuẩn: ' + (c.answer || '') + (c.solution ? ' — ' + c.solution : '');
          syncLms();
        });
      }
    }

    if (activeId) visited.add(activeId);
    syncLms();
    render();
  }

  if (window.__GEO_PROJECT_DATA__) {
    initApp(window.__GEO_PROJECT_DATA__);
  } else {
    fetch('./map-data.json')
      .then(function (r) { return r.json(); })
      .then(initApp)
      .catch(function () {
        var el = document.getElementById('feature-inspector');
        if (el) el.textContent = 'Không thể tải map-data.json qua file://. Hãy mở gói bằng máy chủ cục bộ (npx serve) hoặc tải lên LMS (Moodle).';
      });
  }
})();
`;
}

function buildHtmlDocument(project: MapAuthoringProject, mode: 'single' | 'zip' | 'scorm'): string {
  const safeTitle = escapeHtml(project.title);
  const safeMeta = escapeHtml(
    `Địa lí lớp ${project.grade} · ${project.chapter} · ${project.lesson}`
  );
  const safeDesc = escapeHtml(project.description);

  const headAssets =
    mode === 'single'
      ? `<style>${buildStandaloneViewerCss()}</style>`
      : `<link rel="stylesheet" href="./styles.css" />`;

  const bodyScripts =
    mode === 'single'
      ? `<script>${buildStandaloneViewerJs(
          JSON.stringify(project).replace(/<\/script>/gi, '<\\/script>')
        )}</script>`
      : mode === 'scorm'
      ? `<script src="./scorm-adapter.js"></script><script src="./app.js"></script>`
      : `<script src="./app.js"></script>`;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} – GEO MAP STUDIO</title>
  ${headAssets}
</head>
<body>
  <div class="wrap">
    <header class="header">
      <h1>${safeTitle}</h1>
      <p>${safeMeta}</p>
      <p>${safeDesc}</p>
    </header>
    <div id="progress-banner" class="status-box">Đang khởi tạo bản đồ tương tác...</div>
    <main class="grid" style="margin-top:16px">
      <section class="card">
        <div id="map-stage" class="stage"></div>
      </section>
      <aside class="card" id="feature-inspector"></aside>
    </main>
    <footer class="footer">
      Học liệu xuất từ GEO MAP STUDIO (GEO SMART THPT 10·11·12) · Copyright &copy; 2026 – Phát triển bởi Thầy Hồ Nguyễn Đa Thiện
    </footer>
  </div>
  ${bodyScripts}
</body>
</html>`;
}

function buildImsManifestXml(project: MapAuthoringProject, version: '1.2' | '2004'): string {
  const idSlug = safeFileSlug(project.title);
  const titleXml = escapeXml(project.title);

  if (version === '1.2') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="GEO_MAP_${idSlug}_12" version="1.0"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="ORG_GEOMAP">
    <organization identifier="ORG_GEOMAP">
      <title>${titleXml}</title>
      <item identifier="ITEM_1" identifierref="RES_1" isvisible="true">
        <title>${titleXml}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_1" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html" />
      <file href="styles.css" />
      <file href="scorm-adapter.js" />
      <file href="app.js" />
      <file href="map-data.json" />
    </resource>
  </resources>
</manifest>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="GEO_MAP_${idSlug}_2004" version="1.0"
  xmlns="http://www.imsglobal.org/xsd/imscp_v1p1"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"
  xmlns:imsss="http://www.imsglobal.org/xsd/imsss">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>2004 4th Edition</schemaversion>
  </metadata>
  <organizations default="ORG_GEOMAP">
    <organization identifier="ORG_GEOMAP">
      <title>${titleXml}</title>
      <item identifier="ITEM_1" identifierref="RES_1" isvisible="true">
        <title>${titleXml}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_1" type="webcontent" adlcp:scormType="sco" href="index.html">
      <file href="index.html" />
      <file href="styles.css" />
      <file href="scorm-adapter.js" />
      <file href="app.js" />
      <file href="map-data.json" />
    </resource>
  </resources>
</manifest>`;
}

// =========================================================================
// PUBLIC EXPORT FUNCTIONS
// =========================================================================

export function exportStandaloneHtml(project: MapAuthoringProject): void {
  const html = buildHtmlDocument(project, 'single');
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerBrowserDownload(blob, `${safeFileSlug(project.title)}-standalone.html`);
}

export async function exportHtmlZip(project: MapAuthoringProject): Promise<void> {
  const zip = new JSZip();
  zip.file('index.html', buildHtmlDocument(project, 'zip'));
  zip.file('styles.css', buildStandaloneViewerCss());
  zip.file('app.js', buildStandaloneViewerJs());
  zip.file('map-data.json', JSON.stringify(project, null, 2));
  zip.file(
    'HUONG_DAN_CHAY_HTTP.txt',
    `HUONG DAN MO GOI HOC LIEU BAN DO HTML ZIP\n` +
      `=========================================\n` +
      `1. Giai nen toan bo thu muc nay.\n` +
      `2. Chay may chu cuc bo tai thu muc vua giai nen: npx serve . hoac python3 -m http.server 8080\n` +
      `3. Mo trinh duyet tai http://localhost:8080/index.html\n` +
      `(Hoac dung ban 1 file HTML doc lap neu muon nhap dup mo truc tiep qua file://)\n`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBrowserDownload(blob, `${safeFileSlug(project.title)}-html-package.zip`);
}

export async function exportScormPackage(
  project: MapAuthoringProject,
  version: '1.2' | '2004'
): Promise<void> {
  const zip = new JSZip();
  zip.file('imsmanifest.xml', buildImsManifestXml(project, version));
  zip.file('index.html', buildHtmlDocument(project, 'scorm'));
  zip.file('styles.css', buildStandaloneViewerCss());
  zip.file('scorm-adapter.js', buildScormAdapterJs(version));
  zip.file('app.js', buildStandaloneViewerJs());
  zip.file('map-data.json', JSON.stringify(project, null, 2));
  zip.file(
    'README_LMS.txt',
    `GOI SCORM ${version} – GEO MAP STUDIO\n` +
      `Tieu de: ${project.title}\n` +
      `Che do cham diem: ${project.activityConfig.graded ? 'Co tinh diem (gui score.raw / lesson_status)' : 'Kham pha (chi gui trang thai hoan thanh, khong gui diem gia)'}\n` +
      `Cach tai len Moodle: Them hoat dong -> Goi SCORM -> Tai len truc tiep tep ZIP nay (khong giai nen).\n`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBrowserDownload(blob, `${safeFileSlug(project.title)}-scorm-${version}.zip`);
}

export function exportProjectPdf(project: MapAuthoringProject): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(15);
  doc.text(stripVietnameseForPdf(`HOC LIEU BAN DO TUONG TAC - ${project.title}`), 14, 16);
  doc.setFontSize(11);
  doc.text(stripVietnameseForPdf(`Lop ${project.grade} | ${project.chapter} | ${project.lesson}`), 14, 24);
  doc.text(stripVietnameseForPdf(`Yeu cau can dat: ${project.requiredOutcomes}`), 14, 31, { maxWidth: 180 });

  const rows = project.features.map((f, idx) => [
    String(idx + 1),
    stripVietnameseForPdf(f.title),
    f.coords?.[0]
      ? `${f.coords[0][1].toFixed(3)}N, ${f.coords[0][0].toFixed(3)}E`
      : f.relativePoints?.[0]
      ? `Anh (${f.relativePoints[0].xPct}%, ${f.relativePoints[0].yPct}%)`
      : '-',
    stripVietnameseForPdf(f.content.description || ''),
    stripVietnameseForPdf(f.content.question ? `${f.content.question} -> DA: ${f.content.answer || ''}` : '-'),
  ]);

  autoTable(doc, {
    startY: 42,
    head: [['STT', 'Dia danh / Doi tuong', 'Toa do', 'Thuyet minh dia li', 'Cau hoi & Dap an']],
    body: rows,
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 76, 129] },
  });

  doc.save(`${safeFileSlug(project.title)}-hoc-lieu.pdf`);
}

export function exportProjectGeoJson(project: MapAuthoringProject): void {
  const features = project.features
    .filter((f) => f.coords && f.coords.length > 0)
    .map((f) => ({
      type: 'Feature',
      properties: {
        id: f.id,
        title: f.title,
        kind: f.kind,
        symbolType: f.symbolType,
        color: f.color,
        description: f.content.description,
        source: f.content.source ?? '',
        question: f.content.question ?? '',
        answer: f.content.answer ?? '',
      },
      geometry:
        f.kind === 'polygon' && (f.coords?.length ?? 0) >= 3
          ? { type: 'Polygon', coordinates: [[...f.coords!, f.coords![0]]] }
          : f.kind === 'line' && (f.coords?.length ?? 0) >= 2
          ? { type: 'LineString', coordinates: f.coords! }
          : { type: 'Point', coordinates: f.coords![0] },
    }));

  const fc = { type: 'FeatureCollection', features };
  const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json;charset=utf-8' });
  triggerBrowserDownload(blob, `${safeFileSlug(project.title)}.geojson`);
}

export function exportProjectCsv(project: MapAuthoringProject): void {
  const header = ['STT', 'Ten_Doi_Tuong', 'Loai', 'Vi_Do', 'Kinh_Do', 'Mo_Ta', 'Cau_Hoi', 'Dap_An', 'Nguon'];
  const csvEsc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    header.join(','),
    ...project.features.map((f, idx) =>
      [
        idx + 1,
        f.title,
        f.kind,
        f.coords?.[0]?.[1] ?? '',
        f.coords?.[0]?.[0] ?? '',
        f.content.description,
        f.content.question ?? '',
        f.content.answer ?? '',
        f.content.source ?? '',
      ]
        .map(csvEsc)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  triggerBrowserDownload(blob, `${safeFileSlug(project.title)}.csv`);
}

export function exportProjectBundleJson(project: MapAuthoringProject): void {
  const payload = {
    schema: 'geo-map-studio-project-v1',
    exportedAt: new Date().toISOString(),
    project,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerBrowserDownload(blob, `${safeFileSlug(project.title)}.geomap.json`);
}

export function exportLearningLogsExcel(logs: MapLearningLogRecord[]): void {
  const rows = logs.map((l, idx) => ({
    STT: idx + 1,
    'Bản đồ / Hoạt động': l.mapTitle,
    'Khối lớp': l.grade ? `Lớp ${l.grade}` : 'THPT',
    'Chế độ': l.mode,
    'Dạng bài': l.activityType,
    'Điểm đạt': l.score ?? '-',
    'Điểm tối đa': l.maxScore ?? '-',
    'Số câu đúng': l.correctCount ?? '-',
    'Số câu sai': l.wrongCount ?? '-',
    'Mục cần ôn lại': (l.wrongItems ?? []).join('; '),
    'Thời gian (giây)': l.durationSeconds,
    'Hoàn thành lúc': new Date(l.completedAt).toLocaleString('vi-VN'),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'NhatKyBanDo');
  XLSX.writeFile(wb, `GEO-MAP-STUDIO-NhatKyHocTap-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
