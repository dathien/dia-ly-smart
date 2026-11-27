import * as THREE from 'three';

/**
 * GeoObjectLibrary — Shared Procedural 3D Isometric Diorama & Scientific Asset Kit
 * 100% offline-capable (procedural CanvasTexture + composite THREE.Group meshes, zero external URLs).
 * All objects use bottom-center pivot grounding (y = 0 at base) and varied PBR roughness/metalness.
 */

// ---------------------------------------------------------------------------
// 1. PROCEDURAL CANVAS TEXTURES (CACHED & DISPOSABLE)
// ---------------------------------------------------------------------------

export function createTowerFacadeTexture(
  wallColor = '#1E3A5F',
  glassColor = '#7DD3FC',
  litColor = '#FEF08A'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal slab bands
  const cols = 6;
  const rows = 14;
  const padX = 12;
  const padY = 14;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, padY + r * cellH - 3, 256, 3);
    for (let c = 0; c < cols; c++) {
      const seed = (r * 17 + c * 31) % 11;
      ctx.fillStyle = seed === 0 || seed === 4 ? litColor : glassColor;
      ctx.globalAlpha = seed === 0 || seed === 4 ? 0.92 : 0.72 + (seed % 3) * 0.08;
      ctx.fillRect(padX + c * cellW + 4, padY + r * cellH + 4, cellW - 8, cellH - 10);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Asphalt base
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle grain
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Side curbs
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);

  // Edge white lines
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(18, 0, 4, 256);
  ctx.fillRect(234, 0, 4, 256);

  // Center dashed yellow line
  ctx.fillStyle = '#FBBF24';
  for (let y = 10; y < 256; y += 44) {
    ctx.fillRect(125, y, 6, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createRicePaddyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Earthen bunds background
  ctx.fillStyle = '#786245';
  ctx.fillRect(0, 0, 512, 512);

  const plots = [
    { x: 10, y: 10, w: 236, h: 155, c1: '#4D9B3F', c2: '#65B849' },
    { x: 262, y: 10, w: 240, h: 155, c1: '#3F8E3B', c2: '#5AA846' },
    { x: 10, y: 180, w: 155, h: 155, c1: '#56A942', c2: '#75C34E' },
    { x: 180, y: 180, w: 322, h: 155, c1: '#44923B', c2: '#63B447' },
    { x: 10, y: 350, w: 260, h: 152, c1: '#65A30D', c2: '#84CC16' },
    { x: 286, y: 350, w: 216, h: 152, c1: '#3E8B3D', c2: '#59A64C' },
  ];

  for (const p of plots) {
    const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
    grad.addColorStop(0, p.c1);
    grad.addColorStop(1, p.c2);
    ctx.fillStyle = grad;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Irrigated crop furrows
    ctx.strokeStyle = 'rgba(220, 252, 231, 0.22)';
    ctx.lineWidth = 2;
    for (let y = p.y + 10; y < p.y + p.h - 4; y += 11) {
      ctx.beginPath();
      ctx.moveTo(p.x + 4, y);
      ctx.lineTo(p.x + p.w - 4, y);
      ctx.stroke();
    }
  }

  // Irrigation ditch crossing
  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(249, 0, 9, 512);
  ctx.fillRect(0, 168, 512, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createEarthCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0C4A6E');
  grad.addColorStop(0.5, '#0369A1');
  grad.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Graticule grid
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Continents
  const landMasses: Array<[number, number, number, number, string]> = [
    [220, 145, 115, 72, '#2E8B57'], // North America
    [285, 315, 65, 92, '#3A9A58'],  // South America
    [525, 130, 82, 52, '#4A9C5D'],  // Europe
    [545, 255, 86, 98, '#87A94E'],  // Africa
    [715, 155, 145, 85, '#358F52'], // Asia
    [820, 345, 68, 45, '#B78A47'],  // Australia
    [778, 222, 16, 32, '#16A34A'],  // Vietnam highlight
  ];
  for (const [cx, cy, rx, ry, col] of landMasses) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Polar ice caps
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, 1024, 24);
  ctx.fillRect(0, 488, 1024, 24);

  // Equator & Tropics subtle dashed lines
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(1024, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createTerrainSurfaceTexture(baseHex = 0x7cb369): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(baseHex);
  const lighter = baseColor.clone().offsetHSL(0.01, -0.04, 0.08);
  const darker = baseColor.clone().offsetHSL(-0.01, 0.04, -0.09);

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, `#${lighter.getHexString()}`);
  grad.addColorStop(0.5, `#${baseColor.getHexString()}`);
  grad.addColorStop(1, `#${darker.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Organic topographic contour ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    const cy = 28 + i * 36;
    for (let x = 0; x <= 512; x += 16) {
      const y = cy + Math.sin(x * 0.018 + i * 0.9) * 14 + Math.cos(x * 0.035 - i) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle natural mineral/foliage grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    ctx.fillRect(x, y, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function createWaterRippleTexture(deepHex = '#0369A1', shallowHex = '#38BDF8'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, shallowHex);
  grad.addColorStop(0.55, deepHex);
  grad.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Wave shimmer highlights
  for (let i = 0; i < 42; i++) {
    const y = (i * 23) % 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(224,242,254,0.28)' : 'rgba(186,230,253,0.16)';
    ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.5;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const wy = y + Math.sin(x * 0.045 + i * 1.1) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function tagObjectGroup(group: THREE.Object3D, objectId: string) {
  group.userData.objectId = objectId;
  group.traverse((child) => {
    child.userData.objectId = objectId;
  });
}

// ---------------------------------------------------------------------------
// 2. DIORAMA CUTAWAY BASE PEDESTAL
// ---------------------------------------------------------------------------

export function createDioramaBase(
  width: number,
  depth: number,
  topColor = 0x7cb369,
  soilColor = 0x6b4f3a,
  bedrockColor = 0x3f4756
): THREE.Group {
  const grp = new THREE.Group();

  // Bedrock lower slab
  const rock = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.42, depth),
    new THREE.MeshStandardMaterial({ color: bedrockColor, roughness: 0.92, metalness: 0.05 })
  );
  rock.position.y = -0.58;
  rock.receiveShadow = true;
  grp.add(rock);

  // Subsoil middle cutaway slab
  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.28, depth + 0.04),
    new THREE.MeshStandardMaterial({ color: soilColor, roughness: 0.9, metalness: 0.02 })
  );
  soil.position.y = -0.23;
  soil.receiveShadow = true;
  grp.add(soil);

  // Top textured topographic ground slab (top face exactly at y = 0)
  const topTex = createTerrainSurfaceTexture(topColor);
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.1, depth + 0.08),
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.85, metalness: 0.02 })
  );
  top.position.y = -0.05;
  top.receiveShadow = true;
  grp.add(top);

  return grp;
}

// ---------------------------------------------------------------------------
// 3. VEGETATION SYSTEM (COMPOSITE TREES & INSTANCED FORESTS)
// ---------------------------------------------------------------------------

export function createTropicalTree(scale = 1, tint = 0x2f855a): THREE.Group {
  const g = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.48, 7), trunkMat);
  trunk.position.y = 0.24;
  trunk.castShadow = true;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.78 });
  const foliageLight = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tint).offsetHSL(0.02, 0.05, 0.08),
    roughness: 0.75,
  });

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), foliageMat);
  c1.position.set(0, 0.56, 0);
  c1.scale.set(1.15, 0.9, 1.15);
  c1.castShadow = true;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), foliageLight);
  c2.position.set(0.14, 0.68, 0.08);
  c2.castShadow = true;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), foliageMat);
  c3.position.set(-0.15, 0.62, -0.08);
  c3.castShadow = true;
  g.add(c3);

  g.scale.setScalar(scale);
  return g;
}

export function createConiferTree(scale = 1, tint = 0x1e6b45): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.08, 0.34, 6),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 })
  );
  trunk.position.y = 0.17;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.82 });
  const tiers: Array<[number, number, number]> = [
    [0.32, 0.42, 0.36],
    [0.25, 0.38, 0.58],
    [0.17, 0.32, 0.78],
  ];
  for (const [r, h, y] of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), leafMat);
    cone.position.y = y;
    cone.castShadow = true;
    g.add(cone);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createMangroveCluster(count = 6): THREE.Group {
  const g = new THREE.Group();
  const rootMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const rad = 0.25 + (i % 2) * 0.28;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;

    // Prop roots arching out
    for (let r = 0; r < 3; r++) {
      const ra = angle + r * 2.1;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.3, 5), rootMat);
      root.position.set(x + Math.cos(ra) * 0.07, 0.12, z + Math.sin(ra) * 0.07);
      root.rotation.z = Math.cos(ra) * 0.4;
      root.rotation.x = Math.sin(ra) * 0.4;
      g.add(root);
    }

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), leafMat);
    crown.position.set(x, 0.36 + (i % 2) * 0.08, z);
    crown.scale.set(1.2, 0.78, 1.2);
    crown.castShadow = true;
    g.add(crown);
  }
  return g;
}

export function createInstancedForest(
  positions: Array<{ x: number; y: number; z: number; scale?: number; color?: number }>
): THREE.Group {
  const group = new THREE.Group();
  if (positions.length === 0) return group;

  const trunkGeo = new THREE.CylinderGeometry(0.04, 0.07, 0.36, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
  const crownGeo = new THREE.ConeGeometry(0.24, 0.56, 7);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, positions.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, positions.length);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  positions.forEach((p, idx) => {
    const s = p.scale ?? 1;
    dummy.position.set(p.x, p.y + 0.18 * s, p.z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, (idx * 1.37) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 0.52 * s, p.z);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx, dummy.matrix);

    color.setHex(p.color ?? (idx % 3 === 0 ? 0x15803d : idx % 3 === 1 ? 0x228b22 : 0x2f855a));
    crowns.setColorAt(idx, color);
  });

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();

  group.add(trunks, crowns);
  return group;
}

// ---------------------------------------------------------------------------
// 4. URBAN & BUILDING SYSTEM (COMPOSITE ARCHITECTURE)
// ---------------------------------------------------------------------------

export function createSkyscraper(
  width: number,
  height: number,
  depth: number,
  facadeTex: THREE.Texture,
  accentHex = 0x0b3954
): THREE.Group {
  const g = new THREE.Group();

  // Ground podium / lobby base
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, 0.24, depth + 0.14),
    new THREE.MeshStandardMaterial({ color: 0xdbe5f1, roughness: 0.72, metalness: 0.1 })
  );
  podium.position.y = 0.12;
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  // Main glazed tower body
  const facadeMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.28,
    metalness: 0.45,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.6,
    metalness: 0.2,
  });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    [facadeMat, facadeMat, roofMat, roofMat, facadeMat, facadeMat]
  );
  body.position.y = 0.24 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Crown cornice + rooftop penthouse + spire
  const cornice = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.08, depth + 0.08),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.35 })
  );
  cornice.position.y = 0.24 + height + 0.04;
  g.add(cornice);

  const mech = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.55, 0.2, depth * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65, metalness: 0.3 })
  );
  mech.position.y = 0.24 + height + 0.18;
  mech.castShadow = true;
  g.add(mech);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.03, 0.42, 6),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.75 })
  );
  spire.position.y = 0.24 + height + 0.48;
  g.add(spire);

  return g;
}

export function createResidentialHouse(wallColor = 0xf8fafc, roofColor = 0xc2410c, scale = 1): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.42, 0.52),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 })
  );
  body.position.y = 0.21;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Pitched roof (4-sided pyramid stretched)
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.52, 0.32, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.74 })
  );
  roof.position.y = 0.58;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.92);
  roof.castShadow = true;
  g.add(roof);

  // Front door + 2 windows
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.2, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 })
  );
  door.position.set(0, 0.1, 0.26);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.3 });
  [-0.18, 0.18].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.03), winMat);
    win.position.set(wx, 0.25, 0.26);
    g.add(win);
  });

  g.scale.setScalar(scale);
  return g;
}

export function createShoppingMall(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.52, 0.96),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 })
  );
  base.position.y = 0.26;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Glass atrium skylight
  const skylight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.9, 12, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18, metalness: 0.55 })
  );
  skylight.rotation.z = Math.PI / 2;
  skylight.position.set(0, 0.52, 0);
  g.add(skylight);

  // Teal front fascia band
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.12, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x087f73, roughness: 0.45 })
  );
  awning.position.set(0, 0.36, 0.5);
  g.add(awning);

  return g;
}

// ---------------------------------------------------------------------------
// 5. INDUSTRIAL, ENERGY & SEAPORT SYSTEM
// ---------------------------------------------------------------------------

export function createFactory(scale = 1): THREE.Group {
  const g = new THREE.Group();

  const hall = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.62, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.72, metalness: 0.15 })
  );
  hall.position.y = 0.31;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Sawtooth roofs
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.35 });
  for (let i = -1; i <= 1; i++) {
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.86, 3), roofMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.set(i * 0.42, 0.7, 0);
    ridge.castShadow = true;
    g.add(ridge);
  }

  // Twin industrial smokestacks with red/white warning collar
  const stackMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65, metalness: 0.25 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  [-0.35, -0.1].forEach((sx) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 1.15, 10), stackMat);
    stack.position.set(sx, 0.82, -0.28);
    stack.castShadow = true;
    g.add(stack);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.09, 0.16, 10), bandMat);
    band.position.set(sx, 1.24, -0.28);
    g.add(band);
  });

  // Loading bay door
  const bay = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.28, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
  );
  bay.position.set(0.32, 0.15, 0.43);
  g.add(bay);

  g.scale.setScalar(scale);
  return g;
}

export function createWarehouse(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.45, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 })
  );
  body.position.y = 0.225;
  body.castShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.08, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5, metalness: 0.3 })
  );
  roof.position.y = 0.49;
  g.add(roof);

  g.scale.setScalar(scale);
  return g;
}

export function createWindTurbine(scale = 1): { group: THREE.Group; rotor: THREE.Group } {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.2 });

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 1.55, 10), whiteMat);
  tower.position.y = 0.775;
  tower.castShadow = true;
  g.add(tower);

  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.26), whiteMat);
  nacelle.position.set(0, 1.56, 0.02);
  g.add(nacelle);

  const rotor = new THREE.Group();
  rotor.position.set(0, 1.56, 0.16);
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 8), whiteMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  for (let i = 0; i < 3; i++) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.018), whiteMat);
    blade.position.y = 0.32;
    blade.castShadow = true;
    bladeWrap.add(blade);
    rotor.add(bladeWrap);
  }
  g.add(rotor);
  g.scale.setScalar(scale);
  return { group: g, rotor };
}

export function createSolarArray(rows = 2, cols = 3): THREE.Group {
  const g = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.65,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.5 });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.2, 6), frameMat);
      stand.position.set(c * 0.42, 0.1, r * 0.42);
      g.add(stand);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.28), panelMat);
      panel.position.set(c * 0.42, 0.22, r * 0.42);
      panel.rotation.x = 0.45;
      panel.castShadow = true;
      g.add(panel);
    }
  }
  return g;
}

export function createGantryCrane(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 });

  // 4 legs
  [
    [-0.28, -0.22],
    [0.28, -0.22],
    [-0.28, 0.22],
    [0.28, 0.22],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.07), craneMat);
    leg.position.set(lx, 0.625, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Cross beams
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.52), craneMat);
  beam.position.y = 0.95;
  g.add(beam);

  // Long horizontal boom overhanging water
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 1.95), craneMat);
  boom.position.set(0, 1.25, 0.45);
  boom.castShadow = true;
  g.add(boom);

  // Operator cabin & trolley
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.24), darkMat);
  cab.position.set(0, 1.12, 0.85);
  g.add(cab);

  // Spreader cables + lifted container
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5), darkMat);
  cable.position.set(0, 0.86, 0.85);
  g.add(cable);

  const lifted = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.18, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5, metalness: 0.3 })
  );
  lifted.position.set(0, 0.58, 0.85);
  lifted.castShadow = true;
  g.add(lifted);

  g.scale.setScalar(scale);
  return g;
}

export function createContainerStack(rows = 2, cols = 3, levels = 2): THREE.Group {
  const g = new THREE.Group();
  const palette = [0xdc2626, 0x0284c7, 0x087f73, 0xd97706, 0x1d4ed8, 0x15803d];
  let idx = 0;

  for (let l = 0; l < levels; l++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (l === levels - 1 && (r + c) % 3 === 0) continue; // realistic varied stack heights
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.2, 0.22),
          new THREE.MeshStandardMaterial({
            color: palette[idx % palette.length],
            roughness: 0.55,
            metalness: 0.28,
          })
        );
        box.position.set(c * 0.5, 0.1 + l * 0.21, r * 0.27);
        box.castShadow = true;
        box.receiveShadow = true;
        g.add(box);
        idx++;
      }
    }
  }
  return g;
}

// ---------------------------------------------------------------------------
// 6. TRANSPORT & VEHICLES (COMPOSITE TRUCKS, SHIPS, BRIDGES, AIRPLANE)
// ---------------------------------------------------------------------------

export function createCargoTruck(trailerColor = 0xf59e0b, scale = 1): THREE.Group {
  const g = new THREE.Group();

  // Chassis
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.07, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  chassis.position.y = 0.09;
  g.add(chassis);

  // Cargo container trailer
  const trailer = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.26, 0.28),
    new THREE.MeshStandardMaterial({ color: trailerColor, roughness: 0.45, metalness: 0.2 })
  );
  trailer.position.set(-0.1, 0.25, 0);
  trailer.castShadow = true;
  g.add(trailer);

  // Truck cab (front +X)
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.15 })
  );
  cab.position.set(0.28, 0.22, 0);
  cab.castShadow = true;
  g.add(cab);

  // Windshield
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.1, 0.21),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.6 })
  );
  glass.position.set(0.385, 0.26, 0);
  g.add(glass);

  // 6 rubber wheels
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });
  const wheelGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10);
  wheelGeo.rotateX(Math.PI / 2);
  [-0.26, -0.06, 0.26].forEach((wx) => {
    [-0.14, 0.14].forEach((wz) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.065, wz);
      g.add(w);
    });
  });

  g.scale.setScalar(scale);
  return g;
}

export function createCargoShip(scale = 1): THREE.Group {
  const g = new THREE.Group();

  // Lower red waterline hull
  const keel = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.16, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65, metalness: 0.15 })
  );
  keel.position.y = 0.08;
  g.add(keel);

  // Upper dark navy hull
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 0.2, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 })
  );
  hull.position.y = 0.24;
  hull.castShadow = true;
  g.add(hull);

  // Pointed bow (+X)
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.52, 4),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 })
  );
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.scale.set(0.65, 1, 1.3);
  bow.position.set(1.1, 0.24, 0);
  g.add(bow);

  // White bridge deckhouse at stern (-X)
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.44, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  bridge.position.set(-0.62, 0.54, 0);
  bridge.castShadow = true;
  g.add(bridge);

  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 })
  );
  funnel.position.set(-0.7, 0.82, 0);
  g.add(funnel);

  // Stacked colorful containers on deck
  const colors = [0x0284c7, 0xdc2626, 0x087f73, 0xd97706, 0x2563eb];
  let idx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      for (let lvl = 0; lvl < 2; lvl++) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.14, 0.22),
          new THREE.MeshStandardMaterial({
            color: colors[idx % colors.length],
            roughness: 0.52,
            metalness: 0.25,
          })
        );
        cont.position.set(-0.2 + col * 0.38, 0.41 + lvl * 0.15, (row - 0.5) * 0.25);
        cont.castShadow = true;
        g.add(cont);
        idx++;
      }
    }
  }

  g.scale.setScalar(scale);
  return g;
}

export function createArchBridge(span = 2.4, width = 0.72): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.65 });

  // Road deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 0.1, width), asphaltMat);
  deck.position.y = 0.28;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Side parapets
  [-width / 2 + 0.03, width / 2 - 0.03].forEach((zOff) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.12, 0.05), concreteMat);
    rail.position.set(0, 0.36, zOff);
    g.add(rail);

    // Steel parabolic arch
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(span * 0.36, 0.035, 8, 20, Math.PI),
      steelMat
    );
    arch.position.set(0, 0.3, zOff);
    arch.castShadow = true;
    g.add(arch);
  });

  // Two piers into riverbed
  [-span * 0.35, span * 0.35].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, width * 0.85), concreteMat);
    pier.position.set(px, 0.02, 0);
    g.add(pier);
  });

  return g;
}

// ---------------------------------------------------------------------------
// 7. AGRICULTURE SYSTEM (GREENHOUSE, BARN, TRACTOR)
// ---------------------------------------------------------------------------

export function createGreenhouse(scale = 1): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.1, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
  );
  base.position.y = 0.05;
  g.add(base);

  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.94, 12, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.2,
      metalness: 0.15,
      transparent: true,
      opacity: 0.78,
    })
  );
  dome.rotation.z = Math.PI / 2;
  dome.position.y = 0.12;
  dome.castShadow = true;
  g.add(dome);

  // Green crops inside visible through glass
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
  [-0.1, 0.1].forEach((cz) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.12), cropMat);
    bed.position.set(0, 0.12, cz);
    g.add(bed);
  });

  g.scale.setScalar(scale);
  return g;
}

export function createFarmBarn(scale = 1): THREE.Group {
  const g = new THREE.Group();

  const barn = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.44, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 })
  );
  barn.position.y = 0.22;
  barn.castShadow = true;
  g.add(barn);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.34, 4),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  roof.position.y = 0.6;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1, 0.92);
  roof.castShadow = true;
  g.add(roof);

  // Silo next to barn
  const silo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.78, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.35 })
  );
  silo.position.set(0.56, 0.39, -0.08);
  silo.castShadow = true;
  g.add(silo);

  const siloCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.5 })
  );
  siloCap.position.set(0.56, 0.78, -0.08);
  g.add(siloCap);

  g.scale.setScalar(scale);
  return g;
}

export function createTractor(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.16, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5, metalness: 0.2 })
  );
  body.position.set(0, 0.16, 0);
  body.castShadow = true;
  g.add(body);

  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.25, metalness: 0.4 })
  );
  cab.position.set(-0.08, 0.3, 0);
  g.add(cab);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const bigW = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10);
  bigW.rotateX(Math.PI / 2);
  const smallW = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10);
  smallW.rotateX(Math.PI / 2);

  [-0.12, 0.12].forEach((z) => {
    const rw = new THREE.Mesh(bigW, wheelMat);
    rw.position.set(-0.11, 0.11, z);
    g.add(rw);
    const fw = new THREE.Mesh(smallW, wheelMat);
    fw.position.set(0.13, 0.065, z);
    g.add(fw);
  });

  g.scale.setScalar(scale);
  return g;
}

// ---------------------------------------------------------------------------
// 8. ATMOSPHERE & WEATHER SYSTEM
// ---------------------------------------------------------------------------

export function createVolumetricCloud(scale = 1, tint = 0xf8fafc): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    opacity: 0.92,
  });
  const puffs: Array<[number, number, number, number]> = [
    [0, 0.08, 0, 0.42],
    [-0.36, 0, 0.06, 0.32],
    [0.38, 0.02, -0.04, 0.34],
    [0.12, 0.22, 0.12, 0.28],
    [-0.16, 0.18, -0.1, 0.26],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.set(1.15, 0.78, 1.0);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createWindArrow(color = 0x38bdf8, length = 1.2): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, length * 0.72, 8), mat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = -length * 0.14;
  g.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, length * 0.32, 10), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = length * 0.36;
  g.add(head);

  return g;
}

// ---------------------------------------------------------------------------
// 9. TERRAIN SCULPTING HELPERS
// ---------------------------------------------------------------------------

export function createSculptedMountain(
  radius = 1.6,
  height = 2.0,
  baseColor = 0x4d7c0f,
  peakColor = 0x78716c,
  snowCap = false
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(radius, height, 24, 10);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color(baseColor);
  const cMid = new THREE.Color(peakColor);
  const cSnow = new THREE.Color(0xf8fafc);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const normH = (vy + height / 2) / height; // 0..1
    const angle = Math.atan2(vz, vx);
    const ridgeNoise =
      (Math.sin(angle * 4 + vy * 1.6) * 0.12 + Math.cos(angle * 7 - vy * 2.1) * 0.07) *
      (1 - normH * 0.75);
    pos.setX(i, vx * (1 + ridgeNoise));
    pos.setZ(i, vz * (1 + ridgeNoise));

    if (snowCap && normH > 0.76) {
      cTmp.copy(cMid).lerp(cSnow, (normH - 0.76) / 0.24);
    } else if (normH > 0.45) {
      cTmp.copy(cLow).lerp(cMid, (normH - 0.45) / 0.55);
    } else {
      cTmp.copy(cLow);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, flatShading: true })
  );
  mesh.position.y = height / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

export function createConcreteDam(width = 1.4, height = 0.7): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 })
  );
  wall.position.y = height / 2;
  wall.castShadow = true;
  g.add(wall);

  // Spillway water chutes
  const chuteMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.18,
    transparent: true,
    opacity: 0.85,
  });
  [-0.3, 0, 0.3].forEach((x) => {
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.16, height * 0.82, 0.08), chuteMat);
    chute.position.set(x, height * 0.42, 0.16);
    chute.rotation.x = 0.18;
    g.add(chute);
  });

  return g;
}
