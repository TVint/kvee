import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { KVEE_SITE, type SculptureConfig, type ThemeMode } from '../data/kvee';
import { KveeLogo } from './KveeLogo';
import { kveeAudio } from '../audio/kveeAudio';

interface SculptureIntroProps {
  theme: ThemeMode;
  musicPlaying: boolean;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onComplete: () => void;
}

interface MultiMeshBurstItem {
  mesh: THREE.Mesh;
  originPos: THREE.Vector3;
  originRot: THREE.Euler;
  velocity: THREE.Vector3;
  rotSpeed: THREE.Vector3;
}

interface TriangleBurstMeshData {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  triCentroids: Float32Array;
  triVelocities: Float32Array;
  triSpinAxes: Float32Array;
  triSpinSpeeds: Float32Array;
  triCount: number;
}

const CLICK_DRAG_THRESHOLD_PX = 5;
const EXPLOSION_DURATION_SEC = 1.05;
const SCULPTURE_STORAGE_KEY = 'kvee_selected_intro_sculpture';

function getInitialSculptureId(): string {
  return KVEE_SITE.sculptures[0].id;
}

/**
 * Generates refined dark walnut wood albedo + gentle bump textures.
 */
function createWoodTextures() {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;

      // Refined subtle dark walnut grain
      const warp1 = Math.sin(ny * Math.PI * 2 + Math.sin(nx * Math.PI * 2) * 0.5) * 0.12;
      const ringPhase = (nx * 9.5 + warp1) * Math.PI * 2;
      const rings = 0.5 + 0.5 * Math.sin(ringPhase);
      const softRing = 0.35 + 0.65 * Math.pow(rings, 0.85);

      const fineFiber =
        0.5 +
        0.5 *
          Math.sin(
            (nx * 74 + Math.sin(ny * Math.PI * 4) * 0.7 + hash(x >> 2, y >> 3) * 0.18) *
              Math.PI
          );
      const microPore = hash(x, y >> 2);

      const woodVal = Math.min(
        1,
        Math.max(0, 0.28 + softRing * 0.44 + fineFiber * 0.18 + microPore * 0.08)
      );

      // Deep dark walnut brown palette
      const r = Math.round(38 + woodVal * 72);
      const g = Math.round(23 + woodVal * 44);
      const b = Math.round(13 + woodVal * 25);
      const bLum = Math.round((0.35 + woodVal * 0.45) * 255);

      const idx = (y * size + x) * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;

      bImg.data[idx] = bLum;
      bImg.data[idx + 1] = bLum;
      bImg.data[idx + 2] = bLum;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(1.4, 1.4);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.4, 1.4);

  return { albedoMap, bumpMap };
}

/**
 * Generates procedural brushed burnished silver/steel textures for metallic sculpture bodies.
 */
function createBrushedMetalTextures() {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 91.7 + y * 243.1) * 43758.5453123;
    return s - Math.floor(s);
  };

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    const rowStreak = hash(17, y);
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      // Subtle forged/burnished patina mottling + directional micro-brushing
      const patina =
        0.5 +
        0.5 *
          Math.sin(nx * Math.PI * 5 + Math.cos(ny * Math.PI * 4) * 1.3) *
          Math.cos(ny * Math.PI * 3);
      const microBrush = hash(x >> 3, y) * 0.55 + rowStreak * 0.45;
      const val = Math.min(1, Math.max(0, 0.55 + (patina - 0.5) * 0.28 + (microBrush - 0.5) * 0.22));

      // Cool burnished silver tones
      const r = Math.round(145 + val * 96);
      const g = Math.round(148 + val * 96);
      const b = Math.round(154 + val * 94);
      const rough = Math.round((0.28 + (1 - val) * 0.42) * 255);

      const idx = (y * size + x) * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;

      bImg.data[idx] = rough;
      bImg.data[idx + 1] = rough;
      bImg.data[idx + 2] = rough;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2.0, 2.0);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(bumpCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2.0, 2.0);

  return { albedoMap, roughnessMap };
}

/**
 * Generates clean box-projected UVs when a loaded GLB mesh lacks UV coordinates.
 */
function ensureBoxUVs(geometry: THREE.BufferGeometry) {
  if (geometry.getAttribute('uv')) return;
  const pos = geometry.getAttribute('position');
  if (!pos) return;

  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }
  const norm = geometry.getAttribute('normal');
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(norm.getX(i));
    const ay = Math.abs(norm.getY(i));
    const az = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ax >= ay && ax >= az) {
      u = z * 0.85;
      v = y * 0.85;
    } else if (ay >= ax && ay >= az) {
      u = x * 0.85;
      v = z * 0.85;
    } else {
      u = x * 0.85;
      v = y * 0.85;
    }

    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

/**
 * Draws the exact official KVEE logo paths (from public/assets/logo.svg, viewBox 450x188)
 * onto a 2D canvas context.
 */
function drawKveeLogoPath(ctx: CanvasRenderingContext2D) {
  const poly1: [number, number][] = [
    [65.5, 94.65],
    [88.49, 64],
    [130.07, 64],
    [103.18, 97.65],
    [140.06, 155],
    [184.88, 155],
    [140.15, 64],
    [179.46, 64],
    [196.34, 115],
    [213.42, 64],
    [250.1, 64],
    [213.44, 155.26],
    [321.5, 155.14],
    [321.5, 128],
    [259.5, 128],
    [259.5, 103],
    [321.5, 103],
    [321.5, 88],
    [260.5, 88],
    [260.5, 64],
    [321.5, 64],
    [321.5, 33],
    [65.5, 33],
  ];
  const poly2: [number, number][] = [
    [67.5, 134.55],
    [67.5, 155],
    [103.39, 155],
    [81.21, 120.93],
  ];

  ctx.beginPath();
  poly1.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  poly2.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(348.5, 68, 48, 17);
  ctx.fillRect(348.5, 103, 48, 24);
}

/**
 * Generates fire-branded (pyrography) KVEE logo textures:
 * - Soft toasted scorch halo around the mark
 * - Deep charred carbon core inside the exact logo geometry
 * - Recessed negative bump map for realistic burned-in depth under grazing light
 */
function createFireBrandTextures() {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  bCtx.fillStyle = '#e8e8e8';
  bCtx.fillRect(0, 0, width, height);

  const scale = 1.85;
  const offsetX = (width - 450 * scale) * 0.5;
  const offsetY = (height - 188 * scale) * 0.5;

  // 1. Wide warm toasted scorch halo
  cCtx.save();
  cCtx.translate(offsetX, offsetY);
  cCtx.scale(scale, scale);
  cCtx.filter = 'blur(14px)';
  cCtx.fillStyle = 'rgba(42, 16, 5, 0.72)';
  drawKveeLogoPath(cCtx);
  cCtx.restore();

  // 2. Tighter dark burn rim
  cCtx.save();
  cCtx.translate(offsetX, offsetY);
  cCtx.scale(scale, scale);
  cCtx.filter = 'blur(5px)';
  cCtx.fillStyle = 'rgba(20, 8, 2, 0.9)';
  drawKveeLogoPath(cCtx);
  cCtx.restore();

  // 3. Crisp deep charred carbon brand core
  cCtx.save();
  cCtx.translate(offsetX, offsetY);
  cCtx.scale(scale, scale);
  cCtx.filter = 'blur(0.8px)';
  cCtx.fillStyle = 'rgba(8, 3, 1, 0.96)';
  drawKveeLogoPath(cCtx);
  cCtx.restore();

  // 4. Recessed pyrography bump groove
  bCtx.save();
  bCtx.translate(offsetX, offsetY);
  bCtx.scale(scale, scale);
  bCtx.filter = 'blur(2.5px)';
  bCtx.fillStyle = '#141414';
  drawKveeLogoPath(bCtx);
  bCtx.restore();

  const albedoMap = new THREE.CanvasTexture(colorCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  return { albedoMap, bumpMap };
}

function getMeshMaterialKind(
  mesh: THREE.Mesh,
  style: SculptureConfig['materialStyle']
): 'wood' | 'metal' | 'brand' {
  if (mesh.name === 'KveeFireBrand') return 'brand';
  if (style === 'wood') return 'wood';
  const name = mesh.name.toLowerCase();
  if (name.includes('wood') || name.includes('plinth') || name.includes('base')) {
    return 'wood';
  }
  return 'metal';
}

export function SculptureIntro({
  theme,
  musicPlaying,
  onToggleTheme,
  onToggleAudio,
  onComplete,
}: SculptureIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>(getInitialSculptureId);
  const [status, setStatus] = useState<'loading' | 'ready' | 'exploding' | 'error'>('loading');
  const [isExiting, setIsExiting] = useState(false);

  const selectedSculpture =
    KVEE_SITE.sculptures.find((s) => s.id === selectedId) ?? KVEE_SITE.sculptures[0];

  const themeRef = useRef<ThemeMode>(theme);
  const triggerExplosionRef = useRef<(() => void) | null>(null);
  const sceneRefs = useRef<{
    scene: THREE.Scene;
    ambient: THREE.AmbientLight;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    meshes: THREE.Mesh[];
    materialStyle: SculptureConfig['materialStyle'];
  } | null>(null);

  const handleSelectSculpture = (id: string) => {
    if (status === 'exploding' || id === selectedId) return;
    kveeAudio.playSectionClick();
    setSelectedId(id);
    try {
      window.localStorage.setItem(SCULPTURE_STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  };

  const applyThemeToScene = (mode: ThemeMode) => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const isDark = mode === 'dark';
    refs.scene.background = null;

    refs.ambient.color.setHex(0xf4f4f0);
    refs.ambient.intensity = isDark ? 0.55 : 0.85;

    refs.keyLight.color.setHex(0xf4f4f0);
    refs.keyLight.intensity = isDark ? 2.4 : 1.75;

    refs.fillLight.color.setHex(0xf4f4f0);
    refs.fillLight.intensity = isDark ? 1.15 : 0.9;

    refs.rimLight.color.setHex(0xf4f4f0);
    refs.rimLight.intensity = isDark ? 1.85 : 0.85;

    const profileWoodTint = isDark ? 0xc29a76 : 0x8a6544;
    const plinthWoodTint = isDark ? 0xb88c66 : 0x7e5838;
    const woodEmissive = isDark ? 0x120a04 : 0x060301;

    const metalTint = isDark ? 0xdde0e6 : 0xb4b8c0;
    const metalEmissive = isDark ? 0x101216 : 0x050608;

    refs.meshes.forEach((mesh, idx) => {
      const mat = mesh.material;
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;

      const kind = getMeshMaterialKind(mesh, refs.materialStyle);
      if (kind === 'brand') {
        mat.color.setHex(0xffffff);
        mat.emissive.setHex(0x000000);
        mat.metalness = 0.0;
        mat.roughness = 0.96;
        mat.bumpScale = 0.08;
        mat.envMapIntensity = 0.08;
      } else if (kind === 'wood') {
        mat.color.setHex(
          refs.materialStyle === 'wood' && idx === 0 ? profileWoodTint : plinthWoodTint
        );
        mat.emissive.setHex(woodEmissive);
        mat.metalness = 0.06;
        mat.roughness = isDark ? 0.68 : 0.74;
        mat.bumpScale = isDark ? 0.032 : 0.028;
        mat.envMapIntensity = 0.3;
      } else {
        mat.color.setHex(metalTint);
        mat.emissive.setHex(metalEmissive);
        mat.metalness = 0.9;
        mat.roughness = isDark ? 0.24 : 0.28;
        mat.bumpScale = 0.018;
        mat.envMapIntensity = isDark ? 1.35 : 1.1;
      }
      mat.needsUpdate = true;
    });
  };

  useEffect(() => {
    themeRef.current = theme;
    applyThemeToScene(theme);
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    setStatus('loading');
    setIsExiting(false);

    const scene = new THREE.Scene();
    scene.background = null;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 100);
    // Start at minimum zoom (widest framing) so the user can zoom in to inspect details
    camera.position.set(0.6, 0.35, 7.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    // Subtle gallery environment reflection map so burnished metal catches crisp highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.2;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.15;

    const ambient = new THREE.AmbientLight(0xf4f4f0, 0.55);
    const keyLight = new THREE.DirectionalLight(0xf4f4f0, 2.4);
    keyLight.position.set(3.5, 5.0, 4.5);

    const fillLight = new THREE.DirectionalLight(0xf4f4f0, 1.15);
    fillLight.position.set(-4.0, 1.5, 2.5);

    const rimLight = new THREE.DirectionalLight(0xf4f4f0, 1.85);
    rimLight.position.set(0.0, 3.0, -5.0);

    scene.add(ambient, keyLight, fillLight, rimLight);

    const pivotGroup = new THREE.Group();
    scene.add(pivotGroup);

    const woodTextures = createWoodTextures();
    const metalTextures = createBrushedMetalTextures();
    const fireBrandTextures = createFireBrandTextures();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    woodTextures.albedoMap.anisotropy = maxAniso;
    woodTextures.bumpMap.anisotropy = maxAniso;
    metalTextures.albedoMap.anisotropy = maxAniso;
    metalTextures.roughnessMap.anisotropy = maxAniso;
    fireBrandTextures.albedoMap.anisotropy = maxAniso;
    fireBrandTextures.bumpMap.anisotropy = maxAniso;

    let loadedMeshes: THREE.Mesh[] = [];
    let multiMeshBurst: MultiMeshBurstItem[] = [];
    let triangleBursts: TriangleBurstMeshData[] = [];
    let isExploding = false;
    let explosionElapsed = 0;
    let baseModelScale = 1;
    let rawMaxDim = 1;

    const computeViewportScale = (w: number, h: number, maxDim: number) => {
      const aspect = w / Math.max(h, 1);
      const targetVisualSize = aspect < 0.85 ? 1.9 : aspect < 1.2 ? 2.2 : 2.45;
      return maxDim > 0 ? targetVisualSize / maxDim : 1;
    };

    const prepareTriangleBurst = (mesh: THREE.Mesh): TriangleBurstMeshData => {
      const nonIndexed = mesh.geometry.index
        ? mesh.geometry.toNonIndexed()
        : mesh.geometry.clone();
      nonIndexed.computeVertexNormals();
      mesh.geometry.dispose();
      mesh.geometry = nonIndexed;

      const posAttr = nonIndexed.getAttribute('position') as THREE.BufferAttribute;
      const basePositions = new Float32Array(posAttr.array);
      const triCount = Math.floor(posAttr.count / 3);
      const triCentroids = new Float32Array(triCount * 3);
      const triVelocities = new Float32Array(triCount * 3);
      const triSpinAxes = new Float32Array(triCount * 3);
      const triSpinSpeeds = new Float32Array(triCount);

      const vA = new THREE.Vector3();
      const vB = new THREE.Vector3();
      const vC = new THREE.Vector3();
      const centroid = new THREE.Vector3();
      const dir = new THREE.Vector3();
      const axis = new THREE.Vector3();

      for (let t = 0; t < triCount; t++) {
        const i = t * 9;
        vA.set(basePositions[i], basePositions[i + 1], basePositions[i + 2]);
        vB.set(basePositions[i + 3], basePositions[i + 4], basePositions[i + 5]);
        vC.set(basePositions[i + 6], basePositions[i + 7], basePositions[i + 8]);

        centroid.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
        triCentroids[t * 3] = centroid.x;
        triCentroids[t * 3 + 1] = centroid.y;
        triCentroids[t * 3 + 2] = centroid.z;

        dir.copy(centroid);
        if (dir.lengthSq() < 0.0001) {
          dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
        }
        dir.normalize();
        const speed = 1.6 + Math.random() * 2.8;
        triVelocities[t * 3] = (dir.x + (Math.random() - 0.5) * 0.45) * speed;
        triVelocities[t * 3 + 1] = (dir.y + (Math.random() - 0.5) * 0.45) * speed;
        triVelocities[t * 3 + 2] = (dir.z + (Math.random() - 0.5) * 0.45) * speed;

        axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        triSpinAxes[t * 3] = axis.x;
        triSpinAxes[t * 3 + 1] = axis.y;
        triSpinAxes[t * 3 + 2] = axis.z;
        triSpinSpeeds[t] = (Math.random() > 0.5 ? 1 : -1) * (2.5 + Math.random() * 5.0);
      }

      return {
        mesh,
        basePositions,
        triCentroids,
        triVelocities,
        triSpinAxes,
        triSpinSpeeds,
        triCount,
      };
    };

    const prepareMultiMeshBurst = (meshes: THREE.Mesh[]): MultiMeshBurstItem[] => {
      return meshes.map((mesh) => {
        const box = new THREE.Box3().setFromObject(mesh);
        const center = box.getCenter(new THREE.Vector3());
        const dir =
          center.lengthSq() > 0.0001
            ? center.clone().normalize()
            : new THREE.Vector3(Math.random() - 0.5, 0.5, Math.random() - 0.5).normalize();

        const speed = 2.2 + Math.random() * 2.6;
        return {
          mesh,
          originPos: mesh.position.clone(),
          originRot: mesh.rotation.clone(),
          velocity: new THREE.Vector3(
            (dir.x + (Math.random() - 0.5) * 0.6) * speed,
            (dir.y + (Math.random() - 0.5) * 0.5) * speed,
            (dir.z + (Math.random() - 0.5) * 0.6) * speed
          ),
          rotSpeed: new THREE.Vector3(
            (Math.random() - 0.5) * 5.2,
            (Math.random() - 0.5) * 5.2,
            (Math.random() - 0.5) * 5.2
          ),
        };
      });
    };

    const startExplosion = () => {
      if (isExploding) return;
      isExploding = true;
      explosionElapsed = 0;
      controls.autoRotate = false;
      controls.enabled = false;
      kveeAudio.playExplodeSfx();
      setStatus('exploding');
    };

    triggerExplosionRef.current = startExplosion;

    const loader = new GLTFLoader();
    loader.load(
      selectedSculpture.modelPath,
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        const meshes: THREE.Mesh[] = [];

        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            ensureBoxUVs(obj.geometry);
            const kind = getMeshMaterialKind(obj, selectedSculpture.materialStyle);

            if (kind === 'wood') {
              obj.material = new THREE.MeshStandardMaterial({
                color: 0xc29a76,
                map: woodTextures.albedoMap,
                bumpMap: woodTextures.bumpMap,
                bumpScale: 0.032,
                roughnessMap: woodTextures.bumpMap,
                metalness: 0.06,
                roughness: 0.68,
                envMapIntensity: 0.3,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 1,
              });
            } else {
              obj.material = new THREE.MeshStandardMaterial({
                color: 0xdde0e6,
                map: metalTextures.albedoMap,
                bumpMap: metalTextures.roughnessMap,
                bumpScale: 0.018,
                roughnessMap: metalTextures.roughnessMap,
                metalness: 0.9,
                roughness: 0.24,
                envMapIntensity: 1.35,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 1,
              });
            }
            meshes.push(obj);
          }
        });

        // Automatic Box3 centering & viewport-aware scale normalization
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        rawMaxDim = Math.max(size.x, size.y, size.z, 0.001);

        // Stamp fire-branded KVEE logo directly onto the underside of the wooden base
        const baseWoodMesh =
          meshes.find((m) => {
            const n = m.name.toLowerCase();
            return n.includes('pedestalcore') || n.includes('baseplinth') || n.includes('plinth');
          }) ?? meshes[meshes.length - 1];

        if (baseWoodMesh) {
          const baseBox = new THREE.Box3().setFromObject(baseWoodMesh);
          const baseSize = baseBox.getSize(new THREE.Vector3());
          const baseCenter = baseBox.getCenter(new THREE.Vector3());
          const brandW = Math.min(baseSize.x * 0.62, baseSize.z * 1.15);
          const brandH = brandW * (512 / 1024);

          const brandGeo = new THREE.PlaneGeometry(brandW, brandH);
          const brandMat = new THREE.MeshStandardMaterial({
            map: fireBrandTextures.albedoMap,
            bumpMap: fireBrandTextures.bumpMap,
            bumpScale: 0.08,
            metalness: 0.0,
            roughness: 0.96,
            envMapIntensity: 0.08,
            transparent: true,
            opacity: 1,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
            side: THREE.FrontSide,
          });
          const brandMesh = new THREE.Mesh(brandGeo, brandMat);
          brandMesh.name = 'KveeFireBrand';
          // Face downward (+PI/2 around X) flush against the underside of the wooden base
          brandMesh.rotation.x = Math.PI / 2;
          brandMesh.position.set(baseCenter.x, baseBox.min.y - 0.0025, baseCenter.z);
          root.add(brandMesh);
          meshes.push(brandMesh);
        }

        root.position.sub(center);
        baseModelScale = computeViewportScale(
          container.clientWidth || window.innerWidth,
          container.clientHeight || window.innerHeight,
          rawMaxDim
        );
        pivotGroup.scale.setScalar(baseModelScale);
        pivotGroup.add(root);

        loadedMeshes = meshes;

        // Use triangle burst for single-mesh or few-mesh models (<= 4), radial burst for rich multi-mesh models
        if (meshes.length <= 4) {
          triangleBursts = meshes.map((m) => prepareTriangleBurst(m));
          multiMeshBurst = [];
        } else {
          multiMeshBurst = prepareMultiMeshBurst(meshes);
          triangleBursts = [];
        }

        sceneRefs.current = {
          scene,
          ambient,
          keyLight,
          fillLight,
          rimLight,
          meshes: loadedMeshes,
          materialStyle: selectedSculpture.materialStyle,
        };
        applyThemeToScene(themeRef.current);
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) {
          setStatus('error');
        }
      }
    );

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let maxPointerDrift = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      maxPointerDrift = 0;
      controls.autoRotate = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > maxPointerDrift) {
        maxPointerDrift = dist;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const finalDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      const totalDrift = Math.max(maxPointerDrift, finalDist);
      pointerDownPos = null;

      if (totalDrift < CLICK_DRAG_THRESHOLD_PX && loadedMeshes.length > 0 && !isExploding) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(loadedMeshes, false);
        if (hits.length > 0) {
          startExplosion();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      baseModelScale = computeViewportScale(w, h, rawMaxDim);
      pivotGroup.scale.setScalar(baseModelScale);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const tmpVert = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();
    const tmpAxis = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    let completedNotified = false;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);

      if (isExploding) {
        explosionElapsed += dt;
        const t = Math.min(explosionElapsed / EXPLOSION_DURATION_SEC, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const fade = Math.max(0, 1 - Math.pow(t, 1.8));

        if (triangleBursts.length > 0) {
          for (const burst of triangleBursts) {
            const {
              mesh,
              basePositions,
              triCentroids,
              triVelocities,
              triSpinAxes,
              triSpinSpeeds,
              triCount,
            } = burst;
            const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;

            for (let i = 0; i < triCount; i++) {
              const cIdx = i * 3;
              tmpCenter.set(triCentroids[cIdx], triCentroids[cIdx + 1], triCentroids[cIdx + 2]);
              tmpAxis.set(triSpinAxes[cIdx], triSpinAxes[cIdx + 1], triSpinAxes[cIdx + 2]);
              tmpQuat.setFromAxisAngle(tmpAxis, triSpinSpeeds[i] * eased);

              const dx = triVelocities[cIdx] * eased;
              const dy = triVelocities[cIdx + 1] * eased;
              const dz = triVelocities[cIdx + 2] * eased;

              for (let v = 0; v < 3; v++) {
                const pIdx = i * 9 + v * 3;
                tmpVert
                  .set(basePositions[pIdx], basePositions[pIdx + 1], basePositions[pIdx + 2])
                  .sub(tmpCenter)
                  .applyQuaternion(tmpQuat)
                  .add(tmpCenter);
                arr[pIdx] = tmpVert.x + dx;
                arr[pIdx + 1] = tmpVert.y + dy;
                arr[pIdx + 2] = tmpVert.z + dz;
              }
            }
            posAttr.needsUpdate = true;
            if (mesh.material instanceof THREE.MeshStandardMaterial) {
              mesh.material.opacity = fade;
            }
          }
        } else {
          for (const item of multiMeshBurst) {
            item.mesh.position.set(
              item.originPos.x + item.velocity.x * eased,
              item.originPos.y + item.velocity.y * eased,
              item.originPos.z + item.velocity.z * eased
            );
            item.mesh.rotation.set(
              item.originRot.x + item.rotSpeed.x * eased,
              item.originRot.y + item.rotSpeed.y * eased,
              item.originRot.z + item.rotSpeed.z * eased
            );
            if (item.mesh.material instanceof THREE.MeshStandardMaterial) {
              item.mesh.material.opacity = fade;
            }
          }
        }

        if (t >= 0.72 && !isExiting) {
          setIsExiting(true);
        }

        if (t >= 1 && !completedNotified) {
          completedNotified = true;
          onComplete();
        }
      } else {
        controls.update();
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      loadedMeshes.forEach((m) => {
        m.geometry.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material.dispose();
        }
      });
      woodTextures.albedoMap.dispose();
      woodTextures.bumpMap.dispose();
      metalTextures.albedoMap.dispose();
      metalTextures.roughnessMap.dispose();
      fireBrandTextures.albedoMap.dispose();
      fireBrandTextures.bumpMap.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, [onComplete, selectedSculpture.modelPath, selectedSculpture.materialStyle]);

  return (
    <section
      className={`sculpture-intro ${isExiting ? 'sculpture-intro--exiting' : ''}`}
      aria-label="KVEE 3D Sculpture Introduction"
    >
      <div className="sculpture-intro__bg" aria-hidden="true" />
      <header className="sculpture-intro__hud-top">
        <div className="top-bar__brand" style={{ pointerEvents: 'none' }}>
          <KveeLogo height={20} />
        </div>
        <div className="sculpture-intro__switcher" role="tablist" aria-label="Scegli installazione 3D">
          {KVEE_SITE.sculptures.map((sc) => {
            const active = sc.id === selectedSculpture.id;
            return (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={active}
                className="sculpture-intro__switch-btn mono"
                data-active={active}
                disabled={status === 'exploding'}
                onClick={() => handleSelectSculpture(sc.id)}
              >
                {sc.label}
              </button>
            );
          })}
        </div>
        <div className="top-bar__actions">
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={onToggleAudio}
            aria-label={musicPlaying ? 'Disattiva musica jazz' : 'Attiva musica jazz'}
          >
            {musicPlaying ? '♪ ON' : '♪ OFF'}
          </button>
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={onToggleTheme}
            aria-label="Toggle Dark and Light theme"
          >
            {theme === 'dark' ? 'LIGHT' : 'DARK'}
          </button>
        </div>
      </header>

      <div ref={containerRef} className="sculpture-intro__canvas-wrap">
        {status === 'loading' && (
          <div
            className="mono"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              letterSpacing: '0.16em',
              pointerEvents: 'none',
            }}
          >
            LOADING 3D SCULPTURE...
          </div>
        )}
        {status === 'error' && (
          <div
            className="mono"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              fontSize: '12px',
              letterSpacing: '0.14em',
            }}
          >
            <span>UNABLE TO LOAD {selectedSculpture.modelPath}</span>
            <button type="button" className="masthead__btn mono" onClick={onComplete}>
              {KVEE_SITE.intro.skipLabel}
            </button>
          </div>
        )}
        {status === 'ready' && (
          <div className="sculpture-intro__cta-wrap">
            <button
              type="button"
              className="sculpture-intro__cta mono"
              onClick={() => triggerExplosionRef.current?.()}
              aria-label={`Explode ${selectedSculpture.title} and enter archive`}
            >
              <span className="sculpture-intro__cta-label">EXPLODE</span>
              <span className="sculpture-intro__cta-sub" aria-hidden="true">
                {selectedSculpture.title} ↗
              </span>
            </button>
          </div>
        )}
      </div>

      <footer className="sculpture-intro__hud-bottom mono">
        <div className="sculpture-intro__hint">
          <span>{KVEE_SITE.intro.dragHint}</span>
          <span className="sculpture-intro__hint-secondary">/</span>
          <span className="sculpture-intro__hint-secondary">{selectedSculpture.subtitle}</span>
        </div>
        <button type="button" className="sculpture-intro__btn" onClick={onComplete}>
          {KVEE_SITE.intro.skipLabel}
        </button>
      </footer>
    </section>
  );
}
