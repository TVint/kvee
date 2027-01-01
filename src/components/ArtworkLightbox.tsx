import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArtworkItem } from '../data/kvee';
import { kveeAudio } from '../audio/kveeAudio';

interface ArtworkLightboxProps {
  sectionTitle: string;
  artworks: ArtworkItem[];
  activeIndex: number;
  inverted?: boolean;
  onToggleInvert?: () => void;
  enableZoom?: boolean;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

const ZOOM_SCALE = 2.4;

export function ArtworkLightbox({
  sectionTitle,
  artworks,
  activeIndex,
  inverted = false,
  onToggleInvert,
  enableZoom = false,
  onClose,
  onNavigate,
}: ArtworkLightboxProps) {
  const current = artworks[activeIndex];
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const swipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Reset zoom & pan when switching artwork
  useEffect(() => {
    setZoomed(false);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    dragRef.current = null;
  }, [activeIndex, current?.id]);

  const toggleZoom = useCallback(() => {
    kveeAudio.playUiTick();
    setZoomed((prev) => {
      if (prev) setPan({ x: 0, y: 0 });
      return !prev;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onNavigate((activeIndex + 1) % artworks.length);
      } else if (e.key === 'ArrowLeft') {
        onNavigate((activeIndex - 1 + artworks.length) % artworks.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, artworks.length, onClose, onNavigate]);

  if (!current) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableZoom || !zoomed || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !zoomed) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }
    const stage = stageRef.current;
    const maxX = stage ? stage.clientWidth * 0.55 : 420;
    const maxY = stage ? stage.clientHeight * 0.55 : 320;
    setPan({
      x: Math.max(-maxX, Math.min(maxX, dragRef.current.origX + dx)),
      y: Math.max(-maxY, Math.min(maxY, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    // Keep dragRef briefly so onClick knows if user dragged
    window.setTimeout(() => {
      dragRef.current = null;
    }, 0);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoomed || artworks.length <= 1 || e.touches.length !== 1) {
      swipeRef.current = null;
      return;
    }
    const touch = e.touches[0];
    swipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || zoomed || artworks.length <= 1 || e.changedTouches.length !== 1) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.startX;
    const dy = touch.clientY - start.startY;
    const elapsed = Date.now() - start.startTime;

    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25 && elapsed < 700) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 250);
      kveeAudio.playUiTick();
      if (dx < 0) {
        onNavigate((activeIndex + 1) % artworks.length);
      } else {
        onNavigate((activeIndex - 1 + artworks.length) % artworks.length);
      }
    }
  };

  const hasExtraAction = Boolean(onToggleInvert || enableZoom);

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${current.title} — ${sectionTitle}`}
    >
      <header className="lightbox-header">
        <div className="lightbox-header__cell mono">{sectionTitle}</div>
        <div className="lightbox-header__cell mono">
          {current.index} — {current.title} ({activeIndex + 1}/{artworks.length})
        </div>
        <button type="button" className="lightbox-close mono" onClick={onClose}>
          CLOSE [ESC]
        </button>
      </header>

      <div
        ref={stageRef}
        className={`lightbox-stage${zoomed ? ' lightbox-stage--zoomed' : ''}${
          isDragging ? ' lightbox-stage--dragging' : ''
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={(e) => {
          if (dragRef.current?.moved || suppressClickRef.current) return;
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <img
          src={current.image}
          alt={current.title}
          draggable={false}
          onClick={(e) => {
            if (!enableZoom || dragRef.current?.moved || suppressClickRef.current) return;
            e.stopPropagation();
            toggleZoom();
          }}
          className={`lightbox-stage__img${
            inverted ? ' lightbox-stage__img--inverted' : ''
          }${enableZoom ? ' lightbox-stage__img--zoomable' : ''}`}
          style={{
            transform: zoomed
              ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${ZOOM_SCALE})`
              : 'translate3d(0, 0, 0) scale(1)',
            transition: isDragging ? 'filter 200ms ease' : 'transform 220ms ease, filter 200ms ease',
          }}
        />
      </div>

      <footer
        className={`lightbox-footer${
          hasExtraAction ? ' lightbox-footer--with-invert' : ''
        }`}
      >
        <div className="lightbox-footer__meta mono">
          <span>{current.year}</span>
          <span>/</span>
          <span>{current.medium}</span>
          <span>/</span>
          <span>{current.dimensions}</span>
        </div>
        {onToggleInvert && (
          <button
            type="button"
            className="lightbox-nav-btn cta-aqua mono"
            onClick={onToggleInvert}
            aria-pressed={inverted}
          >
            {inverted ? '◑ N/B → B/N' : '◐ B/N → N/B'}
          </button>
        )}
        {enableZoom && (
          <button
            type="button"
            className="lightbox-nav-btn cta-aqua mono"
            onClick={toggleZoom}
            aria-pressed={zoomed}
          >
            {zoomed ? '⊖ ZOOM 1:1' : '⊕ ZOOM +'}
          </button>
        )}
        <button
          type="button"
          className="lightbox-nav-btn mono"
          onClick={() => onNavigate((activeIndex - 1 + artworks.length) % artworks.length)}
        >
          PREV
        </button>
        <button
          type="button"
          className="lightbox-nav-btn mono"
          onClick={() => onNavigate((activeIndex + 1) % artworks.length)}
        >
          NEXT
        </button>
      </footer>
    </div>
  );
}
