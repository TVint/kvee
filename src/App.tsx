import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KVEE_SECTIONS,
  KVEE_SITE,
  type ArtworkItem,
  type KveeSection,
  type ThemeMode,
} from './data/kvee';
import { GrainOverlay } from './components/GrainOverlay';
import { BackgroundParticles } from './components/BackgroundParticles';
import { KveeCursor } from './components/KveeCursor';
import { KveeLogo } from './components/KveeLogo';
import { SculptureIntro } from './components/SculptureIntro';
import { Exhibition360Modal } from './components/Exhibition360Modal';
import { HeroSlideBanner } from './components/HeroSlideBanner';
import { StackingSectionCard } from './components/StackingSectionCard';
import { ArtworkLightbox } from './components/ArtworkLightbox';
import { kveeAudio } from './audio/kveeAudio';

export function App() {
  // Default Dark theme strictly enforced per guardrails
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [showExhibition360, setShowExhibition360] = useState<boolean>(false);
  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);
  const [invertGrafica, setInvertGrafica] = useState<boolean>(false);
  const [activeSectionId, setActiveSectionId] = useState<string>(KVEE_SECTIONS[0].id);
  const [cardScales, setCardScales] = useState<number[]>(() =>
    KVEE_SECTIONS.map(() => 1)
  );
  const [cardStickyTops, setCardStickyTops] = useState<(number | undefined)[]>(() =>
    KVEE_SECTIONS.map(() => undefined)
  );
  const [lightbox, setLightbox] = useState<{
    sectionId: string;
    sectionTitle: string;
    artworks: ArtworkItem[];
    index: number;
  } | null>(null);

  const sentinelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const wrapperRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.setProperty(
      '--kvee-bg-image',
      `url("${KVEE_SITE.backgroundTexture}")`
    );
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0A0A0A' : '#F4F4F0');
    }
  }, [theme]);

  // Sync audio state & gently start soft jazz on first user interaction
  useEffect(() => {
    const unsub = kveeAudio.subscribe(setMusicPlaying);
    const onFirstGesture = () => {
      kveeAudio.startOnFirstGesture();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture);
    return () => {
      unsub();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // Always start from the very top (01 / GRAFICA) on every page reload
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const toggleTheme = useCallback(() => {
    kveeAudio.playUiTick();
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleAudio = useCallback(() => {
    kveeAudio.toggleMusic();
  }, []);

  const toggleInvertGrafica = useCallback(() => {
    kveeAudio.playUiTick();
    setInvertGrafica((prev) => !prev);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setActiveSectionId(KVEE_SECTIONS[0].id);
  }, []);

  // Scroll to the exact natural position of any sticky card using its non-sticky sentinel
  const scrollToSection = useCallback((sectionId: string) => {
    kveeAudio.playSectionClick();
    const idx = KVEE_SECTIONS.findIndex((s) => s.id === sectionId);
    const sentinel = sentinelRefs.current[sectionId];
    if (idx === -1 || !sentinel) return;

    const rootStyles = getComputedStyle(document.documentElement);
    const topbarH = parseFloat(rootStyles.getPropertyValue('--topbar-h')) || 56;
    const headerH = parseFloat(rootStyles.getPropertyValue('--stack-header-h')) || 52;
    const stackStep = headerH - 1;
    const stickyOffset = topbarH - 1 + idx * stackStep;

    const targetY = Math.max(
      0,
      sentinel.getBoundingClientRect().top + window.scrollY - stickyOffset
    );
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  // Progressive scale depth for sticky stacking cards across desktop & mobile
  useEffect(() => {
    let rafId = 0;

    const updateDepth = () => {
      rafId = 0;
      const rootStyles = getComputedStyle(document.documentElement);
      const topbarH = parseFloat(rootStyles.getPropertyValue('--topbar-h')) || 56;
      const headerH = parseFloat(rootStyles.getPropertyValue('--stack-header-h')) || 52;
      const vh = window.innerHeight || 800;

      const nextScales = KVEE_SECTIONS.map((_, idx) => {
        // Check how far subsequent cards have climbed toward their sticky positions
        let depthCompression = 0;
        for (let j = idx + 1; j < KVEE_SECTIONS.length; j++) {
          const nextSentinel = sentinelRefs.current[KVEE_SECTIONS[j].id];
          if (!nextSentinel) continue;
          const nextStickyTop = topbarH + j * headerH;
          const distToStick = nextSentinel.getBoundingClientRect().top - nextStickyTop;
          const progress = Math.min(1, Math.max(0, 1 - distToStick / (vh * 0.75)));
          depthCompression += progress * 0.024;
        }
        return Math.max(0.88, 1 - depthCompression);
      });

      setCardScales(nextScales);

      // Determine active section in viewport
      let currentActive = KVEE_SECTIONS[0].id;
      for (let i = 0; i < KVEE_SECTIONS.length; i++) {
        const s = sentinelRefs.current[KVEE_SECTIONS[i].id];
        if (!s) continue;
        const threshold = topbarH + i * headerH + 80;
        if (s.getBoundingClientRect().top <= threshold) {
          currentActive = KVEE_SECTIONS[i].id;
        }
      }
      setActiveSectionId(currentActive);
    };

    const updateStickyTops = () => {
      const rootStyles = getComputedStyle(document.documentElement);
      const topbarH = parseFloat(rootStyles.getPropertyValue('--topbar-h')) || 56;
      const headerH = parseFloat(rootStyles.getPropertyValue('--stack-header-h')) || 52;
      const stackStep = headerH - 1;
      const vh = window.innerHeight || 800;

      const nextTops = KVEE_SECTIONS.map((sec, idx) => {
        // Body starts immediately below its pinned section header
        const baseBodyStickyTop = topbarH - 1 + (idx + 1) * stackStep;
        const el = wrapperRefs.current[sec.id];
        if (!el) return baseBodyStickyTop;
        const cardH = el.offsetHeight;
        // If body is taller than remaining viewport, let it scroll until its full bottom
        // (including 2nd-row descriptions) is visible while its header stays pinned at top.
        const clearanceTop = vh - cardH - 24;
        return Math.min(baseBodyStickyTop, clearanceTop);
      });

      setCardStickyTops((prev) => {
        const unchanged =
          prev.length === nextTops.length &&
          prev.every((v, i) => v !== undefined && Math.abs(v - nextTops[i]) < 1);
        return unchanged ? prev : nextTops;
      });
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          updateStickyTops();
          updateDepth();
        });
      }
    };

    updateStickyTops();
    updateDepth();

    const ro = new ResizeObserver(() => {
      updateStickyTops();
      updateDepth();
    });
    KVEE_SECTIONS.forEach((sec) => {
      const el = wrapperRefs.current[sec.id];
      if (el) ro.observe(el);
    });

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  const handleSelectArtwork = useCallback(
    (section: KveeSection, artwork: ArtworkItem) => {
      if (!section.artworks) return;
      kveeAudio.playUiTick();
      const idx = section.artworks.findIndex((a) => a.id === artwork.id);
      setLightbox({
        sectionId: section.id,
        sectionTitle: section.title,
        artworks: section.artworks,
        index: idx >= 0 ? idx : 0,
      });
    },
    []
  );

  return (
    <>
      <GrainOverlay theme={theme} />
      <BackgroundParticles theme={theme} />
      <KveeCursor />

      {showIntro && (
        <SculptureIntro
          theme={theme}
          musicPlaying={musicPlaying}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onComplete={handleIntroComplete}
        />
      )}

      {showExhibition360 && (
        <Exhibition360Modal
          theme={theme}
          onToggleTheme={toggleTheme}
          onClose={() => setShowExhibition360(false)}
        />
      )}

      <header className="top-bar">
        <button
          type="button"
          className="top-bar__brand"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
        >
          <KveeLogo height={20} />
        </button>

        <nav className="top-bar__nav" aria-label="Archive sections">
          {KVEE_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className="top-bar__nav-btn mono"
              data-active={activeSectionId === sec.id}
              onClick={() => scrollToSection(sec.id)}
            >
              <span>{sec.index}</span>
              <span>{sec.title}</span>
            </button>
          ))}
        </nav>

        <div className="top-bar__actions">
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={toggleAudio}
            aria-label={musicPlaying ? 'Disattiva musica jazz' : 'Attiva musica jazz'}
          >
            {musicPlaying ? '♪ ON' : '♪ OFF'}
          </button>
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={() => {
              kveeAudio.playUiTick();
              setShowExhibition360(true);
            }}
          >
            <span className="top-bar__label-full">{KVEE_SITE.exhibition360.buttonLabel} 360°</span>
            <span className="top-bar__label-short">360°</span>
          </button>
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={() => {
              kveeAudio.playUiTick();
              setShowIntro(true);
            }}
          >
            3D
          </button>
          <button
            type="button"
            className="top-bar__action-btn mono"
            onClick={toggleTheme}
            aria-label="Toggle Dark and Light theme"
          >
            {theme === 'dark' ? 'LIGHT' : 'DARK'}
          </button>
        </div>
      </header>

      <main className="archive-shell">
        <section className="masthead">
          <div>
            <div className="mono" style={{ fontSize: '11px', letterSpacing: '0.16em', marginBottom: '12px' }}>
              {KVEE_SITE.artist}
            </div>
            <h1 className="masthead__title">{KVEE_SITE.brand}</h1>
          </div>
          <div className="masthead__meta">
            <p className="masthead__tagline mono">{KVEE_SITE.tagline}</p>
          </div>
        </section>

        <HeroSlideBanner onSelectArtwork={handleSelectArtwork} />

        <div className="stack-container">
          {KVEE_SECTIONS.map((section, index) => (
            <StackingSectionCard
              key={section.id}
              section={section}
              index={index}
              scale={cardScales[index] ?? 1}
              stickyTop={cardStickyTops[index]}
              onHeaderClick={scrollToSection}
              onSelectArtwork={handleSelectArtwork}
              invertArtworks={section.id === 'grafica' ? invertGrafica : false}
              onToggleInvertArtworks={
                section.id === 'grafica' ? toggleInvertGrafica : undefined
              }
              sentinelRef={(el) => {
                sentinelRefs.current[section.id] = el;
              }}
              wrapperRef={(el) => {
                wrapperRefs.current[section.id] = el;
              }}
            />
          ))}
        </div>
      </main>

      <footer className="site-footer mono">
        <span>{KVEE_SITE.footer.copyright}</span>
        <span>{KVEE_SITE.footer.colophon}</span>
      </footer>

      <nav className="mobile-footer-nav" aria-label="Menu rapido sezioni mobile">
        {KVEE_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className="mobile-footer-nav__btn mono"
            data-active={activeSectionId === sec.id}
            onClick={() => scrollToSection(sec.id)}
          >
            <span className="mobile-footer-nav__idx">{sec.index}</span>
            <span>{sec.title}</span>
          </button>
        ))}
      </nav>

      {lightbox && (
        <ArtworkLightbox
          sectionTitle={lightbox.sectionTitle}
          artworks={lightbox.artworks}
          activeIndex={lightbox.index}
          inverted={lightbox.sectionId === 'grafica' ? invertGrafica : false}
          onToggleInvert={
            lightbox.sectionId === 'grafica' ? toggleInvertGrafica : undefined
          }
          onClose={() => setLightbox(null)}
          onNavigate={(nextIndex) =>
            setLightbox((prev) => (prev ? { ...prev, index: nextIndex } : null))
          }
        />
      )}
    </>
  );
}

export default App;
