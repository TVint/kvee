import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KVEE_SITE, type ThemeMode } from '../data/kvee';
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

interface SingleMeshBurstData {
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

/**
 * Generates procedural monochromatic wood-grain albedo + tactile bump textures
 * on offscreen canvases (strictly 2-tone compatible, zero external assets).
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

  // Deterministic pseudo-noise helper for organic wood fibers
  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;

      // Multi-octave organic warp for wood rings & grain flow
      const warp1 = Math.sin(ny * Math.PI * 4 + Math.sin(nx * Math.PI * 2) * 1.4) * 0.32;
      const warp2 = Math.sin(ny * Math.PI * 10 + nx * Math.PI * 6) * 0.08;
      const knotDx = nx - 0.36;
      const knotDy = (ny - 0.54) * 0.45;
      const knotDist = Math.hypot(knotDx, knotDy);
      const knotPull = Math.exp(-knotDist * 7.5) * 0.65;

      // Ring bands + fine longitudinal wood fibers
      const ringPhase = (nx * 13.5 + warp1 + warp2 + knotPull) * Math.PI * 2;
      const rings = 0.5 + 0.5 * Math.sin(ringPhase);
      const sharpRing = Math.pow(rings, 0.58);

      const fineFiber =
        0.5 +
        0.5 *
          Math.sin(
            (nx * 96 + Math.sin(ny * Math.PI * 6) * 1.6 + hash(x >> 1, y >> 3) * 0.35) *
              Math.PI
          );
      const microPore = hash(x, y >> 2);

      // Combine into rich materic wood height (0..1)
      const woodVal = Math.min(
        1,
        Math.max(0, sharpRing * 0.62 + fineFiber * 0.24 + microPore * 0.14)
      );

      // Albedo: warm carved walnut/oak wood grain (deep dark brown veins -> rich amber-brown ridges)
      const r = Math.round(58 + woodVal * 134);
      const g = Math.round(33 + woodVal * 88);
      const b = Math.round(16 + woodVal * 46);
      // Bump: high-contrast carved ridges & pores
      const bLum = Math.round(Math.pow(woodVal, 1.25) * 255);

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
  albedoMap.repeat.set(1.6, 1.6);
  albedoMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.6, 1.6);

  return { albedoMap, bumpMap };
}

/**
 * Generates clean box-projected UVs when a loaded GLB mesh lacks UV coordinates,
 * ensuring tactile wood grain maps cleanly without stretching.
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

export function SculptureIntro({
  theme,
  onToggleTheme,
  onComplete,
}: SculptureIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'exploding' | 'error'>('loading');
  const [isExiting, setIsExiting] = useState(false);

  // Refs synced with React state for WebGL animation loop
  const themeRef = useRef<ThemeMode>(theme);
  const triggerExplosionRef = useRef<(() => void) | null>(null);
  const sceneRefs = useRef<{
    scene: THREE.Scene;
    ambient: THREE.AmbientLight;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    meshes: THREE.Mesh[];
  } | null>(null);

  const applyThemeToScene = (mode: ThemeMode) => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const isDark = mode === 'dark';
    refs.scene.background = new THREE.Color(isDark ? 0x0a0a0a : 0xf4f4f0);

    // Sync monochromatic 3D lighting to Dark/Light inversion
    refs.ambient.color.setHex(0xf4f4f0);
    refs.ambient.intensity = isDark ? 0.55 : 0.85;

    refs.keyLight.color.setHex(0xf4f4f0);
    refs.keyLight.intensity = isDark ? 2.4 : 1.75;

    refs.fillLight.color.setHex(0xf4f4f0);
    refs.fillLight.intensity = isDark ? 1.1 : 0.9;

    refs.rimLight.color.setHex(0xf4f4f0);
    refs.rimLight.intensity = isDark ? 1.6 : 0.65;

    // Keep carved brown wood tones balanced & legible across both Dark and Light backgrounds
    const profileWoodTint = isDark ? 0xd8b490 : 0x9e7450;
    const plinthWoodTint = isDark ? 0xe8c39b : 0xb88658;
    const emissiveColor = isDark ? 0x1a0e06 : 0x0a0502;

    refs.meshes.forEach((mesh, idx) => {
      const mat = mesh.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.setHex(idx === 0 ? profileWoodTint : plinthWoodTint);
        mat.emissive.setHex(emissiveColor);
        mat.metalness = 0.08;
        mat.roughness = isDark ? 0.78 : 0.84;
        mat.bumpScale = isDark ? 0.085 : 0.075;
        mat.needsUpdate = true;
      }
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeRef.current === 'dark' ? 0x0a0a0a : 0xf4f4f0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 100);
    camera.position.set(0.35, 0.2, 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // Full 360° OrbitControls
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

    // Monochromatic gallery lighting rig
    const ambient = new THREE.AmbientLight(0xf4f4f0, 0.55);
    const keyLight = new THREE.DirectionalLight(0xf4f4f0, 2.4);
    keyLight.position.set(3.5, 5.0, 4.5);

    const fillLight = new THREE.DirectionalLight(0xf4f4f0, 1.1);
    fillLight.position.set(-4.0, 1.5, 2.5);

    const rimLight = new THREE.DirectionalLight(0xf4f4f0, 1.6);
    rimLight.position.set(0.0, 3.0, -5.0);

    scene.add(ambient, keyLight, fillLight, rimLight);

    const pivotGroup = new THREE.Group();
    scene.add(pivotGroup);

    const woodTextures = createWoodTextures();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    woodTextures.albedoMap.anisotropy = maxAniso;
    woodTextures.bumpMap.anisotropy = maxAniso;

    let loadedMeshes: THREE.Mesh[] = [];
    let multiMeshBurst: MultiMeshBurstItem[] = [];
    let singleMeshBurst: SingleMeshBurstData | null = null;
    let isExploding = false;
    let explosionElapsed = 0;
    let baseModelScale = 1;

    const computeViewportScale = (w: number, h: number, maxDim: number) => {
      const aspect = w / Math.max(h, 1);
      // Viewport-aware normalization: slightly more compact on narrow mobile viewports
      const targetVisualSize = aspect < 0.85 ? 1.85 : aspect < 1.2 ? 2.15 : 2.35;
      return maxDim > 0 ? targetVisualSize / maxDim : 1;
    };

    let rawMaxDim = 1;

    // Prepare single-mesh non-indexed triangle burst data
    const prepareSingleMeshBurst = (mesh: THREE.Mesh): SingleMeshBurstData => {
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

    // Prepare multi-mesh radial burst data
    const prepareMultiMeshBurst = (meshes: THREE.Mesh[]): MultiMeshBurstItem[] => {
      return meshes.map((mesh) => {
        const box = new THREE.Box3().setFromObject(mesh);
        const center = box.getCenter(new THREE.Vector3());
        const dir = center.lengthSq() > 0.0001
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

    // Load sculpture strictly from /public/models/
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
              color: 0xd8b490,
              map: woodTextures.albedoMap,
              bumpMap: woodTextures.bumpMap,
              bumpScale: 0.085,
              roughnessMap: woodTextures.bumpMap,
              metalness: 0.08,
              roughness: 0.78,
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
        baseModelScale = computeViewportScale(
          container.clientWidth || window.innerWidth,
          container.clientHeight || window.innerHeight,
          rawMaxDim
        );
        pivotGroup.scale.setScalar(baseModelScale);
        pivotGroup.add(root);

        loadedMeshes = meshes;

        // Support BOTH single-mesh (toNonIndexed triangle burst) and multi-mesh models
        if (meshes.length === 1) {
          singleMeshBurst = prepareSingleMeshBurst(meshes[0]);
          multiMeshBurst = [];
        } else {
          multiMeshBurst = prepareMultiMeshBurst(meshes);
          singleMeshBurst = null;
        }

        sceneRefs.current = {
          scene,
          ambient,
          keyLight,
          fillLight,
          rimLight,
          meshes: loadedMeshes,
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

    // Strict drag vs click separation (< 5px threshold)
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

      // Only trigger explosion if strictly below 5px drag threshold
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

    // Scratch vectors for single-mesh triangle animation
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

        if (singleMeshBurst) {
          const {
            mesh,
            basePositions,
            triCentroids,
            triVelocities,
            triSpinAxes,
            triSpinSpeeds,
            triCount,
          } = singleMeshBurst;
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
      aria-label="KVEE 3D Sculpture Introduction"
    >
      <header className="sculpture-intro__hud-top">
        <div className="top-bar__brand" style={{ pointerEvents: 'none' }}>
          <KveeLogo height={20} />
        </div>
        <div
          className="mono"
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '0 18px',
            fontSize: '11px',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
          }}
        >
          {KVEE_SITE.intro.eyebrow}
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
              onClick={() => triggerExplosionRef.current?.()}
              aria-label="Explode 3D sculpture and enter archive"
            >
              <span className="sculpture-intro__cta-label">EXPLODE</span>
              <span className="sculpture-intro__cta-sub" aria-hidden="true">
                ENTER ARCHIVE ↗
              </span>
            </button>
          </div>
        )}
      </div>

      <footer className="sculpture-intro__hud-bottom mono">
        <div className="sculpture-intro__hint">
          <span>{KVEE_SITE.intro.dragHint}</span>
          <span className="sculpture-intro__hint-secondary">/</span>
          <span className="sculpture-intro__hint-secondary">{KVEE_SITE.intro.clickHint}</span>
        </div>
        <button type="button" className="sculpture-intro__btn" onClick={onComplete}>
          {KVEE_SITE.intro.skipLabel}
        </button>
      </footer>
    </section>
  );
}
