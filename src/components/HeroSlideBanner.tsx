import { useEffect, useMemo, useState } from 'react';
import { KVEE_SECTIONS, type ArtworkItem, type KveeSection } from '../data/kvee';
import { kveeAudio } from '../audio/kveeAudio';

interface BannerSlide {
  section: KveeSection;
  artwork: ArtworkItem;
}

interface HeroSlideBannerProps {
  onSelectArtwork: (section: KveeSection, artwork: ArtworkItem) => void;
  onOpenExhibition3D: () => void;
}

function shuffleSlides(items: BannerSlide[]): BannerSlide[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const SECTION_CYCLE_ORDER = ['grafica', 'pittura', 'installazione'] as const;
const MIN_HI_RES_WIDTH = 1200;

export function HeroSlideBanner({
  onSelectArtwork,
  onOpenExhibition3D,
}: HeroSlideBannerProps) {
  const initialSlides = useMemo<BannerSlide[]>(() => {
    const pools: Record<string, BannerSlide[]> = {
      grafica: [],
      pittura: [],
      installazione: [],
    };

    for (const section of KVEE_SECTIONS) {
      if (section.id in pools && section.artworks) {
        const eligible = section.artworks
          .filter((artwork) => artwork.landscape)
          .map((artwork) => ({ section, artwork }));
        pools[section.id] = shuffleSlides(eligible);
      }
    }

    const activeKeys = SECTION_CYCLE_ORDER.filter((key) => pools[key].length > 0);
    if (activeKeys.length === 0) return [];

    // Build strict alternating sequence: GRAFICA -> PITTURA -> INSTALLAZIONE
    const maxRounds = Math.max(...activeKeys.map((k) => pools[k].length));
    const interleaved: BannerSlide[] = [];
    for (let r = 0; r < maxRounds; r++) {
      for (const key of activeKeys) {
        const pool = pools[key];
        interleaved.push(pool[r % pool.length]);
      }
    }
    return interleaved;
  }, []);

  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const slides = useMemo(
    () => initialSlides.filter((s) => !excludedIds.has(s.artwork.id)),
    [initialSlides, excludedIds]
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length > 0 && currentIdx >= slides.length) {
      setCurrentIdx(0);
    }
  }, [slides.length, currentIdx]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % slides.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  const safeIdx = currentIdx % slides.length;
  const active = slides[safeIdx];

  const goPrev = () => {
    kveeAudio.playUiTick();
    setCurrentIdx((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    kveeAudio.playUiTick();
    setCurrentIdx((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      className="hero-banner"
      aria-label="Selezione opere orizzontali ad alta risoluzione KVEE"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-banner__stage">
        {slides.map((slide, idx) => {
          const isCurrent = idx === safeIdx;
          return (
            <button
              key={`${idx}-${slide.section.id}-${slide.artwork.id}`}
              type="button"
              className={`hero-banner__slide${isCurrent ? ' hero-banner__slide--active' : ''}`}
              onClick={() => onSelectArtwork(slide.section, slide.artwork)}
              aria-hidden={!isCurrent}
              tabIndex={isCurrent ? 0 : -1}
              aria-label={`Apri ${slide.artwork.title} (${slide.section.title})`}
            >
              <img
                src={slide.artwork.image}
                alt={`${slide.artwork.title} — ${slide.section.title}`}
                loading={idx < 3 ? 'eager' : 'lazy'}
                decoding="async"
                className="hero-banner__img"
                onLoad={(e) => {
                  const img = e.currentTarget;
                  // Strictly enforce horizontal + high-resolution (>= 1200px wide)
                  if (
                    img.naturalWidth < MIN_HI_RES_WIDTH ||
                    img.naturalHeight >= img.naturalWidth
                  ) {
                    setExcludedIds((prev) => {
                      if (prev.has(slide.artwork.id)) return prev;
                      const next = new Set(prev);
                      next.add(slide.artwork.id);
                      return next;
                    });
                  }
                }}
              />
            </button>
          );
        })}

        <div className="hero-banner__cta-wrap">
          <button
            type="button"
            className="hero-banner__cta cta-aqua mono"
            onClick={(e) => {
              e.stopPropagation();
              onOpenExhibition3D();
            }}
            aria-label="Apri la Galleria Museale 3D"
          >
            <span className="hero-banner__cta-title">ESPOSIZIONE 3D</span>
            <span className="hero-banner__cta-sub">ENTRA NELLA GALLERIA ↗</span>
          </button>
        </div>
      </div>

      <div className="hero-banner__bar mono">
        <div className="hero-banner__info">
          <span className="hero-banner__counter">
            {String(safeIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
          <span className="hero-banner__sep">/</span>
          <span className="hero-banner__section">{active.section.title}</span>
          <span className="hero-banner__sep hero-banner__hide-mobile">/</span>
          <span className="hero-banner__title hero-banner__hide-mobile">
            {active.artwork.title} ({active.artwork.year})
          </span>
        </div>

        <div className="hero-banner__controls">
          <button
            type="button"
            className="hero-banner__btn mono"
            onClick={goPrev}
            aria-label="Slide precedente"
          >
            PREV
          </button>
          <button
            type="button"
            className="hero-banner__btn mono"
            onClick={goNext}
            aria-label="Slide successiva"
          >
            NEXT
          </button>
        </div>
      </div>
    </section>
  );
}
