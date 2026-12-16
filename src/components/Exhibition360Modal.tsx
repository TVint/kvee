import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { KVEE_SITE, type ThemeMode } from '../data/kvee';
import { KveeLogo } from './KveeLogo';

interface Exhibition360ModalProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onClose: () => void;
}

export function Exhibition360Modal({
  theme,
  onToggleTheme,
  onClose,
}: Exhibition360ModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  const themeRef = useRef<ThemeMode>(theme);
  const sceneRef = useRef<THREE.Scene | null>(null);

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 100);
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
    let maxPitchRad = 0.08;
    let cylHalfHeight = 2.4;

    const recomputePitchBounds = () => {
      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const maxEdgeAngle = Math.atan(cylHalfHeight / RADIUS);
      // Keep vertical view strictly inside the cylindrical panorama so no empty edge shows
      maxPitchRad = Math.max(0, maxEdgeAngle - vFovRad * 0.5 - 0.015);
    };

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      KVEE_SITE.exhibition360.imagePath,
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        const imgW = texture.image?.width || 4096;
        const imgH = texture.image?.height || 1010;
        const aspect = imgW / Math.max(imgH, 1);
        const circumference = 2 * Math.PI * RADIUS;
        const cylHeight = circumference / aspect;
        cylHalfHeight = cylHeight * 0.5;

        const geometry = new THREE.CylinderGeometry(
          RADIUS,
          RADIUS,
          cylHeight,
          128,
          1,
          true
        );
        // Invert X so the panorama renders cleanly from inside without mirroring
        geometry.scale(-1, 1, 1);

        const material = new THREE.MeshBasicMaterial({
          map: texture,
          side: THREE.FrontSide,
        });

        cylinderMesh = new THREE.Mesh(geometry, material);
        scene.add(cylinderMesh);

        // Fit initial FOV comfortably within the cylindrical height
        const maxSafeFov = THREE.MathUtils.radToDeg(
          2 * Math.atan((cylHalfHeight * 0.94) / RADIUS)
        );
        camera.fov = Math.min(58, Math.max(32, maxSafeFov));
        camera.updateProjectionMatrix();
        recomputePitchBounds();
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('error');
      }
    );

    // Smooth yaw/pitch camera controls with inertia
    let targetYaw = 0;
    let targetPitch = 0;
    let currentYaw = 0;
    let currentPitch = 0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      setAutoRotate(false);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      const sensitivity = (camera.fov / 60) * 0.0042;
      targetYaw -= dx * sensitivity;
      targetPitch = THREE.MathUtils.clamp(
        targetPitch + dy * sensitivity,
        -maxPitchRad,
        maxPitchRad
      );
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const maxSafeFov = Math.min(
        76,
        THREE.MathUtils.radToDeg(2 * Math.atan((cylHalfHeight * 0.96) / RADIUS))
      );
      camera.fov = THREE.MathUtils.clamp(
        camera.fov + e.deltaY * 0.035,
        24,
        Math.max(32, maxSafeFov)
      );
      camera.updateProjectionMatrix();
      recomputePitchBounds();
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
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      if (autoRotateRef.current && !isDragging) {
        targetYaw += dt * 0.14;
      }

      const damping = 1 - Math.exp(-dt * 10);
      currentYaw += (targetYaw - currentYaw) * damping;
      currentPitch += (targetPitch - currentPitch) * damping;

      const cosPitch = Math.cos(currentPitch);
      lookTarget.set(
        Math.sin(currentYaw) * cosPitch,
        Math.sin(currentPitch),
        Math.cos(currentYaw) * cosPitch
      );
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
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
  }, []);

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
            CARICAMENTO VISTA 360°...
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
      </div>

      <footer className="sculpture-intro__hud-bottom mono">
        <div className="sculpture-intro__hint">
          <span>{KVEE_SITE.exhibition360.dragHint}</span>
          <span className="sculpture-intro__hint-secondary">/</span>
          <span className="sculpture-intro__hint-secondary">
            {KVEE_SITE.exhibition360.zoomHint}
          </span>
        </div>
        <button
          type="button"
          className="sculpture-intro__btn"
          onClick={() => setAutoRotate((v) => !v)}
        >
          {autoRotate ? 'PAUSA 360°' : 'AUTO 360°'}
        </button>
      </footer>
    </section>
  );
}
