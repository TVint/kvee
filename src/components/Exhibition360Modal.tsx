import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  KVEE_SITE,
  type ExhibitionArtwork,
  type MuseumWallId,
  type ThemeMode,
} from '../data/kvee';
import { KveeLogo } from './KveeLogo';
import { DarkFocusInspector } from './DarkFocusInspector';
import { kveeAudio } from '../audio/kveeAudio';

interface Exhibition360ModalProps {
  theme: ThemeMode;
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
  artPivot: THREE.Group;
  hitMesh: THREE.Mesh;
  frontMesh: THREE.Mesh;
  frontMaterial: THREE.MeshStandardMaterial;
  depthMaterial: THREE.MeshStandardMaterial;
  worldCenter: THREE.Vector3;
  normal: THREE.Vector3;
  width: number;
  height: number;
  spotLight: THREE.SpotLight;
  baseSpotIntensity: number;
  hdState: 'idle' | 'loading' | 'loaded';
  currentTex: THREE.Texture | null;
  hoverTargetX: number;
  hoverTargetY: number;
  hoverCurX: number;
  hoverCurY: number;
  hoverPop: number;
}

const ROOM_W = 9.6;
const ROOM_D = 7.4;
const ROOM_H = 4.1;
const EYE_Y = 1.82;
const HANG_Y = 2.02;
const WALL_STANDOFF = 0.095;
const EXPLORE_FOV = 54;
const FOCUS_FOV = 44;

function computeArtworkPlacements(artworks: ExhibitionArtwork[]): Map<string, WallPlacement> {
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

    const span = wall === 'north' || wall === 'south' ? ROOM_W - 3.3 : ROOM_D - 3.4;
    const step = count > 1 ? span / (count - 1) : 0;

    items.forEach((art, idx) => {
      const offset = count > 1 ? -span * 0.5 + idx * step : 0;
      if (wall === 'north') {
        map.set(art.id, {
          position: new THREE.Vector3(offset, HANG_Y, -ROOM_D * 0.5),
          rotationY: 0,
          normal: new THREE.Vector3(0, 0, 1),
        });
      } else if (wall === 'east') {
        map.set(art.id, {
          position: new THREE.Vector3(ROOM_W * 0.5, HANG_Y, offset),
          rotationY: -Math.PI * 0.5,
          normal: new THREE.Vector3(-1, 0, 0),
        });
      } else if (wall === 'south') {
        map.set(art.id, {
          position: new THREE.Vector3(-offset, HANG_Y, ROOM_D * 0.5),
          rotationY: Math.PI,
          normal: new THREE.Vector3(0, 0, -1),
        });
      } else {
        map.set(art.id, {
          position: new THREE.Vector3(-ROOM_W * 0.5, HANG_Y, -offset),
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

function createPlasterTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#ece9e2';
  ctx.fillRect(0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * 9;
    data[i] = Math.min(255, Math.max(0, 236 + grain));
    data[i + 1] = Math.min(255, Math.max(0, 233 + grain));
    data[i + 2] = Math.min(255, Math.max(0, 226 + grain));
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  // Subtle architectural plaster trowel clouds
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 40 + Math.random() * 110;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(195,190,180,0.035)');
    grad.addColorStop(1, 'rgba(236,233,226,0)');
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

function createFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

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

  // Subtle architectural concrete expansion joints
  ctx.strokeStyle = 'rgba(90, 86, 78, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  // Micro terrazzo mineral flecks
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

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 6);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#787878';
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 90;
    const g = rctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(170,170,170,0.18)' : 'rgba(70,70,70,0.18)');
    g.addColorStop(1, 'rgba(120,120,120,0)');
    rctx.fillStyle = g;
    rctx.fillRect(0, 0, size, size);
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(7, 6);

  return { map, roughnessMap };
}

export function Exhibition360Modal({
  theme,
  onClose,
}: Exhibition360ModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const artworks = KVEE_SITE.exhibition360.artworks;
  const [galleryState, setGalleryState] = useState<GalleryState>('explore');
  const [loadedCount, setLoadedCount] = useState(0);
  const [hoveredArtwork, setHoveredArtwork] = useState<ExhibitionArtwork | null>(null);
  const [focusedArtwork, setFocusedArtwork] = useState<ExhibitionArtwork | null>(null);

  const galleryStateRef = useRef<GalleryState>('explore');
  const focusedArtworkRef = useRef<ExhibitionArtwork | null>(null);
  const themeRef = useRef<ThemeMode>(theme);

  // Camera controller bridge exposed to React UI buttons & keyboard
  const controllerRef = useRef<{
    focusArtwork: (artwork: ExhibitionArtwork) => void;
    returnToExplore: () => void;
    nudgeYaw: (deltaRad: number) => void;
  } | null>(null);

  const wallMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const ceilingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);

  useEffect(() => {
    galleryStateRef.current = galleryState;
  }, [galleryState]);

  useEffect(() => {
    focusedArtworkRef.current = focusedArtwork;
  }, [focusedArtwork]);

  // Subtle architectural lighting shift synced with Dark/Light site theme
  useEffect(() => {
    themeRef.current = theme;
    if (wallMatRef.current) {
      wallMatRef.current.color.set(theme === 'dark' ? '#d8d4cb' : '#efede7');
    }
    if (ceilingMatRef.current) {
      ceilingMatRef.current.color.set(theme === 'dark' ? '#cfcbc2' : '#f3f1ec');
    }
    if (floorMatRef.current) {
      floorMatRef.current.color.set(theme === 'dark' ? '#b5b0a6' : '#ccc8bf');
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = theme === 'dark' ? 0.58 : 0.78;
    }
  }, [theme]);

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

  // Global keyboard shortcuts for States 1 & 2 (State 3 captures Escape internally)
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

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141413');

    const camera = new THREE.PerspectiveCamera(EXPLORE_FOV, width / height, 0.08, 60);
    camera.position.set(0, EYE_Y, 0.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // --- Architectural Materials ---
    const plaster = createPlasterTextures();
    const floorTex = createFloorTextures();

    const wallMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? '#d8d4cb' : '#efede7',
      map: plaster.map,
      bumpMap: plaster.bumpMap,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.0,
    });
    wallMatRef.current = wallMat;

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? '#cfcbc2' : '#f3f1ec',
      roughness: 0.96,
      metalness: 0.0,
    });
    ceilingMatRef.current = ceilingMat;

    const floorMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? '#b5b0a6' : '#ccc8bf',
      map: floorTex.map,
      roughnessMap: floorTex.roughnessMap,
      roughness: 0.44,
      metalness: 0.08,
    });
    floorMatRef.current = floorMat;

    const baseboardMat = new THREE.MeshStandardMaterial({
      color: '#1e1d1b',
      roughness: 0.65,
      metalness: 0.15,
    });

    const trackMat = new THREE.MeshStandardMaterial({
      color: '#1b1b1a',
      roughness: 0.4,
      metalness: 0.72,
    });

    const benchWoodMat = new THREE.MeshStandardMaterial({
      color: '#231f1b',
      roughness: 0.55,
      metalness: 0.08,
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
      benchWoodMat,
    ];

    const addGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };

    // --- Room Architecture ---
    // Floor
    const floorMesh = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), floorMat);
    floorMesh.rotation.x = -Math.PI * 0.5;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Ceiling
    const ceilingMesh = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(ROOM_W, ROOM_D)), ceilingMat);
    ceilingMesh.rotation.x = Math.PI * 0.5;
    ceilingMesh.position.y = ROOM_H;
    scene.add(ceilingMesh);

    // Recessed Skylight Cove (architectural soft luminous panel on ceiling)
    const skylightMat = new THREE.MeshBasicMaterial({ color: '#fbf9f4' });
    disposables.push(skylightMat);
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

    // Architectural Baseboard (Zoccolino) along all 4 walls
    const bbH = 0.13;
    const bbD = 0.025;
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
    const trackInset = 1.35;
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

    // Minimalist Central Museum Bench (adds architectural scale without blocking sightlines)
    const benchGroup = new THREE.Group();
    const benchTop = new THREE.Mesh(
      addGeo(new THREE.BoxGeometry(1.75, 0.08, 0.54)),
      benchWoodMat
    );
    benchTop.position.y = 0.42;
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    benchGroup.add(benchTop);

    const legGeo = addGeo(new THREE.BoxGeometry(0.07, 0.38, 0.48));
    const legL = new THREE.Mesh(legGeo, trackMat);
    legL.position.set(-0.68, 0.19, 0);
    legL.castShadow = true;
    legL.receiveShadow = true;
    benchGroup.add(legL);

    const legR = new THREE.Mesh(legGeo, trackMat);
    legR.position.set(0.68, 0.19, 0);
    legR.castShadow = true;
    legR.receiveShadow = true;
    benchGroup.add(legR);
    scene.add(benchGroup);

    // --- Gallery Lighting ---
    const ambientLight = new THREE.AmbientLight(
      '#fffaf0',
      themeRef.current === 'dark' ? 0.58 : 0.78
    );
    ambientLightRef.current = ambientLight;
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight('#ffffff', '#8f8a80', 0.48);
    hemiLight.position.set(0, ROOM_H, 0);
    scene.add(hemiLight);

    // Soft skylight fill from center ceiling
    const skylightFill = new THREE.PointLight('#fffdf8', 6.5, 18, 1.5);
    skylightFill.position.set(0, ROOM_H - 0.45, 0);
    scene.add(skylightFill);

    // 4 Wall-level Shadow-Casting Architectural Spotlights (1 per wall = 60fps + real shadows for all 9 artworks)
    const wallShadowSpots: { pos: [number, number, number]; target: [number, number, number] }[] = [
      { pos: [0, trackY - 0.08, -ROOM_D * 0.5 + 2.4], target: [0, HANG_Y - 0.1, -ROOM_D * 0.5] },
      { pos: [ROOM_W * 0.5 - 2.4, trackY - 0.08, 0], target: [ROOM_W * 0.5, HANG_Y - 0.1, 0] },
      { pos: [0, trackY - 0.08, ROOM_D * 0.5 - 2.4], target: [0, HANG_Y - 0.1, ROOM_D * 0.5] },
      { pos: [-ROOM_W * 0.5 + 2.4, trackY - 0.08, 0], target: [-ROOM_W * 0.5, HANG_Y - 0.1, 0] },
    ];

    wallShadowSpots.forEach(({ pos, target }) => {
      const sLight = new THREE.SpotLight('#fff6e8', 22, 16, Math.PI * 0.42, 0.65, 1.45);
      sLight.position.set(...pos);
      sLight.target.position.set(...target);
      sLight.castShadow = true;
      sLight.shadow.mapSize.set(1024, 1024);
      sLight.shadow.bias = -0.0005;
      sLight.shadow.normalBias = 0.018;
      sLight.shadow.camera.near = 0.8;
      sLight.shadow.camera.far = 11;
      scene.add(sLight);
      scene.add(sLight.target);
    });

    // --- Mount all 9 Artworks on the 4 Walls ---
    const placements = computeArtworkPlacements(artworks);
    const mountedArtworks: MountedArtwork[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const textureLoader = new THREE.TextureLoader();

    const spotHousingGeo = addGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.19, 16));
    const pinGeo = addGeo(new THREE.CylinderGeometry(0.012, 0.012, WALL_STANDOFF, 10));
    const plaqueGeo = addGeo(new THREE.BoxGeometry(0.24, 0.14, 0.008));
    const plaqueMat = new THREE.MeshStandardMaterial({
      color: '#f4f4f0',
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
      mountedArtworks.forEach((m, idx) => {
        const timerId = window.setTimeout(() => {
          upgradeArtworkToHd(m);
        }, 220 + idx * 180);
        bgTimers.push(timerId);
      });
    };

    artworks.forEach((art) => {
      const placement = placements.get(art.id);
      if (!placement) return;

      const aspect = art.naturalWidth / Math.max(art.naturalHeight, 1);
      const artH = art.displayHeightMeters;
      const artW = artH * aspect;

      const group = new THREE.Group();
      group.position.copy(placement.position);
      group.rotation.y = placement.rotationY;
      scene.add(group);

      // Dedicated pivot for subtle hover micro-motion (keeps wall plaque & hit bounds stable)
      const artPivot = new THREE.Group();
      group.add(artPivot);

      const planeGeo = addGeo(new THREE.PlaneGeometry(artW, artH));

      // Front artwork plane material
      const frontMaterial = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        transparent: true,
        alphaTest: 0.06,
        roughness: 0.56,
        metalness: 0.12,
        side: THREE.DoubleSide,
      });
      disposables.push(frontMaterial);

      const frontMesh = new THREE.Mesh(planeGeo, frontMaterial);
      frontMesh.position.z = WALL_STANDOFF;
      frontMesh.castShadow = true;
      frontMesh.receiveShadow = false;
      artPivot.add(frontMesh);

      // 4 micro-stepped depth slices behind front plane so open sculptural frames have real 3D thickness
      const depthMaterial = new THREE.MeshStandardMaterial({
        color: '#2c2925',
        transparent: true,
        alphaTest: 0.22,
        roughness: 0.85,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });
      disposables.push(depthMaterial);

      const sliceOffsets = [0.082, 0.068, 0.054, 0.04];
      sliceOffsets.forEach((zOff) => {
        const slice = new THREE.Mesh(planeGeo, depthMaterial);
        slice.position.z = zOff;
        artPivot.add(slice);
      });

      // Subtle dark steel wall standoff pins (top-left & top-right)
      [-artW * 0.28, artW * 0.28].forEach((px) => {
        const pin = new THREE.Mesh(pinGeo, trackMat);
        pin.rotation.x = Math.PI * 0.5;
        pin.position.set(px, artH * 0.34, WALL_STANDOFF * 0.5);
        artPivot.add(pin);
      });

      // Physical wall museum plaque positioned discretely to the lower-right of the artwork
      const wallPlaque = new THREE.Mesh(plaqueGeo, plaqueMat);
      wallPlaque.position.set(artW * 0.5 + 0.22, -artH * 0.36, 0.005);
      wallPlaque.castShadow = true;
      group.add(wallPlaque);

      // Invisible hit plane covering full artwork bounds (so open frame centers are clickable!)
      const hitMesh = new THREE.Mesh(planeGeo, hitMat);
      hitMesh.position.z = WALL_STANDOFF + 0.004;
      hitMesh.userData.artworkId = art.id;
      group.add(hitMesh);
      hitMeshes.push(hitMesh);

      // Dedicated gallery accent SpotLight + physical track fixture aimed at this artwork
      const worldCenter = placement.position
        .clone()
        .addScaledVector(placement.normal, WALL_STANDOFF);
      const fixturePos = placement.position
        .clone()
        .addScaledVector(placement.normal, trackInset);
      fixturePos.y = trackY - 0.1;

      const spotHousing = new THREE.Mesh(spotHousingGeo, trackMat);
      spotHousing.position.copy(fixturePos);
      spotHousing.lookAt(worldCenter);
      spotHousing.rotateX(Math.PI * 0.5);
      scene.add(spotHousing);

      const baseSpotIntensity = 9.5;
      const artSpot = new THREE.SpotLight('#fff4e2', baseSpotIntensity, 9.5, Math.PI * 0.26, 0.72, 1.5);
      artSpot.position.copy(fixturePos);
      artSpot.target.position.copy(worldCenter);
      artSpot.castShadow = false;
      scene.add(artSpot);
      scene.add(artSpot.target);

      const mounted: MountedArtwork = {
        artwork: art,
        group,
        artPivot,
        hitMesh,
        frontMesh,
        frontMaterial,
        depthMaterial,
        worldCenter,
        normal: placement.normal.clone(),
        width: artW,
        height: artH,
        spotLight: artSpot,
        baseSpotIntensity,
        hdState: 'idle',
        currentTex: null,
        hoverTargetX: 0,
        hoverTargetY: 0,
        hoverCurX: 0,
        hoverCurY: 0,
        hoverPop: 0,
      };
      mountedArtworks.push(mounted);

      // Phase 1: Load ultra-lightweight WebP thumbnail (~50 KB) for instant room boot
      textureLoader.load(
        art.thumbImage,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          // Only apply thumbnail if HD hasn't already finished loading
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
            loadedCounter += 1;
            setLoadedCount(loadedCounter);
            if (loadedCounter === artworks.length) {
              startBackgroundHdUpgrades();
            }
          }
        }
      );
    });

    // --- Camera Exploration & GSAP Choreography State ---
    const exploreOrigin = new THREE.Vector3(0, EYE_Y, 0.35);
    const lookTarget = new THREE.Vector3(0, HANG_Y - 0.08, -ROOM_D * 0.5);
    const camState = {
      yaw: 0, // 0 faces -Z (North wall)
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
      // Generous museum margin (1.34x on desktop, slightly more breathing room on narrow mobile)
      const margin = camera.aspect < 0.85 ? 1.48 : 1.32;
      return Math.max(distV, distH) * margin;
    };

    const focusArtworkById = (artId: string) => {
      const match = mountedArtworks.find((m) => m.artwork.id === artId);
      if (!match) return;

      // Immediately prioritize 2K HD texture for the focused artwork
      upgradeArtworkToHd(match);

      killActiveTween();
      camState.isTransitioning = true;

      const dist = computeIdealFocusDistance(match);
      const destPos = match.worldCenter.clone().addScaledVector(match.normal, dist);
      // Keep camera safely inside room walls
      destPos.x = THREE.MathUtils.clamp(destPos.x, -ROOM_W * 0.5 + 1.1, ROOM_W * 0.5 - 1.1);
      destPos.z = THREE.MathUtils.clamp(destPos.z, -ROOM_D * 0.5 + 1.1, ROOM_D * 0.5 - 1.1);
      destPos.y = match.worldCenter.y - 0.04;

      const destLook = match.worldCenter.clone();
      // Slight downward offset on mobile so artwork clears top HUD & sits nicely above bottom plaque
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

      // Compute yaw facing from center toward the currently viewed direction
      const dir = lookTarget.clone().sub(exploreOrigin).normalize();
      const targetYaw = Math.atan2(-dir.x, -dir.z);
      const targetPitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(dir.y, -0.5, 0.5)), -0.25, 0.25);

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

    // --- Raycasting & Pointer Navigation (Desktop + Mobile Touch) ---
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let maxDrift = 0;
    let hoveredId: string | null = null;

    const raycastArtwork = (
      clientX: number,
      clientY: number
    ): { mounted: MountedArtwork; uvX: number; uvY: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      const artId = hits[0].object.userData.artworkId as string | undefined;
      const mounted = mountedArtworks.find((m) => m.artwork.id === artId);
      if (!mounted) return null;
      const uv = hits[0].uv;
      return {
        mounted,
        uvX: uv ? (uv.x - 0.5) * 2 : 0,
        uvY: uv ? (uv.y - 0.5) * 2 : 0,
      };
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

      // Desktop hover raycasting for subtle visual feedback & gentle artwork micro-motion
      if (e.pointerType === 'mouse' && !camState.isTransitioning) {
        const hitInfo = raycastArtwork(e.clientX, e.clientY);
        const nextId = hitInfo ? hitInfo.mounted.artwork.id : null;

        // Update hover micro-motion targets for every mounted artwork
        for (const m of mountedArtworks) {
          if (hitInfo && m.artwork.id === nextId) {
            m.hoverTargetX = hitInfo.uvX;
            m.hoverTargetY = hitInfo.uvY;
          } else {
            m.hoverTargetX = 0;
            m.hoverTargetY = 0;
          }
        }

        if (nextId !== hoveredId) {
          hoveredId = nextId;
          setHoveredArtwork(hitInfo ? hitInfo.mounted.artwork : null);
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
      if (Math.max(maxDrift, finalDrift) >= 6) return;

      const hitInfo = raycastArtwork(e.clientX, e.clientY);
      const hit = hitInfo ? hitInfo.mounted : null;

      if (galleryStateRef.current === 'explore') {
        if (hit) {
          // State 1 -> State 2 (1st click on artwork)
          kveeAudio.playSectionClick();
          setFocusedArtwork(hit.artwork);
          setGalleryState('focus');
          focusArtworkById(hit.artwork.id);
        }
      } else if (galleryStateRef.current === 'focus') {
        if (hit) {
          if (focusedArtworkRef.current?.id === hit.artwork.id) {
            // State 2 -> State 3 (2nd click on already-focused artwork: Dark Focus Mode!)
            kveeAudio.playSectionClick();
            setGalleryState('inspect');
          } else {
            // Clicked a different visible artwork -> glide smoothly to it
            kveeAudio.playSectionClick();
            setFocusedArtwork(hit.artwork);
            focusArtworkById(hit.artwork.id);
          }
        } else {
          // Clicked outside the artwork -> smoothly return to State 1 (Explore)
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
      // Subtle horizontal pan/orbit on trackpad/wheel while exploring
      camState.targetYaw -= (e.deltaX !== 0 ? e.deltaX : e.deltaY * 0.5) * 0.0018;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    // --- Optimized Render Loop (auto-pauses 3D rendering in State 3 to save GPU) ---
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      // Pause GPU WebGL rendering while in State 3 (Dark Focus Mode)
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

      // Subtle gallery spotlight boost & gentle sculptural hover sway on mouse-over
      const activeFocusId = focusedArtworkRef.current?.id ?? null;
      const swayLerp = 1 - Math.exp(-dt * 6.5);
      for (const m of mountedArtworks) {
        const isHovered = m.artwork.id === hoveredId;
        const isHighlighted = isHovered || m.artwork.id === activeFocusId;
        const targetIntensity = isHighlighted ? m.baseSpotIntensity * 1.48 : m.baseSpotIntensity;
        m.spotLight.intensity += (targetIntensity - m.spotLight.intensity) * Math.min(1, dt * 7);

        m.hoverCurX += (m.hoverTargetX - m.hoverCurX) * swayLerp;
        m.hoverCurY += (m.hoverTargetY - m.hoverCurY) * swayLerp;
        const targetPop = isHovered ? 1 : 0;
        m.hoverPop += (targetPop - m.hoverPop) * swayLerp;

        // Subtle organic suspended-sculpture micro-tilt & forward float
        m.artPivot.rotation.y = m.hoverCurX * 0.055;
        m.artPivot.rotation.x = -m.hoverCurY * 0.04;
        m.artPivot.position.x = m.hoverCurX * 0.018;
        m.artPivot.position.y = m.hoverCurY * 0.014;
        m.artPivot.position.z = m.hoverPop * 0.022;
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
  }, [artworks]);

  const isLoading = loadedCount < artworks.length;
  const activeIdx = focusedArtwork
    ? artworks.findIndex((a) => a.id === focusedArtwork.id)
    : -1;

  return (
    <section
      className="exhibition-modal museum-gallery-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Galleria Museale 3D KVEE"
    >
      {/* Top Minimal Architectural Bar (hidden smoothly in State 3) */}
      <header
        className={`sculpture-intro__hud-top museum-hud-top${
          galleryState === 'inspect' ? ' museum-hud--hidden' : ''
        }`}
      >
        <div className="top-bar__brand" style={{ pointerEvents: 'none' }}>
          <KveeLogo height={20} />
        </div>
        <div className="museum-hud-title mono">
          {galleryState === 'focus' && focusedArtwork
            ? `${focusedArtwork.index} / ${focusedArtwork.title} — ${focusedArtwork.wallLabel}`
            : KVEE_SITE.exhibition360.eyebrow}
        </div>
        <div className="top-bar__actions">
          <button
            type="button"
            className="top-bar__action-btn mono"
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
            <span>ALLESTIMENTO SALA MUSEALE</span>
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

      {/* Bottom Minimal Navigation Bar (State 1 & State 2, hidden in State 3) */}
      <footer
        className={`exhibition-hud-bottom museum-hud-bottom mono${
          galleryState === 'inspect' ? ' museum-hud--hidden' : ''
        }`}
      >
        <div className="sculpture-intro__hint">
          {galleryState === 'explore' ? (
            <>
              <span>{KVEE_SITE.exhibition360.dragHint}</span>
              <span className="sculpture-intro__hint-secondary">/</span>
              <span className="sculpture-intro__hint-secondary">
                {KVEE_SITE.exhibition360.clickHint}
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
        <DarkFocusInspector artwork={focusedArtwork} onExit={handleExitInspect} />
      )}
    </section>
  );
}
