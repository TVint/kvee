import { useEffect, useMemo, useState } from 'react';
import { KVEE_SECTIONS, type ArtworkItem, type KveeSection } from '../data/kvee';

interface BannerSlide {
  section: KveeSection;
  artwork: ArtworkItem;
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

export function HeroSlideBanner() {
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
            <div
              key={`${idx}-${slide.section.id}-${slide.artwork.id}`}
              className={`hero-banner__slide${isCurrent ? ' hero-banner__slide--active' : ''}`}
              aria-hidden={!isCurrent}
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
            </div>
          );
        })}
      </div>
    </section>
  );
}
