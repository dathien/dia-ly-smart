import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
 * Generates procedural equirectangular Earth albedo & bump textures on HTML5 Canvas
 * with recognizable continental silhouettes, ocean bathymetry, polar ice caps, and subtle graticules.
 * Zero external image dependencies — 100% offline capable.
 */
function createProceduralEarthTextures() {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  // Deep-to-shallow ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0C4A6E');
  oceanGrad.addColorStop(0.2, '#0B5380');
  oceanGrad.addColorStop(0.5, '#0D6B9E');
  oceanGrad.addColorStop(0.8, '#0B5380');
  oceanGrad.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle bathymetry bands
  ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 73) % width, 120 + ((i * 41) % 280), 90, 32, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helper to convert (lon, lat) -> canvas (x, y)
  const toXY = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * width,
    ((90 - lat) / 180) * height,
  ];

  const drawLandPoly = (coords: [number, number][], fill: string, stroke?: string) => {
    ctx.beginPath();
    coords.forEach(([lon, lat], i) => {
      const [x, y] = toXY(lon, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  };

  // Stylized, recognizable major continents
  // Eurasia
  drawLandPoly(
    [
      [-10, 36], [-9, 44], [2, 51], [10, 58], [28, 70], [65, 72], [115, 73],
      [165, 66], [142, 54], [130, 42], [122, 30], [109, 18], [105, 9],
      [100, 14], [95, 20], [82, 22], [75, 8], [67, 24], [52, 26], [42, 13],
      [35, 31], [26, 38], [12, 42], [0, 37],
    ],
    '#2E8B57',
    '#1B5E3A'
  );
  // Sahara / Central Asia arid zones
  drawLandPoly(
    [
      [42, 28], [62, 38], [92, 42], [104, 38], [88, 30], [58, 22],
    ],
    '#C4A46C'
  );
  // Africa
  drawLandPoly(
    [
      [-17, 15], [-10, 34], [10, 37], [33, 31], [43, 12], [51, 11],
      [40, -10], [34, -26], [20, -35], [14, -22], [9, 2], [-8, 5],
    ],
    '#3B945E',
    '#246A41'
  );
  // Sahara desert patch
  drawLandPoly(
    [
      [-14, 24], [8, 31], [31, 28], [34, 16], [12, 14], [-14, 17],
    ],
    '#CFAF72'
  );
  // North America
  drawLandPoly(
    [
      [-165, 64], [-140, 70], [-95, 68], [-62, 52], [-75, 35], [-82, 25],
      [-97, 25], [-90, 15], [-80, 9], [-105, 20], [-118, 33], [-125, 49], [-148, 60],
    ],
    '#2F8F5B',
    '#1F613E'
  );
  // South America
  drawLandPoly(
    [
      [-78, 9], [-62, 10], [-35, -6], [-40, -22], [-58, -38], [-68, -54],
      [-75, -45], [-71, -18], [-81, -4],
    ],
    '#2A8C56',
    '#1A5C38'
  );
  // Australia
  drawLandPoly(
    [
      [114, -22], [130, -12], [143, -11], [153, -27], [147, -38],
      [130, -32], [115, -34],
    ],
    '#B88B4A',
    '#8A6430'
  );
  // Maritime SE Asia & Japan
  drawLandPoly([[130, 31], [141, 36], [145, 44], [138, 40]], '#2E8B57');
  drawLandPoly([[96, 5], [105, -6], [118, -8], [116, 4], [108, 2]], '#2A8F5E');
  drawLandPoly([[120, 18], [126, 8], [122, 6], [119, 14]], '#2A8F5E');
  // Greenland
  drawLandPoly([[-52, 61], [-22, 70], [-20, 81], [-58, 78]], '#DDEBF5');

  // Polar ice caps
  ctx.fillStyle = '#E8F2FA';
  ctx.fillRect(0, 0, width, 24);
  ctx.fillRect(0, height - 28, width, 28);

  // Subtle lat/lon graticules
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
  ctx.lineWidth = 1;
  for (let lon = -150; lon <= 180; lon += 30) {
    const [x] = toXY(lon, 0);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, y] = toXY(0, lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  // Highlight Equator & Tropics subtly
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
  ctx.setLineDash([6, 6]);
  for (const lat of [23.45, -23.45]) {
    const [, y] = toXY(0, lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Cloud texture canvas
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 512;
  cloudCanvas.height = 256;
  const cctx = cloudCanvas.getContext('2d')!;
  cctx.clearRect(0, 0, 512, 256);
  for (let i = 0; i < 95; i++) {
    const cx = (i * 67 + 29) % 512;
    const cy = 22 + ((i * 53) % 212);
    const rx = 18 + (i % 5) * 11;
    const ry = 6 + (i % 3) * 5;
    const grad = cctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    grad.addColorStop(0, 'rgba(255,255,255,0.68)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    cctx.fillStyle = grad;
    cctx.beginPath();
    cctx.ellipse(cx, cy, rx, ry, (i % 7) * 0.15, 0, Math.PI * 2);
    cctx.fill();
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;

  const cloudTex = new THREE.CanvasTexture(cloudCanvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  cloudTex.wrapS = THREE.RepeatWrapping;

  return { colorTex, cloudTex };
}

export const HeroGlobe3D: React.FC<{ reducedMotion?: boolean }> = ({ reducedMotion = false }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    let lastW = container.clientWidth || 440;
    let lastH = container.clientHeight || 380;
    renderer.setSize(lastW, lastH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment reflection via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, lastW / lastH, 0.1, 100);
    camera.position.set(0, 0.65, 5.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;

    // Warm sunlight key + cool space hemisphere fill
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.3);
    keyLight.position.set(5, 3, 4);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x0b2545, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Composite Earth Group
    const earthRig = new THREE.Group();
    earthRig.rotation.z = THREE.MathUtils.degToRad(-23.45);
    scene.add(earthRig);

    const { colorTex, cloudTex } = createProceduralEarthTextures();
    colorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    // 1. Primary Earth sphere
    const earthGeo = new THREE.SphereGeometry(1.58, 48, 36);
    const earthMat = new THREE.MeshStandardMaterial({
      map: colorTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    // Start facing Vietnam / Southeast Asia (~106°E)
    earthMesh.rotation.y = THREE.MathUtils.degToRad(-196);
    earthRig.add(earthMesh);

    // 2. Cloud layer sphere
    const cloudGeo = new THREE.SphereGeometry(1.615, 40, 28);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.72,
      roughness: 0.9,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    earthRig.add(cloudMesh);

    // 3. Atmospheric rim shell
    const atmoGeo = new THREE.SphereGeometry(1.69, 36, 28);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    earthRig.add(atmoMesh);

    // 4. Tilted rotational axis & polar caps accent
    const axisGeo = new THREE.CylinderGeometry(0.015, 0.015, 3.85, 12);
    const axisMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      metalness: 0.7,
      roughness: 0.25,
    });
    const axisMesh = new THREE.Mesh(axisGeo, axisMat);
    earthRig.add(axisMesh);

    // 5. Equatorial orbital ring
    const ringGeo = new THREE.TorusGeometry(2.05, 0.01, 12, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.45,
      metalness: 0.5,
      roughness: 0.3,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    earthRig.add(ringMesh);

    // 6. Vietnam location beacon on surface (16°N, 107°E)
    const vnLat = THREE.MathUtils.degToRad(16);
    const vnLon = THREE.MathUtils.degToRad(107);
    const r = 1.6;
    const beaconGeo = new THREE.SphereGeometry(0.045, 16, 16);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(
      -r * Math.cos(vnLat) * Math.cos(vnLon),
      r * Math.sin(vnLat),
      r * Math.cos(vnLat) * Math.sin(vnLon)
    );
    earthMesh.add(beacon);

    // Resize observer (RAF-deferred & non-mutating CSS to prevent ResizeObserver loop errors)
    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (disposed || !container) return;
        const w = container.clientWidth || 400;
        const h = container.clientHeight || 380;
        if (w === lastW && h === lastH) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed) return;
      if (document.hidden) {
        frameId = window.setTimeout(tick, 300);
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!reducedMotion) {
        earthMesh.rotation.y += dt * 0.18;
        cloudMesh.rotation.y += dt * 0.23;
      }
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRaf);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      axisGeo.dispose();
      axisMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      colorTex.dispose();
      cloudTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  if (webglFailed) {
    return (
      <div className="flex h-full min-h-[340px] w-full flex-col items-center justify-center rounded-xl bg-slate-900/60 p-6 text-center text-sky-100">
        <svg viewBox="0 0 200 200" className="h-44 w-44">
          <circle cx="100" cy="100" r="76" fill="#0E639C" stroke="#38BDF8" strokeWidth="3" />
          <ellipse cx="100" cy="100" rx="76" ry="28" fill="none" stroke="#BAE6FD" strokeWidth="1.5" opacity="0.5" />
          <ellipse cx="100" cy="100" rx="34" ry="76" fill="none" stroke="#BAE6FD" strokeWidth="1.5" opacity="0.5" />
        </svg>
        <p className="mt-3 text-[15px] text-sky-100">Chế độ hiển thị 2D dự phòng (trình duyệt không bật WebGL)</p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[340px] w-full overflow-hidden">
      <div
        ref={mountRef}
        className="h-full min-h-[340px] w-full cursor-grab overflow-hidden active:cursor-grabbing"
        aria-label="Quả địa cầu 3D tương tác xoay 360 độ"
      />
      <p className="pointer-events-none absolute bottom-2 left-1/2 w-[calc(100%-16px)] max-w-[390px] -translate-x-1/2 rounded-md bg-slate-950/75 px-3 py-1 text-center text-[15px] leading-snug text-sky-100">
        Kéo chuột để xoay quả địa cầu 3D · Đánh dấu tọa độ Việt Nam
      </p>
    </div>
  );
};
