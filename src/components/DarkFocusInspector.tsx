import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExhibitionArtwork } from '../data/kvee';
import { kveeAudio } from '../audio/kveeAudio';

interface DarkFocusInspectorProps {
  artwork: ExhibitionArtwork;
  onExit: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;

export function DarkFocusInspector({ artwork, onExit }: DarkFocusInspectorProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [hoverTilt, setHoverTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0 });
  const [activeSrc, setActiveSrc] = useState(artwork.hdImage);
  const [isFullRes, setIsFullRes] = useState(false);

  // Instant 2K HD preview -> seamless background swap to 100% lossless original PNG
  useEffect(() => {
    let cancelled = false;
    setActiveSrc(artwork.hdImage);
    setIsFullRes(false);

    const hiRes = new Image();
    hiRes.decoding = 'async';
    hiRes.src = artwork.image;
    hiRes.onload = () => {
      if (!cancelled) {
        setActiveSrc(artwork.image);
        setIsFullRes(true);
      }
    };

    return () => {
      cancelled = true;
    };
  }, [artwork.hdImage, artwork.image]);

  const scaleRef = useRef(1);
  const offsetRef = useRef({ x: 0, y: 0 });
  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const dragStart = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
    maxDrift: number;
  } | null>(null);
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);

  const clampOffset = useCallback((nx: number, ny: number, nextScale: number) => {
    const stage = stageRef.current;
    if (!stage || nextScale <= 1.01) return { x: 0, y: 0 };
    const maxX = (stage.clientWidth * (nextScale - 1)) * 0.58;
    const maxY = (stage.clientHeight * (nextScale - 1)) * 0.58;
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  }, []);

  const applyTransform = useCallback(
    (nextScale: number, nextX: number, nextY: number) => {
      const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      const clampedOffset = clampOffset(nextX, nextY, clampedScale);
      scaleRef.current = clampedScale;
      offsetRef.current = clampedOffset;
      setScale(clampedScale);
      setOffset(clampedOffset);
    },
    [clampOffset]
  );

  const zoomStep = useCallback(
    (delta: number) => {
      kveeAudio.playUiTick();
      const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scaleRef.current + delta));
      const ratio = nextScale / scaleRef.current;
      applyTransform(nextScale, offsetRef.current.x * ratio, offsetRef.current.y * ratio);
    },
    [applyTransform]
  );

  const resetZoom = useCallback(() => {
    kveeAudio.playUiTick();
    applyTransform(1, 0, 0);
  }, [applyTransform]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onExit();
      } else if (e.key === '+' || e.key === '=') {
        zoomStep(0.6);
      } else if (e.key === '-') {
        zoomStep(-0.6);
      } else if (e.key === '0') {
        resetZoom();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onExit, zoomStep, resetZoom]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const cx = e.clientX - (rect.left + rect.width * 0.5);
      const cy = e.clientY - (rect.top + rect.height * 0.5);

      const factor = Math.exp(-e.deltaY * 0.0018);
      const prevScale = scaleRef.current;
      const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prevScale * factor));
      const ratio = nextScale / prevScale;

      const nextX = cx - (cx - offsetRef.current.x) * ratio;
      const nextY = cy - (cy - offsetRef.current.y) * ratio;
      applyTransform(nextScale, nextX, nextY);
    },
    [applyTransform]
  );

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 1) {
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        ox: offsetRef.current.x,
        oy: offsetRef.current.y,
        maxDrift: 0,
      };
      pinchStart.current = null;
      if (scaleRef.current > 1.01) {
        setIsDragging(true);
      }
    } else if (activePointers.current.size === 2) {
      dragStart.current = null;
      setIsDragging(false);
      const pts = Array.from(activePointers.current.values());
      pinchStart.current = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        scale: scaleRef.current,
      };
    }
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!activePointers.current.has(e.pointerId)) return;
      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.current.size === 2 && pinchStart.current) {
        const pts = Array.from(activePointers.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchStart.current.dist > 0) {
          const nextScale = pinchStart.current.scale * (dist / pinchStart.current.dist);
          applyTransform(nextScale, offsetRef.current.x, offsetRef.current.y);
        }
        return;
      }

      if (dragStart.current) {
        const dx = e.clientX - dragStart.current.x;
        const dy = e.clientY - dragStart.current.y;
        const drift = Math.hypot(dx, dy);
        if (drift > dragStart.current.maxDrift) {
          dragStart.current.maxDrift = drift;
        }
        if (scaleRef.current > 1.01) {
          applyTransform(
            scaleRef.current,
            dragStart.current.ox + dx,
            dragStart.current.oy + dy
          );
        }
        return;
      }

      // Subtle sculptural micro-parallax on mouse move when in contemplative 1x Dark Focus Mode
      if (e.pointerType === 'mouse' && scaleRef.current <= 1.02) {
        const stage = stageRef.current;
        if (stage) {
          const rect = stage.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
          setHoverTilt({
            ry: nx * 3.4,
            rx: -ny * 2.6,
            tx: nx * 9,
            ty: ny * 7,
          });
        }
      } else if (hoverTilt.rx !== 0 || hoverTilt.ry !== 0) {
        setHoverTilt({ rx: 0, ry: 0, tx: 0, ty: 0 });
      }
    },
    [applyTransform, hoverTilt.rx, hoverTilt.ry]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const wasSingleTap =
        activePointers.current.size === 1 &&
        dragStart.current !== null &&
        dragStart.current.maxDrift < 6;

      activePointers.current.delete(e.pointerId);
      if (activePointers.current.size < 2) {
        pinchStart.current = null;
      }
      if (activePointers.current.size === 0) {
        dragStart.current = null;
        setIsDragging(false);

        if (wasSingleTap) {
          const target = e.target as HTMLElement;
          if (target.dataset.role === 'backdrop') {
            onExit();
          } else if (target.dataset.role === 'artwork-img') {
            // Crisp click on the artwork toggles between 1x and 2.4x deep detail zoom
            kveeAudio.playUiTick();
            if (scaleRef.current > 1.15) {
              applyTransform(1, 0, 0);
            } else {
              const stage = stageRef.current;
              if (stage) {
                const rect = stage.getBoundingClientRect();
                const cx = e.clientX - (rect.left + rect.width * 0.5);
                const cy = e.clientY - (rect.top + rect.height * 0.5);
                const targetScale = 2.4;
                applyTransform(targetScale, -cx * (targetScale - 1) * 0.55, -cy * (targetScale - 1) * 0.55);
              } else {
                applyTransform(2.4, 0, 0);
              }
            }
          }
        }
      }
    },
    [applyTransform, onExit]
  );

  return (
    <div
      className="dark-focus-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Ispezione assoluta — ${artwork.title}`}
    >
      <div
        ref={stageRef}
        className={`dark-focus-stage${scale > 1.01 ? ' dark-focus-stage--zoomed' : ''}${
          isDragging ? ' dark-focus-stage--dragging' : ''
        }`}
        data-role="backdrop"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => setHoverTilt({ rx: 0, ry: 0, tx: 0, ty: 0 })}
      >
        <div
          className="dark-focus-halo"
          aria-hidden="true"
          data-role="backdrop"
        />

        <img
          src={activeSrc}
          alt={artwork.title}
          data-role="artwork-img"
          draggable={false}
          decoding="async"
          className="dark-focus-img dark-focus-img--ready"
          style={{
            transform:
              scale <= 1.02
                ? `perspective(1200px) translate3d(${hoverTilt.tx}px, ${hoverTilt.ty}px, 0) rotateX(${hoverTilt.rx}deg) rotateY(${hoverTilt.ry}deg)`
                : `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition:
              isDragging || scale > 1.02
                ? 'opacity 260ms ease'
                : 'opacity 260ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>

      {/* Minimal, non-invasive floating corner controls */}
      <div className="dark-focus-quality mono" aria-live="polite">
        {isFullRes
          ? `100% ORIGINALE · ${artwork.naturalWidth} × ${artwork.naturalHeight}`
          : 'ANTEPRIMA HD · CARICAMENTO 100% ORIGINALE...'}
      </div>
      <button
        type="button"
        className="dark-focus-close mono"
        onClick={onExit}
        aria-label="Torna alla scheda opera"
      >
        × [ESC]
      </button>

      <div className="dark-focus-controls mono" aria-label="Controlli zoom ispezione">
        <button
          type="button"
          className="dark-focus-ctrl-btn"
          onClick={() => zoomStep(-0.6)}
          disabled={scale <= MIN_SCALE + 0.01}
          aria-label="Riduci zoom"
        >
          −
        </button>
        <button
          type="button"
          className="dark-focus-ctrl-btn dark-focus-ctrl-readout"
          onClick={resetZoom}
          title="Ripristina 100%"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          className="dark-focus-ctrl-btn"
          onClick={() => zoomStep(0.6)}
          disabled={scale >= MAX_SCALE - 0.01}
          aria-label="Aumenta zoom"
        >
          +
        </button>
      </div>

      <div className="dark-focus-hint mono">
        {scale > 1.05
          ? 'TRASCINA PER ESPLORARE I DETTAGLI · CLICCA O ESC PER USCIRE'
          : 'ROTELLA / PINCH / CLICK SULL’OPERA PER ZOOM · ESC PER TORNARE'}
      </div>
    </div>
  );
}
