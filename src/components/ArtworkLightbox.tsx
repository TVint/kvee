import { useEffect } from 'react';
import type { ArtworkItem } from '../data/kvee';

interface ArtworkLightboxProps {
  sectionTitle: string;
  artworks: ArtworkItem[];
  activeIndex: number;
  inverted?: boolean;
  onToggleInvert?: () => void;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function ArtworkLightbox({
  sectionTitle,
  artworks,
  activeIndex,
  inverted = false,
  onToggleInvert,
  onClose,
  onNavigate,
}: ArtworkLightboxProps) {
  const current = artworks[activeIndex];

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
        className="lightbox-stage"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <img
          src={current.image}
          alt={current.title}
          className={`lightbox-stage__img${
            inverted ? ' lightbox-stage__img--inverted' : ''
          }`}
        />
      </div>

      <footer
        className={`lightbox-footer${
          onToggleInvert ? ' lightbox-footer--with-invert' : ''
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
            className={`lightbox-nav-btn mono${
              inverted ? ' lightbox-nav-btn--active' : ''
            }`}
            onClick={onToggleInvert}
            aria-pressed={inverted}
          >
            {inverted ? '◑ N/B → B/N' : '◐ B/N → N/B'}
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
