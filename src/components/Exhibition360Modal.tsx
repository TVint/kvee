import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { KVEE_SITE, type ExhibitionHotspot, type ThemeMode } from '../data/kvee';
import { KveeLogo } from './KveeLogo';
import { kveeAudio } from '../audio/kveeAudio';

interface Exhibition360ModalProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onClose: () => void;
}

const DEFAULT_FOV = 60;
const MIN_FOV = 14;
const ZOOM_REVEAL_FOV = 46;
const FOCUS_CONE_DEG = 12.5;

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function Exhibition360Modal({
  theme,
  onToggleTheme,
  onClose,
}: Exhibition360ModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [autoRotate, setAutoRotate] = useState(false);
  const [focusedHotspot, setFocusedHotspot] = useState<ExhibitionHotspot | null>(null);
  const [zoomFactor, setZoomFactor] = useState(1);

  const autoRotateRef = useRef(false);
  const themeRef = useRef<ThemeMode>(theme);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const focusedIdRef = useRef<string | null>(null);

  // Imperative camera control bridge for zoom buttons & hotspot click-to-focus
  const controllerRef = useRef<{
    focusHotspot: (hotspot: ExhibitionHotspot) => void;
    zoomBy: (deltaFov: number) => void;
    resetZoom: () => void;
  } | null>(null);

  const hotspots = KVEE_SITE.exhibition360.hotspots;

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    themeRef.current = theme;
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(
        theme === 'dark' ? 0x0a0a0a : 0xf4f4f0
      );
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        controllerRef.current?.zoomBy(-8);
      } else if (e.key === '-') {
        controllerRef.current?.zoomBy(8);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleFocusHotspot = useCallback((hotspot: ExhibitionHotspot) => {
    kveeAudio.playSectionClick();
    setAutoRotate(false);
    controllerRef.current?.focusHotspot(hotspot);
  }, []);

  const handleStepHotspot = useCallback(
    (dir: -1 | 1) => {
      const currentIdx = focusedHotspot
        ? hotspots.findIndex((h) => h.id === focusedHotspot.id)
        : 0;
      const nextIdx = (currentIdx + dir + hotspots.length) % hotspots.length;
      handleFocusHotspot(hotspots[nextIdx]);
    },
    [focusedHotspot, hotspots, handleFocusHotspot]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      themeRef.current === 'dark' ? 0x0a0a0a : 0xf4f4f0
    );
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(DEFAULT_FOV, width / height, 0.1, 100);
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const RADIUS = 10;
    let cylinderMesh: THREE.Mesh | null = null;
    let maxPitchRad = 0.25;
    let maxSafeFov = 72;
    let cylHeight = 26.6;
    let cylHalfHeight = cylHeight * 0.5;

    // Precomputed 3D world positions (artwork center for camera focus, plaque below frame for pin)
    let hotspotWorldPoints: {
      hotspot: ExhibitionHotspot;
      pos: THREE.Vector3;
      pinPos: THREE.Vector3;
      dir: THREE.Vector3;
      yaw: number;
      pitch: number;
    }[] = [];

    const rebuildHotspotPositions = () => {
      hotspotWorldPoints = hotspots.map((h) => {
        const theta = h.u * Math.PI * 2;
        const wx = -RADIUS * Math.sin(theta);
        const wz = RADIUS * Math.cos(theta);
        const wy = (h.v - 0.5) * cylHeight;
        // Place museum plaque below the lower edge of the painting frame
        const plaqueY = (h.v - 0.145 - 0.5) * cylHeight;
        const pos = new THREE.Vector3(wx, wy, wz);
        const pinPos = new THREE.Vector3(wx, plaqueY, wz);
        const dir = pos.clone().normalize();
        const yaw = Math.atan2(dir.x, dir.z);
        const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
        return { hotspot: h, pos, pinPos, dir, yaw, pitch };
      });
    };

    // Start facing the central gallery wall (around u = 0.528)
    let targetYaw = -0.528 * Math.PI * 2;
    let targetPitch = 0;
    let targetFov = DEFAULT_FOV;
    let currentYaw = targetYaw;
    let currentPitch = 0;
    let currentFov = DEFAULT_FOV;

    const recomputePitchBounds = (fov: number) => {
      const vFovRad = THREE.MathUtils.degToRad(fov);
      const maxEdgeAngle = Math.atan(cylHalfHeight / RADIUS);
      maxPitchRad = Math.max(0, maxEdgeAngle - vFovRad * 0.5 - 0.015);
    };

    const maxTexSize = renderer.capabilities.maxTextureSize || 4096;
    const chosenTextureUrl =
      maxTexSize >= 8192
        ? KVEE_SITE.exhibition360.imagePath
        : KVEE_SITE.exhibition360.fallbackImagePath;

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      chosenTextureUrl,
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        const imgW = texture.image?.width || 8192;
        const imgH = texture.image?.height || 3475;
        const aspect = imgW / Math.max(imgH, 1);
        const circumference = 2 * Math.PI * RADIUS;
        cylHeight = circumference / aspect;
        cylHalfHeight = cylHeight * 0.5;

        const geometry = new THREE.CylinderGeometry(
          RADIUS,
          RADIUS,
          cylHeight,
          128,
          1,
          true
        );
        geometry.scale(-1, 1, 1);

        const material = new THREE.MeshBasicMaterial({
          map: texture,
          side: THREE.FrontSide,
        });

        cylinderMesh = new THREE.Mesh(geometry, material);
        scene.add(cylinderMesh);

        maxSafeFov = Math.min(
          74,
          THREE.MathUtils.radToDeg(2 * Math.atan((cylHalfHeight * 0.94) / RADIUS))
        );
        targetFov = Math.min(DEFAULT_FOV, maxSafeFov);
        currentFov = targetFov;
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
        recomputePitchBounds(currentFov);
        rebuildHotspotPositions();
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('error');
      }
    );

    controllerRef.current = {
      focusHotspot: (hotspot) => {
        const match = hotspotWorldPoints.find((p) => p.hotspot.id === hotspot.id);
        if (!match) return;
        targetYaw = currentYaw + shortestAngleDelta(currentYaw, match.yaw);
        targetFov = 30;
        recomputePitchBounds(targetFov);
        targetPitch = THREE.MathUtils.clamp(match.pitch, -maxPitchRad, maxPitchRad);
      },
      zoomBy: (deltaFov) => {
        setAutoRotate(false);
        targetFov = THREE.MathUtils.clamp(targetFov + deltaFov, MIN_FOV, maxSafeFov);
        recomputePitchBounds(targetFov);
        targetPitch = THREE.MathUtils.clamp(targetPitch, -maxPitchRad, maxPitchRad);
      },
      resetZoom: () => {
        targetFov = Math.min(DEFAULT_FOV, maxSafeFov);
        recomputePitchBounds(targetFov);
        targetPitch = THREE.MathUtils.clamp(targetPitch, -maxPitchRad, maxPitchRad);
      },
    };

    // Multi-touch & mouse drag + pinch-to-zoom + click-on-painting raycast
    const activePointers = new Map<number, { x: number; y: number }>();
    const clickRaycaster = new THREE.Raycaster();
    const clickNdc = new THREE.Vector2();
    let prevPinchDist: number | null = null;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let pointerDownPos: { x: number; y: number } | null = null;
    let maxPointerDrift = 0;
    let wasMultiTouch = false;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        pointerDownPos = { x: e.clientX, y: e.clientY };
        maxPointerDrift = 0;
        wasMultiTouch = false;
        prevPinchDist = null;
      } else if (activePointers.size === 2) {
        isDragging = false;
        wasMultiTouch = true;
        pointerDownPos = null;
        const pts = Array.from(activePointers.values());
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
      setAutoRotate(false);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDist !== null) {
          const delta = prevPinchDist - dist;
          targetFov = THREE.MathUtils.clamp(targetFov + delta * 0.14, MIN_FOV, maxSafeFov);
          recomputePitchBounds(targetFov);
          targetPitch = THREE.MathUtils.clamp(targetPitch, -maxPitchRad, maxPitchRad);
        }
        prevPinchDist = dist;
        return;
      }

      if (!isDragging) return;
      if (pointerDownPos) {
        const drift = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (drift > maxPointerDrift) maxPointerDrift = drift;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      const sensitivity = (currentFov / 60) * 0.0042;
      targetYaw -= dx * sensitivity;
      targetPitch = THREE.MathUtils.clamp(
        targetPitch + dy * sensitivity,
        -maxPitchRad,
        maxPitchRad
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const hadPointer = activePointers.has(e.pointerId);
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        prevPinchDist = null;
      }
      if (activePointers.size === 0) {
        isDragging = false;

        // Treat a crisp single-pointer tap (< 6px drift) as a direct click on a painting
        if (hadPointer && !wasMultiTouch && pointerDownPos && hotspotWorldPoints.length > 0) {
          const finalDrift = Math.hypot(
            e.clientX - pointerDownPos.x,
            e.clientY - pointerDownPos.y
          );
          if (Math.max(maxPointerDrift, finalDrift) < 6) {
            const rect = renderer.domElement.getBoundingClientRect();
            clickNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            clickNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            clickRaycaster.setFromCamera(clickNdc, camera);
            const rayDir = clickRaycaster.ray.direction;

            // Match clicked direction against paintings (within ~11° angular radius)
            const clickThreshold = Math.cos(THREE.MathUtils.degToRad(11));
            let clickedMatch: ExhibitionHotspot | null = null;
            let bestDot = clickThreshold;
            for (const item of hotspotWorldPoints) {
              const d = rayDir.dot(item.dir);
              if (d > bestDot) {
                bestDot = d;
                clickedMatch = item.hotspot;
              }
            }
            if (clickedMatch) {
              kveeAudio.playSectionClick();
              setAutoRotate(false);
              controllerRef.current?.focusHotspot(clickedMatch);
            }
          }
        }
        pointerDownPos = null;
      } else if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        lastX = remaining.x;
        lastY = remaining.y;
        isDragging = true;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setAutoRotate(false);
      targetFov = THREE.MathUtils.clamp(targetFov + e.deltaY * 0.035, MIN_FOV, maxSafeFov);
      recomputePitchBounds(targetFov);
      targetPitch = THREE.MathUtils.clamp(targetPitch, -maxPitchRad, maxPitchRad);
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

    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    let lastReportedZoom = 1;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      if (autoRotateRef.current && !isDragging) {
        targetYaw += dt * 0.12;
      }

      const damping = 1 - Math.exp(-dt * 9);
      currentYaw += (targetYaw - currentYaw) * damping;
      currentPitch += (targetPitch - currentPitch) * damping;
      currentFov += (targetFov - currentFov) * damping;

      if (Math.abs(camera.fov - currentFov) > 0.01) {
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      const cosPitch = Math.cos(currentPitch);
      lookTarget.set(
        Math.sin(currentYaw) * cosPitch,
        Math.sin(currentPitch),
        Math.cos(currentYaw) * cosPitch
      );
      camera.lookAt(lookTarget);
      camera.updateMatrixWorld();

      renderer.render(scene, camera);

      // Update zoom indicator badge (quantized to 0.1x to avoid excessive React re-renders)
      const nextZoom = Math.round((DEFAULT_FOV / currentFov) * 10) / 10;
      if (nextZoom !== lastReportedZoom) {
        lastReportedZoom = nextZoom;
        setZoomFactor(nextZoom);
      }

      // Project 3D artwork hotspot pins onto 2D viewport & detect zoom-focused painting
      if (hotspotWorldPoints.length > 0) {
        camera.getWorldDirection(camDir);
        const vw = container.clientWidth || window.innerWidth;
        const vh = container.clientHeight || window.innerHeight;
        const focusCosThreshold = Math.cos(THREE.MathUtils.degToRad(FOCUS_CONE_DEG));

        let bestMatch: ExhibitionHotspot | null = null;
        let bestDot = focusCosThreshold;

        for (const item of hotspotWorldPoints) {
          const dot = camDir.dot(item.dir);
          const pinEl = pinRefs.current[item.hotspot.id];

          if (dot > 0.25) {
            projVec.copy(item.pinPos).project(camera);
            const sx = (projVec.x * 0.5 + 0.5) * vw;
            const sy = (-projVec.y * 0.5 + 0.5) * vh;

            if (pinEl) {
              pinEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy - 70).toFixed(1)}px, 0) translate(-50%, 0)`;
              pinEl.style.opacity = '1';
              pinEl.style.pointerEvents = 'auto';
            }

            if (currentFov <= ZOOM_REVEAL_FOV && dot > bestDot) {
              bestDot = dot;
              bestMatch = item.hotspot;
            }
          } else if (pinEl) {
            pinEl.style.opacity = '0';
            pinEl.style.pointerEvents = 'none';
          }
        }

        const nextId = bestMatch?.id ?? null;
        if (nextId !== focusedIdRef.current) {
          focusedIdRef.current = nextId;
          if (bestMatch) {
            kveeAudio.playUiTick();
          }
          setFocusedHotspot(bestMatch);
        }
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      controllerRef.current = null;
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      if (cylinderMesh) {
        cylinderMesh.geometry.dispose();
        const mat = cylinderMesh.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, [hotspots]);

  return (
    <section
      className="exhibition-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Esposizione KVEE 360 gradi"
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
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
          }}
        >
          {KVEE_SITE.exhibition360.eyebrow}
        </div>
        <div className="top-bar__actions">
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={onToggleTheme}
            aria-label="Toggle Dark and Light theme"
          >
            {theme === 'dark' ? 'LIGHT' : 'DARK'}
          </button>
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={onClose}
            aria-label="Chiudi esposizione 360"
          >
            CHIUDI [ESC]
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
            CARICAMENTO SALA 360°...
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
            <span>IMPOSSIBILE CARICARE {KVEE_SITE.exhibition360.imagePath}</span>
            <button type="button" className="masthead__btn mono" onClick={onClose}>
              CHIUDI
            </button>
          </div>
        )}

        {/* Museum wall plaques projected below each painting */}
        {status === 'ready' && (
          <div className="exhibition-pins-layer" aria-hidden="false">
            {hotspots.map((h) => {
              const isFocused = focusedHotspot?.id === h.id;
              return (
                <button
                  key={h.id}
                  ref={(el) => {
                    pinRefs.current[h.id] = el;
                  }}
                  type="button"
                  className={`exhibition-pin${isFocused ? ' exhibition-pin--active' : ''}`}
                  onClick={() => handleFocusHotspot(h)}
                  aria-label={`Ispeziona ${h.title} (${h.dimensions})`}
                >
                  <span className="exhibition-pin__meta mono">
                    <span>{h.index}</span>
                    <span>{h.year}</span>
                  </span>
                  <span className="exhibition-pin__title">{h.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Curator Artwork Detail Card — automatically revealed when zooming in on a painting */}
        {focusedHotspot && (
          <aside
            className="exhibition-info-card"
            aria-live="polite"
            aria-label={`Dettagli opera ${focusedHotspot.title}`}
          >
            <div className="exhibition-info-card__top mono">
              <span>{focusedHotspot.index} / {focusedHotspot.wall}</span>
              <span>{focusedHotspot.year}</span>
            </div>
            <div className="exhibition-info-card__main">
              <h3 className="exhibition-info-card__title">{focusedHotspot.title}</h3>
              <p className="exhibition-info-card__medium">{focusedHotspot.medium}</p>
              <div className="exhibition-info-card__dims mono">
                <span>DIMENSIONI</span>
                <strong>{focusedHotspot.dimensions}</strong>
              </div>
            </div>
            <div className="exhibition-info-card__actions mono">
              <button
                type="button"
                className="exhibition-info-card__btn"
                onClick={() => handleStepHotspot(-1)}
              >
                ◄ PREC
              </button>
              <button
                type="button"
                className="exhibition-info-card__btn"
                onClick={() => handleStepHotspot(1)}
              >
                SUCC ►
              </button>
              <button
                type="button"
                className="exhibition-info-card__btn"
                onClick={() => {
                  kveeAudio.playUiTick();
                  controllerRef.current?.resetZoom();
                }}
              >
                ZOOM OUT
              </button>
            </div>
          </aside>
        )}
      </div>

      <footer className="exhibition-hud-bottom mono">
        <div className="sculpture-intro__hint">
          <span>{KVEE_SITE.exhibition360.dragHint}</span>
          <span className="sculpture-intro__hint-secondary">/</span>
          <span className="sculpture-intro__hint-secondary">
            {KVEE_SITE.exhibition360.zoomHint}
          </span>
        </div>
        <div className="exhibition-hud-controls">
          <span className="exhibition-zoom-readout">ZOOM {zoomFactor.toFixed(1)}×</span>
          <button
            type="button"
            className="sculpture-intro__btn"
            onClick={() => {
              kveeAudio.playUiTick();
              controllerRef.current?.zoomBy(-10);
            }}
            aria-label="Zoom avanti"
          >
            +
          </button>
          <button
            type="button"
            className="sculpture-intro__btn"
            onClick={() => {
              kveeAudio.playUiTick();
              controllerRef.current?.zoomBy(10);
            }}
            aria-label="Zoom indietro"
          >
            −
          </button>
          <button
            type="button"
            className="sculpture-intro__btn"
            onClick={() => {
              kveeAudio.playUiTick();
              setAutoRotate((v) => !v);
            }}
          >
            {autoRotate ? 'PAUSA' : 'AUTO 360°'}
          </button>
        </div>
      </footer>
    </section>
  );
}
