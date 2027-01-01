import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  buildExhibitionRoomArtworks,
  EXHIBITION_ROOMS,
  type ExhibitionArtwork,
  type ExhibitionRoomId,
  type MuseumWallId,
  type ThemeMode,
} from '../data/kvee';
import { KveeLogo } from './KveeLogo';
import { DarkFocusInspector } from './DarkFocusInspector';
import { kveeAudio } from '../audio/kveeAudio';

interface Exhibition360ModalProps {
  theme: ThemeMode;
  roomId: ExhibitionRoomId;
  invertGrafica?: boolean;
  onToggleInvertGrafica?: () => void;
  onSwitchRoom: (nextRoom: ExhibitionRoomId) => void;
  onClose: () => void;
}

type GalleryState = 'explore' | 'focus' | 'inspect';

interface WallPlacement {
  position: THREE.Vector3;
  rotationY: number;
  normal: THREE.Vector3;
}

interface MountedArtwork {
  artwork: ExhibitionArtwork;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  frontMesh: THREE.Mesh;
  frontMaterial: THREE.MeshStandardMaterial;
  depthMaterial: THREE.MeshStandardMaterial | null;
  invertUniform: { value: number } | null;
  worldCenter: THREE.Vector3;
  normal: THREE.Vector3;
  width: number;
  height: number;
  spotLight: THREE.SpotLight | null;
  baseSpotIntensity: number;
  hdState: 'idle' | 'loading' | 'loaded';
  currentTex: THREE.Texture | null;
}

interface RoomArchitecturalProfile {
  roomW: number;
  roomD: number;
  roomH: number;
  hangY: number;
  sceneBg: string;
  wallColor: string;
  wallBaseHex: [number, number, number];
  ceilingColor: string;
  floorType: 'terrazzo' | 'basalt' | 'parquet';
  floorTint: string;
  floorRoughness: number;
  baseboardColor: string;
  trackColor: string;
  benchTopColor: string;
  skylightColor: string;
  coveMode: 'central-skylight' | 'linear-strips' | 'coffered-warm';
  ambientColor: string;
  ambientIntensity: number;
  spotColor: string;
  wallSpotIntensity: number;
  artSpotIntensity: number;
}

const ROOM_PROFILES: Record<ExhibitionRoomId, RoomArchitecturalProfile> = {
  grafica: {
    roomW: 10.2,
    roomD: 8.2,
    roomH: 4.1,
    hangY: 2.0,
    sceneBg: '#101012',
    wallColor: '#35353a',
    wallBaseHex: [68, 68, 74],
    ceilingColor: '#232327',
    floorType: 'basalt',
    floorTint: '#26262a',
    floorRoughness: 0.36,
    baseboardColor: '#111113',
    trackColor: '#141416',
    benchTopColor: '#3a1824',
    skylightColor: '#f3f2ee',
    coveMode: 'linear-strips',
    ambientColor: '#f4f4f8',
    ambientIntensity: 0.62,
    spotColor: '#fffaf2',
    wallSpotIntensity: 24,
    artSpotIntensity: 12.5,
  },
  pittura: {
    roomW: 10.4,
    roomD: 8.4,
    roomH: 4.25,
    hangY: 2.06,
    sceneBg: '#161311',
    wallColor: '#cbc3b5',
    wallBaseHex: [214, 206, 192],
    ceilingColor: '#d4cdc0',
    floorType: 'parquet',
    floorTint: '#8b6849',
    floorRoughness: 0.38,
    baseboardColor: '#3a1824',
    trackColor: '#1e1b19',
    benchTopColor: '#3a1824',
    skylightColor: '#efe7da',
    coveMode: 'coffered-warm',
    ambientColor: '#fff6e8',
    ambientIntensity: 0.42,
    spotColor: '#fff0dc',
    wallSpotIntensity: 16,
    artSpotIntensity: 8.2,
  },
  installazione: {
    roomW: 9.6,
    roomD: 7.8,
    roomH: 4.35,
    hangY: 2.12,
    sceneBg: '#141413',
    wallColor: '#d8d4cb',
    wallBaseHex: [236, 233, 226],
    ceilingColor: '#cfcbc2',
    floorType: 'terrazzo',
    floorTint: '#b5b0a6',
    floorRoughness: 0.44,
    baseboardColor: '#1e1d1b',
    trackColor: '#1b1b1a',
    benchTopColor: '#231f1b',
    skylightColor: '#fbf9f4',
    coveMode: 'central-skylight',
    ambientColor: '#fffaf0',
    ambientIntensity: 0.58,
    spotColor: '#fff4e2',
    wallSpotIntensity: 22,
    artSpotIntensity: 9.5,
  },
};

const EYE_Y = 1.82;
const WALL_STANDOFF = 0.095;
const EXPLORE_FOV = 54;
const FOCUS_FOV = 44;

function computeArtworkPlacements(
  artworks: ExhibitionArtwork[],
  roomW: number,
  roomD: number,
  hangY: number
): Map<string, WallPlacement> {
  const byWall: Record<MuseumWallId, ExhibitionArtwork[]> = {
    north: [],
    east: [],
    south: [],
    west: [],
  };
  artworks.forEach((a) => byWall[a.wall].push(a));

  const map = new Map<string, WallPlacement>();

  const placeOnWall = (wall: MuseumWallId, items: ExhibitionArtwork[]) => {
    const count = items.length;
    if (count === 0) return;

    const maxSpan = wall === 'north' || wall === 'south' ? roomW - 3.3 : roomD - 3.4;
    // When 2 works share a wide wall (e.g. South wall in 9-work rooms), use tight museum spacing so there are no empty gaps
    const span = count === 2 ? Math.min(maxSpan, 3.8) : maxSpan;
    const step = count > 1 ? span / (count - 1) : 0;

    items.forEach((art, idx) => {
      const offset = count > 1 ? -span * 0.5 + idx * step : 0;
      if (wall === 'north') {
        map.set(art.id, {
          position: new THREE.Vector3(offset, hangY, -roomD * 0.5),
          rotationY: 0,
          normal: new THREE.Vector3(0, 0, 1),
        });
      } else if (wall === 'east') {
        map.set(art.id, {
          position: new THREE.Vector3(roomW * 0.5, hangY, offset),
          rotationY: -Math.PI * 0.5,
          normal: new THREE.Vector3(-1, 0, 0),
        });
      } else if (wall === 'south') {
        map.set(art.id, {
          position: new THREE.Vector3(-offset, hangY, roomD * 0.5),
          rotationY: Math.PI,
          normal: new THREE.Vector3(0, 0, -1),
        });
      } else {
        map.set(art.id, {
          position: new THREE.Vector3(-roomW * 0.5, hangY, -offset),
          rotationY: Math.PI * 0.5,
          normal: new THREE.Vector3(1, 0, 0),
        });
      }
    });
  };

  placeOnWall('north', byWall.north);
  placeOnWall('east', byWall.east);
  placeOnWall('south', byWall.south);
  placeOnWall('west', byWall.west);

  return map;
}

function createPlasterTextures(
  baseRgb: [number, number, number],
  size = 512
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const [br, bg, bb] = baseRgb;
  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 10;
    data[i] = Math.min(255, Math.max(0, br + grain));
    data[i + 1] = Math.min(255, Math.max(0, bg + grain));
    data[i + 2] = Math.min(255, Math.max(0, bb + grain));
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 40 + Math.random() * 110;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)'
    );
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(colorCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 2);

  return { map, bumpMap };
}

function createFloorTextures(
  kind: 'terrazzo' | 'basalt' | 'parquet',
  size = 512
): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;

  if (kind === 'parquet') {
    // Warm architectural walnut/oak museum wood plank parquet
    ctx.fillStyle = '#7e5d41';
    ctx.fillRect(0, 0, size, size);

    const plankRows = 8;
    const plankH = size / plankRows;
    for (let row = 0; row < plankRows; row++) {
      const y = row * plankH;
      const cols = 3;
      const plankW = size / cols;
      const rowShift = (row % 2) * (plankW * 0.5);

      for (let c = -1; c <= cols; c++) {
        const x = c * plankW + rowShift;
        const tone = (Math.random() - 0.5) * 18;
        const r = Math.min(255, Math.max(0, 128 + tone));
        const g = Math.min(255, Math.max(0, 94 + tone * 0.78));
        const b = Math.min(255, Math.max(0, 65 + tone * 0.55));
        ctx.fillStyle = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
        ctx.fillRect(x, y, plankW, plankH);

        // Fine horizontal wood grain fibers
        for (let f = 0; f < 22; f++) {
          const fy = y + Math.random() * plankH;
          ctx.strokeStyle =
            f % 2 === 0 ? 'rgba(42,26,14,0.13)' : 'rgba(220,185,145,0.08)';
          ctx.lineWidth = 0.8 + Math.random() * 1.2;
          ctx.beginPath();
          ctx.moveTo(x, fy);
          ctx.lineTo(x + plankW, fy + (Math.random() - 0.5) * 2.5);
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(28, 18, 10, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x, y, plankW, plankH);
      }
    }

    rctx.fillStyle = '#686868';
    rctx.fillRect(0, 0, size, size);
    for (let row = 0; row < plankRows; row++) {
      rctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      rctx.fillRect(0, row * plankH, size, plankH);
    }
  } else if (kind === 'basalt') {
    // Dark honed architectural basalt slabs for the Grafica print cabinet
    ctx.fillStyle = '#252529';
    ctx.fillRect(0, 0, size, size);

    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 14;
      data[i] = Math.min(255, Math.max(0, 38 + n));
      data[i + 1] = Math.min(255, Math.max(0, 38 + n));
      data[i + 2] = Math.min(255, Math.max(0, 42 + n));
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    ctx.strokeStyle = 'rgba(10, 10, 12, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.stroke();

    rctx.fillStyle = '#5f5f5f';
    rctx.fillRect(0, 0, size, size);
  } else {
    // Venetian honed micro-cement / terrazzo floor for the Installations hall
    ctx.fillStyle = '#c9c5bc';
    ctx.fillRect(0, 0, size, size);

    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() - 0.5) * 16;
      data[i] = Math.min(255, Math.max(0, 200 + n));
      data[i + 1] = Math.min(255, Math.max(0, 196 + n));
      data[i + 2] = Math.min(255, Math.max(0, 188 + n));
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);

    ctx.strokeStyle = 'rgba(90, 86, 78, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    for (let i = 0; i < 650; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 0.6 + Math.random() * 1.4;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(110,106,98,0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    rctx.fillStyle = '#787878';
    rctx.fillRect(0, 0, size, size);
  }

  for (let i = 0; i < 50; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 90;
    const g = rctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(170,170,170,0.18)' : 'rgba(65,65,65,0.18)');
    g.addColorStop(1, 'rgba(120,120,120,0)');
    rctx.fillStyle = g;
    rctx.fillRect(0, 0, size, size);
  }

  const repeatX = kind === 'parquet' ? 5 : 7;
  const repeatY = kind === 'parquet' ? 4 : 6;

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  return { map, roughnessMap };
}

export function Exhibition360Modal({
  roomId,
  invertGrafica = false,
  onToggleInvertGrafica,
  onSwitchRoom,
  onClose,
}: Exhibition360ModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rotationSeed, setRotationSeed] = useState(0);

  const roomMeta = EXHIBITION_ROOMS[roomId];
  const artworks = useMemo(
    () => buildExhibitionRoomArtworks(roomId),
    [roomId, rotationSeed]
  );

  const [galleryState, setGalleryState] = useState<GalleryState>('explore');
  const [loadedCount, setLoadedCount] = useState(0);
  const [hoveredArtwork, setHoveredArtwork] = useState<ExhibitionArtwork | null>(null);
  const [focusedArtwork, setFocusedArtwork] = useState<ExhibitionArtwork | null>(null);

  const galleryStateRef = useRef<GalleryState>('explore');
  const focusedArtworkRef = useRef<ExhibitionArtwork | null>(null);
  const invertUniformsRef = useRef<{ value: number }[]>([]);
  const invertGraficaRef = useRef<boolean>(invertGrafica);

  const controllerRef = useRef<{
    focusArtwork: (artwork: ExhibitionArtwork) => void;
    returnToExplore: () => void;
    nudgeYaw: (deltaRad: number) => void;
  } | null>(null);

  useEffect(() => {
    galleryStateRef.current = galleryState;
  }, [galleryState]);

  useEffect(() => {
    focusedArtworkRef.current = focusedArtwork;
  }, [focusedArtwork]);

  // Real-time GPU polarity inversion for the Grafica 3D room (no texture reload!)
  useEffect(() => {
    invertGraficaRef.current = invertGrafica;
    const val = roomId === 'grafica' && invertGrafica ? 1 : 0;
    invertUniformsRef.current.forEach((u) => {
      u.value = val;
    });
  }, [invertGrafica, roomId]);

  // Reset state cleanly whenever roomId or random rotation seed changes
  useEffect(() => {
    setGalleryState('explore');
    setFocusedArtwork(null);
    setHoveredArtwork(null);
    setLoadedCount(0);
  }, [roomId, rotationSeed]);

  const handleReshuffleRandom = useCallback(() => {
    kveeAudio.playSectionClick();
    setRotationSeed((prev) => prev + 1);
  }, []);

  const handleFocusArtwork = useCallback((art: ExhibitionArtwork) => {
    kveeAudio.playSectionClick();
    setFocusedArtwork(art);
    setGalleryState('focus');
    controllerRef.current?.focusArtwork(art);
  }, []);

  const handleReturnToExplore = useCallback(() => {
    kveeAudio.playUiTick();
    setFocusedArtwork(null);
    setGalleryState('explore');
    controllerRef.current?.returnToExplore();
  }, []);

  const handleEnterInspect = useCallback(() => {
    if (!focusedArtworkRef.current) return;
    kveeAudio.playSectionClick();
    setGalleryState('inspect');
  }, []);

  const handleExitInspect = useCallback(() => {
    kveeAudio.playUiTick();
    setGalleryState('focus');
  }, []);

  const handleStepArtwork = useCallback(
    (dir: -1 | 1) => {
      const currentIdx = focusedArtworkRef.current
        ? artworks.findIndex((a) => a.id === focusedArtworkRef.current!.id)
        : -1;
      const nextIdx =
        currentIdx === -1
          ? dir > 0
            ? 0
            : artworks.length - 1
          : (currentIdx + dir + artworks.length) % artworks.length;
      handleFocusArtwork(artworks[nextIdx]);
    },
    [artworks, handleFocusArtwork]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (galleryStateRef.current === 'inspect') return;

      if (e.key === 'Escape') {
        if (galleryStateRef.current === 'focus') {
          handleReturnToExplore();
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight') {
        if (galleryStateRef.current === 'focus') {
          handleStepArtwork(1);
        } else {
          controllerRef.current?.nudgeYaw(-0.42);
        }
      } else if (e.key === 'ArrowLeft') {
        if (galleryStateRef.current === 'focus') {
          handleStepArtwork(-1);
        } else {
          controllerRef.current?.nudgeYaw(0.42);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReturnToExplore, handleStepArtwork, onClose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const profile = ROOM_PROFILES[roomId];
    const { roomW: ROOM_W, roomD: ROOM_D, roomH: ROOM_H, hangY: HANG_Y } = profile;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Adaptive performance tier for mobile & low-power devices
    const isCoarsePointer =
      window.matchMedia('(pointer: coarse)').matches || width <= 900;
    const deviceMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const cpuCores = navigator.hardwareConcurrency || 4;
    const isLowEndHardware =
      (typeof deviceMem === 'number' && deviceMem <= 4) || cpuCores <= 4;
    const isLiteMode = isCoarsePointer || isLowEndHardware;
    const maxPixelRatio = isLiteMode ? (isLowEndHardware ? 1 : 1.35) : 2;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(profile.sceneBg);

    const camera = new THREE.PerspectiveCamera(EXPLORE_FOV, width / height, 0.08, 60);
    camera.position.set(0, EYE_Y, 0.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLiteMode,
      alpha: false,
      powerPreference: isLiteMode ? 'default' : 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure =
      roomId === 'grafica' ? 1.08 : roomId === 'pittura' ? 0.9 : 1.04;
    renderer.shadowMap.enabled = !isLiteMode;
    if (!isLiteMode) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.appendChild(renderer.domElement);

    const maxAnisotropy = isLiteMode
      ? Math.min(2, renderer.capabilities.getMaxAnisotropy())
      : renderer.capabilities.getMaxAnisotropy();

    // --- Architectural Materials ---
    const procTexSize = isLiteMode ? 256 : 512;
    const plaster = createPlasterTextures(profile.wallBaseHex, procTexSize);
    const floorTex = createFloorTextures(profile.floorType, procTexSize);

    const wallMat = new THREE.MeshStandardMaterial({
      color: profile.wallColor,
      map: plaster.map,
      ...(isLiteMode ? {} : { bumpMap: plaster.bumpMap, bumpScale: 0.012 }),
      roughness: 0.92,
      metalness: 0.0,
    });

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: profile.ceilingColor,
      roughness: 0.95,
      metalness: 0.0,
    });

    const floorMat = new THREE.MeshStandardMaterial({
      color: profile.floorTint,
      map: floorTex.map,
      ...(isLiteMode ? {} : { roughnessMap: floorTex.roughnessMap }),
      roughness: profile.floorRoughness,
      metalness: profile.floorType === 'basalt' ? 0.12 : 0.06,
    });

    const baseboardMat = new THREE.MeshStandardMaterial({
      color: profile.baseboardColor,
      roughness: 0.62,
      metalness: 0.14,
    });

    const trackMat = new THREE.MeshStandardMaterial({
      color: profile.trackColor,
      roughness: 0.38,
      metalness: 0.72,
    });

    const benchTopMat = new THREE.MeshStandardMaterial({
      color: profile.benchTopColor,
      roughness: 0.52,
      metalness: 0.06,
    });

    // Materials for 3D frames (Grafica passepartout + black box frame, Pittura floater frame + linen canvas)
    const graphicFrameMat = new THREE.MeshStandardMaterial({
      color: '#111113',
      roughness: 0.42,
      metalness: 0.25,
    });
    const passepartoutMat = new THREE.MeshStandardMaterial({
      color: '#f2efe9',
      roughness: 0.92,
      metalness: 0.0,
    });
    const passepartoutBevelMat = new THREE.MeshStandardMaterial({
      color: '#d6d1c7',
      roughness: 0.88,
      metalness: 0.0,
    });
    const floaterFrameMat = new THREE.MeshStandardMaterial({
      color: '#221b17',
      roughness: 0.48,
      metalness: 0.18,
    });
    const canvasEdgeMat = new THREE.MeshStandardMaterial({
      color: '#e6dfd3',
      roughness: 0.88,
      metalness: 0.0,
    });

    const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [
      plaster.map,
      plaster.bumpMap,
      floorTex.map,
      floorTex.roughnessMap,
      wallMat,
      ceilingMat,
      floorMat,
      baseboardMat,
      trackMat,
      benchTopMat,
      graphicFrameMat,
      passepartoutMat,
      passepartoutBevelMat,
      floaterFrameMat,
      canvasEdgeMat,
    ];

    const addGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    // --- Room Architecture ---
    const floorMesh = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), floorMat);
    floorMesh.rotation.x = -Math.PI * 0.5;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ceilingMesh = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), ceilingMat);
    ceilingMesh.rotation.x = Math.PI * 0.5;
    ceilingMesh.position.y = ROOM_H;
    scene.add(ceilingMesh);

    // Distinct Ceiling Skylight / Light Coves per Environment
    const skylightMat = new THREE.MeshBasicMaterial({ color: profile.skylightColor });
    disposables.push(skylightMat);

    if (profile.coveMode === 'linear-strips') {
      // Twin architectural linear light strips in the Grafica dark-slate cabinet
      [-1.75, 1.75].forEach((cz) => {
        const stripHousing = new THREE.Mesh(
          addGeo(new THREE.BoxGeometry(ROOM_W - 2.8, 0.09, 0.32)),
          trackMat
        );
        stripHousing.position.set(0, ROOM_H - 0.035, cz);
        scene.add(stripHousing);

        const stripLight = new THREE.Mesh(
          addGeo(new THREE.PlaneGeometry(ROOM_W - 2.9, 0.22)),
          skylightMat
        );
        stripLight.rotation.x = Math.PI * 0.5;
        stripLight.position.set(0, ROOM_H - 0.085, cz);
        scene.add(stripLight);
      });
    } else if (profile.coveMode === 'coffered-warm') {
      // Coffered dual skylight bays with warm bordeaux trim for the Pinacoteca
      [-1.95, 1.95].forEach((cx) => {
        const bayFrame = new THREE.Mesh(
          addGeo(new THREE.BoxGeometry(2.9, 0.14, 4.4)),
          baseboardMat
        );
        bayFrame.position.set(cx, ROOM_H - 0.05, 0);
        scene.add(bayFrame);

        const bayPanel = new THREE.Mesh(
          addGeo(new THREE.PlaneGeometry(2.6, 4.1)),
          skylightMat
        );
        bayPanel.rotation.x = Math.PI * 0.5;
        bayPanel.position.set(cx, ROOM_H - 0.125, 0);
        scene.add(bayPanel);
      });
    } else {
      // Monumental central skylight for the Installations hall
      const skylightFrame = new THREE.Mesh(
        addGeo(new THREE.BoxGeometry(5.2, 0.12, 3.8)),
        baseboardMat
      );
      skylightFrame.position.set(0, ROOM_H - 0.04, 0);
      scene.add(skylightFrame);

      const skylightPanel = new THREE.Mesh(
        addGeo(new THREE.PlaneGeometry(4.8, 3.4)),
        skylightMat
      );
      skylightPanel.rotation.x = Math.PI * 0.5;
      skylightPanel.position.set(0, ROOM_H - 0.105, 0);
      scene.add(skylightPanel);
    }

    // 4 Walls
    const northWall = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)), wallMat);
    northWall.position.set(0, ROOM_H * 0.5, -ROOM_D * 0.5);
    northWall.receiveShadow = true;
    scene.add(northWall);

    const southWall = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_H)), wallMat);
    southWall.position.set(0, ROOM_H * 0.5, ROOM_D * 0.5);
    southWall.rotation.y = Math.PI;
    southWall.receiveShadow = true;
    scene.add(southWall);

    const eastWall = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)), wallMat);
    eastWall.position.set(ROOM_W * 0.5, ROOM_H * 0.5, 0);
    eastWall.rotation.y = -Math.PI * 0.5;
    eastWall.receiveShadow = true;
    scene.add(eastWall);

    const westWall = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_D, ROOM_H)), wallMat);
    westWall.position.set(-ROOM_W * 0.5, ROOM_H * 0.5, 0);
    westWall.rotation.y = Math.PI * 0.5;
    westWall.receiveShadow = true;
    scene.add(westWall);

    // Architectural Baseboard (Zoccolino)
    const bbH = roomId === 'pittura' ? 0.16 : 0.13;
    const bbD = 0.028;
    const bbNSGeo = addGeo(new THREE.BoxGeometry(ROOM_W, bbH, bbD));
    const bbEWGeo = addGeo(new THREE.BoxGeometry(bbD, bbH, ROOM_D));

    const bbNorth = new THREE.Mesh(bbNSGeo, baseboardMat);
    bbNorth.position.set(0, bbH * 0.5, -ROOM_D * 0.5 + bbD * 0.5);
    scene.add(bbNorth);

    const bbSouth = new THREE.Mesh(bbNSGeo, baseboardMat);
    bbSouth.position.set(0, bbH * 0.5, ROOM_D * 0.5 - bbD * 0.5);
    scene.add(bbSouth);

    const bbEast = new THREE.Mesh(bbEWGeo, baseboardMat);
    bbEast.position.set(ROOM_W * 0.5 - bbD * 0.5, bbH * 0.5, 0);
    scene.add(bbEast);

    const bbWest = new THREE.Mesh(bbEWGeo, baseboardMat);
    bbWest.position.set(-ROOM_W * 0.5 + bbD * 0.5, bbH * 0.5, 0);
    scene.add(bbWest);

    // Suspended Gallery Lighting Track Rails
    const trackY = ROOM_H - 0.22;
    const trackInset = 1.38;
    const trackNSGeo = addGeo(new THREE.BoxGeometry(ROOM_W - trackInset * 2, 0.04, 0.05));
    const trackEWGeo = addGeo(new THREE.BoxGeometry(0.05, 0.04, ROOM_D - trackInset * 2));

    const trackN = new THREE.Mesh(trackNSGeo, trackMat);
    trackN.position.set(0, trackY, -ROOM_D * 0.5 + trackInset);
    scene.add(trackN);

    const trackS = new THREE.Mesh(trackNSGeo, trackMat);
    trackS.position.set(0, trackY, ROOM_D * 0.5 - trackInset);
    scene.add(trackS);

    const trackE = new THREE.Mesh(trackEWGeo, trackMat);
    trackE.position.set(ROOM_W * 0.5 - trackInset, trackY, 0);
    scene.add(trackE);

    const trackW = new THREE.Mesh(trackEWGeo, trackMat);
    trackW.position.set(-ROOM_W * 0.5 + trackInset, trackY, 0);
    scene.add(trackW);

    // Minimalist Central Museum Bench
    const benchGroup = new THREE.Group();
    const benchW = roomId === 'pittura' ? 2.15 : 1.75;
    const benchTop = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(benchW, 0.09, 0.56)),
      benchTopMat
    );
    benchTop.position.y = 0.43;
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    benchGroup.add(benchTop);

    const legGeo = addGeo(new THREE.BoxGeometry(0.07, 0.38, 0.48));
    [-benchW * 0.38, benchW * 0.38].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, trackMat);
      leg.position.set(lx, 0.19, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      benchGroup.add(leg);
    });
    scene.add(benchGroup);

    // --- Gallery Lighting ---
    const ambientLight = new THREE.AmbientLight(
      profile.ambientColor,
      isLiteMode ? profile.ambientIntensity * 1.45 : profile.ambientIntensity
    );
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(
      '#ffffff',
      '#7a756c',
      isLiteMode ? 0.68 : 0.46
    );
    hemiLight.position.set(0, ROOM_H, 0);
    scene.add(hemiLight);

    const skylightFill = new THREE.PointLight(
      '#fffdf8',
      (roomId === 'pittura' ? 4.0 : 6.2) * (isLiteMode ? 1.35 : 1),
      20,
      isLiteMode ? 1.2 : 1.5
    );
    skylightFill.position.set(0, ROOM_H - 0.45, 0);
    scene.add(skylightFill);

    // 4 Wall-level Shadow-Casting Spotlights (desktop / high-end only)
    if (!isLiteMode) {
      const wallShadowSpots: { pos: [number, number, number]; target: [number, number, number] }[] = [
        { pos: [0, trackY - 0.08, -ROOM_D * 0.5 + 2.45], target: [0, HANG_Y - 0.1, -ROOM_D * 0.5] },
        { pos: [ROOM_W * 0.5 - 2.45, trackY - 0.08, 0], target: [ROOM_W * 0.5, HANG_Y - 0.1, 0] },
        { pos: [0, trackY - 0.08, ROOM_D * 0.5 - 2.45], target: [0, HANG_Y - 0.1, ROOM_D * 0.5] },
        { pos: [-ROOM_W * 0.5 + 2.45, trackY - 0.08, 0], target: [-ROOM_W * 0.5, HANG_Y - 0.1, 0] },
      ];

      wallShadowSpots.forEach(({ pos, target }) => {
        const sLight = new THREE.SpotLight(
          profile.spotColor,
          profile.wallSpotIntensity,
          16,
          Math.PI * 0.44,
          0.65,
          1.45
        );
        sLight.position.set(...pos);
        sLight.target.position.set(...target);
        sLight.castShadow = true;
        sLight.shadow.mapSize.set(1024, 1024);
        sLight.shadow.bias = -0.0005;
        sLight.shadow.normalBias = 0.018;
        sLight.shadow.camera.near = 0.8;
        sLight.shadow.camera.far = 12;
        scene.add(sLight);
        scene.add(sLight.target);
      });
    }

    // --- Mount All Artworks with Medium-Specific 3D Physical Framing ---
    const placements = computeArtworkPlacements(artworks, ROOM_W, ROOM_D, HANG_Y);
    const mountedArtworks: MountedArtwork[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const localInvertUniforms: { value: number }[] = [];
    invertUniformsRef.current = localInvertUniforms;
    const textureLoader = new THREE.TextureLoader();

    const spotHousingGeo = addGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.19, 16));
    const pinGeo = addGeo(new THREE.CylinderGeometry(0.012, 0.012, WALL_STANDOFF, 10));
    const plaqueGeo = addGeo(new THREE.BoxGeometry(0.22, 0.13, 0.008));
    const plaqueMat = new THREE.MeshStandardMaterial({
      color: roomId === 'grafica' ? '#e8e6e0' : '#f4f4f0',
      roughness: 0.7,
      metalness: 0.0,
    });
    disposables.push(plaqueMat);

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(hitMat);

    let loadedCounter = 0;
    const bgTimers: number[] = [];

    const applyTextureToMounted = (m: MountedArtwork, tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;

      const prevTex = m.currentTex;
      m.currentTex = tex;
      disposables.push(tex);

      m.frontMaterial.map = tex;
      m.frontMaterial.needsUpdate = true;

      if (m.depthMaterial) {
        m.depthMaterial.map = tex;
        m.depthMaterial.needsUpdate = true;

        const prevDepth = m.frontMesh.customDepthMaterial;
        const customDepth = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking,
          map: tex,
          alphaTest: 0.16,
        });
        disposables.push(customDepth);
        m.frontMesh.customDepthMaterial = customDepth;

        if (prevDepth && prevDepth instanceof THREE.Material) {
          prevDepth.dispose();
        }
      }

      if (prevTex && prevTex !== tex) {
        prevTex.dispose();
      }
    };

    const upgradeArtworkToHd = (m: MountedArtwork) => {
      if (disposed || m.hdState !== 'idle') return;
      m.hdState = 'loading';
      textureLoader.load(
        m.artwork.hdImage,
        (hdTex) => {
          if (disposed) {
            hdTex.dispose();
            return;
          }
          m.hdState = 'loaded';
          applyTextureToMounted(m, hdTex);
        },
        undefined,
        () => {
          m.hdState = 'idle';
        }
      );
    };

    const startBackgroundHdUpgrades = () => {
      // On mobile / low-power devices, keep lightweight WebP thumbnails in the 3D room
      // and upgrade only the single artwork tapped into focus (saves VRAM & prevents OOM).
      if (isLiteMode) return;
      mountedArtworks.forEach((m, idx) => {
        const timerId = window.setTimeout(() => {
          upgradeArtworkToHd(m);
        }, 200 + idx * 170);
        bgTimers.push(timerId);
      });
    };

    artworks.forEach((art) => {
      const placement = placements.get(art.id);
      if (!placement) return;

      const framing = art.framingMode ?? 'sculptural-cutout';
      const aspect = art.naturalWidth / Math.max(art.naturalHeight, 1);
      const artH = art.displayHeightMeters;
      const artW = artH * aspect;

      const group = new THREE.Group();
      group.position.copy(placement.position);
      group.rotation.y = placement.rotationY;
      scene.add(group);

      const planeGeo = addGeo(new THREE.PlaneGeometry(artW, artH));
      let frontMaterial: THREE.MeshStandardMaterial;
      let frontMesh: THREE.Mesh;
      let depthMaterial: THREE.MeshStandardMaterial | null = null;
      let invertUniform: { value: number } | null = null;
      let totalOuterW = artW;
      let totalOuterH = artH;
      let frontZ = WALL_STANDOFF;

      if (framing === 'graphic-passepartout') {
        // 3D Matte-Black Box Frame + Recessed Warm Ivory Archival Passepartout
        const matPad = 0.085;
        const frameThick = 0.032;
        const frameDepth = 0.062;
        const matW = artW + matPad * 2;
        const matH = artH + matPad * 2;
        totalOuterW = matW + frameThick * 2;
        totalOuterH = matH + frameThick * 2;

        // Backing board
        const backMesh = new THREE.Mesh(
          addGeo(new THREE.BoxGeometry(matW, matH, 0.034)),
          passepartoutMat
        );
        backMesh.position.z = 0.017;
        backMesh.castShadow = true;
        backMesh.receiveShadow = true;
        group.add(backMesh);

        // Inner window bevel outline
        const bevelMesh = new THREE.Mesh(
          addGeo(new THREE.PlaneGeometry(artW + 0.014, artH + 0.014)),
          passepartoutBevelMat
        );
        bevelMesh.position.z = 0.0355;
        group.add(bevelMesh);

        // 4 Physical 3D Black Box-Frame Bars
        const topBarGeo = addGeo(new THREE.BoxGeometry(totalOuterW, frameThick, frameDepth));
        const sideBarGeo = addGeo(new THREE.BoxGeometry(frameThick, matH, frameDepth));

        const fTop = new THREE.Mesh(topBarGeo, graphicFrameMat);
        fTop.position.set(0, (matH + frameThick) * 0.5, frameDepth * 0.5);
        fTop.castShadow = true;
        group.add(fTop);

        const fBot = new THREE.Mesh(topBarGeo, graphicFrameMat);
        fBot.position.set(0, -(matH + frameThick) * 0.5, frameDepth * 0.5);
        fBot.castShadow = true;
        group.add(fBot);

        const fLeft = new THREE.Mesh(sideBarGeo, graphicFrameMat);
        fLeft.position.set(-(matW + frameThick) * 0.5, 0, frameDepth * 0.5);
        fLeft.castShadow = true;
        group.add(fLeft);

        const fRight = new THREE.Mesh(sideBarGeo, graphicFrameMat);
        fRight.position.set((matW + frameThick) * 0.5, 0, frameDepth * 0.5);
        fRight.castShadow = true;
        group.add(fRight);

        invertUniform = { value: invertGraficaRef.current ? 1 : 0 };
        localInvertUniforms.push(invertUniform);
        const uRef = invertUniform;

        frontMaterial = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          roughness: 0.78,
          metalness: 0.02,
        });
        frontMaterial.onBeforeCompile = (shader) => {
          shader.uniforms.uInvert = uRef;
          shader.fragmentShader =
            'uniform float uInvert;\n' +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              `#include <map_fragment>
              if (uInvert > 0.5) {
                diffuseColor.rgb = vec3(1.0) - diffuseColor.rgb;
              }`
            );
        };
        disposables.push(frontMaterial);

        frontZ = 0.038;
        frontMesh = new THREE.Mesh(planeGeo, frontMaterial);
        frontMesh.position.z = frontZ;
        group.add(frontMesh);
      } else if (framing === 'painting-floater') {
        // 3D Deep Stretcher Canvas + Shadow-Gap Floater Frame (Cassetta Americana)
        const canvasDepth = 0.054;
        const floatGap = 0.016;
        const frameThick = 0.028;
        const frameDepth = 0.074;
        const innerW = artW + floatGap * 2;
        const innerH = artH + floatGap * 2;
        totalOuterW = innerW + frameThick * 2;
        totalOuterH = innerH + frameThick * 2;

        // Dark recessed shadow-gap backplate
        const shadowPlate = new THREE.Mesh(
          addGeo(new THREE.BoxGeometry(innerW, innerH, 0.014)),
          trackMat
        );
        shadowPlate.position.z = 0.007;
        group.add(shadowPlate);

        // Deep 3D linen stretcher block
        const stretcher = new THREE.Mesh(
          addGeo(new THREE.BoxGeometry(artW, artH, canvasDepth)),
          canvasEdgeMat
        );
        stretcher.position.z = 0.01 + canvasDepth * 0.5;
        stretcher.castShadow = true;
        stretcher.receiveShadow = true;
        group.add(stretcher);

        // 4 Outer Floater Frame Bars
        const topBarGeo = addGeo(new THREE.BoxGeometry(totalOuterW, frameThick, frameDepth));
        const sideBarGeo = addGeo(new THREE.BoxGeometry(frameThick, innerH, frameDepth));

        const fTop = new THREE.Mesh(topBarGeo, floaterFrameMat);
        fTop.position.set(0, (innerH + frameThick) * 0.5, frameDepth * 0.5);
        fTop.castShadow = true;
        group.add(fTop);

        const fBot = new THREE.Mesh(topBarGeo, floaterFrameMat);
        fBot.position.set(0, -(innerH + frameThick) * 0.5, frameDepth * 0.5);
        fBot.castShadow = true;
        group.add(fBot);

        const fLeft = new THREE.Mesh(sideBarGeo, floaterFrameMat);
        fLeft.position.set(-(innerW + frameThick) * 0.5, 0, frameDepth * 0.5);
        fLeft.castShadow = true;
        group.add(fLeft);

        const fRight = new THREE.Mesh(sideBarGeo, floaterFrameMat);
        fRight.position.set((innerW + frameThick) * 0.5, 0, frameDepth * 0.5);
        fRight.castShadow = true;
        group.add(fRight);

        frontMaterial = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          roughness: 0.45,
          metalness: 0.04,
        });
        disposables.push(frontMaterial);

        frontZ = 0.01 + canvasDepth + 0.002;
        frontMesh = new THREE.Mesh(planeGeo, frontMaterial);
        frontMesh.position.z = frontZ;
        group.add(frontMesh);
      } else {
        // Sculptural Cutout (10 transparent PNG installations with 3D slices & standoff pins)
        frontMaterial = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          transparent: true,
          alphaTest: 0.06,
          roughness: 0.56,
          metalness: 0.12,
          side: THREE.DoubleSide,
        });
        disposables.push(frontMaterial);

        frontMesh = new THREE.Mesh(planeGeo, frontMaterial);
        frontMesh.position.z = WALL_STANDOFF;
        frontMesh.castShadow = true;
        frontMesh.receiveShadow = false;
        group.add(frontMesh);

        depthMaterial = new THREE.MeshStandardMaterial({
          color: '#2c2925',
          transparent: true,
          alphaTest: 0.22,
          roughness: 0.85,
          metalness: 0.1,
          side: THREE.DoubleSide,
        });
        disposables.push(depthMaterial);

        [0.082, 0.068, 0.054, 0.04].forEach((zOff) => {
          const slice = new THREE.Mesh(planeGeo, depthMaterial!);
          slice.position.z = zOff;
          group.add(slice);
        });

        [-artW * 0.28, artW * 0.28].forEach((px) => {
          const pin = new THREE.Mesh(pinGeo, trackMat);
          pin.rotation.x = Math.PI * 0.5;
          pin.position.set(px, artH * 0.34, WALL_STANDOFF * 0.5);
          group.add(pin);
        });
      }

      // Physical wall museum plaque positioned discretely to the lower-right of the outer frame
      const wallPlaque = new THREE.Mesh(plaqueGeo, plaqueMat);
      wallPlaque.position.set(totalOuterW * 0.5 + 0.2, -totalOuterH * 0.36, 0.005);
      wallPlaque.castShadow = true;
      group.add(wallPlaque);

      // Invisible hit plane covering full framed bounds
      const hitGeo = addGeo(new THREE.PlaneGeometry(totalOuterW, totalOuterH));
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.z = frontZ + 0.025;
      hitMesh.userData.artworkId = art.id;
      group.add(hitMesh);
      hitMeshes.push(hitMesh);

      // Dedicated gallery accent SpotLight + physical track fixture
      const worldCenter = placement.position
        .clone()
        .addScaledVector(placement.normal, frontZ);
      const fixturePos = placement.position
        .clone()
        .addScaledVector(placement.normal, trackInset);
      fixturePos.y = trackY - 0.1;

      const spotHousing = new THREE.Mesh(spotHousingGeo, trackMat);
      spotHousing.position.copy(fixturePos);
      spotHousing.lookAt(worldCenter);
      spotHousing.rotateX(Math.PI * 0.5);
      scene.add(spotHousing);

      const baseSpotIntensity = profile.artSpotIntensity;
      let artSpot: THREE.SpotLight | null = null;
      if (!isLiteMode) {
        artSpot = new THREE.SpotLight(
          profile.spotColor,
          baseSpotIntensity,
          9.8,
          Math.PI * 0.26,
          0.72,
          1.5
        );
        artSpot.position.copy(fixturePos);
        artSpot.target.position.copy(worldCenter);
        artSpot.castShadow = false;
        scene.add(artSpot);
        scene.add(artSpot.target);
      }

      const mounted: MountedArtwork = {
        artwork: art,
        group,
        hitMesh,
        frontMesh,
        frontMaterial,
        depthMaterial,
        invertUniform,
        worldCenter,
        normal: placement.normal.clone(),
        width: totalOuterW,
        height: totalOuterH,
        spotLight: artSpot,
        baseSpotIntensity,
        hdState: 'idle',
        currentTex: null,
      };
      mountedArtworks.push(mounted);

      // Phase 1: Instant boot via lightweight WebP thumbnail
      textureLoader.load(
        art.thumbImage,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          if (mounted.hdState !== 'loaded') {
            applyTextureToMounted(mounted, tex);
          } else {
            tex.dispose();
          }

          loadedCounter += 1;
          setLoadedCount(loadedCounter);
          if (loadedCounter === artworks.length) {
            startBackgroundHdUpgrades();
          }
        },
        undefined,
        () => {
          if (!disposed) {
            // Fallback straight to hdImage if thumb missing
            upgradeArtworkToHd(mounted);
            loadedCounter += 1;
            setLoadedCount(loadedCounter);
            if (loadedCounter === artworks.length) {
              startBackgroundHdUpgrades();
            }
          }
        }
      );
    });

    // --- Camera Exploration & GSAP Choreography ---
    const exploreOrigin = new THREE.Vector3(0, EYE_Y, 0.35);
    const lookTarget = new THREE.Vector3(0, HANG_Y - 0.08, -ROOM_D * 0.5);
    const camState = {
      yaw: 0,
      pitch: 0.02,
      targetYaw: 0,
      targetPitch: 0.02,
      isTransitioning: false,
    };

    let activeTween: gsap.core.Timeline | null = null;

    const killActiveTween = () => {
      if (activeTween) {
        activeTween.kill();
        activeTween = null;
      }
      camState.isTransitioning = false;
    };

    const computeIdealFocusDistance = (m: MountedArtwork): number => {
      const vFovRad = THREE.MathUtils.degToRad(FOCUS_FOV);
      const hFovRad = 2 * Math.atan(Math.tan(vFovRad * 0.5) * camera.aspect);
      const distV = (m.height * 0.5) / Math.tan(vFovRad * 0.5);
      const distH = (m.width * 0.5) / Math.tan(hFovRad * 0.5);
      const margin = camera.aspect < 0.85 ? 1.52 : 1.36;
      return Math.max(distV, distH) * margin;
    };

    const focusArtworkById = (artId: string) => {
      const match = mountedArtworks.find((m) => m.artwork.id === artId);
      if (!match) return;

      upgradeArtworkToHd(match);

      killActiveTween();
      camState.isTransitioning = true;

      const dist = computeIdealFocusDistance(match);
      const destPos = match.worldCenter.clone().addScaledVector(match.normal, dist);
      destPos.x = THREE.MathUtils.clamp(destPos.x, -ROOM_W * 0.5 + 1.05, ROOM_W * 0.5 - 1.05);
      destPos.z = THREE.MathUtils.clamp(destPos.z, -ROOM_D * 0.5 + 1.05, ROOM_D * 0.5 - 1.05);
      destPos.y = match.worldCenter.y - 0.04;

      const destLook = match.worldCenter.clone();
      if (camera.aspect < 0.85) {
        destLook.y -= 0.14;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          camState.isTransitioning = false;
          activeTween = null;
        },
      });

      tl.to(
        camera.position,
        {
          x: destPos.x,
          y: destPos.y,
          z: destPos.z,
          duration: 1.05,
          ease: 'power3.inOut',
        },
        0
      )
        .to(
          lookTarget,
          {
            x: destLook.x,
            y: destLook.y,
            z: destLook.z,
            duration: 1.05,
            ease: 'power3.inOut',
          },
          0
        )
        .to(
          camera,
          {
            fov: FOCUS_FOV,
            duration: 1.0,
            ease: 'power3.inOut',
            onUpdate: () => camera.updateProjectionMatrix(),
          },
          0
        );

      activeTween = tl;
    };

    const returnToExploreRoom = () => {
      killActiveTween();
      camState.isTransitioning = true;

      const dir = lookTarget.clone().sub(exploreOrigin).normalize();
      const targetYaw = Math.atan2(-dir.x, -dir.z);
      const targetPitch = THREE.MathUtils.clamp(
        Math.asin(THREE.MathUtils.clamp(dir.y, -0.5, 0.5)),
        -0.25,
        0.25
      );

      const destLook = new THREE.Vector3(
        exploreOrigin.x - Math.sin(targetYaw) * Math.cos(targetPitch) * 6,
        exploreOrigin.y + Math.sin(targetPitch) * 6,
        exploreOrigin.z - Math.cos(targetYaw) * Math.cos(targetPitch) * 6
      );

      const tl = gsap.timeline({
        onComplete: () => {
          camState.yaw = targetYaw;
          camState.targetYaw = targetYaw;
          camState.pitch = targetPitch;
          camState.targetPitch = targetPitch;
          camState.isTransitioning = false;
          activeTween = null;
        },
      });

      tl.to(
        camera.position,
        {
          x: exploreOrigin.x,
          y: exploreOrigin.y,
          z: exploreOrigin.z,
          duration: 0.95,
          ease: 'power3.inOut',
        },
        0
      )
        .to(
          lookTarget,
          {
            x: destLook.x,
            y: destLook.y,
            z: destLook.z,
            duration: 0.95,
            ease: 'power3.inOut',
          },
          0
        )
        .to(
          camera,
          {
            fov: EXPLORE_FOV,
            duration: 0.9,
            ease: 'power3.inOut',
            onUpdate: () => camera.updateProjectionMatrix(),
          },
          0
        );

      activeTween = tl;
    };

    controllerRef.current = {
      focusArtwork: (art) => focusArtworkById(art.id),
      returnToExplore: returnToExploreRoom,
      nudgeYaw: (deltaRad) => {
        if (galleryStateRef.current === 'explore' && !camState.isTransitioning) {
          camState.targetYaw += deltaRad;
        }
      },
    };

    // --- Raycasting & Pointer Navigation ---
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let maxDrift = 0;
    let hoveredId: string | null = null;

    const raycastArtwork = (clientX: number, clientY: number): MountedArtwork | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      const artId = hits[0].object.userData.artworkId as string | undefined;
      return mountedArtworks.find((m) => m.artwork.id === artId) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (galleryStateRef.current === 'inspect') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
      maxDrift = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (galleryStateRef.current === 'inspect') return;

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        const drift = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (drift > maxDrift) maxDrift = drift;

        if (galleryStateRef.current === 'explore' && !camState.isTransitioning) {
          camState.targetYaw += dx * 0.0044;
          camState.targetPitch = THREE.MathUtils.clamp(
            camState.targetPitch + dy * 0.0032,
            -0.36,
            0.34
          );
        }
        return;
      }

      if (e.pointerType === 'mouse' && !camState.isTransitioning) {
        const hit = raycastArtwork(e.clientX, e.clientY);
        const nextId = hit ? hit.artwork.id : null;
        if (nextId !== hoveredId) {
          hoveredId = nextId;
          setHoveredArtwork(hit ? hit.artwork : null);
          renderer.domElement.style.cursor = nextId
            ? galleryStateRef.current === 'focus' && focusedArtworkRef.current?.id === nextId
              ? 'zoom-in'
              : 'pointer'
            : galleryStateRef.current === 'explore'
            ? 'grab'
            : 'default';
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (galleryStateRef.current === 'inspect') return;

      const finalDrift = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (
        galleryStateRef.current === 'focus' &&
        e.pointerType !== 'mouse' &&
        !camState.isTransitioning &&
        artworks.length > 1
      ) {
        const dx = e.clientX - downX;
        const dy = e.clientY - downY;
        if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          const currentIdx = focusedArtworkRef.current
            ? artworks.findIndex((a) => a.id === focusedArtworkRef.current!.id)
            : -1;
          const dir = dx < 0 ? 1 : -1;
          const nextIdx =
            currentIdx === -1
              ? dir > 0
                ? 0
                : artworks.length - 1
              : (currentIdx + dir + artworks.length) % artworks.length;
          const nextArt = artworks[nextIdx];
          if (nextArt) {
            kveeAudio.playUiTick();
            setFocusedArtwork(nextArt);
            focusArtworkById(nextArt.id);
          }
          return;
        }
      }

      if (Math.max(maxDrift, finalDrift) >= 6) return;

      const hit = raycastArtwork(e.clientX, e.clientY);

      if (galleryStateRef.current === 'explore') {
        if (hit) {
          kveeAudio.playSectionClick();
          setFocusedArtwork(hit.artwork);
          setGalleryState('focus');
          focusArtworkById(hit.artwork.id);
        }
      } else if (galleryStateRef.current === 'focus') {
        if (hit) {
          if (focusedArtworkRef.current?.id === hit.artwork.id) {
            kveeAudio.playSectionClick();
            setGalleryState('inspect');
          } else {
            kveeAudio.playSectionClick();
            setFocusedArtwork(hit.artwork);
            focusArtworkById(hit.artwork.id);
          }
        } else {
          kveeAudio.playUiTick();
          setFocusedArtwork(null);
          setGalleryState('explore');
          returnToExploreRoom();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (galleryStateRef.current !== 'explore' || camState.isTransitioning) return;
      e.preventDefault();
      camState.targetYaw -= (e.deltaX !== 0 ? e.deltaX : e.deltaY * 0.5) * 0.0018;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      if (galleryStateRef.current === 'inspect') {
        clock.getDelta();
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);

      if (galleryStateRef.current === 'explore' && !camState.isTransitioning) {
        const damping = 1 - Math.exp(-dt * 8.5);
        camState.yaw += (camState.targetYaw - camState.yaw) * damping;
        camState.pitch += (camState.targetPitch - camState.pitch) * damping;

        lookTarget.set(
          camera.position.x - Math.sin(camState.yaw) * Math.cos(camState.pitch) * 6,
          camera.position.y + Math.sin(camState.pitch) * 6,
          camera.position.z - Math.cos(camState.yaw) * Math.cos(camState.pitch) * 6
        );
      }

      const activeFocusId = focusedArtworkRef.current?.id ?? null;
      for (const m of mountedArtworks) {
        if (!m.spotLight) continue;
        const isHighlighted = m.artwork.id === hoveredId || m.artwork.id === activeFocusId;
        const targetIntensity = isHighlighted ? m.baseSpotIntensity * 1.48 : m.baseSpotIntensity;
        m.spotLight.intensity += (targetIntensity - m.spotLight.intensity) * Math.min(1, dt * 7);
      }

      camera.lookAt(lookTarget);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      bgTimers.forEach((id) => window.clearTimeout(id));
      killActiveTween();
      controllerRef.current = null;
      invertUniformsRef.current = [];
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);

      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [artworks, roomId]);

  const isLoading = loadedCount < artworks.length;
  const activeIdx = focusedArtwork
    ? artworks.findIndex((a) => a.id === focusedArtwork.id)
    : -1;

  const roomTabs: ExhibitionRoomId[] = ['grafica', 'pittura', 'installazione'];

  return (
    <section
      className="exhibition-modal museum-gallery-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`Galleria Museale 3D KVEE — ${roomMeta.eyebrow}`}
    >
      {/* Top Architectural Bar with 3 Room Switchers + Random 9 Rotation + Close */}
      <header
        className={`sculpture-intro__hud-top museum-hud-top${
          galleryState === 'inspect' ? ' museum-hud--hidden' : ''
        }`}
      >
        <div className="top-bar__brand" style={{ pointerEvents: 'none' }}>
          <KveeLogo height={20} />
        </div>

        <div className="museum-hud-center">
          <div className="museum-room-tabs" role="tablist" aria-label="Ambienti 3D KVEE">
            {roomTabs.map((tabId) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={roomId === tabId}
                data-active={roomId === tabId}
                className="museum-room-tab mono"
                onClick={() => {
                  if (roomId !== tabId) {
                    onSwitchRoom(tabId);
                  }
                }}
              >
                {EXHIBITION_ROOMS[tabId].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="top-bar__actions">
          {roomMeta.allowPolarityInvert && onToggleInvertGrafica && (
            <button
              type="button"
              className="top-bar__action-btn mono"
              onClick={onToggleInvertGrafica}
              aria-pressed={invertGrafica}
            >
              {invertGrafica ? '◑ N/B' : '◐ B/N'}
            </button>
          )}
          {roomMeta.isRandomRotation && (
            <button
              type="button"
              className="top-bar__action-btn mono"
              onClick={handleReshuffleRandom}
              title="Estrai altre 9 opere casuali"
            >
              ↻ RUOTA 9 OPERE
            </button>
          )}
          <button
            type="button"
            className="top-bar__action-btn cta-aqua mono"
            onClick={onClose}
            aria-label="Chiudi galleria museale"
          >
            CHIUDI [ESC]
          </button>
        </div>
      </header>

      {/* WebGL 3D Museum Canvas */}
      <div ref={containerRef} className="sculpture-intro__canvas-wrap museum-canvas-wrap">
        {isLoading && (
          <div className="museum-loader mono" aria-live="polite">
            <span>ALLESTIMENTO AMBIENTE 3D</span>
            <strong>
              {loadedCount} / {artworks.length} OPERE
            </strong>
          </div>
        )}

        {/* State 1: Subtle Hover Label Pill */}
        {galleryState === 'explore' && hoveredArtwork && !isLoading && (
          <div className="museum-hover-pill mono" aria-live="polite">
            <span>{hoveredArtwork.index}</span>
            <strong>{hoveredArtwork.title}</strong>
            <span>CLICCA PER OSSERVARE</span>
          </div>
        )}

        {/* State 2: Museum Plaque & Artwork Focus Controls */}
        {galleryState === 'focus' && focusedArtwork && (
          <>
            <div className="museum-inspect-hint mono">
              <span>⊕ CLICCA SULL’OPERA PER ISPEZIONE ASSOLUTA 100%</span>
            </div>

            <aside
              className="museum-plaque"
              aria-live="polite"
              aria-label={`Targhetta museale ${focusedArtwork.title}`}
            >
              <div className="museum-plaque__header mono">
                <span>
                  {focusedArtwork.index} · {focusedArtwork.wallLabel}
                </span>
                <span>
                  {activeIdx + 1} / {artworks.length}
                </span>
              </div>

              <div className="museum-plaque__body">
                <div className="museum-plaque__title-row">
                  <h3 className="museum-plaque__title">{focusedArtwork.title}</h3>
                  <span className="museum-plaque__year mono">{focusedArtwork.year}</span>
                </div>
                <p className="museum-plaque__medium">{focusedArtwork.medium}</p>
                <p className="museum-plaque__desc">{focusedArtwork.description}</p>
                <div className="museum-plaque__dims mono">
                  <span>DIMENSIONI</span>
                  <strong>{focusedArtwork.dimensions}</strong>
                </div>
              </div>

              <div className="museum-plaque__actions mono">
                <button
                  type="button"
                  className="museum-plaque__btn"
                  onClick={() => handleStepArtwork(-1)}
                  aria-label="Opera precedente"
                >
                  ← PREC
                </button>
                <button
                  type="button"
                  className="museum-plaque__btn"
                  onClick={() => handleStepArtwork(1)}
                  aria-label="Opera successiva"
                >
                  SUCC →
                </button>
                <button
                  type="button"
                  className="museum-plaque__btn museum-plaque__btn--primary"
                  onClick={handleEnterInspect}
                  aria-label="Apri ispezione ad alta risoluzione"
                >
                  ⊕ ISPEZIONA
                </button>
                <button
                  type="button"
                  className="museum-plaque__btn"
                  onClick={handleReturnToExplore}
                  aria-label="Torna alla sala"
                >
                  SALA [ESC]
                </button>
              </div>
            </aside>
          </>
        )}
      </div>

      {/* Bottom Minimal Navigation Bar */}
      <footer
        className={`exhibition-hud-bottom museum-hud-bottom mono${
          galleryState === 'inspect' ? ' museum-hud--hidden' : ''
        }`}
      >
        <div className="sculpture-intro__hint">
          {galleryState === 'explore' ? (
            <>
              <span>{roomMeta.dragHint}</span>
              <span className="sculpture-intro__hint-secondary">/</span>
              <span className="sculpture-intro__hint-secondary">
                {roomMeta.clickHint}
              </span>
            </>
          ) : (
            <span>CLICCA FUORI DALL’OPERA O PREMI ESC PER TORNARE ALLA SALA</span>
          )}
        </div>

        <div className="exhibition-hud-controls">
          <button
            type="button"
            className="sculpture-intro__btn"
            onClick={() => handleStepArtwork(-1)}
            aria-label="Opera precedente"
          >
            ← PREC
          </button>
          <button
            type="button"
            className="sculpture-intro__btn"
            onClick={() => handleStepArtwork(1)}
            aria-label="Opera successiva"
          >
            SUCC →
          </button>
          {galleryState === 'focus' && (
            <button
              type="button"
              className="sculpture-intro__btn"
              onClick={handleReturnToExplore}
            >
              TORNA ALLA SALA
            </button>
          )}
        </div>
      </footer>

      {/* State 3: Dark Focus Mode — Native Full-Resolution DOM Inspector */}
      {galleryState === 'inspect' && focusedArtwork && (
        <DarkFocusInspector
          artwork={focusedArtwork}
          inverted={roomId === 'grafica' ? invertGrafica : false}
          onToggleInvert={roomId === 'grafica' ? onToggleInvertGrafica : undefined}
          onExit={handleExitInspect}
        />
      )}
    </section>
  );
}
