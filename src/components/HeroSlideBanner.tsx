import { useEffect, useMemo, useState } from 'react';
import { KVEE_SECTIONS, type ArtworkItem, type KveeSection } from '../data/kvee';
import { kveeAudio } from '../audio/kveeAudio';

interface BannerSlide {
  section: KveeSection;
  artwork: ArtworkItem;
}

interface HeroSlideBannerProps {
  onSelectArtwork: (section: KveeSection, artwork: ArtworkItem) => void;
}

function shuffleSlides(items: BannerSlide[]): BannerSlide[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function HeroSlideBanner({ onSelectArtwork }: HeroSlideBannerProps) {
  const slides = useMemo<BannerSlide[]>(() => {
    const collected: BannerSlide[] = [];
    for (const section of KVEE_SECTIONS) {
      if ((section.kind === 'gallery' || section.kind === 'masonry') && section.artworks) {
        for (const artwork of section.artworks) {
          collected.push({ section, artwork });
        }
      }
    }
    return shuffleSlides(collected);
  }, []);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [paused, setPaused] = useState(false);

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

  const active = slides[currentIdx];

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
      aria-label="Selezione opere KVEE a scorrimento"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-banner__stage">
        {slides.map((slide, idx) => {
          const isCurrent = idx === currentIdx;
          return (
            <button
              key={`${slide.section.id}-${slide.artwork.id}`}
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
                loading={idx < 2 ? 'eager' : 'lazy'}
                decoding="async"
                className="hero-banner__img"
              />
            </button>
          );
        })}
      </div>

      <div className="hero-banner__bar mono">
        <div className="hero-banner__info">
          <span className="hero-banner__counter">
            {String(currentIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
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
