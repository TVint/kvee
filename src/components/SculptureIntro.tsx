import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { KVEE_SITE, type SculptureConfig, type ThemeMode } from '../data/kvee';
import { KveeLogo } from './KveeLogo';

interface SculptureIntroProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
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
  try {
    const saved = window.localStorage.getItem(SCULPTURE_STORAGE_KEY);
    if (saved && KVEE_SITE.sculptures.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return KVEE_SITE.sculptures[0].id;
}

/**
 * Generates refined, subtly grained mahogany wood albedo + gentle bump textures.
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

      // Subtle, refined straight mahogany grain (less pronounced than raw oak)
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

      // Gentle low-contrast height variation
      const woodVal = Math.min(
        1,
        Math.max(0, 0.28 + softRing * 0.44 + fineFiber * 0.18 + microPore * 0.08)
      );

      // Rich reddish-brown mahogany palette (deep mahogany veins -> warm satin mahogany)
      const r = Math.round(74 + woodVal * 82);
      const g = Math.round(25 + woodVal * 38);
      const b = Math.round(18 + woodVal * 26);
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
 * Generates porous volcanic pumice stone albedo + deep pitted bump textures
 * matching dolmen3D_1.jpg and dolmen3D_2.jpg.
 */
function createPumiceTextures() {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base mineral pumice off-white/pale-grey
  aCtx.fillStyle = '#dde2df';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#e0e0e0';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic PRNG for repeatable volcanic pore field
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Subtle mineral tone variation patches
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 24;
    const shade = Math.round(205 + rand() * 32);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade}, 0.22)`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Draw thousands of volcanic pores (tiled seamlessly across edges)
  const drawPore = (cx: number, cy: number, radius: number, depth: number) => {
    const dark = Math.round(38 + (1 - depth) * 78);
    const bumpVal = Math.round(18 + (1 - depth) * 90);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * size;
        const py = cy + oy * size;
        if (px + radius < 0 || px - radius > size || py + radius < 0 || py - radius > size) {
          continue;
        }
        // Slight mineral rim highlight
        aCtx.fillStyle = 'rgba(242, 245, 243, 0.5)';
        aCtx.beginPath();
        aCtx.arc(px - radius * 0.15, py - radius * 0.15, radius * 1.15, 0, Math.PI * 2);
        aCtx.fill();

        // Dark porous cavity
        aCtx.fillStyle = `rgb(${dark}, ${dark + 3}, ${dark + 2})`;
        aCtx.beginPath();
        aCtx.arc(px, py, radius, 0, Math.PI * 2);
        aCtx.fill();

        // Deep bump pit
        bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
        bCtx.beginPath();
        bCtx.arc(px, py, radius * 1.05, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  };

  // Fine micro-pores
  for (let i = 0; i < 2800; i++) {
    drawPore(rand() * size, rand() * size, 0.7 + rand() * 1.4, 0.45 + rand() * 0.45);
  }
  // Medium volcanic vesicles
  for (let i = 0; i < 650; i++) {
    drawPore(rand() * size, rand() * size, 1.8 + rand() * 2.2, 0.65 + rand() * 0.35);
  }
  // Occasional larger craters
  for (let i = 0; i < 110; i++) {
    drawPore(rand() * size, rand() * size, 3.4 + rand() * 2.6, 0.8 + rand() * 0.2);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2.4, 2.4);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.4, 2.4);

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

function getMeshMaterialKind(
  mesh: THREE.Mesh,
  style: SculptureConfig['materialStyle']
): 'wood' | 'metal' | 'pumice' {
  if (style === 'pumice') return 'pumice';
  if (style === 'wood') return 'wood';
  const name = mesh.name.toLowerCase();
  if (name.includes('wood') || name.includes('plinth') || name.includes('base')) {
    return 'wood';
  }
  return 'metal';
}

export function SculptureIntro({
  theme,
  onToggleTheme,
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
    refs.scene.background = new THREE.Color(isDark ? 0x0a0a0a : 0xf4f4f0);

    refs.ambient.color.setHex(0xf4f4f0);
    refs.ambient.intensity = isDark ? 0.55 : 0.85;

    refs.keyLight.color.setHex(0xf4f4f0);
    refs.keyLight.intensity = isDark ? 2.4 : 1.75;

    refs.fillLight.color.setHex(0xf4f4f0);
    refs.fillLight.intensity = isDark ? 1.15 : 0.9;

    refs.rimLight.color.setHex(0xf4f4f0);
    refs.rimLight.intensity = isDark ? 1.85 : 0.85;

    const profileWoodTint = isDark ? 0xd89c86 : 0xb4735e;
    const plinthWoodTint = isDark ? 0xcf8e78 : 0xa86752;
    const woodEmissive = isDark ? 0x160704 : 0x080201;

    const metalTint = isDark ? 0xdde0e6 : 0xb4b8c0;
    const metalEmissive = isDark ? 0x101216 : 0x050608;

    const pumiceTint = isDark ? 0xe8ecea : 0xcdd2cf;
    const pumiceEmissive = isDark ? 0x0c0d0d : 0x020202;

    refs.meshes.forEach((mesh, idx) => {
      const mat = mesh.material;
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;

      const kind = getMeshMaterialKind(mesh, refs.materialStyle);
      if (kind === 'wood') {
        mat.color.setHex(
          refs.materialStyle === 'wood' && idx === 0 ? profileWoodTint : plinthWoodTint
        );
        mat.emissive.setHex(woodEmissive);
        mat.metalness = 0.06;
        mat.roughness = isDark ? 0.66 : 0.72;
        mat.bumpScale = isDark ? 0.028 : 0.024;
        mat.envMapIntensity = 0.32;
      } else if (kind === 'pumice') {
        mat.color.setHex(pumiceTint);
        mat.emissive.setHex(pumiceEmissive);
        mat.metalness = 0.02;
        mat.roughness = 0.94;
        mat.bumpScale = isDark ? 0.11 : 0.095;
        mat.envMapIntensity = 0.18;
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
    scene.background = new THREE.Color(themeRef.current === 'dark' ? 0x0a0a0a : 0xf4f4f0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 100);
    camera.position.set(0.35, 0.22, 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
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
    controls.maxDistance = 8.5;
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
    const pumiceTextures = createPumiceTextures();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    woodTextures.albedoMap.anisotropy = maxAniso;
    woodTextures.bumpMap.anisotropy = maxAniso;
    metalTextures.albedoMap.anisotropy = maxAniso;
    metalTextures.roughnessMap.anisotropy = maxAniso;
    pumiceTextures.albedoMap.anisotropy = maxAniso;
    pumiceTextures.bumpMap.anisotropy = maxAniso;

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
                color: 0xd89c86,
                map: woodTextures.albedoMap,
                bumpMap: woodTextures.bumpMap,
                bumpScale: 0.028,
                roughnessMap: woodTextures.bumpMap,
                metalness: 0.06,
                roughness: 0.66,
                envMapIntensity: 0.32,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 1,
              });
            } else if (kind === 'pumice') {
              obj.material = new THREE.MeshStandardMaterial({
                color: 0xe8ecea,
                map: pumiceTextures.albedoMap,
                bumpMap: pumiceTextures.bumpMap,
                bumpScale: 0.11,
                roughnessMap: pumiceTextures.bumpMap,
                metalness: 0.02,
                roughness: 0.94,
                envMapIntensity: 0.18,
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
      pumiceTextures.albedoMap.dispose();
      pumiceTextures.bumpMap.dispose();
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
        <button
          type="button"
          className="top-bar__action-btn mono"
          onClick={onToggleTheme}
          aria-label="Toggle Dark and Light theme"
        >
          {theme === 'dark' ? 'LIGHT' : 'DARK'}
        </button>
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
