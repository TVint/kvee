import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { KVEE_SITE, type IntroMaterialId, type ThemeMode } from '../data/kvee';
import { KveeLogo } from './KveeLogo';
import { kveeAudio } from '../audio/kveeAudio';

interface SculptureIntroProps {
  theme: ThemeMode;
  musicPlaying: boolean;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onComplete: () => void;
}

const CLICK_DRAG_THRESHOLD_PX = 5;
const FADE_DURATION_SEC = 0.62;

/**
 * Generates procedural brushed silver/metal textures.
 */
function createBrushedSilverTextures() {
  const size = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 91.7 + y * 243.1) * 43758.5453123;
    return s - Math.floor(s);
  };

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    const rowStreak = hash(17, y);
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const patina =
        0.5 +
        0.5 *
          Math.sin(nx * Math.PI * 5 + Math.cos(ny * Math.PI * 4) * 1.2) *
          Math.cos(ny * Math.PI * 3);
      const microBrush = hash(x >> 3, y) * 0.55 + rowStreak * 0.45;
      const val = Math.min(
        1,
        Math.max(0, 0.58 + (patina - 0.5) * 0.24 + (microBrush - 0.5) * 0.2)
      );

      const r = Math.round(168 + val * 82);
      const g = Math.round(172 + val * 80);
      const b = Math.round(178 + val * 76);
      const rough = Math.round((0.2 + (1 - val) * 0.36) * 255);

      const idx = (y * size + x) * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;

      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(1.8, 1.8);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.8, 1.8);

  return { albedoMap, roughnessMap };
}

/**
 * Generates porous volcanic pumice stone albedo + pitted bump textures.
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

  aCtx.fillStyle = '#dfe3e0';
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#e0e0e0';
  bCtx.fillRect(0, 0, size, size);

  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 24;
    const shade = Math.round(206 + rand() * 30);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade}, 0.22)`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
  }

  const drawPore = (cx: number, cy: number, radius: number, depth: number) => {
    const dark = Math.round(42 + (1 - depth) * 78);
    const bumpVal = Math.round(18 + (1 - depth) * 90);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const px = cx + ox * size;
        const py = cy + oy * size;
        if (px + radius < 0 || px - radius > size || py + radius < 0 || py - radius > size) {
          continue;
        }
        aCtx.fillStyle = 'rgba(244, 246, 244, 0.5)';
        aCtx.beginPath();
        aCtx.arc(px - radius * 0.15, py - radius * 0.15, radius * 1.15, 0, Math.PI * 2);
        aCtx.fill();

        aCtx.fillStyle = `rgb(${dark}, ${dark + 3}, ${dark + 2})`;
        aCtx.beginPath();
        aCtx.arc(px, py, radius, 0, Math.PI * 2);
        aCtx.fill();

        bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
        bCtx.beginPath();
        bCtx.arc(px, py, radius * 1.05, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  };

  for (let i = 0; i < 2600; i++) {
    drawPore(rand() * size, rand() * size, 0.7 + rand() * 1.4, 0.45 + rand() * 0.45);
  }
  for (let i = 0; i < 620; i++) {
    drawPore(rand() * size, rand() * size, 1.8 + rand() * 2.2, 0.65 + rand() * 0.35);
  }
  for (let i = 0; i < 100; i++) {
    drawPore(rand() * size, rand() * size, 3.2 + rand() * 2.4, 0.8 + rand() * 0.2);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(2.2, 2.2);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);

  return { albedoMap, bumpMap };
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

      const r = Math.round(44 + woodVal * 78);
      const g = Math.round(26 + woodVal * 48);
      const b = Math.round(15 + woodVal * 27);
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
      u = z * 0.7;
      v = y * 0.7;
    } else if (ay >= ax && ay >= az) {
      u = x * 0.7;
      v = z * 0.7;
    } else {
      u = x * 0.7;
      v = y * 0.7;
    }

    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

export function SculptureIntro({
  theme,
  musicPlaying,
  onToggleTheme,
  onToggleAudio,
  onComplete,
}: SculptureIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [materialId, setMaterialId] = useState<IntroMaterialId>('silver');
  const [status, setStatus] = useState<'loading' | 'ready' | 'fading' | 'error'>('loading');
  const [isExiting, setIsExiting] = useState(false);

  const selectedMaterial =
    KVEE_SITE.introMaterials.find((m) => m.id === materialId) ?? KVEE_SITE.introMaterials[0];

  const themeRef = useRef<ThemeMode>(theme);
  const materialIdRef = useRef<IntroMaterialId>(materialId);
  const triggerFadeRef = useRef<(() => void) | null>(null);

  const sceneRefs = useRef<{
    ambient: THREE.AmbientLight;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    meshes: THREE.Mesh[];
    textures: {
      silver: { albedoMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture };
      pumice: { albedoMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
      wood: { albedoMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
    };
  } | null>(null);

  const applyLookToScene = (mode: ThemeMode, matId: IntroMaterialId) => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const isDark = mode === 'dark';

    refs.ambient.color.setHex(0xf4f4f0);
    refs.ambient.intensity = isDark ? 0.58 : 0.88;

    refs.keyLight.color.setHex(0xf4f4f0);
    refs.keyLight.intensity = isDark ? 2.6 : 1.85;

    refs.fillLight.color.setHex(0xf4f4f0);
    refs.fillLight.intensity = isDark ? 1.2 : 0.95;

    refs.rimLight.color.setHex(0xf4f4f0);
    refs.rimLight.intensity = isDark ? 2.1 : 0.95;

    refs.meshes.forEach((mesh) => {
      const mat = mesh.material;
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;

      if (matId === 'silver') {
        mat.map = refs.textures.silver.albedoMap;
        mat.bumpMap = refs.textures.silver.roughnessMap;
        mat.roughnessMap = refs.textures.silver.roughnessMap;
        mat.color.setHex(isDark ? 0xe8ecf2 : 0xc6ccd4);
        mat.emissive.setHex(isDark ? 0x101318 : 0x050608);
        mat.metalness = 0.94;
        mat.roughness = isDark ? 0.18 : 0.22;
        mat.bumpScale = 0.015;
        mat.envMapIntensity = isDark ? 1.55 : 1.25;
      } else if (matId === 'pumice') {
        mat.map = refs.textures.pumice.albedoMap;
        mat.bumpMap = refs.textures.pumice.bumpMap;
        mat.roughnessMap = refs.textures.pumice.bumpMap;
        mat.color.setHex(isDark ? 0xe8ecea : 0xcfd4d1);
        mat.emissive.setHex(isDark ? 0x0b0c0c : 0x020202);
        mat.metalness = 0.02;
        mat.roughness = 0.94;
        mat.bumpScale = isDark ? 0.11 : 0.095;
        mat.envMapIntensity = 0.2;
      } else {
        mat.map = refs.textures.wood.albedoMap;
        mat.bumpMap = refs.textures.wood.bumpMap;
        mat.roughnessMap = refs.textures.wood.bumpMap;
        mat.color.setHex(isDark ? 0xc89e78 : 0x8e6644);
        mat.emissive.setHex(isDark ? 0x120a04 : 0x060301);
        mat.metalness = 0.06;
        mat.roughness = isDark ? 0.66 : 0.72;
        mat.bumpScale = isDark ? 0.032 : 0.028;
        mat.envMapIntensity = 0.32;
      }

      mat.needsUpdate = true;
    });
  };

  useEffect(() => {
    themeRef.current = theme;
    materialIdRef.current = materialId;
    applyLookToScene(theme, materialId);
  }, [theme, materialId]);

  const handleSelectMaterial = (id: IntroMaterialId) => {
    if (status === 'fading' || id === materialId) return;
    kveeAudio.playSectionClick();
    setMaterialId(id);
  };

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
    // Start at minimum zoom so the floating 3D KVEE logo has generous breathing room
    camera.position.set(0.45, 0.22, 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    // Gallery environment map so silver catches crisp metallic highlights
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
    controls.minDistance = 2.2;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    const ambient = new THREE.AmbientLight(0xf4f4f0, 0.58);
    const keyLight = new THREE.DirectionalLight(0xf4f4f0, 2.6);
    keyLight.position.set(3.5, 5.0, 4.5);

    const fillLight = new THREE.DirectionalLight(0xf4f4f0, 1.2);
    fillLight.position.set(-4.0, 1.5, 2.5);

    const rimLight = new THREE.DirectionalLight(0xf4f4f0, 2.1);
    rimLight.position.set(0.0, 3.0, -5.0);

    scene.add(ambient, keyLight, fillLight, rimLight);

    const pivotGroup = new THREE.Group();
    scene.add(pivotGroup);

    const silverTextures = createBrushedSilverTextures();
    const pumiceTextures = createPumiceTextures();
    const woodTextures = createWoodTextures();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    silverTextures.albedoMap.anisotropy = maxAniso;
    silverTextures.roughnessMap.anisotropy = maxAniso;
    pumiceTextures.albedoMap.anisotropy = maxAniso;
    pumiceTextures.bumpMap.anisotropy = maxAniso;
    woodTextures.albedoMap.anisotropy = maxAniso;
    woodTextures.bumpMap.anisotropy = maxAniso;

    let loadedMeshes: THREE.Mesh[] = [];
    let isFading = false;
    let fadeElapsed = 0;
    let rawMaxDim = 1;

    const computeViewportScale = (w: number, h: number, maxDim: number) => {
      const aspect = w / Math.max(h, 1);
      const targetVisualSize = aspect < 0.85 ? 2.1 : aspect < 1.2 ? 2.65 : 3.1;
      return maxDim > 0 ? targetVisualSize / maxDim : 1;
    };

    const startFadeExit = () => {
      if (isFading) return;
      isFading = true;
      fadeElapsed = 0;
      controls.autoRotate = false;
      controls.enabled = false;
      kveeAudio.playSectionClick();
      setStatus('fading');
      setIsExiting(true);
    };

    triggerFadeRef.current = startFadeExit;

    const loader = new GLTFLoader();
    loader.load(
      KVEE_SITE.sculptureModelPath,
      (gltf) => {
        if (disposed) return;

        const root = gltf.scene;
        const meshes: THREE.Mesh[] = [];

        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            ensureBoxUVs(obj.geometry);
            obj.material = new THREE.MeshStandardMaterial({
              color: 0xe8ecf2,
              map: silverTextures.albedoMap,
              bumpMap: silverTextures.roughnessMap,
              roughnessMap: silverTextures.roughnessMap,
              metalness: 0.94,
              roughness: 0.18,
              bumpScale: 0.015,
              envMapIntensity: 1.55,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 1,
            });
            meshes.push(obj);
          }
        });

        // Automatic Box3 centering & viewport-aware scale normalization
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        rawMaxDim = Math.max(size.x, size.y, size.z, 0.001);

        root.position.sub(center);
        const baseModelScale = computeViewportScale(
          container.clientWidth || window.innerWidth,
          container.clientHeight || window.innerHeight,
          rawMaxDim
        );
        pivotGroup.scale.setScalar(baseModelScale);
        pivotGroup.add(root);

        loadedMeshes = meshes;

        sceneRefs.current = {
          ambient,
          keyLight,
          fillLight,
          rimLight,
          meshes: loadedMeshes,
          textures: {
            silver: silverTextures,
            pumice: pumiceTextures,
            wood: woodTextures,
          },
        };
        applyLookToScene(themeRef.current, materialIdRef.current);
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

      if (totalDrift < CLICK_DRAG_THRESHOLD_PX && loadedMeshes.length > 0 && !isFading) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(loadedMeshes, false);
        if (hits.length > 0) {
          startFadeExit();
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
      pivotGroup.scale.setScalar(computeViewportScale(w, h, rawMaxDim));
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let floatElapsed = 0;
    let completedNotified = false;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      floatElapsed += dt;

      // Smooth weightless floating motion for the 3D KVEE logo
      pivotGroup.position.y = Math.sin(floatElapsed * 1.35) * 0.14;
      pivotGroup.rotation.z = Math.sin(floatElapsed * 0.85) * 0.032;
      pivotGroup.rotation.x = Math.cos(floatElapsed * 0.72) * 0.04;

      if (isFading) {
        fadeElapsed += dt;
        const t = Math.min(fadeElapsed / FADE_DURATION_SEC, 1);
        const fade = Math.max(0, 1 - t);

        for (const mesh of loadedMeshes) {
          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.opacity = fade;
          }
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
      silverTextures.albedoMap.dispose();
      silverTextures.roughnessMap.dispose();
      pumiceTextures.albedoMap.dispose();
      pumiceTextures.bumpMap.dispose();
      woodTextures.albedoMap.dispose();
      woodTextures.bumpMap.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, [onComplete]);

  return (
    <section
      className={`sculpture-intro ${isExiting ? 'sculpture-intro--exiting' : ''}`}
      aria-label="KVEE 3D Logo Introduction"
    >
      <img
        src={KVEE_SITE.backgroundTexture}
        alt=""
        aria-hidden="true"
        className="sculpture-intro__bg"
      />
      <header className="sculpture-intro__hud-top">
        <div className="top-bar__brand" style={{ pointerEvents: 'none' }}>
          <KveeLogo height={20} />
        </div>
        <div
          className="sculpture-intro__switcher"
          role="tablist"
          aria-label="Scegli materiale logo 3D KVEE"
        >
          {KVEE_SITE.introMaterials.map((mat) => {
            const active = mat.id === selectedMaterial.id;
            return (
              <button
                key={mat.id}
                type="button"
                role="tab"
                aria-selected={active}
                className="sculpture-intro__switch-btn mono"
                data-active={active}
                disabled={status === 'fading'}
                onClick={() => handleSelectMaterial(mat.id)}
              >
                {mat.label}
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
            LOADING 3D LOGO...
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
            <span>UNABLE TO LOAD {KVEE_SITE.sculptureModelPath}</span>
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
              onClick={() => triggerFadeRef.current?.()}
              aria-label="Enter KVEE archive"
            >
              <span className="sculpture-intro__cta-label">ENTER</span>
              <span className="sculpture-intro__cta-sub" aria-hidden="true">
                {selectedMaterial.title} ↗
              </span>
            </button>
          </div>
        )}
      </div>

      <footer className="sculpture-intro__hud-bottom mono">
        <div className="sculpture-intro__hint">
          <span>{KVEE_SITE.intro.dragHint}</span>
          <span className="sculpture-intro__hint-secondary">/</span>
          <span className="sculpture-intro__hint-secondary">{selectedMaterial.subtitle}</span>
        </div>
        <button
          type="button"
          className="sculpture-intro__btn"
          onClick={() => triggerFadeRef.current?.()}
        >
          {KVEE_SITE.intro.skipLabel}
        </button>
      </footer>
    </section>
  );
}
