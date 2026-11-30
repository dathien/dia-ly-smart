import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sampleDEMElevation } from '../data/geoData';

type TerrainPreset = 'hoang-lien' | 'bach-ma' | 'river-valley';

function elevationColor(elev: number): [number, number, number] {
  if (elev < 180) return [74, 163, 98];
  if (elev < 550) return [134, 189, 102];
  if (elev < 1050) return [214, 198, 122];
  if (elev < 1650) return [184, 124, 72];
  if (elev < 2250) return [138, 86, 56];
  return [226, 232, 240];
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * TerrainPracticeView (TerrainManager)
 * Synchronized 2D Contour DEM Map + Real Three.js 3D DEM Terrain Mesh using the exact same elevation data.
 * Allows drawing a transect line (A -> B) on 2D to compute real-time Elevation Profile,
 * slope, aspect, watershed indicator, and distinguishes Planimetric vs Surface vs 3D Straight Distance.
 */
export const TerrainPracticeView: React.FC = () => {
  const [preset, setPreset] = useState<TerrainPreset>('hoang-lien');
  const [exaggeration, setExaggeration] = useState<number>(2.0);
  const [contourStep, setContourStep] = useState<number>(250);
  const [lineStart, setLineStart] = useState<{ u: number; v: number }>({ u: 0.14, v: 0.78 });
  const [lineEnd, setLineEnd] = useState<{ u: number; v: number }>({ u: 0.86, v: 0.24 });
  const [isDragging, setIsDragging] = useState(false);

  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);
  const mount3DRef = useRef<HTMLDivElement | null>(null);

  // Domain extent: 20 km × 20 km study block
  const DOMAIN_KM = 20;

  // Compute profile samples along A -> B
  const profileAnalysis = useMemo(() => {
    const N = 60;
    const pts: { distKm: number; elevM: number; u: number; v: number }[] = [];
    const planimetricKm = Math.hypot((lineEnd.u - lineStart.u) * DOMAIN_KM, (lineEnd.v - lineStart.v) * DOMAIN_KM);

    let surfaceKm = 0;
    let maxElev = -Infinity;
    let minElev = Infinity;
    let maxSlopeDeg = 0;

    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const u = lineStart.u + (lineEnd.u - lineStart.u) * t;
      const v = lineStart.v + (lineEnd.v - lineStart.v) * t;
      const elevM = sampleDEMElevation(u, v, preset);
      const distKm = planimetricKm * t;
      pts.push({ distKm, elevM, u, v });

      if (elevM > maxElev) maxElev = elevM;
      if (elevM < minElev) minElev = elevM;

      if (i > 0) {
        const dxM = (planimetricKm / N) * 1000;
        const dyM = elevM - pts[i - 1].elevM;
        surfaceKm += Math.hypot(dxM, dyM) / 1000;
        if (dxM > 0) {
          const slopeDeg = (Math.atan(Math.abs(dyM) / dxM) * 180) / Math.PI;
          if (slopeDeg > maxSlopeDeg) maxSlopeDeg = slopeDeg;
        }
      }
    }

    const startElev = pts[0].elevM;
    const endElev = pts[pts.length - 1].elevM;
    const spatial3DKm = Math.hypot(planimetricKm, (endElev - startElev) / 1000);
    const avgSlopeDeg =
      planimetricKm > 0 ? (Math.atan(Math.abs(endElev - startElev) / (planimetricKm * 1000)) * 180) / Math.PI : 0;

    // Aspect direction at midpoint
    const midU = (lineStart.u + lineEnd.u) / 2;
    const midV = (lineStart.v + lineEnd.v) / 2;
    const dzdu = sampleDEMElevation(Math.min(1, midU + 0.02), midV, preset) - sampleDEMElevation(Math.max(0, midU - 0.02), midV, preset);
    const dzdv = sampleDEMElevation(midU, Math.min(1, midV + 0.02), preset) - sampleDEMElevation(midU, Math.max(0, midV - 0.02), preset);
    const aspectAngle = ((Math.atan2(-dzdu, dzdv) * 180) / Math.PI + 360) % 360;
    const dirs = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
    const aspectName = dirs[Math.round(aspectAngle / 45) % 8];

    return {
      pts,
      planimetricKm,
      surfaceKm,
      spatial3DKm,
      maxElev,
      minElev,
      startElev,
      endElev,
      maxSlopeDeg,
      avgSlopeDeg,
      aspectName,
    };
  }, [lineStart, lineEnd, preset]);

  // Draw 2D Hypsometric + Contour Map
  useEffect(() => {
    const canvas = canvas2DRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 420;
    const H = 360;
    const img = ctx.createImageData(W, H);
    const data = img.data;

    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const elev = sampleDEMElevation(u, v, preset);
        let [r, g, b] = elevationColor(elev);

        // Crisp contour lines every contourStep meters
        const rem = elev % contourStep;
        if (rem < 18) {
          const isMajor = elev % (contourStep * 2) < 18;
          r = isMajor ? 58 : Math.round(r * 0.65);
          g = isMajor ? 38 : Math.round(g * 0.65);
          b = isMajor ? 22 : Math.round(b * 0.65);
        }

        const idx = (y * W + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Draw cross-section line A -> B
    const ax = lineStart.u * W;
    const ay = lineStart.v * H;
    const bx = lineEnd.u * W;
    const by = lineEnd.v * H;

    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);

    const drawPin = (px: number, py: number, label: string) => {
      ctx.fillStyle = '#0B3B60';
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, py);
    };
    drawPin(ax, ay, 'A');
    drawPin(bx, by, 'B');
  }, [preset, contourStep, lineStart, lineEnd]);

  // Synchronized Three.js 3D DEM Mesh
  useEffect(() => {
    const container = mount3DRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    let lastW = container.clientWidth || 440;
    let lastH = container.clientHeight || 360;
    const w = lastW;
    const h = lastH;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeaf2f8);
    scene.fog = new THREE.FogExp2(0xeaf2f8, 0.03);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 4.8, 6.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;

    const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
    key.position.set(6, 9, 5);
    scene.add(key);
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x7c5d42, 0.9));

    // DEM terrain mesh from exact same sampleDEMElevation function
    const segs = 56;
    const geo = new THREE.PlaneGeometry(6.4, 6.4, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i); // -3.2 .. 3.2
      const pz = pos.getZ(i); // -3.2 .. 3.2
      const u = (px + 3.2) / 6.4;
      const v = (pz + 3.2) / 6.4;
      const elev = sampleDEMElevation(u, v, preset);
      const y = (elev / 2500) * 1.15 * exaggeration;
      pos.setY(i, y);

      const [r, g, b] = elevationColor(elev);
      colors[i * 3] = r / 255;
      colors[i * 3 + 1] = g / 255;
      colors[i * 3 + 2] = b / 255;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    // 3D Profile Line A -> B draped directly over terrain
    const linePts = profileAnalysis.pts.map((p) => {
      const x = p.u * 6.4 - 3.2;
      const z = p.v * 6.4 - 3.2;
      const y = (p.elevM / 2500) * 1.15 * exaggeration + 0.06;
      return new THREE.Vector3(x, y, z);
    });
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xdc2626 });
    const profileLine3D = new THREE.Line(lineGeo, lineMat);
    scene.add(profileLine3D);

    let frameId = 0;
    let disposed = false;

    const renderOnce = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
    };

    controls.addEventListener('change', renderOnce);
    renderOnce();

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (disposed || !container) return;
        const nw = container.clientWidth || 440;
        const nh = container.clientHeight || 360;
        if (nw === lastW && nh === lastH) return;
        lastW = nw;
        lastH = nh;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh, false);
        renderOnce();
      });
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      controls.removeEventListener('change', renderOnce);
      controls.dispose();
      geo.dispose();
      mat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [preset, exaggeration, profileAnalysis.pts]);

  const getUV = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      u: Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width)),
      v: Math.max(0.03, Math.min(0.97, (e.clientY - rect.top) / rect.height)),
    };
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold text-[#0F1E2E]">Thực hành Địa hình, Đường đồng mức & Lát cắt DEM 2D/3D</h1>
            <p className="mt-1 text-[15px] text-slate-700">
              Kéo vẽ đoạn thẳng A → B trên bản đồ đường đồng mức 2D để tạo lát cắt địa hình thời gian thực đồng bộ với khối địa hình 3D từ cùng dữ liệu DEM.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'hoang-lien', label: 'Dãy núi cao Tây Bắc' },
                { id: 'bach-ma', label: 'Núi – Đồng bằng ven biển' },
                { id: 'river-valley', label: 'Thung lũng sông & Lưu vực' },
              ] as { id: TerrainPreset; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => setPreset(p.id)}
                className={`min-h-[42px] rounded-lg px-3.5 py-2 text-[15px] font-medium ${
                  preset === p.id ? 'bg-[#0B3B60] text-white' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <label className="block">
            <div className="flex justify-between text-[15px] font-medium text-slate-800">
              <span>Hệ số phóng đại độ cao 3D (Vertical Exaggeration)</span>
              <span className="font-mono font-bold text-[#0B3B60]">{exaggeration.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={exaggeration}
              onChange={(e) => setExaggeration(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#0B3B60]"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-[15px] font-medium text-slate-800">
              <span>Khoảng cao đều đường đồng mức</span>
              <span className="font-mono font-bold text-[#0F766E]">{contourStep} m</span>
            </div>
            <input
              type="range"
              min={100}
              max={500}
              step={50}
              value={contourStep}
              onChange={(e) => setContourStep(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#0F766E]"
            />
          </label>
        </div>
      </section>

      {/* 2D Contour Map & Synchronized 3D DEM Mesh */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold text-[#0B3B60]">Bản đồ Đường đồng mức 2D (Kéo để vẽ lát cắt A → B)</h2>
            <span className="font-mono text-[15px] text-slate-600">Khối 20 × 20 km</span>
          </div>
          <canvas
            ref={canvas2DRef}
            width={420}
            height={360}
            onMouseDown={(e) => {
              const pt = getUV(e);
              setLineStart(pt);
              setLineEnd(pt);
              setIsDragging(true);
            }}
            onMouseMove={(e) => {
              if (!isDragging) return;
              setLineEnd(getUV(e));
            }}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
            className="h-[320px] w-full cursor-crosshair rounded-lg border border-slate-300 sm:h-[360px]"
          />
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold text-[#0F766E]">Mô hình Địa hình 3D DEM (Phóng đại {exaggeration.toFixed(1)}×)</h2>
            <span className="text-[15px] text-slate-600">Kéo xoay 360°</span>
          </div>
          <div ref={mount3DRef} className="h-[320px] w-full overflow-hidden rounded-lg border border-slate-300 sm:h-[360px]" />
        </section>
      </div>

      {/* Elevation Cross-Section Profile + 3 Distance Distinction */}
      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-[18px] font-bold text-[#0F1E2E]">Lát cắt địa hình A → B & Phân tích độ dốc, khoảng cách</h2>

        <div className="mt-4">
          <svg
            viewBox="0 0 760 220"
            preserveAspectRatio="xMidYMid meet"
            className="h-auto min-h-[160px] max-h-[240px] w-full rounded-lg border border-slate-200 bg-slate-50"
          >
            {[0, 500, 1000, 1500, 2000, 2500].map((h) => {
              const y = 185 - (h / 2600) * 155;
              return (
                <g key={h}>
                  <line x1={55} y1={y} x2={735} y2={y} stroke="#CBD5E1" strokeDasharray="4 4" />
                  <text x={48} y={y + 4} textAnchor="end" fill="#475569" fontSize={13}>
                    {h}m
                  </text>
                </g>
              );
            })}
            <polygon
              points={
                `55,185 ` +
                profileAnalysis.pts
                  .map((p, i) => {
                    const x = 55 + (i / (profileAnalysis.pts.length - 1)) * 680;
                    const y = 185 - (p.elevM / 2600) * 155;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ') +
                ` 735,185`
              }
              fill="rgba(154, 91, 37, 0.25)"
              stroke="#9A5B25"
              strokeWidth={3}
            />
            <text x={55} y={208} fill="#0B3B60" fontSize={14} fontWeight={700}>
              Điểm A ({profileAnalysis.startElev} m)
            </text>
            <text x={735} y={208} textAnchor="end" fill="#0B3B60" fontSize={14} fontWeight={700}>
              Điểm B ({profileAnalysis.endElev} m · Dài mặt bằng {profileAnalysis.planimetricKm.toFixed(2)} km)
            </text>
          </svg>
        </div>

        {/* Strict distinction between Map Distance, Surface Distance, and 3D Spatial Distance */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg bg-slate-50 p-3.5">
            <div className="text-[15px] text-slate-600">Khoảng cách trên bản đồ (Hình chiếu bằng)</div>
            <div className="mt-1 font-mono text-[20px] font-bold tabular-nums text-[#0B3B60]">
              {profileAnalysis.planimetricKm.toFixed(2)} km
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <div className="text-[15px] text-slate-600">Khoảng cách bề mặt địa hình (Theo sườn)</div>
            <div className="mt-1 font-mono text-[20px] font-bold tabular-nums text-[#9A5B25]">
              {profileAnalysis.surfaceKm.toFixed(2)} km
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <div className="text-[15px] text-slate-600">Khoảng cách không gian 3D (Đường chim bay)</div>
            <div className="mt-1 font-mono text-[20px] font-bold tabular-nums text-[#0F766E]">
              {profileAnalysis.spatial3DKm.toFixed(2)} km
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <div className="text-[15px] text-slate-600">Độ cao lớn nhất / Độ dốc cực đại</div>
            <div className="mt-1 font-mono text-[19px] font-bold tabular-nums text-slate-900">
              {profileAnalysis.maxElev} m · {profileAnalysis.maxSlopeDeg.toFixed(1)}°
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <div className="text-[15px] text-slate-600">Hướng sườn (Aspect) tại trung điểm</div>
            <div className="mt-1 text-[19px] font-bold text-[#0B3B60]">{profileAnalysis.aspectName}</div>
          </div>
        </div>
      </section>
    </div>
  );
};
