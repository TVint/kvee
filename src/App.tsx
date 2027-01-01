import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KVEE_SECTIONS,
  KVEE_SITE,
  type ArtworkItem,
  type ExhibitionRoomId,
  type KveeSection,
  type ThemeMode,
} from './data/kvee';
import { GrainOverlay } from './components/GrainOverlay';
import { BackgroundParticles } from './components/BackgroundParticles';
import { KveeCursor } from './components/KveeCursor';
import { KveeLogo } from './components/KveeLogo';
import { SectionIcon } from './components/SectionIcon';
import { KveePreloader } from './components/KveePreloader';
import { Exhibition360Modal } from './components/Exhibition360Modal';
import { HeroSlideBanner } from './components/HeroSlideBanner';
import { StackingSectionCard } from './components/StackingSectionCard';
import { ArtworkLightbox } from './components/ArtworkLightbox';
import { kveeAudio } from './audio/kveeAudio';

export function App() {
  // Permanently locked to Dark theme
  const theme: ThemeMode = 'dark';
  const [showPreloader, setShowPreloader] = useState<boolean>(true);
  const [activeExhibitionRoom, setActiveExhibitionRoom] =
    useState<ExhibitionRoomId | null>(null);
  const [invertGrafica, setInvertGrafica] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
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

  // Always start from the very top (01 / BIO & MANIFESTO) on every page reload
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const openExhibition3D = useCallback((roomId: ExhibitionRoomId) => {
    kveeAudio.playSectionClick();
    setMobileMenuOpen(false);
    setActiveExhibitionRoom(roomId);
  }, []);

  const toggleInvertGrafica = useCallback(() => {
    kveeAudio.playUiTick();
    setInvertGrafica((prev) => !prev);
  }, []);

  const handlePreloaderDone = useCallback(() => {
    setShowPreloader(false);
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
    const rawTopbarH = parseFloat(rootStyles.getPropertyValue('--topbar-h'));
    const topbarH = Number.isFinite(rawTopbarH) ? rawTopbarH : 0;
    const headerH = parseFloat(rootStyles.getPropertyValue('--stack-header-h')) || 52;
    const stackStep = headerH - 1;
    const stickyOffset = Math.max(0, topbarH - 1) + idx * stackStep;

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
      const rawTopbarH = parseFloat(rootStyles.getPropertyValue('--topbar-h'));
      const topbarH = Number.isFinite(rawTopbarH) ? rawTopbarH : 0;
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
      const rawTopbarH = parseFloat(rootStyles.getPropertyValue('--topbar-h'));
      const topbarH = Number.isFinite(rawTopbarH) ? rawTopbarH : 0;
      const headerH = parseFloat(rootStyles.getPropertyValue('--stack-header-h')) || 52;
      const stackStep = headerH - 1;
      const vh = window.innerHeight || 800;

      const nextTops = KVEE_SECTIONS.map((sec, idx) => {
        // Body starts immediately below its pinned section header
        const baseBodyStickyTop = Math.max(0, topbarH - 1) + (idx + 1) * stackStep;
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

      {showPreloader && <KveePreloader onDone={handlePreloaderDone} />}

      {activeExhibitionRoom && (
        <Exhibition360Modal
          theme={theme}
          roomId={activeExhibitionRoom}
          invertGrafica={invertGrafica}
          onToggleInvertGrafica={toggleInvertGrafica}
          onSwitchRoom={openExhibition3D}
          onClose={() => setActiveExhibitionRoom(null)}
        />
      )}

      {/* Desktop Fixed Left Sidebar Menu */}
      <aside className="side-nav" aria-label="Menu laterale archivio">
        <button
          type="button"
          className="side-nav__brand"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Torna all'inizio"
        >
          <KveeLogo height={50} />
          <span className="side-nav__artist mono">{KVEE_SITE.artist}</span>
        </button>

        <nav className="side-nav__list" aria-label="Sezioni archivio">
          {KVEE_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className="side-nav__item mono"
              data-active={activeSectionId === sec.id}
              onClick={() => scrollToSection(sec.id)}
            >
              <span className="side-nav__idx">
                <SectionIcon sectionId={sec.id} size={15} />
              </span>
              <span className="side-nav__title">{sec.title}</span>
              <span className="side-nav__arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </nav>

        <div className="side-nav__3d-guide" aria-hidden="true">
          <svg
            className="side-nav__3d-icon"
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="square"
            strokeLinejoin="miter"
          >
            {/* Minimalist museum gallery wall & framed artwork */}
            <polyline points="4,30 4,6 32,6 32,30" opacity="0.45" />
            <rect x="9.5" y="10.5" width="17" height="13" />
            <rect x="12.5" y="13.5" width="11" height="7" opacity="0.85" />
            <line x1="18" y1="3.5" x2="18" y2="6" />
          </svg>
          <span className="side-nav__3d-label mono">ESPOSIZIONI 3D</span>
          <svg
            className="side-nav__3d-arrow"
            width="16"
            height="22"
            viewBox="0 0 16 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          >
            <line x1="8" y1="1" x2="8" y2="19" />
            <polyline points="3 14 8 19.5 13 14" />
          </svg>
        </div>

        <div className="side-nav__cta-block" aria-label="Accesso rapido sale 3D">
          <button
            type="button"
            className="side-nav__cta cta-aqua mono"
            onClick={() => openExhibition3D('grafica')}
          >
            <span>3D · GRAFICA</span>
            <span>↗</span>
          </button>
          <button
            type="button"
            className="side-nav__cta cta-aqua mono"
            onClick={() => openExhibition3D('pittura')}
          >
            <span>3D · PITTURA</span>
            <span>↗</span>
          </button>
          <button
            type="button"
            className="side-nav__cta cta-aqua mono"
            onClick={() => openExhibition3D('installazione')}
          >
            <span>3D · INSTALLAZ.</span>
            <span>↗</span>
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Top Bar */}
      <header className="top-bar">
        <button
          type="button"
          className="top-bar__brand"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
        >
          <KveeLogo height={20} />
        </button>

        <div className="top-bar__actions">
          <button
            type="button"
            className="top-bar__action-btn top-bar__hamburger"
            data-active={mobileMenuOpen}
            onClick={() => {
              kveeAudio.playUiTick();
              setMobileMenuOpen((v) => !v);
            }}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Chiudi menu' : 'Apri menu'}
          >
            {mobileMenuOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <line x1="4" y1="4" x2="16" y2="16" />
                <line x1="16" y1="4" x2="4" y2="16" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                aria-hidden="true"
              >
                <line x1="2.5" y1="5" x2="17.5" y2="5" />
                <line x1="2.5" y1="10" x2="17.5" y2="10" />
                <line x1="2.5" y1="15" x2="17.5" y2="15" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <main className="archive-shell">
        <HeroSlideBanner />

        <div className="stack-container">
          {KVEE_SECTIONS.map((section, index) => (
            <StackingSectionCard
              key={section.id}
              section={section}
              index={index}
              isActive={activeSectionId === section.id}
              scale={cardScales[index] ?? 1}
              stickyTop={cardStickyTops[index]}
              onHeaderClick={scrollToSection}
              onSelectArtwork={handleSelectArtwork}
              onOpenExhibition3D={openExhibition3D}
              invertArtworks={section.id === 'grafica' ? invertGrafica : false}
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

      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {mobileMenuOpen && (
        <aside className="mobile-drawer" aria-label="Menu completo mobile">
          <div className="mobile-drawer__head mono">
            <span>MENU ARCHIVIO KVEE</span>
            <button
              type="button"
              className="mobile-drawer__close cta-aqua mono"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Chiudi menu"
            >
              ×
            </button>
          </div>

          <div className="mobile-drawer__list">
            {KVEE_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className="mobile-drawer__item mono"
                data-active={activeSectionId === sec.id}
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection(sec.id);
                }}
              >
                <span className="mobile-drawer__icon">
                  <SectionIcon sectionId={sec.id} size={15} />
                </span>
                <span>{sec.title}</span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>

          <div className="mobile-drawer__ctas">
            <button
              type="button"
              className="mobile-drawer__cta cta-aqua mono"
              onClick={() => openExhibition3D('grafica')}
            >
              <span>3D · GRAFICA</span>
              <span>↗</span>
            </button>
            <button
              type="button"
              className="mobile-drawer__cta cta-aqua mono"
              onClick={() => openExhibition3D('pittura')}
            >
              <span>3D · PITTURA</span>
              <span>↗</span>
            </button>
            <button
              type="button"
              className="mobile-drawer__cta cta-aqua mono"
              onClick={() => openExhibition3D('installazione')}
            >
              <span>3D · INSTALLAZ.</span>
              <span>↗</span>
            </button>
          </div>
        </aside>
      )}

      <nav className="mobile-footer-nav" aria-label="Menu rapido icone mobile">
        {KVEE_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className="mobile-footer-nav__btn"
            data-active={activeSectionId === sec.id}
            onClick={() => {
              setMobileMenuOpen(false);
              scrollToSection(sec.id);
            }}
            aria-label={sec.title}
            title={sec.title}
          >
            <span className="mobile-footer-nav__idx">
              <SectionIcon sectionId={sec.id} size={17} />
            </span>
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
          enableZoom={lightbox.sectionId === 'pittura'}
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
