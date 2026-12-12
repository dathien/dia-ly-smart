import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ManagedLabelInput, ManagedLabelOutput, resolveLabelLayout } from '../core/GlobalLabelManager';
import { useSimulationStore } from '../core/SimulationState';
import {
  createArchBridge,
  createCargoShip,
  createCargoTruck,
  createConcreteDam,
  createConiferTree,
  createContainerStack,
  createDioramaBase,
  createEarthCanvasTexture,
  createFactory,
  createFarmBarn,
  createGantryCrane,
  createGreenhouse,
  createInstancedForest,
  createMangroveCluster,
  createResidentialHouse,
  createRicePaddyTexture,
  createRoadTexture,
  createSculptedMountain,
  createShoppingMall,
  createSkyscraper,
  createSolarArray,
  createTowerFacadeTexture,
  createTractor,
  createTropicalTree,
  createVolumetricCloud,
  createWarehouse,
  createWaterRippleTexture,
  createWindArrow,
  createWindTurbine,
  tagObjectGroup,
} from './GeoObjectLibrary';

interface SimulationEngine3DProps {
  onFallback2D?: () => void;
  captureRef?: React.MutableRefObject<(() => string | null) | null>;
}

interface LabelAnchor3D {
  id: string;
  text: string;
  group: string;
  priority: number;
  position: THREE.Vector3;
}

const SPACE_SIM_IDS = new Set(['earth-motion', 'earth-interior', 'tides-waves', 'ocean-currents']);

function disposeGroup(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if ('map' in m && (m as THREE.MeshStandardMaterial).map) {
          (m as THREE.MeshStandardMaterial).map?.dispose();
        }
        m.dispose();
      });
    } else if (mat) {
      if ('map' in mat && (mat as THREE.MeshStandardMaterial).map) {
        (mat as THREE.MeshStandardMaterial).map?.dispose();
      }
      mat.dispose();
    }
  });
}

export const SimulationEngine3D: React.FC<SimulationEngine3DProps> = ({
  onFallback2D,
  captureRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ManagedLabelOutput[]>([]);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 640, h: 420 });

  const activeSimId = useSimulationStore((s) => s.activeSimId);
  const graphicsQuality = useSimulationStore((s) => s.graphicsQuality);
  const showLabels = useSimulationStore((s) => s.showLabels);
  const labelScale = useSimulationStore((s) => s.labelScale);
  const selectedObjectId = useSimulationStore((s) => s.selectedObjectId);
  const spatialPlanMode = useSimulationStore((s) => s.spatialPlanMode);
  const countryPreset = useSimulationStore((s) => s.countryPreset);
  const vietnamRegionPreset = useSimulationStore((s) => s.vietnamRegionPreset);
  const endoExoStage = useSimulationStore((s) => s.endoExoStage);
  const beforeAfterMode = useSimulationStore((s) => s.beforeAfterMode);
  const windMode = useSimulationStore((s) => s.windMode);
  const disasterType = useSimulationStore((s) => s.disasterType);
  const mitigationOn = useSimulationStore((s) => s.mitigationOn);
  const tectonicType = useSimulationStore((s) => s.tectonicType);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: graphicsQuality !== 'low',
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: graphicsQuality === 'high' ? 'high-performance' : 'default',
      });
    } catch {
      setWebglError('Thiết bị hoặc trình duyệt hiện không hỗ trợ WebGL. Đã sẵn sàng chế độ 2D.');
      return;
    }

    const glCtx = renderer.getContext();
    const glRendererStr = String(glCtx.getParameter(glCtx.RENDERER) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|ANGLE \(Google/i.test(glRendererStr);

    const maxDpr =
      graphicsQuality === 'low' || isSoftwareGl ? 1 : graphicsQuality === 'high' ? 2 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

    const initW = Math.max(el.clientWidth, 320);
    const initH = Math.max(el.clientHeight, 260);
    setViewportSize({ w: initW, h: initH });
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = graphicsQuality !== 'low' && !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const isSpace = SPACE_SIM_IDS.has(activeSimId);
    const scene = new THREE.Scene();
    const bgHex = isSpace ? 0x071726 : 0xe4f0fa;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, isSpace ? 26 : 19, isSpace ? 52 : 38);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 120);
    const defaultCamPos = isSpace
      ? new THREE.Vector3(0, 4.2, 10.2)
      : new THREE.Vector3(8.6, 7.6, 9.2);
    const defaultTarget = new THREE.Vector3(0, isSpace ? 0 : 0.4, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.target.copy(defaultTarget);
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.maxPolarAngle = isSpace ? Math.PI - 0.12 : Math.PI / 2 - 0.06;

    // Smooth camera preset transition (immediately canceled if user grabs OrbitControls)
    let presetGoalPos: THREE.Vector3 | null = null;
    let presetGoalTarget: THREE.Vector3 | null = null;
    let lastPresetNonce = useSimulationStore.getState().cameraPresetNonce;

    const onControlStart = () => {
      presetGoalPos = null;
      presetGoalTarget = null;
    };
    controls.addEventListener('start', onControlStart);

    const baseHemiIntensity = isSpace ? 0.72 : 0.95;
    const baseKeyIntensity = isSpace ? 1.8 : 1.75;
    const baseRimIntensity = 0.45;

    const hemi = new THREE.HemisphereLight(
      isSpace ? 0xc8e4ff : 0xf0f9ff,
      isSpace ? 0x162438 : 0x5c6b57,
      baseHemiIntensity
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, baseKeyIntensity);
    keyLight.position.set(9, 13, 8);
    if (renderer.shadowMap.enabled) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 32;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 9;
      keyLight.shadow.camera.bottom = -9;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, baseRimIntensity);
    rimLight.position.set(-9, 6, -7);
    scene.add(rimLight);

    // Subtle scientific reference grid / orbital plane ring controlled live by showReferenceLines
    const referenceGroup = new THREE.Group();
    if (isSpace) {
      const refRing = new THREE.Mesh(
        new THREE.RingGeometry(4.65, 4.71, 64),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.28,
        })
      );
      refRing.rotation.x = -Math.PI / 2;
      referenceGroup.add(refRing);
    } else {
      const refGrid = new THREE.GridHelper(13, 13, 0x64748b, 0x94a3b8);
      refGrid.position.y = -0.92;
      const gridMats = Array.isArray(refGrid.material) ? refGrid.material : [refGrid.material];
      gridMats.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.24;
      });
      referenceGroup.add(refGrid);
    }
    referenceGroup.visible = useSimulationStore.getState().showReferenceLines;
    scene.add(referenceGroup);

    const root = new THREE.Group();
    scene.add(root);

    // Anchors for 3D->2D projected collision-free labels
    const labelAnchors: LabelAnchor3D[] = [];
    const registerAnchor = (
      id: string,
      text: string,
      x: number,
      y: number,
      z: number,
      priority = 9,
      group = 'core'
    ) => {
      labelAnchors.push({ id, text, group, priority, position: new THREE.Vector3(x, y, z) });
    };

    // Animated hooks updated every frame
    let animateScene: (t: number, dt: number) => void = () => {};

    // =========================================================================
    // SCENE BUILDER DISPATCH (ALL 16 UPGRADED 3D DIORAMAS & SCIENTIFIC MODELS)
    // =========================================================================

    if (activeSimId === 'socio-economic') {
      // PRIORITY #1: UNIFIED 3D ISOMETRIC SOCIO-ECONOMIC DIORAMA
      const st0 = useSimulationStore.getState();
      const base = createDioramaBase(11.4, 8.2, 0x7cb868, 0x6f523b, 0x3b4554);
      root.add(base);

      // Coastal Ocean Bay (East / South-East corner)
      const seaMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.16,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
      });
      const sea = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 8.22), seaMat);
      sea.position.set(3.82, -0.04, 0);
      sea.receiveShadow = true;
      root.add(sea);

      // Inland River curving from NW to East Bay
      const riverCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-5.6, 0.03, 0.65),
        new THREE.Vector3(-2.4, 0.03, 0.72),
        new THREE.Vector3(0.1, 0.03, 0.52),
        new THREE.Vector3(2.2, 0.03, 0.48),
      ]);
      const riverMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.18,
        metalness: 0.2,
      });
      const riverMesh = new THREE.Mesh(new THREE.TubeGeometry(riverCurve, 32, 0.36, 8, false), riverMat);
      riverMesh.scale.y = 0.18;
      root.add(riverMesh);

      // Concrete Seaport Quay Wall along x = 1.92
      const quay = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.28, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 })
      );
      quay.position.set(1.92, 0.1, 2.05);
      quay.receiveShadow = true;
      root.add(quay);

      // Asphalt Road Network (Horizontal Avenue + North-South Connector + Port Access)
      const roadTex = createRoadTexture();
      const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.86 });

      const mainAve = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 0.66), roadMat);
      mainAve.position.set(-1.7, 0.025, -0.65);
      mainAve.receiveShadow = true;
      root.add(mainAve);

      const bridgeConnector = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 5.4), roadMat);
      bridgeConnector.position.set(-0.55, 0.025, 0.65);
      bridgeConnector.receiveShadow = true;
      root.add(bridgeConnector);

      const portRoad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 0.62), roadMat);
      portRoad.position.set(0.65, 0.025, 2.35);
      portRoad.receiveShadow = true;
      root.add(portRoad);

      // Steel Arch Bridge over River (Selectable transport-hub)
      const bridgeGrp = new THREE.Group();
      const bridge = createArchBridge(1.5, 0.72);
      bridge.rotation.y = Math.PI / 2;
      bridge.position.set(-0.55, 0.02, 0.56);
      bridgeGrp.add(bridge);
      tagObjectGroup(bridgeGrp, 'transport-hub');
      root.add(bridgeGrp);

      // ZONE 1: URBAN CENTER (North-West quadrant)
      const urbanGrp = new THREE.Group();
      const facadeDark = createTowerFacadeTexture('#0B3954', '#7DD3FC', '#FEF08A');
      const facadeTeal = createTowerFacadeTexture('#134E4A', '#99F6E4', '#FDE68A');
      const facadeSlate = createTowerFacadeTexture('#1E293B', '#BAE6FD', '#FEF9C3');

      const urbanPad = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.06, 2.8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82 })
      );
      urbanPad.position.set(-2.9, 0.03, -2.35);
      urbanPad.receiveShadow = true;
      urbanGrp.add(urbanPad);

      const towerScale = st0.spatialPlanMode === 'eco-corridor' ? 0.88 : 1.05;
      const t1 = createSkyscraper(0.76, 2.45 * towerScale, 0.76, facadeDark, 0x0b3954);
      t1.position.set(-3.4, 0.06, -2.55);
      const t2 = createSkyscraper(0.66, 1.9 * towerScale, 0.66, facadeTeal, 0x087f73);
      t2.position.set(-2.35, 0.06, -2.75);
      const t3 = createSkyscraper(0.62, 1.55 * towerScale, 0.62, facadeSlate, 0x0284c7);
      t3.position.set(-4.35, 0.06, -2.35);
      const t4 = createSkyscraper(0.54, 1.25 * towerScale, 0.54, facadeDark, 0x0b3954);
      t4.position.set(-2.85, 0.06, -1.65);
      urbanGrp.add(t1, t2, t3, t4);

      const mall = createShoppingMall();
      mall.position.set(-1.35, 0.06, -1.85);
      mall.scale.setScalar(0.78);
      urbanGrp.add(mall);

      // Residential townhouse strip
      const houseCoords: Array<[number, number, number]> = [
        [-4.5, -1.4, 0xd97706],
        [-3.75, -1.4, 0xc2410c],
        [-1.4, -3.15, 0x0284c7],
        [-0.5, -3.15, 0x087f73],
      ];
      houseCoords.forEach(([hx, hz, roof]) => {
        const h = createResidentialHouse(0xf8fafc, roof, 0.76);
        h.position.set(hx, 0.06, hz);
        urbanGrp.add(h);
      });

      // Central Green Urban Park
      const parkLawn = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.07, 1.25),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
      );
      parkLawn.position.set(0.35, 0.04, -2.15);
      urbanGrp.add(parkLawn);
      [
        [-0.1, -2.45],
        [0.4, -1.85],
        [0.85, -2.35],
        [0.15, -1.8],
      ].forEach(([tx, tz], i) => {
        const tree = createTropicalTree(0.75 + (i % 2) * 0.18, i % 2 === 0 ? 0x15803d : 0x22c55e);
        tree.position.set(tx, 0.07, tz);
        urbanGrp.add(tree);
      });

      tagObjectGroup(urbanGrp, 'metro-core');
      root.add(urbanGrp);

      // ZONE 2: INDUSTRIAL ZONE & SEAPORT (South-East quadrant)
      const indGrp = new THREE.Group();
      const indPad = new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 0.07, 3.1),
        new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.85 })
      );
      indPad.position.set(0.65, 0.04, 2.15);
      indPad.receiveShadow = true;
      indGrp.add(indPad);

      const f1 = createFactory(0.84);
      f1.position.set(0.25, 0.07, 1.35);
      const f2 = createFactory(0.74);
      f2.position.set(0.1, 0.07, 3.05);
      const w1 = createWarehouse(0.82);
      w1.position.set(1.22, 0.07, 1.25);
      indGrp.add(f1, f2, w1);

      const containers = createContainerStack(
        2,
        st0.spatialPlanMode === 'port-led' ? 3 : 2,
        st0.spatialPlanMode === 'port-led' ? 3 : 2
      );
      containers.position.set(0.85, 0.08, 2.65);
      indGrp.add(containers);

      // Twin Gantry Cranes at Seaport Quay
      const crane1 = createGantryCrane(0.86);
      crane1.rotation.y = Math.PI / 2;
      crane1.position.set(1.9, 0.14, 1.55);
      const crane2 = createGantryCrane(0.86);
      crane2.rotation.y = Math.PI / 2;
      crane2.position.set(1.9, 0.14, 2.85);
      indGrp.add(crane1, crane2);

      // Clean Energy Wind Turbine on coastal cape (North-East land tip)
      const turbine = createWindTurbine(0.92);
      turbine.group.position.set(1.25, 0, -2.55);
      indGrp.add(turbine.group);

      const solar = createSolarArray(2, 2);
      solar.position.set(0.7, 0.02, -3.55);
      indGrp.add(solar);

      tagObjectGroup(indGrp, 'industrial-port');
      root.add(indGrp);

      // Cargo Container Ships on Sea (Selectable cargo-ship)
      const shipGrp = new THREE.Group();
      const dockedShip = createCargoShip(0.95);
      dockedShip.rotation.y = Math.PI / 2;
      dockedShip.position.set(3.12, 0.06, 2.15);
      shipGrp.add(dockedShip);

      const sailingShip = createCargoShip(0.78);
      sailingShip.rotation.y = -Math.PI / 2;
      sailingShip.position.set(4.55, 0.06, -1.5);
      shipGrp.add(sailingShip);

      tagObjectGroup(shipGrp, 'cargo-ship');
      root.add(shipGrp);

      // ZONE 3: COMMERCIAL AGRICULTURE BELT (South-West quadrant)
      const agriGrp = new THREE.Group();
      const paddyTex = createRicePaddyTexture();
      const paddyField = new THREE.Mesh(
        new THREE.BoxGeometry(3.85, 0.08, 2.5),
        new THREE.MeshStandardMaterial({ map: paddyTex, roughness: 0.72, metalness: 0.05 })
      );
      paddyField.position.set(-3.35, 0.04, 2.45);
      paddyField.receiveShadow = true;
      agriGrp.add(paddyField);

      const gh1 = createGreenhouse(0.88);
      gh1.position.set(-1.95, 0.04, 1.55);
      const gh2 = createGreenhouse(0.88);
      gh2.position.set(-1.95, 0.04, 2.22);
      const barn = createFarmBarn(0.82);
      barn.position.set(-4.65, 0.04, 1.48);
      const tractor = createTractor(0.95);
      tractor.position.set(-3.3, 0.08, 1.65);
      agriGrp.add(gh1, gh2, barn, tractor);

      // Orchard & riparian trees along riverbank
      [
        [-5.1, 2.7],
        [-4.9, 3.45],
        [-2.8, 1.2],
        [-1.35, 3.35],
        [-5.1, 0.15],
      ].forEach(([tx, tz], i) => {
        const tr = createTropicalTree(0.72 + (i % 2) * 0.15, 0x3f8f3a);
        tr.position.set(tx, 0, tz);
        agriGrp.add(tr);
      });

      tagObjectGroup(agriGrp, 'agri-belt');
      root.add(agriGrp);

      // Eco-corridor green belt trees when eco-corridor mode selected
      if (st0.spatialPlanMode === 'eco-corridor') {
        const ecoPos = Array.from({ length: 14 }, (_, i) => ({
          x: -4.8 + i * 0.42,
          y: 0,
          z: -0.05 + (i % 2) * 0.18,
          scale: 0.72,
          color: 0x16a34a,
        }));
        root.add(createInstancedForest(ecoPos));
      }

      // Animated Composite Cargo Trucks on real road waypoints (ZERO floating yellow orbs!)
      const truckLoop = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.4, 0.05, -0.65),
          new THREE.Vector3(-0.55, 0.05, -0.65),
          new THREE.Vector3(-0.55, 0.34, 0.56), // rises onto bridge deck
          new THREE.Vector3(-0.55, 0.05, 2.35),
          new THREE.Vector3(1.15, 0.05, 2.35),
          new THREE.Vector3(-0.55, 0.05, 2.35),
          new THREE.Vector3(-0.55, 0.34, 0.56),
          new THREE.Vector3(-0.55, 0.05, -0.65),
        ],
        true
      );

      const trucks = [
        { mesh: createCargoTruck(0xf59e0b, 0.72), phase: 0.05 },
        { mesh: createCargoTruck(0x0284c7, 0.72), phase: 0.38 },
        { mesh: createCargoTruck(0x16a34a, 0.72), phase: 0.72 },
      ];
      trucks.forEach((tr) => {
        tagObjectGroup(tr.mesh, 'transport-hub');
        root.add(tr.mesh);
      });

      // Toggleable elevated Trade / Transport Route Indicator Arcs
      const routeArcsGrp = new THREE.Group();
      const routeSpecs: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, number]> = [
        [new THREE.Vector3(-3.2, 0.5, 2.4), new THREE.Vector3(-2.6, 1.8, 0.2), new THREE.Vector3(-2.8, 1.4, -2.2), 0x16a34a],
        [new THREE.Vector3(-2.4, 1.4, -2.0), new THREE.Vector3(-0.5, 2.2, 0.0), new THREE.Vector3(0.9, 1.0, 2.0), 0x0284c7],
        [new THREE.Vector3(1.9, 1.0, 2.2), new THREE.Vector3(3.4, 1.7, 1.8), new THREE.Vector3(4.6, 0.5, -1.0), 0xea580c],
      ];
      routeSpecs.forEach(([p0, p1, p2, col]) => {
        const c = new THREE.QuadraticBezierCurve3(p0, p1, p2);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(c, 28, 0.04, 6, false),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.78,
          })
        );
        routeArcsGrp.add(tube);
      });
      root.add(routeArcsGrp);

      // Gentle ambient clouds
      const cloud1 = createVolumetricCloud(0.75);
      cloud1.position.set(-2.5, 4.1, -2.4);
      const cloud2 = createVolumetricCloud(0.65);
      cloud2.position.set(2.4, 4.3, 1.4);
      root.add(cloud1, cloud2);

      // Register 3D -> 2D projected label anchors
      registerAnchor('metro-core', 'Trung tâm Đô thị – Dịch vụ', -2.9, 3.0, -2.3, 10);
      registerAnchor('industrial-port', 'Khu Công nghiệp & Cảng biển', 0.9, 1.85, 2.0, 10);
      registerAnchor('agri-belt', 'Vành đai Nông nghiệp hàng hóa', -3.3, 1.15, 2.5, 10);
      registerAnchor('transport-hub', 'Cầu vòm & Giao thông kết nối', -0.55, 1.15, 0.56, 8);
      registerAnchor('cargo-ship', 'Tàu hàng Container quốc tế', 3.4, 1.25, 2.15, 9);

      animateScene = (t, dt) => {
        const s = useSimulationStore.getState();
        const flowSpeed = 0.045 * s.speed * (0.5 + s.windSpeed / 90);
        trucks.forEach((tr) => {
          const u = (tr.phase + t * flowSpeed) % 1;
          const pos = truckLoop.getPointAt(u);
          const nextPos = truckLoop.getPointAt((u + 0.01) % 1);
          tr.mesh.position.copy(pos);
          const dir = nextPos.clone().sub(pos);
          tr.mesh.rotation.y = Math.atan2(-dir.z, dir.x);
        });

        // Sailing cargo ship gently glides along the coastal lane
        sailingShip.position.z = -3.4 + ((t * 0.42 * s.speed) % 6.8);
        sailingShip.position.y = 0.06 + Math.sin(t * 2.2) * 0.03;
        dockedShip.position.y = 0.06 + Math.sin(t * 1.8 + 1) * 0.02;

        // Wind turbine spins smoothly
        turbine.rotor.rotation.z -= dt * (1.2 + s.windSpeed / 55) * s.speed;

        // Clouds drift gently
        cloud1.position.x = -2.5 + Math.sin(t * 0.12) * 0.8;
        cloud2.position.x = 2.4 + Math.cos(t * 0.1) * 0.7;

        routeArcsGrp.visible = s.showTransportRoutes;
      };
    } else if (activeSimId === 'earth-motion') {
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(1.35, 32, 32),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      sun.position.set(5.4, 0, 0);
      root.add(sun);

      const earthGroup = new THREE.Group();
      earthGroup.rotation.z = (23.45 * Math.PI) / 180;
      root.add(earthGroup);

      const earthTex = createEarthCanvasTexture();
      const earthMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 48, 32),
        new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.72, metalness: 0.08 })
      );
      tagObjectGroup(earthMesh, 'equator');
      earthGroup.add(earthMesh);

      // Subtle atmospheric halo
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(2.22, 32, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.14,
          side: THREE.BackSide,
        })
      );
      earthGroup.add(halo);

      // Axis rod
      const axis = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 5.7, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e })
      );
      tagObjectGroup(axis, 'axis');
      earthGroup.add(axis);

      // Equator & Tropic rings
      const eqRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.14, 0.025, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      eqRing.rotation.x = Math.PI / 2;
      tagObjectGroup(eqRing, 'equator');
      earthGroup.add(eqRing);

      const tropicN = new THREE.Mesh(
        new THREE.TorusGeometry(2.14 * Math.cos((23.45 * Math.PI) / 180), 0.02, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      tropicN.rotation.x = Math.PI / 2;
      tropicN.position.y = 2.14 * Math.sin((23.45 * Math.PI) / 180);
      tagObjectGroup(tropicN, 'tropics');
      earthGroup.add(tropicN);

      const terminator = new THREE.Mesh(
        new THREE.TorusGeometry(2.18, 0.03, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      terminator.rotation.y = Math.PI / 2;
      tagObjectGroup(terminator, 'terminator');
      root.add(terminator);

      registerAnchor('axis', 'Trục nghiêng 23°27′', -1.1, 2.7, 0, 10);
      registerAnchor('equator', 'Xích đạo 0°', 2.2, 0.1, 0.8, 9);
      registerAnchor('tropics', 'Chí tuyến Bắc 23°27′B', 1.8, 1.1, 0.8, 8);
      registerAnchor('terminator', 'Đường phân chia sáng – tối', 0, -2.35, 0.6, 9);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        earthMesh.rotation.y = t * 0.48;
        const angle = ((s.dayOfYear - 80) / 365) * Math.PI * 2;
        sun.position.set(Math.cos(angle) * 5.8, Math.sin(angle) * 1.4, Math.sin(angle) * 3.8);
        keyLight.position.copy(sun.position);
      };
    } else if (activeSimId === 'earth-interior') {
      const layers = [
        { id: 'crust', name: 'Vỏ Trái Đất', r: 2.65, color: 0x0e639c, offset: 0.72 },
        { id: 'mantle', name: 'Lớp Manti', r: 2.38, color: 0xd97706, offset: 0.44 },
        { id: 'outer-core', name: 'Nhân ngoài (Lỏng)', r: 1.45, color: 0xf97316, offset: 0.18 },
        { id: 'inner-core', name: 'Nhân trong (Rắn)', r: 0.82, color: 0xfef08a, offset: 0 },
      ];
      const meshes: { mesh: THREE.Mesh; offset: number }[] = [];
      layers.forEach((l, idx) => {
        const geo =
          idx === 3
            ? new THREE.SphereGeometry(l.r, 32, 32)
            : new THREE.SphereGeometry(l.r, 36, 28, 0, Math.PI * 1.48);
        const mat = new THREE.MeshStandardMaterial({
          color: l.color,
          roughness: idx === 0 ? 0.65 : 0.45,
          metalness: idx >= 2 ? 0.35 : 0.08,
          side: THREE.DoubleSide,
          emissive: idx >= 2 ? new THREE.Color(l.color) : new THREE.Color(0x000000),
          emissiveIntensity: idx >= 2 ? 0.25 : 0,
        });
        const m = new THREE.Mesh(geo, mat);
        tagObjectGroup(m, l.id);
        root.add(m);
        meshes.push({ mesh: m, offset: l.offset });
      });

      registerAnchor('crust', 'Vỏ Trái Đất (5–70 km)', -2.1, 1.9, 0.5, 10);
      registerAnchor('mantle', 'Lớp Manti (2 900 km)', 1.9, 1.3, 0.9, 9);
      registerAnchor('outer-core', 'Nhân ngoài (Lỏng)', 1.1, -0.9, 1.1, 9);
      registerAnchor('inner-core', 'Nhân trong (Rắn)', 0, 0.1, 0.9, 10);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        const factor = s.explodedFactor / 100;
        meshes.forEach(({ mesh, offset }) => {
          mesh.position.x = -offset * factor * 1.9;
          mesh.rotation.y = t * 0.2;
        });
      };
    } else if (activeSimId === 'plate-tectonics') {
      const base = createDioramaBase(10.6, 5.6, 0x7c2d12, 0x991b1b, 0x450a0a);
      root.add(base);

      // Asthenosphere magma glow bed
      const magmaBed = new THREE.Mesh(
        new THREE.BoxGeometry(10.4, 0.6, 5.4),
        new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0xb91c1c, emissiveIntensity: 0.45 })
      );
      magmaBed.position.y = 0.25;
      tagObjectGroup(magmaBed, 'magma-plume');
      root.add(magmaBed);

      // Oceanic plate (left)
      const oceanGrp = new THREE.Group();
      const oceanSlab = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.5, 5.0),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
      );
      oceanSlab.position.set(-2.5, 0.78, 0);
      const seaTop = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.28, 5.0),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, transparent: true, opacity: 0.86 })
      );
      seaTop.position.set(-2.5, 1.15, 0);
      oceanGrp.add(oceanSlab, seaTop);
      tagObjectGroup(oceanGrp, 'ocean-plate');
      root.add(oceanGrp);

      // Continental plate (right) + Folded mountain arc
      const contGrp = new THREE.Group();
      const contSlab = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.95, 5.0),
        new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.88 })
      );
      contSlab.position.set(2.5, 1.0, 0);
      const grassTop = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.14, 5.0),
        new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 })
      );
      grassTop.position.set(2.5, 1.52, 0);
      contGrp.add(contSlab, grassTop);

      if (tectonicType === 'convergent') {
        [-1.3, 0, 1.3].forEach((zOff, i) => {
          const pk = createSculptedMountain(0.95, 1.45 + (i % 2) * 0.45, 0x3f6212, 0x78716c, true);
          pk.position.set(1.35 + (i % 2) * 0.35, 1.55, zOff);
          contGrp.add(pk);
        });
      }
      tagObjectGroup(contGrp, 'cont-plate');
      root.add(contGrp);

      // Rising magma plume cones along seam
      const plume = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.25, 14),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.7 })
      );
      plume.position.set(tectonicType === 'divergent' ? 0 : 1.1, 0.9, 0);
      tagObjectGroup(plume, 'magma-plume');
      root.add(plume);

      registerAnchor('ocean-plate', 'Mảng đại dương (Đá badan)', -2.6, 1.8, 0, 10);
      registerAnchor('cont-plate', 'Mảng lục địa (Đá granit)', 2.6, 2.5, 0, 10);
      registerAnchor('magma-plume', 'Dòng đối lưu Manti & Magma', 0.2, 0.65, 2.4, 9);

      animateScene = (t) => {
        const wave = Math.sin(t * 1.1);
        if (tectonicType === 'convergent') {
          oceanGrp.position.x = wave * 0.2;
          oceanSlab.rotation.z = -0.18;
          contGrp.position.x = -wave * 0.14;
        } else if (tectonicType === 'divergent') {
          oceanGrp.position.x = -0.42 - Math.abs(wave) * 0.28;
          contGrp.position.x = 0.42 + Math.abs(wave) * 0.28;
        } else {
          oceanGrp.position.z = wave * 0.72;
          contGrp.position.z = -wave * 0.72;
        }
        plume.scale.y = 0.9 + Math.sin(t * 3.5) * 0.15;
      };
    } else if (activeSimId === 'volcano') {
      const base = createDioramaBase(9.6, 7.2, 0x4d7c0f, 0x57534e, 0x292524);
      root.add(base);

      // Cutaway volcanic mountain cone (270 deg wedge revealing internal magma system)
      const coneGeo = new THREE.ConeGeometry(3.5, 3.8, 36, 12, false, 0.35, Math.PI * 1.55);
      const cone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92, side: THREE.DoubleSide })
      );
      cone.position.y = 1.9;
      cone.castShadow = true;
      tagObjectGroup(cone, 'crater');
      root.add(cone);

      // Surrounding foothills & trees
      const treePos = Array.from({ length: 18 }, (_, i) => {
        const ang = (i / 18) * Math.PI * 1.45 + 0.5;
        const rad = 3.55 + (i % 3) * 0.38;
        return { x: Math.cos(ang) * rad, y: 0, z: Math.sin(ang) * rad, scale: 0.85 };
      });
      root.add(createInstancedForest(treePos));

      // Glowing magma chamber & conduit
      const chamber = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 24, 18),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.95 })
      );
      chamber.scale.set(1.3, 0.72, 1.15);
      chamber.position.set(0, 0.35, 0);
      tagObjectGroup(chamber, 'magma-chamber');
      root.add(chamber);

      const conduit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.42, 3.45, 16),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85 })
      );
      conduit.position.set(0, 2.05, 0);
      tagObjectGroup(conduit, 'conduit');
      root.add(conduit);

      // Flowing lava stream ribbons clinging along outer slope (NOT just floating particles!)
      const lavaCurve1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.15, 3.72, 0.15),
        new THREE.Vector3(0.95, 2.75, 0.72),
        new THREE.Vector3(1.85, 1.65, 1.25),
        new THREE.Vector3(2.85, 0.55, 1.82),
        new THREE.Vector3(3.45, 0.08, 2.25),
      ]);
      const lavaCurve2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.2, 3.72, 0.1),
        new THREE.Vector3(-1.1, 2.55, 0.65),
        new THREE.Vector3(-2.1, 1.35, 1.15),
        new THREE.Vector3(-3.1, 0.1, 1.65),
      ]);
      const lavaMat = new THREE.MeshStandardMaterial({
        color: 0xff5500,
        emissive: 0xea580c,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      const lavaStream1 = new THREE.Mesh(new THREE.TubeGeometry(lavaCurve1, 28, 0.14, 8, false), lavaMat);
      const lavaStream2 = new THREE.Mesh(new THREE.TubeGeometry(lavaCurve2, 24, 0.11, 8, false), lavaMat);
      tagObjectGroup(lavaStream1, 'crater');
      root.add(lavaStream1, lavaStream2);

      // Rising ash clouds + hot lava bombs
      const ashClouds = Array.from({ length: 5 }, (_, i) => {
        const c = createVolumetricCloud(0.45 + i * 0.12, 0x64748b);
        c.position.set(0, 4.1 + i * 0.45, 0);
        root.add(c);
        return c;
      });

      registerAnchor('crater', 'Miệng núi lửa & Dòng dung nham', 0.4, 4.1, 0.3, 10);
      registerAnchor('conduit', 'Ống dẫn magma', 0.5, 2.2, 0.5, 9);
      registerAnchor('magma-chamber', 'Buồng magma nóng chảy', 0.3, 0.4, 1.1, 10);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        const intensity = Math.max(0.25, (s.pressure - 960) / 80);
        chamber.scale.set(
          1.3 + Math.sin(t * 3) * 0.07 * intensity,
          0.72 + Math.sin(t * 3) * 0.05 * intensity,
          1.15
        );
        lavaMat.emissiveIntensity = 0.65 + intensity * 0.55 + Math.sin(t * 4) * 0.12;
        ashClouds.forEach((c, idx) => {
          const cycle = (t * (0.4 + intensity * 0.6) + idx * 0.22) % 1;
          c.position.y = 3.85 + cycle * (2.2 + intensity * 1.4);
          c.position.x = Math.sin(t + idx) * 0.35 * cycle;
          c.scale.setScalar((0.4 + cycle * 0.85) * (0.65 + intensity * 0.5));
        });
      };
    } else if (activeSimId === 'earthquake') {
      const base = createDioramaBase(9.6, 6.2, 0x65a30d, 0x7c5c3e, 0x334155);
      root.add(base);

      // Layered cutaway subsurface rock blocks separated by fault line
      const leftBlock = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 2.3, 5.4),
        new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 })
      );
      leftBlock.position.set(-2.35, -1.2, 0);
      const rightBlock = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 2.3, 5.4),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
      );
      rightBlock.position.set(2.35, -1.2, 0);
      root.add(leftBlock, rightBlock);

      // Village houses on surface near epicenter
      const housesGrp = new THREE.Group();
      [
        [-2.0, -1.2, 0xc2410c],
        [-1.1, 1.3, 0x0284c7],
        [1.4, -0.8, 0xd97706],
        [2.2, 1.1, 0x087f73],
      ].forEach(([x, z, rc]) => {
        const h = createResidentialHouse(0xf8fafc, rc, 0.85);
        h.position.set(x, 0, z);
        housesGrp.add(h);
      });
      root.add(housesGrp);

      const hypo = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 })
      );
      tagObjectGroup(hypo, 'hypocenter');
      root.add(hypo);

      const epi = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.12, 20),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.7 })
      );
      epi.position.set(0, 0.08, 0);
      tagObjectGroup(epi, 'epicenter');
      root.add(epi);

      // Concentric P-wave & S-wave rings
      const waveRings = Array.from({ length: 4 }, (_, i) => {
        const isP = i % 2 === 0;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.7, 0.045, 10, 48),
          new THREE.MeshBasicMaterial({
            color: isP ? 0x0284c7 : 0xf97316,
            transparent: true,
            opacity: 0.85,
          })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.14;
        tagObjectGroup(ring, 'seismic-waves');
        root.add(ring);
        return ring;
      });

      registerAnchor('epicenter', 'Tâm chấn trên mặt đất', 0, 0.85, 0, 10);
      registerAnchor('hypocenter', 'Chấn tiêu sâu dưới đứt gãy', 0, -1.2, 2.7, 10);
      registerAnchor('seismic-waves', 'Sóng địa chấn P & S', 2.4, 0.4, 1.4, 9);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        const depthY = -0.45 - (s.altitude / 3200) * 1.75;
        hypo.position.set(0, depthY, 0);
        const shake = Math.sin(t * 22) * 0.04 * ((s.pressure - 950) / 90);
        housesGrp.position.x = shake;
        waveRings.forEach((r, idx) => {
          const cycle = (t * (0.65 + (idx % 2 === 0 ? 0.3 : 0)) + idx * 0.25) % 1;
          r.scale.setScalar(0.5 + cycle * 4.8);
          (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 - cycle * 0.9);
        });
      };
    } else if (activeSimId === 'endo-exo') {
      const base = createDioramaBase(10.0, 6.4, 0x5c9142, 0x7c5838, 0x3b4252);
      root.add(base);

      const isBefore = beforeAfterMode === 'before';
      const strataColors = [0x92400e, 0xb45309, 0xd97706, 0x65a30d];

      if (isBefore) {
        // Undisturbed horizontal sedimentary strata (Before)
        strataColors.forEach((col, i) => {
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(9.2, 0.42, 5.4),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.86 })
          );
          slab.position.y = 0.21 + i * 0.42;
          slab.castShadow = true;
          slab.receiveShadow = true;
          tagObjectGroup(slab, 'strata');
          root.add(slab);
        });
      } else if (endoExoStage === 'folding') {
        // Folded Anticline & Syncline strata waves
        strataColors.forEach((col, layerIdx) => {
          const geo = new THREE.BoxGeometry(9.2, 0.4, 5.2, 36, 2, 4);
          const pos = geo.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            pos.setY(i, y + Math.cos(x * 0.85) * 0.72 + 0.95);
          }
          geo.computeVertexNormals();
          const mesh = new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })
          );
          mesh.position.y = layerIdx * 0.4;
          mesh.castShadow = true;
          tagObjectGroup(mesh, 'strata');
          root.add(mesh);
        });
      } else if (endoExoStage === 'faulting') {
        // Horst (Địa lũy) & Graben (Địa hào) displaced fault blocks
        const blocks = [
          { x: -3.1, yOff: 0.4, w: 2.9 },
          { x: 0, yOff: 1.25, w: 3.1 }, // Horst uplifted
          { x: 3.1, yOff: 0.1, w: 2.9 }, // Graben downthrown
        ];
        blocks.forEach((b) => {
          strataColors.forEach((col, i) => {
            const m = new THREE.Mesh(
              new THREE.BoxGeometry(b.w, 0.4, 5.2),
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.86 })
            );
            m.position.set(b.x, b.yOff + i * 0.4, 0);
            m.castShadow = true;
            tagObjectGroup(m, 'strata');
            root.add(m);
          });
        });
      } else {
        // Weathering / Erosion & Deposition (Sculpted eroded mountain + Alluvial fan plain)
        const ridge = createSculptedMountain(2.4, 2.8, 0x4d7c0f, 0x78716c, false);
        ridge.position.set(-2.3, 0, 0);
        tagObjectGroup(ridge, 'strata');
        root.add(ridge);

        const alluvialFan = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 2.9, 0.48, 24),
          new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.88 })
        );
        alluvialFan.position.set(1.6, 0.24, 0);
        alluvialFan.scale.set(1.25, 1, 0.95);
        tagObjectGroup(alluvialFan, 'alluvial');
        root.add(alluvialFan);

        const stream = new THREE.Mesh(
          new THREE.BoxGeometry(5.8, 0.08, 0.48),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2 })
        );
        stream.position.set(0.6, 0.5, 0);
        stream.rotation.z = -0.18;
        root.add(stream);
      }

      registerAnchor('strata', isBefore ? 'Các tầng đá ban đầu (Trước tác động)' : 'Địa hình biến dạng Nội lực', -2.0, 2.8, 0, 10);
      registerAnchor('alluvial', 'Vùng bóc mòn – bồi tụ Ngoại lực', 2.2, 1.4, 0.4, 9);
    } else if (activeSimId === 'atmosphere-wind') {
      if (windMode === 'global') {
        const earth = new THREE.Mesh(
          new THREE.SphereGeometry(2.3, 40, 28),
          new THREE.MeshStandardMaterial({ map: createEarthCanvasTexture(), roughness: 0.72 })
        );
        tagObjectGroup(earth, 'pressure-belt');
        root.add(earth);

        const arrows: THREE.Group[] = [];
        const bands = [
          { lat: 18, dir: -1, col: 0xf59e0b }, // NE Trade
          { lat: -18, dir: -1, col: 0xf59e0b }, // SE Trade
          { lat: 46, dir: 1, col: 0x0284c7 }, // Westerlies N
          { lat: -46, dir: 1, col: 0x0284c7 }, // Westerlies S
        ];
        bands.forEach((b) => {
          const rad = (b.lat * Math.PI) / 180;
          const rRing = 2.62 * Math.cos(rad);
          const yPos = 2.62 * Math.sin(rad);
          for (let i = 0; i < 6; i++) {
            const a = createWindArrow(b.col, 0.85);
            const theta = (i / 6) * Math.PI * 2;
            a.position.set(Math.cos(theta) * rRing, yPos, Math.sin(theta) * rRing);
            a.rotation.y = -theta + (b.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
            tagObjectGroup(a, 'pressure-belt');
            root.add(a);
            arrows.push(a);
          }
        });

        registerAnchor('pressure-belt', 'Đai khí áp & Hoàn lưu gió hành tinh', 0, 2.8, 0, 10);
        animateScene = (t) => {
          earth.rotation.y = t * 0.22;
          root.rotation.y = Math.sin(t * 0.25) * 0.25;
        };
      } else {
        // Full 3D Diorama for Foehn / Sea-Land Breeze / Monsoon
        const base = createDioramaBase(10.6, 6.4, 0x65a30d, 0x6f523b, 0x3b4554);
        root.add(base);

        // Sea on West (-X)
        const sea = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.24, 6.42),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.16, transparent: true, opacity: 0.9 })
        );
        sea.position.set(-3.4, -0.02, 0);
        root.add(sea);

        // Mountain barrier in center
        const mtn1 = createSculptedMountain(2.1, 2.9, 0x3f8f3a, 0x78716c, false);
        mtn1.position.set(0.3, 0, -0.6);
        const mtn2 = createSculptedMountain(1.8, 2.4, 0x3f8f3a, 0x78716c, false);
        mtn2.position.set(0.5, 0, 1.3);
        tagObjectGroup(mtn1, 'foehn-ridge');
        tagObjectGroup(mtn2, 'foehn-ridge');
        root.add(mtn1, mtn2);

        // Leeward village (East +X)
        const h1 = createResidentialHouse(0xfef3c7, 0xdc2626, 0.9);
        h1.position.set(3.4, 0, -0.6);
        const h2 = createResidentialHouse(0xf8fafc, 0xd97706, 0.85);
        h2.position.set(3.8, 0, 0.9);
        root.add(h1, h2);

        // Windward clouds + rain
        const cloud = createVolumetricCloud(1.15, 0xdbeafe);
        cloud.position.set(-1.35, 3.1, 0.2);
        root.add(cloud);

        const windArrows = Array.from({ length: 6 }, (_, i) => {
          const isLee = windMode === 'foehn' && i >= 3;
          const arr = createWindArrow(isLee ? 0xef4444 : 0x0284c7, 1.15);
          tagObjectGroup(arr, 'pressure-belt');
          root.add(arr);
          return arr;
        });

        registerAnchor('pressure-belt', windMode === 'sea_land' ? 'Chênh lệch áp biển – đất' : 'Luồng gió ẩm đón sườn', -2.8, 2.2, 0, 10);
        registerAnchor('foehn-ridge', windMode === 'foehn' ? 'Hiệu ứng gió Phơn khô nóng' : 'Địa hình chắn gió', 2.1, 2.8, 0, 10);

        animateScene = (t) => {
          const s = useSimulationStore.getState();
          const spd = 0.35 * s.speed * (0.5 + s.windSpeed / 100);
          const dirSign = windMode === 'sea_land' && s.temperature < 20 ? -1 : 1;
          windArrows.forEach((arr, idx) => {
            const u = (t * spd + idx / windArrows.length) % 1;
            const x = -4.2 + (dirSign > 0 ? u : 1 - u) * 8.4;
            const y = 1.0 + Math.exp(-((x - 0.3) ** 2) / 3.2) * 2.4;
            arr.position.set(x, y, (idx % 2 === 0 ? -0.5 : 0.7));
            arr.rotation.y = dirSign > 0 ? 0 : Math.PI;
          });
        };
      }
    } else if (activeSimId === 'water-cycle') {
      const base = createDioramaBase(10.8, 6.8, 0x5c9e47, 0x6b4f3a, 0x3b4554);
      root.add(base);

      // Cutaway blue groundwater aquifer layer visible on front edge
      const aquifer = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.22, 6.84),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25 })
      );
      aquifer.position.set(2.0, -0.34, 0);
      tagObjectGroup(aquifer, 'groundwater');
      root.add(aquifer);

      // Ocean on Left (-X)
      const ocean = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.32, 6.82),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.16, metalness: 0.2, transparent: true, opacity: 0.9 })
      );
      ocean.position.set(-3.5, 0.02, 0);
      tagObjectGroup(ocean, 'evaporation');
      root.add(ocean);

      // Mountains on Right (+X)
      const m1 = createSculptedMountain(2.2, 3.1, 0x3f8f3a, 0x78716c, true);
      m1.position.set(3.1, 0, -1.2);
      const m2 = createSculptedMountain(1.9, 2.5, 0x3f8f3a, 0x78716c, false);
      m2.position.set(3.4, 0, 1.3);
      root.add(m1, m2);

      // Winding river flowing from mountain back into ocean
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.8, 0.9, 0.1),
        new THREE.Vector3(1.2, 0.28, 0.45),
        new THREE.Vector3(-0.6, 0.1, -0.2),
        new THREE.Vector3(-1.8, 0.06, 0.1),
      ]);
      const river = new THREE.Mesh(
        new THREE.TubeGeometry(rCurve, 28, 0.26, 8, false),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.18 })
      );
      river.scale.y = 0.22;
      root.add(river);

      // Forest trees (density reflects vegetation)
      const vegCount = Math.max(6, Math.round(useSimulationStore.getState().vegetation / 4));
      const forestPts = Array.from({ length: vegCount }, (_, i) => ({
        x: -0.9 + (i % 5) * 0.72,
        y: 0,
        z: -2.2 + Math.floor(i / 5) * 0.95,
        scale: 0.78,
      }));
      root.add(createInstancedForest(forestPts));

      // Volumetric rain clouds
      const cloudGrp = new THREE.Group();
      const cl1 = createVolumetricCloud(1.2, 0xf1f5f9);
      cl1.position.set(2.2, 3.85, -0.4);
      const cl2 = createVolumetricCloud(0.95, 0xe2e8f0);
      cl2.position.set(0.6, 3.65, 0.7);
      cloudGrp.add(cl1, cl2);
      tagObjectGroup(cloudGrp, 'condensation');
      root.add(cloudGrp);

      // Rising vapor orbs + falling rain streaks
      const vaporDrops = Array.from({ length: 12 }, (_, i) => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 })
        );
        m.position.set(-4.4 + (i % 4) * 0.7, 0.4, -1.6 + Math.floor(i / 4) * 1.4);
        root.add(m);
        return m;
      });

      const rainDrops = Array.from({ length: 18 }, (_, i) => {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 0.34, 5),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        m.position.set(0.8 + (i % 6) * 0.55, 2.0, -1.2 + Math.floor(i / 6) * 1.1);
        root.add(m);
        return m;
      });

      registerAnchor('evaporation', 'Bốc hơi từ đại dương', -3.5, 1.35, 0, 10);
      registerAnchor('condensation', 'Ngưng tụ mây & Mưa', 1.9, 4.4, 0, 10);
      registerAnchor('groundwater', 'Thấm & Tầng nước ngầm', 1.4, -0.1, 3.3, 9);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        const evapSpd = (0.4 + s.temperature / 32) * s.speed;
        const rainSpd = (0.7 + s.rainfall / 200) * s.speed;
        vaporDrops.forEach((d, idx) => {
          const cyc = (t * evapSpd * 0.45 + idx * 0.11) % 1;
          d.position.y = 0.25 + cyc * 3.15;
          (d.material as THREE.MeshBasicMaterial).opacity = 0.9 - cyc * 0.7;
        });
        rainDrops.forEach((r, idx) => {
          const cyc = (t * rainSpd + idx * 0.13) % 1;
          r.position.y = 3.55 - cyc * 3.2;
        });
        cloudGrp.position.x = Math.sin(t * 0.35) * 0.35;
      };
    } else if (activeSimId === 'river-basin') {
      const base = createDioramaBase(11.0, 6.8, 0x5c9e47, 0x6f523b, 0x3b4554);
      root.add(base);

      // Upper mountain massif (-X)
      const peak1 = createSculptedMountain(2.3, 3.2, 0x3f8f3a, 0x78716c, false);
      peak1.position.set(-3.4, 0, -1.1);
      const peak2 = createSculptedMountain(2.0, 2.7, 0x3f8f3a, 0x78716c, false);
      peak2.position.set(-3.2, 0, 1.4);
      tagObjectGroup(peak1, 'upper-course');
      root.add(peak1, peak2);

      // Concrete hydroelectric dam at upper-middle transition
      const dam = createConcreteDam(1.25, 0.78);
      dam.rotation.y = Math.PI / 2;
      dam.position.set(-1.65, 0.05, 0.15);
      tagObjectGroup(dam, 'upper-course');
      root.add(dam);

      // Meandering river from Upper -> Middle -> Delta Sea (+X)
      const basinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.8, 1.35, 0.15),
        new THREE.Vector3(-1.7, 0.48, 0.15),
        new THREE.Vector3(-0.2, 0.12, -1.05),
        new THREE.Vector3(1.5, 0.08, 0.95),
        new THREE.Vector3(3.2, 0.06, 0.15),
        new THREE.Vector3(5.2, 0.04, 0.15),
      ]);
      const riverTube = new THREE.Mesh(
        new THREE.TubeGeometry(basinCurve, 44, 0.32, 10, false),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.16, metalness: 0.2 })
      );
      riverTube.scale.y = 0.25;
      tagObjectGroup(riverTube, 'middle-course');
      root.add(riverTube);

      // Alluvial Delta plain & rice paddies (+X)
      const deltaField = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 0.08, 4.4),
        new THREE.MeshStandardMaterial({ map: createRicePaddyTexture(), roughness: 0.74 })
      );
      deltaField.position.set(3.2, 0.04, 0);
      tagObjectGroup(deltaField, 'delta');
      root.add(deltaField);

      const hDelta = createResidentialHouse(0xf8fafc, 0xc2410c, 0.85);
      hDelta.position.set(2.8, 0.08, -1.5);
      root.add(hDelta);

      const forest = createInstancedForest(
        Array.from({ length: 16 }, (_, i) => ({
          x: -4.2 + (i % 4) * 0.72,
          y: 0.2,
          z: -2.4 + Math.floor(i / 4) * 1.4,
          scale: 0.8,
        }))
      );
      root.add(forest);

      registerAnchor('upper-course', 'Thượng lưu & Thung lũng chữ V', -3.0, 3.0, 0, 10);
      registerAnchor('middle-course', 'Trung lưu uốn khúc', 0.5, 0.9, 0.2, 9);
      registerAnchor('delta', 'Hạ lưu & Châu thổ bồi tụ', 3.4, 0.95, 0, 10);

      animateScene = () => {
        const s = useSimulationStore.getState();
        const flowScale = 0.75 + (s.rainfall / 380) * 0.95;
        riverTube.scale.z = flowScale;
      };
    } else if (activeSimId === 'tides-waves') {
      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(1.75, 40, 28),
        new THREE.MeshStandardMaterial({ map: createEarthCanvasTexture(), roughness: 0.65 })
      );
      root.add(earth);

      const bulge = new THREE.Mesh(
        new THREE.SphereGeometry(2.12, 32, 24),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.36,
          roughness: 0.15,
        })
      );
      tagObjectGroup(bulge, 'tidal-bulge');
      root.add(bulge);

      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 })
      );
      tagObjectGroup(moon, 'moon');
      root.add(moon);

      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      sun.position.set(6.5, 0, 0);
      root.add(sun);

      registerAnchor('tidal-bulge', 'Khối nước thủy triều', 0, 2.4, 0, 10);
      registerAnchor('moon', 'Mặt Trăng (Lực gây triều chính)', 4.1, 0.9, 0, 10);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        const rad = (s.lunarPhase * Math.PI) / 180;
        const align = Math.abs(Math.cos(rad));
        moon.position.set(Math.cos(rad) * 4.3, 0, Math.sin(rad) * 4.3);
        bulge.rotation.y = -rad;
        bulge.scale.set(1.16 + align * 0.25, 0.94, 0.94);
        earth.rotation.y = t * 0.4;
      };
    } else if (activeSimId === 'ocean-currents') {
      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(2.5, 48, 32),
        new THREE.MeshStandardMaterial({ map: createEarthCanvasTexture(), roughness: 0.72 })
      );
      root.add(earth);

      const makeArc = (pts: [number, number, number][], col: number, id: string) => {
        const curve = new THREE.CatmullRomCurve3(
          pts.map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(2.68))
        );
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.085, 8, false),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55 })
        );
        tagObjectGroup(tube, id);
        root.add(tube);
        return tube;
      };

      makeArc(
        [
          [-0.9, 0.45, 2.2],
          [-0.2, 1.35, 2.0],
          [0.95, 2.0, 1.2],
        ],
        0xef4444,
        'gulf-stream'
      );
      makeArc(
        [
          [1.6, 0.5, -1.9],
          [1.8, 1.35, -1.3],
          [1.5, 1.9, -0.7],
        ],
        0xf97316,
        'kuroshio'
      );
      makeArc(
        [
          [-1.5, -1.8, 1.3],
          [-1.7, -0.95, 1.7],
          [-1.5, -0.15, 2.1],
        ],
        0x38bdf8,
        'peru-current'
      );

      registerAnchor('gulf-stream', 'Dòng nóng Gơn-xtrim', 0.4, 1.7, 2.1, 10);
      registerAnchor('kuroshio', 'Dòng Cư-rô-si-ô & Ô-i-a-si-ô', 2.0, 1.4, -1.3, 9);
      registerAnchor('peru-current', 'Dòng lạnh Pê-ru', -1.8, -1.1, 1.7, 10);

      animateScene = (t) => {
        root.rotation.y = t * 0.16;
      };
    } else if (activeSimId === 'soil-biosphere') {
      // 5-Horizon Soil Monolith (Left) + Altitudinal Biome Mountain (Right)
      const horizons = [
        { id: 'horizon-a', h: 0.22, y: 1.55, col: 0x3f2e1e }, // O
        { id: 'horizon-a', h: 0.52, y: 1.18, col: 0x5c4028 }, // A humus
        { id: 'horizon-b', h: 0.78, y: 0.53, col: 0xb45309 }, // B feralit
        { id: 'horizon-cr', h: 0.62, y: -0.17, col: 0x78716c }, // C weathered
        { id: 'horizon-cr', h: 0.58, y: -0.77, col: 0x475569 }, // R bedrock
      ];
      horizons.forEach((hz) => {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(3.6, hz.h, 3.6),
          new THREE.MeshStandardMaterial({ color: hz.col, roughness: 0.9 })
        );
        slab.position.set(-2.2, hz.y, 0);
        slab.castShadow = true;
        tagObjectGroup(slab, hz.id);
        root.add(slab);
      });

      // Surface grass & composite trees with visible root strands
      const t1 = createTropicalTree(1.25, 0x15803d);
      t1.position.set(-2.5, 1.66, -0.4);
      const t2 = createConiferTree(1.15, 0x166534);
      t2.position.set(-1.5, 1.66, 0.5);
      root.add(t1, t2);

      // Right side: Altitudinal Belt Mountain
      const mtn = createSculptedMountain(2.6, 3.8, 0x15803d, 0x64748b, true);
      mtn.position.set(2.4, -1.0, 0);
      root.add(mtn);

      const beltRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.06, 10, 40),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      beltRing.rotation.x = Math.PI / 2;
      beltRing.position.set(2.4, 0.2, 0);
      root.add(beltRing);

      registerAnchor('horizon-a', 'Tầng thảm mục (O) & Mùn (A)', -2.2, 1.9, 1.6, 10);
      registerAnchor('horizon-b', 'Tầng tích tụ (B - Feralit)', -2.2, 0.6, 1.85, 9);
      registerAnchor('horizon-cr', 'Đá mẹ (C) & Đá gốc (R)', -2.2, -0.5, 1.85, 9);

      animateScene = () => {
        const s = useSimulationStore.getState();
        const normAlt = Math.min(1, s.altitude / 3200);
        beltRing.position.y = -0.7 + normAlt * 3.1;
        beltRing.scale.setScalar(Math.max(0.22, 1.15 - normAlt * 0.9));
      };
    } else if (activeSimId === 'vietnam-disasters') {
      // FULL 8-DISASTER VIETNAM COASTAL-TO-MOUNTAIN DIORAMA (Before vs After Mitigation)
      const base = createDioramaBase(
        11.2,
        7.2,
        disasterType === 'drought' ? 0xc29356 : 0x5c9e47,
        0x6f523b,
        0x3b4554
      );
      root.add(base);

      // Headwater Mountain (-X)
      const mtn = createSculptedMountain(
        2.3,
        3.1,
        mitigationOn ? 0x15803d : 0x92623a,
        0x78716c,
        false
      );
      mtn.position.set(-3.5, 0, -0.3);
      tagObjectGroup(mtn, 'mountain-zone');
      root.add(mtn);

      if (mitigationOn) {
        const headwaterTrees = createInstancedForest(
          Array.from({ length: 18 }, (_, i) => ({
            x: -4.4 + (i % 5) * 0.55,
            y: 0.25 + (i % 3) * 0.25,
            z: -2.1 + Math.floor(i / 5) * 1.1,
            scale: 0.78,
            color: 0x15803d,
          }))
        );
        root.add(headwaterTrees);
      }

      // Urban & Village Center (Center)
      const urbanGrp = new THREE.Group();
      const facade = createTowerFacadeTexture('#0B3954', '#7DD3FC', '#FEF08A');
      const b1 = createSkyscraper(0.62, 1.45, 0.62, facade, 0x0b3954);
      b1.position.set(-0.3, 0, -1.25);
      const h1 = createResidentialHouse(0xf8fafc, 0xc2410c, 0.85);
      h1.position.set(0.65, 0, -1.1);
      const h2 = createResidentialHouse(0xfef3c7, 0xd97706, 0.85);
      h2.position.set(-0.55, 0, 1.15);
      const h3 = createResidentialHouse(0xf8fafc, 0x0284c7, 0.85);
      h3.position.set(0.45, 0, 1.35);
      urbanGrp.add(b1, h1, h2, h3);

      // Urban Retention Park / Dyke when mitigationOn
      if (mitigationOn) {
        const dyke = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.58, 6.4),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 })
        );
        dyke.position.set(1.85, 0.29, 0);
        dyke.castShadow = true;
        urbanGrp.add(dyke);

        const parkLake = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2 })
        );
        parkLake.position.set(0.55, 0.05, 0.1);
        urbanGrp.add(parkLake);
      }
      tagObjectGroup(urbanGrp, 'urban-zone');
      root.add(urbanGrp);

      // Coastal Zone & Ocean (+X)
      const seaColor = disasterType === 'salinity' ? 0x0f766e : 0x0284c7;
      const sea = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.36, 7.22),
        new THREE.MeshStandardMaterial({
          color: seaColor,
          roughness: 0.18,
          transparent: true,
          opacity: 0.88,
        })
      );
      sea.position.set(3.8, 0.04, 0);
      tagObjectGroup(sea, 'coast-zone');
      root.add(sea);

      // Coastal Mangrove Shield (dense when mitigationOn)
      if (mitigationOn) {
        [-2.1, -0.7, 0.7, 2.1].forEach((mz) => {
          const mg = createMangroveCluster(6);
          mg.position.set(2.38, 0.02, mz);
          tagObjectGroup(mg, 'coast-zone');
          root.add(mg);
        });
      }

      // Flood / Urban-flood / Salinity surge water sheet
      const surgeSheet = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.14, 6.4),
        new THREE.MeshStandardMaterial({
          color: disasterType === 'salinity' ? 0x14b8a6 : 0x38bdf8,
          transparent: true,
          opacity: 0.62,
        })
      );
      surgeSheet.position.set(0.2, -0.25, 0);
      root.add(surgeSheet);

      // Typhoon Vortex spiral
      const vortex = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.45 + i * 0.42, 0.11, 10, 32),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.78 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 2.6 + i * 0.24;
        vortex.add(ring);
      }
      vortex.position.set(2.8, 0.2, 0);
      vortex.visible = disasterType === 'typhoon';
      root.add(vortex);

      registerAnchor('mountain-zone', 'Đồi núi đầu nguồn & Rừng phòng hộ', -3.5, 3.3, 0, 10);
      registerAnchor('urban-zone', 'Đô thị trung tâm & Đê điều', 0.1, 1.9, -1.0, 10);
      registerAnchor('coast-zone', mitigationOn ? 'Đai rừng ngập mặn bảo vệ bờ' : 'Bờ biển xung yếu', 3.1, 1.15, 0.2, 10);

      animateScene = (t) => {
        const s = useSimulationStore.getState();
        if (disasterType === 'typhoon') {
          vortex.rotation.y = t * (2.2 + s.windSpeed / 45);
          vortex.position.x = s.mitigationOn ? 3.2 : 1.1 + Math.sin(t * 0.7) * 1.1;
        }
        const floodTypes = new Set(['flood', 'flash_flood', 'urban_flood', 'salinity']);
        if (floodTypes.has(disasterType)) {
          const level = s.mitigationOn ? 0.05 : 0.24 + (s.rainfall / 400) * 0.28;
          surgeSheet.position.y = level;
          surgeSheet.visible = true;
        } else {
          surgeSheet.visible = false;
        }
        sea.position.y = 0.04 + Math.sin(t * 2.2) * (s.mitigationOn ? 0.02 : 0.07);
      };
    } else if (activeSimId === 'world-regions-11') {
      // DEDICATED DISTINCT 3D LANDSCAPES FOR ALL 7 GRADE 11 COUNTRIES / REGIONS
      const preset = countryPreset;
      const topColors: Record<string, number> = {
        usa: 0x6ea654,
        china: 0x89a85a,
        japan: 0x56964c,
        russia: 0xdbeafe,
        australia: 0xd98e52,
        asean: 0x4ca346,
        eu: 0x67a85d,
      };
      const base = createDioramaBase(11.4, 7.8, topColors[preset] ?? 0x6ea654, 0x6f523b, 0x3b4554);
      root.add(base);

      const waterTex = createWaterRippleTexture('#0284C7', '#38BDF8');
      const facadeA = createTowerFacadeTexture('#0B3954', '#7DD3FC', '#FEF08A');
      const facadeB = createTowerFacadeTexture('#134E4A', '#99F6E4', '#FDE68A');

      const terrainGrp = new THREE.Group();
      const hubGrp = new THREE.Group();
      const tradeGrp = new THREE.Group();

      const rotors: THREE.Group[] = [];
      let movingShip: THREE.Group | null = null;
      let movingTrain: THREE.Group | null = null;

      if (preset === 'usa') {
        // USA: Western snow-capped Rockies + Mississippi Great Plains + Eastern Appalachians & East Coast metropolis/port
        const rockies1 = createSculptedMountain(2.1, 3.3, 0x4b6b43, 0x64748b, true);
        rockies1.position.set(-4.1, 0, -1.5);
        const rockies2 = createSculptedMountain(1.8, 2.7, 0x567346, 0x64748b, true);
        rockies2.position.set(-4.3, 0, 1.3);
        const plains = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.08, 6.2),
          new THREE.MeshStandardMaterial({ map: createRicePaddyTexture(), roughness: 0.74 })
        );
        plains.position.set(-1.1, 0.04, 0.2);
        const missCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.3, 0.09, -3.5),
          new THREE.Vector3(-0.8, 0.09, -0.8),
          new THREE.Vector3(-1.2, 0.09, 1.6),
          new THREE.Vector3(-0.7, 0.09, 3.6),
        ]);
        const missRiver = new THREE.Mesh(
          new THREE.TubeGeometry(missCurve, 28, 0.24, 8, false),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.18 })
        );
        missRiver.scale.y = 0.2;
        const barn = createFarmBarn(0.9);
        barn.position.set(-2.3, 0.08, 1.7);
        const tractor = createTractor(0.95);
        tractor.position.set(-1.7, 0.08, 2.3);
        terrainGrp.add(rockies1, rockies2, plains, missRiver, barn, tractor);

        // Eastern Megalopolis (New York / Tech Hub)
        const s1 = createSkyscraper(0.72, 2.95, 0.72, facadeA, 0x0b3954);
        s1.position.set(1.6, 0.06, -1.6);
        const s2 = createSkyscraper(0.64, 2.3, 0.64, facadeB, 0x1d4ed8);
        s2.position.set(2.4, 0.06, -0.8);
        const s3 = createSkyscraper(0.58, 1.85, 0.58, facadeA, 0x0f172a);
        s3.position.set(1.4, 0.06, -0.5);
        const techFac = createFactory(0.85);
        techFac.position.set(1.3, 0.06, 1.6);
        hubGrp.add(s1, s2, s3, techFac);

        // Atlantic Container Port
        const eastSea = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.24, 7.82),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        eastSea.position.set(4.4, -0.02, 0);
        const crane = createGantryCrane(0.88);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(3.0, 0.08, 1.2);
        const ship = createCargoShip(0.95);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(4.2, 0.08, 0.8);
        movingShip = ship;
        tradeGrp.add(eastSea, crane, ship);

        registerAnchor('region-terrain', 'Dãy Rốc-ki & ĐB Trung tâm Mi-xi-xi-pi', -2.6, 2.8, -0.5, 10);
        registerAnchor('region-hub', 'Siêu đô thị Đông Bắc & Công nghệ cao', 1.8, 3.1, -1.2, 10);
        registerAnchor('region-trade', 'Cảng biển Đại Tây Dương & Giao thương', 3.9, 1.6, 1.0, 10);
      } else if (preset === 'japan') {
        // JAPAN: Curved volcanic island arc + snow-capped Mt. Fuji + elevated Shinkansen viaduct + Tokyo bay port
        const sea = new THREE.Mesh(
          new THREE.BoxGeometry(11.42, 0.18, 7.82),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16 })
        );
        sea.position.y = -0.02;
        root.add(sea);

        const honshu = new THREE.Mesh(
          new THREE.CylinderGeometry(3.4, 4.1, 0.28, 16),
          new THREE.MeshStandardMaterial({ color: 0x4f934a, roughness: 0.84 })
        );
        honshu.scale.set(1.22, 1, 0.84);
        honshu.position.set(-0.4, 0.12, -0.1);
        const hokkaido = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.45, 0.24, 12),
          new THREE.MeshStandardMaterial({ color: 0x5ca055, roughness: 0.85 })
        );
        hokkaido.position.set(-3.9, 0.1, -2.1);
        const kyushu = new THREE.Mesh(
          new THREE.CylinderGeometry(1.05, 1.35, 0.24, 12),
          new THREE.MeshStandardMaterial({ color: 0x5ca055, roughness: 0.85 })
        );
        kyushu.position.set(-3.3, 0.1, 2.2);
        const fuji = createSculptedMountain(2.15, 3.35, 0x3b5944, 0x475569, true);
        fuji.position.set(-1.5, 0.22, -0.7);
        terrainGrp.add(honshu, hokkaido, kyushu, fuji);

        // Elevated Shinkansen High-Speed Rail Viaduct + Bullet Train
        const viaduct = new THREE.Mesh(
          new THREE.BoxGeometry(6.4, 0.16, 0.42),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
        );
        viaduct.position.set(-0.2, 0.56, 1.45);
        for (let px = -3.0; px <= 2.6; px += 1.4) {
          const pier = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.46, 0.34),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
          );
          pier.position.set(px, 0.3, 1.45);
          hubGrp.add(pier);
        }
        const shinkansen = new THREE.Group();
        const trainBody = new THREE.Mesh(
          new THREE.BoxGeometry(1.45, 0.22, 0.24),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.3 })
        );
        const trainStripe = new THREE.Mesh(
          new THREE.BoxGeometry(1.46, 0.06, 0.25),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
        );
        trainStripe.position.y = -0.02;
        shinkansen.add(trainBody, trainStripe);
        shinkansen.position.set(0, 0.74, 1.45);
        movingTrain = shinkansen;

        const s1 = createSkyscraper(0.68, 2.45, 0.68, facadeA, 0x0b3954);
        s1.position.set(1.3, 0.24, -1.0);
        const s2 = createSkyscraper(0.58, 1.9, 0.58, facadeB, 0x087f73);
        s2.position.set(2.1, 0.24, -0.3);
        const fac = createFactory(0.75);
        fac.position.set(0.6, 0.24, 0.3);
        hubGrp.add(viaduct, shinkansen, s1, s2, fac);

        // Pacific Deep-Water Port (Tokyo - Yokohama)
        const crane = createGantryCrane(0.84);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(3.2, 0.14, 0.4);
        const ship = createCargoShip(0.92);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(4.5, 0.08, 0.4);
        movingShip = ship;
        tradeGrp.add(crane, ship);

        registerAnchor('region-terrain', 'Quần đảo núi lửa & Đỉnh Phú Sĩ (3 776 m)', -1.6, 3.6, -0.7, 10);
        registerAnchor('region-hub', 'Đô thị Tokyo & Tàu cao tốc Shinkansen', 1.3, 2.7, -0.4, 10);
        registerAnchor('region-trade', 'Cảng biển Thái Bình Dương (Yokohama)', 4.1, 1.5, 0.4, 10);
      } else if (preset === 'china') {
        // CHINA: Distinct 3-tier West-to-East stepped relief (Tibet Plateau -> Middle Dam Basin -> Eastern Delta) + Mega-port
        const tibet = new THREE.Mesh(
          new THREE.BoxGeometry(3.5, 1.65, 7.2),
          new THREE.MeshStandardMaterial({ color: 0xa17045, roughness: 0.9 })
        );
        tibet.position.set(-3.9, 0.82, 0);
        const himalaya = createSculptedMountain(1.9, 2.4, 0x7c5838, 0x64748b, true);
        himalaya.position.set(-4.1, 1.62, -1.1);
        const midStep = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 0.78, 7.2),
          new THREE.MeshStandardMaterial({ color: 0xb68d52, roughness: 0.86 })
        );
        midStep.position.set(-0.8, 0.39, 0);
        const dam = createConcreteDam(1.5, 0.95);
        dam.rotation.y = Math.PI / 2;
        dam.position.set(0.65, 0.12, 0.2);

        const yangtzeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.2, 1.68, 0.4),
          new THREE.Vector3(-1.4, 0.82, 0.2),
          new THREE.Vector3(0.8, 0.22, 0.25),
          new THREE.Vector3(3.6, 0.08, 0.35),
        ]);
        const yangtze = new THREE.Mesh(
          new THREE.TubeGeometry(yangtzeCurve, 30, 0.24, 8, false),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16 })
        );
        yangtze.scale.y = 0.24;

        const eastPlain = new THREE.Mesh(
          new THREE.BoxGeometry(2.9, 0.08, 6.8),
          new THREE.MeshStandardMaterial({ map: createRicePaddyTexture(), roughness: 0.74 })
        );
        eastPlain.position.set(2.0, 0.04, 0);
        terrainGrp.add(tibet, himalaya, midStep, dam, yangtze, eastPlain);

        // Eastern Coastal Mega-Cities (Shanghai / Shenzhen / Beijing)
        const s1 = createSkyscraper(0.74, 3.0, 0.74, facadeA, 0xb91c1c);
        s1.position.set(2.0, 0.08, -1.7);
        const s2 = createSkyscraper(0.64, 2.4, 0.64, facadeB, 0x0b3954);
        s2.position.set(2.8, 0.08, -1.1);
        const fac = createFactory(0.9);
        fac.position.set(1.8, 0.08, 1.8);
        hubGrp.add(s1, s2, fac);

        // East China Sea & Container Hub
        const eastSea = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.24, 7.82),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        eastSea.position.set(4.55, -0.02, 0);
        const crane = createGantryCrane(0.92);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(3.35, 0.08, 1.2);
        const ship = createCargoShip(0.96);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(4.55, 0.08, 1.0);
        movingShip = ship;
        tradeGrp.add(eastSea, crane, ship);

        registerAnchor('region-terrain', 'Địa hình 3 bậc Tây → Đông (CN Thanh Tạng)', -3.6, 3.6, -0.6, 10);
        registerAnchor('region-hub', 'Thủy điện Trường Giang & Đô thị miền Đông', 2.0, 3.2, -1.4, 10);
        registerAnchor('region-trade', 'Siêu cảng Thượng Hải – Thâm Quyến', 4.3, 1.6, 1.0, 10);
      } else if (preset === 'russia') {
        // RUSSIA: Ural Mountain divide + Vast Siberian Taiga conifer forest + Oil/Gas Derricks + Trans-Siberian Rail
        const ural1 = createSculptedMountain(1.8, 2.6, 0x94a3b8, 0xe2e8f0, true);
        ural1.position.set(-1.1, 0, -1.6);
        const ural2 = createSculptedMountain(1.6, 2.2, 0x94a3b8, 0xe2e8f0, true);
        ural2.position.set(-1.1, 0, 1.4);
        const taiga = createInstancedForest(
          Array.from({ length: 30 }, (_, i) => ({
            x: 0.6 + (i % 6) * 0.85,
            y: 0,
            z: -2.8 + Math.floor(i / 6) * 1.35,
            scale: 0.9,
            color: 0x1e5631,
          }))
        );
        terrainGrp.add(ural1, ural2, taiga);

        // Moscow / European Plain Industrial Hub (-X) + Oil/Gas Derrick in Siberia (+X)
        const s1 = createSkyscraper(0.7, 2.15, 0.7, facadeA, 0x1e3a8a);
        s1.position.set(-3.9, 0.06, -1.2);
        const fac = createFactory(0.88);
        fac.position.set(-3.4, 0.06, 1.3);
        // Oil & Gas Derrick Tower
        const derrick = new THREE.Group();
        const dTower = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 2.2, 4),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.6, wireframe: true })
        );
        dTower.position.y = 1.1;
        const dBase = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.25, 1.1),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 })
        );
        dBase.position.y = 0.12;
        derrick.add(dTower, dBase);
        derrick.position.set(2.4, 0, -0.4);
        hubGrp.add(s1, fac, derrick);

        // Trans-Siberian Railway across full West-East axis
        const railTrack = new THREE.Mesh(
          new THREE.BoxGeometry(10.6, 0.1, 0.34),
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
        );
        railTrack.position.set(0, 0.06, 2.8);
        const cargoTrain = new THREE.Group();
        const loco = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.28, 0.26),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
        );
        cargoTrain.add(loco);
        cargoTrain.position.set(0, 0.25, 2.8);
        movingTrain = cargoTrain;
        tradeGrp.add(railTrack, cargoTrain);

        registerAnchor('region-terrain', 'Dãy U-ran & Rừng Taiga Xi-bia', 1.8, 2.4, -1.6, 10);
        registerAnchor('region-hub', 'Mát-xcơ-va & Khai thác dầu khí Tây Xi-bia', -3.4, 2.4, -1.0, 10);
        registerAnchor('region-trade', 'Đường sắt xuyên Xi-bia (Á – Âu)', 0.4, 1.1, 2.9, 10);
      } else if (preset === 'asean') {
        // ASEAN: Mainland Mekong Rice Delta + Archipelagic Volcanic Islands + East Sea / Malacca Shipping Lane + Mangroves
        const sea = new THREE.Mesh(
          new THREE.BoxGeometry(7.2, 0.22, 7.82),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        sea.position.set(2.1, -0.02, 0);
        root.add(sea);

        const paddy = new THREE.Mesh(
          new THREE.BoxGeometry(4.3, 0.08, 6.6),
          new THREE.MeshStandardMaterial({ map: createRicePaddyTexture(), roughness: 0.72 })
        );
        paddy.position.set(-3.4, 0.04, 0);
        const mg1 = createMangroveCluster(7);
        mg1.position.set(-1.3, 0.03, -2.0);
        const mg2 = createMangroveCluster(7);
        mg2.position.set(-1.3, 0.03, 2.0);

        // Archipelagic Islands (Indonesia / Philippines)
        const isl1 = new THREE.Mesh(
          new THREE.CylinderGeometry(1.3, 1.7, 0.26, 14),
          new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.85 })
        );
        isl1.position.set(3.2, 0.1, -2.0);
        const volc = createSculptedMountain(0.95, 1.45, 0x2f7d32, 0x57534e, false);
        volc.position.set(3.2, 0.2, -2.0);
        const isl2 = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.5, 0.24, 14),
          new THREE.MeshStandardMaterial({ color: 0x4ca346, roughness: 0.85 })
        );
        isl2.position.set(3.6, 0.1, 2.1);
        terrainGrp.add(paddy, mg1, mg2, isl1, volc, isl2);

        // Regional Trade Hub (Singapore / Vietnam Coastal Hub)
        const s1 = createSkyscraper(0.62, 2.15, 0.62, facadeB, 0x087f73);
        s1.position.set(-2.3, 0.08, -1.6);
        const fac = createFactory(0.8);
        fac.position.set(-3.6, 0.08, 1.6);
        hubGrp.add(s1, fac);

        // Busy East Sea / Malacca Maritime Shipping Lane
        const crane = createGantryCrane(0.84);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(-1.2, 0.08, 0.2);
        const ship = createCargoShip(0.98);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(0.8, 0.08, 0);
        movingShip = ship;
        tradeGrp.add(crane, ship);

        registerAnchor('region-terrain', 'Đông Nam Á Lục địa & Hải đảo (Rừng ngập mặn)', -3.3, 1.5, 0.4, 10);
        registerAnchor('region-hub', 'Trung tâm kinh tế & Nông nghiệp nhiệt đới', -2.3, 2.4, -1.6, 10);
        registerAnchor('region-trade', 'Hành lang Biển Đông – Eo biển Ma-lắc-ca', 1.2, 1.4, 0.4, 10);
      } else if (preset === 'eu') {
        // EU: Southern snow-capped Alps + Rhine River & Arch Bridge + Green Wind Park + Trans-European Rail + Rotterdam Port
        const alps1 = createSculptedMountain(2.1, 3.0, 0x4d7c0f, 0x64748b, true);
        alps1.position.set(-3.7, 0, 1.7);
        const alps2 = createSculptedMountain(1.8, 2.5, 0x4d7c0f, 0x64748b, true);
        alps2.position.set(-1.8, 0, 2.1);

        const rhineCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.6, 0.08, 2.2),
          new THREE.Vector3(-1.2, 0.08, 0.2),
          new THREE.Vector3(0.4, 0.08, -1.2),
          new THREE.Vector3(3.2, 0.08, -2.0),
        ]);
        const rhine = new THREE.Mesh(
          new THREE.TubeGeometry(rhineCurve, 28, 0.26, 8, false),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16 })
        );
        rhine.scale.y = 0.22;
        const bridge = createArchBridge(1.8, 0.65);
        bridge.rotation.y = 0.6;
        bridge.position.set(-0.7, 0.05, -0.3);
        terrainGrp.add(alps1, alps2, rhine, bridge);

        // Green Wind Energy Park (3 turbines) + European Sustainable City
        [
          [-3.8, -1.9],
          [-2.6, -2.3],
          [-1.5, -1.8],
        ].forEach(([wx, wz]) => {
          const wt = createWindTurbine(1.0);
          wt.group.position.set(wx, 0.04, wz);
          rotors.push(wt.rotor);
          hubGrp.add(wt.group);
        });
        const s1 = createSkyscraper(0.68, 2.1, 0.68, facadeA, 0x1d4ed8);
        s1.position.set(0.8, 0.06, -1.6);
        const s2 = createSkyscraper(0.6, 1.75, 0.6, facadeB, 0x087f73);
        s2.position.set(1.6, 0.06, -0.8);
        const ecoTrain = new THREE.Group();
        ecoTrain.add(
          new THREE.Mesh(
            new THREE.BoxGeometry(1.3, 0.22, 0.24),
            new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 })
          )
        );
        ecoTrain.position.set(0.5, 0.2, 0.9);
        movingTrain = ecoTrain;
        hubGrp.add(s1, s2, ecoTrain);

        // Rotterdam North Sea Port
        const northSea = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.24, 7.82),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        northSea.position.set(4.4, -0.02, 0);
        const crane = createGantryCrane(0.88);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(3.0, 0.08, -1.2);
        const ship = createCargoShip(0.95);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(4.2, 0.08, -1.0);
        movingShip = ship;
        tradeGrp.add(northSea, crane, ship);

        registerAnchor('region-terrain', 'Dãy An-pơ & Hành lang sông Rai-nơ', -2.6, 2.8, 1.8, 10);
        registerAnchor('region-hub', 'Điện gió chuyển đổi xanh & Thị trường chung EU', -2.0, 2.4, -1.8, 10);
        registerAnchor('region-trade', 'Cảng Rotterdam & Thương mại nội khối', 3.9, 1.6, -1.0, 10);
      } else {
        // AUSTRALIA: Red-ochre Central Outback with Uluru monolith + Solar Farm + Eastern Great Dividing Range + Sydney Port
        const uluru = new THREE.Mesh(
          new THREE.CylinderGeometry(1.35, 1.95, 1.18, 16),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.92 })
        );
        uluru.position.set(-3.1, 0.58, -0.8);
        const dividingRange = createSculptedMountain(1.65, 2.1, 0x5c8b44, 0x78716c, false);
        dividingRange.position.set(0.7, 0, -2.0);
        const solar = createSolarArray(3, 4);
        solar.position.set(-3.4, 0.04, 1.6);
        terrainGrp.add(uluru, dividingRange, solar);

        const s1 = createSkyscraper(0.66, 2.25, 0.66, facadeA, 0x0b3954);
        s1.position.set(1.7, 0.06, -0.8);
        const s2 = createSkyscraper(0.58, 1.7, 0.58, facadeB, 0xd97706);
        s2.position.set(2.4, 0.06, -0.1);
        const mineFac = createFactory(0.84);
        mineFac.position.set(-0.6, 0.06, 1.5);
        hubGrp.add(s1, s2, mineFac);

        const eastSea = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.24, 7.82),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        eastSea.position.set(4.4, -0.02, 0);
        const crane = createGantryCrane(0.86);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(3.0, 0.08, 1.1);
        const ship = createCargoShip(0.95);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(4.2, 0.08, 0.8);
        movingShip = ship;
        tradeGrp.add(eastSea, crane, ship);

        registerAnchor('region-terrain', 'Sơn nguyên Tây khô hạn & Khối đá Uluru', -3.0, 1.9, -0.8, 10);
        registerAnchor('region-hub', 'Năng lượng mặt trời, Khai khoáng & Sydney', 1.6, 2.5, -0.6, 10);
        registerAnchor('region-trade', 'Cảng xuất khẩu khoáng sản & Nông sản', 4.0, 1.5, 0.9, 10);
      }

      tagObjectGroup(terrainGrp, 'region-terrain');
      tagObjectGroup(hubGrp, 'region-hub');
      tagObjectGroup(tradeGrp, 'region-trade');
      root.add(terrainGrp, hubGrp, tradeGrp);

      animateScene = (t, dt) => {
        const s = useSimulationStore.getState();
        rotors.forEach((r) => {
          r.rotation.z -= dt * 1.85 * s.speed;
        });
        if (movingShip) {
          movingShip.position.z = Math.sin(t * 0.45 * s.speed) * 2.1;
        }
        if (movingTrain) {
          movingTrain.position.x = Math.sin(t * 0.7 * s.speed) * 2.4;
        }
      };
    } else if (activeSimId === 'vietnam-regions-12') {
      // DEDICATED DISTINCT 3D DIORAMA FOR ALL 6 VIETNAM ECONOMIC REGIONS
      const reg = vietnamRegionPreset;
      const baseColor =
        reg === 'tay-nguyen' ? 0x8f4c2c : reg === 'dnb' ? 0x7c8e67 : 0x5d9d49;
      const base = createDioramaBase(11.2, 7.6, baseColor, 0x6f4e37, 0x3b4554);
      root.add(base);

      const waterTex = createWaterRippleTexture('#0284C7', '#38BDF8');
      const landGrp = new THREE.Group();
      const econGrp = new THREE.Group();
      const sustGrp = new THREE.Group();
      let spinRotor: THREE.Group | null = null;
      let moveShip: THREE.Group | null = null;

      if (reg === 'tay-bac') {
        // TD&MN Bắc Bộ: High Hoàng Liên Sơn peaks + Terraced rice steps + Sơn La / Hòa Bình Concrete Hydroelectric Dam
        const pk = createSculptedMountain(2.5, 3.4, 0x2f7d32, 0x64748b, false);
        pk.position.set(-2.8, 0, -1.0);
        landGrp.add(pk);
        for (let step = 0; step < 5; step++) {
          const terrace = new THREE.Mesh(
            new THREE.BoxGeometry(3.8 - step * 0.45, 0.24, 2.8 - step * 0.25),
            new THREE.MeshStandardMaterial({ color: step % 2 === 0 ? 0x65a30d : 0x84cc16, roughness: 0.8 })
          );
          terrace.position.set(1.6, 0.12 + step * 0.24, 1.2);
          landGrp.add(terrace);
        }
        const dam = createConcreteDam(2.2, 1.35);
        dam.position.set(-0.2, 0.04, -1.4);
        econGrp.add(dam);
        const forest = createInstancedForest(
          Array.from({ length: 18 }, (_, i) => ({
            x: -4.2 + (i % 6) * 0.65,
            y: 0.1,
            z: 0.5 + Math.floor(i / 6) * 1.0,
            scale: 0.85,
          }))
        );
        sustGrp.add(forest);
      } else if (reg === 'dbsh') {
        // Đồng bằng sông Hồng: Red River + Concrete Flood Dike + Long Biên / Nhật Tân Bridge + Rice Delta + Hanoi–Hai Phong Hub
        const paddy = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 0.08, 6.2),
          new THREE.MeshStandardMaterial({ map: createRicePaddyTexture(), roughness: 0.72 })
        );
        paddy.position.set(-2.2, 0.04, 0);
        const redRiverCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-4.8, 0.09, -2.5),
          new THREE.Vector3(-1.4, 0.09, -0.4),
          new THREE.Vector3(1.4, 0.09, 0.3),
          new THREE.Vector3(4.6, 0.09, 0.9),
        ]);
        const redRiver = new THREE.Mesh(
          new THREE.TubeGeometry(redRiverCurve, 30, 0.34, 8, false),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.25 }) // Alluvial silt-rich Red River
        );
        redRiver.scale.y = 0.22;
        const dike = new THREE.Mesh(
          new THREE.BoxGeometry(6.8, 0.28, 0.32),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
        );
        dike.position.set(-1.1, 0.14, 0.95);
        landGrp.add(paddy, redRiver, dike);

        const facade = createTowerFacadeTexture('#0B3954', '#7DD3FC', '#FEF08A');
        const tw1 = createSkyscraper(0.76, 2.35, 0.76, facade, 0x0b3954);
        tw1.position.set(-1.1, 0.08, -1.8);
        const tw2 = createSkyscraper(0.64, 1.8, 0.64, facade, 0x087f73);
        tw2.position.set(0.0, 0.08, -2.0);
        const bridge = createArchBridge(2.1, 0.72);
        bridge.position.set(0.4, 0.06, 0.0);
        const fac = createFactory(0.84);
        fac.position.set(1.9, 0.08, -1.6);
        econGrp.add(tw1, tw2, bridge, fac);

        // Hai Phong Coastal Port (+X)
        const gulfSea = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.22, 7.62),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.18 })
        );
        gulfSea.position.set(4.45, -0.02, 0);
        root.add(gulfSea);
        const crane = createGantryCrane(0.8);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(3.2, 0.08, 1.2);
        const ship = createCargoShip(0.88);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(4.35, 0.08, 1.0);
        moveShip = ship;
        sustGrp.add(crane, ship);
      } else if (reg === 'tay-nguyen') {
        // Tây Nguyên: Stepped Red Basalt Plateau + Coffee/Pepper Plantation + Wind Turbines & Solar Park
        const plat = new THREE.Mesh(
          new THREE.BoxGeometry(6.8, 0.85, 5.4),
          new THREE.MeshStandardMaterial({ color: 0x9a4b29, roughness: 0.9 })
        );
        plat.position.set(-1.1, 0.42, 0);
        landGrp.add(plat);
        const coffee = createInstancedForest(
          Array.from({ length: 22 }, (_, i) => ({
            x: -3.8 + (i % 6) * 0.85,
            y: 0.85,
            z: -1.8 + Math.floor(i / 6) * 1.15,
            scale: 0.65,
            color: 0x15803d,
          }))
        );
        landGrp.add(coffee);
        const wt = createWindTurbine(1.1);
        wt.group.position.set(2.9, 0, -1.2);
        spinRotor = wt.rotor;
        const sol = createSolarArray(3, 3);
        sol.position.set(2.4, 0.04, 1.0);
        econGrp.add(wt.group, sol);
        sustGrp.add(createTropicalTree(1.2, 0x166534));
      } else if (reg === 'duyen-hai') {
        // BTB & DH Nam Trung Bộ: Trường Sơn Coastal Mountains + Deep-water Port + East Sea with Hoàng Sa & Trường Sa
        const coastMtn = createSculptedMountain(2.0, 2.6, 0x3f8f3a, 0x78716c, false);
        coastMtn.position.set(-3.7, 0, -0.5);
        landGrp.add(coastMtn);

        const eastSea = new THREE.Mesh(
          new THREE.BoxGeometry(6.9, 0.22, 7.62),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        eastSea.position.set(2.15, -0.02, 0);
        root.add(eastSea);

        const crane = createGantryCrane(0.88);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(-1.35, 0.06, 1.3);
        const ship = createCargoShip(0.86);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(0.1, 0.08, 1.3);
        moveShip = ship;
        econGrp.add(crane, ship);

        [
          [2.8, -1.7],
          [3.7, 1.7],
        ].forEach(([ix, iz]) => {
          const isl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.62, 0.85, 0.34, 14),
            new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.82 })
          );
          isl.position.set(ix, 0.12, iz);
          const tr = createTropicalTree(0.62, 0x16a34a);
          tr.position.set(ix, 0.28, iz);
          sustGrp.add(isl, tr);
        });
      } else if (reg === 'dnb') {
        // Đông Nam Bộ: TP.HCM Financial Skyline + High-Tech Industrial Park + Cái Mép Deep-Water Port + Offshore Oil Platform
        const facadeA = createTowerFacadeTexture('#0B3954', '#7DD3FC', '#FEF08A');
        const facadeB = createTowerFacadeTexture('#134E4A', '#99F6E4', '#FDE68A');
        const rubberForest = createInstancedForest(
          Array.from({ length: 14 }, (_, i) => ({
            x: -4.6 + (i % 4) * 0.72,
            y: 0,
            z: -2.6 + Math.floor(i / 4) * 1.4,
            scale: 0.76,
            color: 0x15803d,
          }))
        );
        landGrp.add(rubberForest);

        const tw1 = createSkyscraper(0.8, 3.05, 0.8, facadeA, 0x0b3954);
        tw1.position.set(-1.4, 0.06, -1.4);
        const tw2 = createSkyscraper(0.68, 2.4, 0.68, facadeB, 0x087f73);
        tw2.position.set(-0.3, 0.06, -1.7);
        const tw3 = createSkyscraper(0.6, 1.9, 0.6, facadeA, 0x1d4ed8);
        tw3.position.set(-1.9, 0.06, -0.3);
        const fac1 = createFactory(0.92);
        fac1.position.set(-1.7, 0.06, 1.6);
        const wh = createWarehouse(0.95);
        wh.position.set(0.4, 0.06, 1.7);
        econGrp.add(tw1, tw2, tw3, fac1, wh);

        // Deep-Water Port & Offshore Oil Platform (Thềm lục địa phía Nam)
        const southSea = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 0.24, 7.62),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.16, transparent: true, opacity: 0.92 })
        );
        southSea.position.set(3.9, -0.02, 0);
        root.add(southSea);

        const crane = createGantryCrane(0.9);
        crane.rotation.y = Math.PI / 2;
        crane.position.set(2.15, 0.08, 0.9);
        const ship = createCargoShip(0.96);
        ship.rotation.y = Math.PI / 2;
        ship.position.set(3.45, 0.08, 0.9);
        moveShip = ship;

        // Offshore Oil Rig (Bể Cửu Long)
        const rig = new THREE.Group();
        const rigDeck = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.18, 1.1),
          new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 })
        );
        rigDeck.position.y = 0.65;
        const rigMast = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 1.25, 4),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, wireframe: true })
        );
        rigMast.position.y = 1.35;
        [
          [-0.4, -0.4],
          [0.4, -0.4],
          [-0.4, 0.4],
          [0.4, 0.4],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.72, 6),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
          );
          leg.position.set(lx, 0.32, lz);
          rig.add(leg);
        });
        rig.add(rigDeck, rigMast);
        rig.position.set(4.1, 0, -2.0);
        sustGrp.add(crane, ship, rig);
      } else {
        // Đồng bằng sông Cửu Long: Canal grid + expansive rice paddies + coastal mangrove shield
        const paddy = new THREE.Mesh(
          new THREE.BoxGeometry(7.2, 0.08, 6.4),
          new THREE.MeshStandardMaterial({ map: createRicePaddyTexture(), roughness: 0.72 })
        );
        paddy.position.set(-1.5, 0.04, 0);
        landGrp.add(paddy);
        const barn = createFarmBarn(0.92);
        barn.position.set(-3.3, 0.08, -1.8);
        const trc = createTractor(1.0);
        trc.position.set(-1.2, 0.08, 1.2);
        econGrp.add(barn, trc);
        const sea = new THREE.Mesh(
          new THREE.BoxGeometry(2.7, 0.22, 7.62),
          new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.18 })
        );
        sea.position.set(4.25, -0.02, 0);
        root.add(sea);
        [-2.0, 0, 2.0].forEach((z) => {
          const mg = createMangroveCluster(7);
          mg.position.set(2.55, 0.04, z);
          sustGrp.add(mg);
        });
      }

      tagObjectGroup(landGrp, 'vn-landscape');
      tagObjectGroup(econGrp, 'vn-economy');
      tagObjectGroup(sustGrp, 'vn-sustain');
      root.add(landGrp, econGrp, sustGrp);

      registerAnchor('vn-landscape', 'Địa hình & Cảnh quan đặc trưng', -2.6, 2.5, -0.5, 10);
      registerAnchor('vn-economy', 'Thế mạnh kinh tế mũi nhọn', 0.2, 2.4, 0.5, 10);
      registerAnchor(
        'vn-sustain',
        reg === 'duyen-hai'
          ? 'Hoàng Sa – Trường Sa (Việt Nam)'
          : reg === 'dnb'
            ? 'Cảng Cái Mép & Giàn khoan dầu khí'
            : 'Sinh thái & Bảo vệ bền vững',
        3.2,
        1.45,
        0.4,
        10
      );

      animateScene = (t, dt) => {
        const s = useSimulationStore.getState();
        if (spinRotor) spinRotor.rotation.z -= dt * 1.9 * s.speed;
        if (moveShip) moveShip.position.z = -0.8 + Math.sin(t * 0.5 * s.speed) * 1.9;
      };
    }

    // =========================================================================
    // RAYCASTING FOR BIDIRECTIONAL 3D <-> 2D SELECTION
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      // Ignore orbit drag releases
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(root.children, true);
      const found = hits.find((h) => h.object.userData?.objectId);
      if (found) {
        useSimulationStore.getState().setParam('selectedObjectId', found.object.userData.objectId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // =========================================================================
    // CAPTURE EXPORT HOOK & RAF-DEFERRED RESIZE OBSERVER (NO LOOP WARNINGS)
    // =========================================================================
    if (captureRef) {
      captureRef.current = () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      };
    }

    let resizeRaf = 0;
    let curW = initW;
    let curH = initH;
    const ro = new ResizeObserver(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (!el) return;
        const w = Math.max(el.clientWidth, 260);
        const h = Math.max(el.clientHeight, 220);
        if (w === curW && h === curH) return;
        curW = w;
        curH = h;
        setViewportSize({ w, h });
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    });
    ro.observe(el);

    // =========================================================================
    // RENDER LOOP WITH CAMERA PRESET DAMPING + 3D->2D LABEL PROJECTION
    // =========================================================================
    // Animated 3D selection highlight ring synced with 2D <-> 3D selectedObjectId
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 32),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.visible = false;
    root.add(selectionRing);

    let raf = 0;
    let simTime = 0;
    let lastTime = performance.now();
    let lastLabelProjectAt = 0;
    let lastSelectedObjId: string | null = useSimulationStore.getState().selectedObjectId;
    const tempVec = new THREE.Vector3();

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = useSimulationStore.getState();

      // Bidirectional 2D -> 3D focus sync: glide camera target & highlight ring when object selection changes
      if (s.selectedObjectId !== lastSelectedObjId) {
        lastSelectedObjId = s.selectedObjectId;
        const matchedAnchor = labelAnchors.find((a) => a.id === s.selectedObjectId);
        if (matchedAnchor) {
          selectionRing.visible = true;
          selectionRing.position.set(
            matchedAnchor.position.x,
            isSpace ? matchedAnchor.position.y : 0.14,
            matchedAnchor.position.z
          );
          if (!isSpace) {
            presetGoalTarget = new THREE.Vector3(
              matchedAnchor.position.x * 0.55,
              0.4,
              matchedAnchor.position.z * 0.55
            );
            presetGoalPos = camera.position.clone();
          }
        } else {
          selectionRing.visible = false;
        }
      }
      if (selectionRing.visible && s.effectsEnabled && !s.reducedMotion) {
        const pulse = 1 + Math.sin(now * 0.006) * 0.14;
        selectionRing.scale.set(pulse, pulse, 1);
      } else if (selectionRing.visible) {
        selectionRing.scale.set(1, 1, 1);
      }

      // Live lighting, reference guides & atmosphere intensity updates (zero scene rebuild)
      const lightScale = Math.max(0.65, Math.min(1.45, s.lightingIntensity || 1));
      keyLight.intensity = baseKeyIntensity * lightScale;
      hemi.intensity = baseHemiIntensity * (0.7 + 0.3 * lightScale);
      rimLight.intensity = baseRimIntensity * (s.effectsEnabled ? lightScale : 0.65);
      renderer.toneMappingExposure = 0.92 + 0.14 * lightScale;
      referenceGroup.visible = s.showReferenceLines;

      // Check for newly triggered camera preset
      if (s.cameraPresetNonce !== lastPresetNonce) {
        lastPresetNonce = s.cameraPresetNonce;
        if (s.cameraPreset === 'top') {
          presetGoalPos = new THREE.Vector3(0.01, isSpace ? 11.2 : 12.6, 0.25);
          presetGoalTarget = defaultTarget.clone();
        } else if (s.cameraPreset === 'side') {
          presetGoalPos = new THREE.Vector3(0.2, isSpace ? 1.4 : 2.6, isSpace ? 10.6 : 11.8);
          presetGoalTarget = defaultTarget.clone();
        } else {
          presetGoalPos = defaultCamPos.clone();
          presetGoalTarget = defaultTarget.clone();
        }
      }

      // Smoothly damp toward preset or focused object until close
      if (presetGoalPos && presetGoalTarget) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, presetGoalPos.x, 6.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, presetGoalPos.y, 6.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, presetGoalPos.z, 6.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, presetGoalTarget.x, 6.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, presetGoalTarget.y, 6.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, presetGoalTarget.z, 6.5, dt);
        if (
          camera.position.distanceTo(presetGoalPos) < 0.04 &&
          controls.target.distanceTo(presetGoalTarget) < 0.04
        ) {
          camera.position.copy(presetGoalPos);
          controls.target.copy(presetGoalTarget);
          presetGoalPos = null;
          presetGoalTarget = null;
        }
      }

      controls.autoRotate = s.autoRotate && !s.reducedMotion;
      controls.autoRotateSpeed = 1.25;

      const allowMotion = s.isPlaying && !s.reducedMotion;
      if (allowMotion) {
        simTime += dt * s.speed * (s.effectsEnabled ? 1 : 0.45);
      }
      animateScene(simTime, allowMotion ? dt : 0);
      controls.update();
      renderer.render(scene, camera);

      // Throttled 3D -> 2D projected collision-free labels (~15Hz)
      if (s.showLabels && labelAnchors.length > 0 && now - lastLabelProjectAt > 65) {
        lastLabelProjectAt = now;
        const inputs: ManagedLabelInput[] = [];
        for (const anchor of labelAnchors) {
          tempVec.copy(anchor.position).project(camera);
          if (tempVec.z > 1) continue; // behind camera
          const sx = (tempVec.x * 0.5 + 0.5) * curW;
          const sy = (-tempVec.y * 0.5 + 0.5) * curH;
          if (sx < -40 || sx > curW + 40 || sy < -30 || sy > curH + 30) continue;
          inputs.push({
            id: anchor.id,
            text: anchor.text,
            anchorX: sx,
            anchorY: sy,
            group: anchor.group,
            priority: anchor.priority,
            isSelected: s.selectedObjectId === anchor.id,
          });
        }
        const resolved = resolveLabelLayout(
          inputs,
          { width: curW, height: curH, padding: 12 },
          { scale: s.labelScale, maxVisible: 6 }
        );
        setProjectedLabels(resolved);
      }

      if (isSoftwareGl) {
        setTimeout(() => {
          raf = requestAnimationFrame(renderLoop);
        }, 28);
      } else {
        raf = requestAnimationFrame(renderLoop);
      }
    };
    raf = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposeGroup(referenceGroup);
      disposeGroup(root);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [
    activeSimId,
    graphicsQuality,
    captureRef,
    spatialPlanMode,
    countryPreset,
    vietnamRegionPreset,
    endoExoStage,
    beforeAfterMode,
    windMode,
    disasterType,
    mitigationOn,
    tectonicType,
  ]);

  if (webglError) {
    return (
      <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-xl border border-[#DCE5F0] bg-[#0B3954] p-6 text-center text-white">
        <p className="max-w-md text-[15px]">{webglError}</p>
        {onFallback2D && (
          <button
            onClick={onFallback2D}
            className="mt-4 min-h-[44px] rounded-xl bg-[#0284C7] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#0369A1]"
          >
            Chuyển sang chế độ 2D
          </button>
        )}
      </div>
    );
  }

  const isSpace = SPACE_SIM_IDS.has(activeSimId);

  return (
    <div className="relative h-full min-h-[240px] w-full overflow-hidden rounded-xl border border-[#DCE5F0] bg-[#E4F0FA]">
      <div ref={containerRef} className="h-full w-full" aria-label="Khung mô phỏng 3D tương tác WebGL" />

      {/* 3D-to-2D Projected Collision-Free Interactive Labels (Zero backdrop-filter, >= 15px) */}
      {showLabels && projectedLabels.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${viewportSize.w} ${viewportSize.h}`}
            aria-hidden="true"
          >
            {projectedLabels
              .filter((l) => l.visible)
              .map((l) => (
                <g key={`ldr-${l.id}`}>
                  {l.needsLeader && (
                    <line
                      x1={l.anchorX}
                      y1={l.anchorY}
                      x2={l.x + l.width / 2}
                      y2={l.y + l.height / 2}
                      stroke={l.id === selectedObjectId ? '#F59E0B' : '#0B3954'}
                      strokeWidth={1.6}
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={l.anchorX}
                    cy={l.anchorY}
                    r={4}
                    fill={l.id === selectedObjectId ? '#F59E0B' : '#0284C7'}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                </g>
              ))}
          </svg>

          {projectedLabels
            .filter((l) => l.visible)
            .map((l) => {
              const selected = l.id === selectedObjectId;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => useSimulationStore.getState().setParam('selectedObjectId', l.id)}
                  style={{
                    left: `${Math.round(l.x)}px`,
                    top: `${Math.round(l.y)}px`,
                    fontSize: `${Math.max(15, Math.round(15 * labelScale))}px`,
                  }}
                  className={`pointer-events-auto absolute whitespace-nowrap rounded-lg border px-2.5 py-1 font-semibold leading-tight shadow-sm transition-colors ${
                    selected
                      ? 'z-20 border-[#F59E0B] bg-[#0B3954] text-white'
                      : 'z-10 border-[#0B3954]/20 bg-white/95 text-[#172B4D] hover:border-[#0284C7] hover:bg-[#EAF3FA]'
                  }`}
                >
                  {l.text}
                </button>
              );
            })}
        </div>
      )}

      {/* Subtle corner hint — solid clean surface, zero backdrop-filter over WebGL */}
      <div
        className={`pointer-events-none absolute bottom-2.5 left-3 max-w-[calc(100%-24px)] rounded-lg px-2.5 py-1 text-[15px] font-medium ${
          isSpace
            ? 'bg-[#0B3954]/90 text-sky-100'
            : 'border border-[#DCE5F0] bg-white/95 text-[#172B4D] shadow-sm'
        }`}
      >
        Kéo xoay 3D · Cuộn thu phóng · Nhấp đối tượng để xem chi tiết
      </div>
    </div>
  );
};
