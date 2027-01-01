import { useMemo, type CSSProperties } from 'react';
import type { ArtworkItem, ExhibitionRoomId, KveeSection } from '../data/kvee';

function shuffleArtworks(items: ArtworkItem[]): ArtworkItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface StackingSectionCardProps {
  section: KveeSection;
  index: number;
  isActive?: boolean;
  scale: number;
  stickyTop?: number;
  onHeaderClick: (sectionId: string) => void;
  onSelectArtwork: (section: KveeSection, artwork: ArtworkItem) => void;
  onOpenExhibition3D?: (roomId: ExhibitionRoomId) => void;
  invertArtworks?: boolean;
  sentinelRef: (el: HTMLDivElement | null) => void;
  wrapperRef: (el: HTMLElement | null) => void;
}

export function StackingSectionCard({
  section,
  index,
  isActive = false,
  scale,
  stickyTop,
  onHeaderClick,
  onSelectArtwork,
  onOpenExhibition3D,
  invertArtworks = false,
  sentinelRef,
  wrapperRef,
}: StackingSectionCardProps) {
  const headerStyle = {
    '--card-index': index,
  } as CSSProperties;

  const wrapperStyle = {
    '--card-index': index,
    '--card-scale': scale.toFixed(4),
    ...(stickyTop !== undefined ? { '--card-sticky-top': `${Math.round(stickyTop)}px` } : {}),
  } as CSSProperties;

  const isGraphite = section.kind === 'bio';
  const isBordeaux = section.kind === 'shop' || section.kind === 'masonry';

  const randomizedMasonry = useMemo(() => {
    if (section.kind !== 'masonry' || !section.artworks) return [];
    return shuffleArtworks(section.artworks);
  }, [section.kind, section.artworks]);

  const masonrySection = useMemo(
    () => (section.kind === 'masonry' ? { ...section, artworks: randomizedMasonry } : section),
    [section, randomizedMasonry]
  );
  const headerToneClass = isGraphite ? ' stack-card__header--graphite' : '';
  const cardToneClass = isGraphite
    ? ' stack-card--graphite'
    : isBordeaux
    ? ' stack-card--shop'
    : '';

  return (
    <>
      <div
        ref={sentinelRef}
        id={`section-${section.id}`}
        aria-hidden="true"
        style={{ height: 0, width: '100%' }}
      />
      <button
        type="button"
        className={`stack-card__header${headerToneClass}`}
        data-active={isActive}
        style={headerStyle}
        onClick={() => onHeaderClick(section.id)}
        aria-label={`Jump to ${section.title}`}
      >
        <span className="stack-card__header-cell mono">{section.index}</span>
        <span
          id={`heading-${section.id}`}
          className="stack-card__header-cell stack-card__header-title"
        >
          {section.title}
        </span>
        <span className="stack-card__header-cell stack-card__header-sub mono">
          {section.subtitle}
        </span>
        <span className="stack-card__header-cell mono">{section.yearRange}</span>
      </button>
      <section
        ref={wrapperRef}
        className="stack-card-wrapper"
        style={wrapperStyle}
        aria-labelledby={`heading-${section.id}`}
      >
        <div className={`stack-card${cardToneClass}`}>
          <div className="stack-card__body">
            {section.kind === 'gallery' && section.artworks && (
              <div className="gallery-grid">
                  {section.artworks.map((work) => (
                    <button
                      key={work.id}
                      type="button"
                      className="artwork-card"
                      onClick={() => onSelectArtwork(section, work)}
                      aria-label={`${work.title} (${work.year})`}
                    >
                      <div className="artwork-card__frame">
                        <img
                          src={work.image}
                          alt={work.title}
                          loading="lazy"
                          decoding="async"
                          className={`artwork-card__img${
                            invertArtworks ? ' artwork-card__img--inverted' : ''
                          }`}
                        />
                      </div>
                      <div className="artwork-card__meta">
                        <div className="artwork-card__top-row mono">
                          <span>{work.index}</span>
                          <span>{work.year}</span>
                        </div>
                        <h3 className="artwork-card__title">{work.title}</h3>
                        <p className="artwork-card__details mono">
                          {work.medium} — {work.dimensions}
                        </p>
                      </div>
                    </button>
                  ))}
              </div>
            )}

            {section.kind === 'masonry' && randomizedMasonry.length > 0 && (
              <div className="masonry-grid">
                {randomizedMasonry.map((work) => (
                  <button
                    key={work.id}
                    type="button"
                    className="masonry-card"
                    onClick={() => onSelectArtwork(masonrySection, work)}
                    aria-label={`${work.title} (${work.year})`}
                  >
                    <div className="masonry-card__frame">
                      <img
                        src={work.image}
                        alt={work.title}
                        loading="lazy"
                        decoding="async"
                        className="masonry-card__img"
                      />
                    </div>
                    <div className="masonry-card__meta">
                      <span className="mono">{work.index}</span>
                      <span className="masonry-card__title">{work.title}</span>
                      <span className="mono">{work.year}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {section.kind === 'bio' && section.bio && (
              <>
                <div className="bio-grid">
                  <div className="bio-portrait-col">
                    <div className="bio-portrait-wrap">
                      <img
                        src={section.bio.portrait}
                        alt={section.bio.artistName}
                        loading="lazy"
                        className="bio-portrait-img"
                      />
                    </div>
                    <div className="bio-portrait-caption mono">
                      {section.bio.portraitCaption}
                    </div>
                  </div>

                  <div className="bio-content-col">
                    <div className="bio-lead-block">
                      <p className="bio-lead">{section.bio.lead}</p>
                      {section.bio.paragraphs.map((p, i) => (
                        <p key={i} className="bio-paragraph">
                          {p}
                        </p>
                      ))}
                    </div>

                    <div className="bio-milestones">
                      {section.bio.milestones.map((m) => (
                        <div key={`${m.year}-${m.title}`} className="bio-milestone-row">
                          <div className="bio-milestone-cell mono">{m.year}</div>
                          <div className="bio-milestone-cell">{m.title}</div>
                          <div className="bio-milestone-cell mono">{m.location}</div>
                        </div>
                      ))}
                    </div>

                    <div className="bio-contacts">
                      {section.bio.contacts.map((c) => (
                        <div key={c.label} className="bio-contact-cell">
                          <span className="bio-contact-label mono">{c.label}</span>
                          {c.href ? (
                            <a href={c.href} className="bio-contact-value mono">
                              {c.value}
                            </a>
                          ) : (
                            <span className="bio-contact-value mono">{c.value}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {section.manifesto && (
                  <div className="manifesto-layout">
                    <div className="manifesto-hero">
                      <div className="manifesto-hero__main">
                        <span className="manifesto-eyebrow mono">
                          {section.manifesto.eyebrow}
                        </span>
                        <h3 className="manifesto-headline">{section.manifesto.headline}</h3>
                      </div>
                      <div className="manifesto-signature">
                        <span className="manifesto-signature__name">
                          {section.manifesto.signature.name}
                        </span>
                        <span className="manifesto-signature__role mono">
                          {section.manifesto.signature.role}
                        </span>
                      </div>
                    </div>

                    <blockquote className="manifesto-quote">
                      {section.manifesto.pullQuote}
                    </blockquote>

                    <div className="manifesto-body-grid">
                      {section.manifesto.paragraphs.map((paragraph, idx) => (
                        <div key={idx} className="manifesto-body-col">
                          <span className="manifesto-col-index mono">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <p className="manifesto-paragraph">{paragraph}</p>
                        </div>
                      ))}
                    </div>

                    <div className="manifesto-pillars">
                      {section.manifesto.pillars.map((pillar) => (
                        <div key={pillar.index} className="manifesto-pillar">
                          <div className="manifesto-pillar__head mono">
                            <span>{pillar.index}</span>
                            <span>{pillar.title}</span>
                          </div>
                          <p className="manifesto-pillar__text">{pillar.text}</p>
                        </div>
                      ))}
                    </div>

                    <div className="manifesto-lower-grid">
                      <div className="manifesto-exhibition">
                        <div className="manifesto-block-label mono">
                          {section.manifesto.exhibition.label}
                        </div>
                        <div className="manifesto-exhibition__body">
                          <h4 className="manifesto-exhibition__title">
                            {section.manifesto.exhibition.title}
                          </h4>
                          {section.manifesto.exhibition.paragraphs.map((p, i) => (
                            <p key={i} className="manifesto-exhibition__p">
                              {p}
                            </p>
                          ))}
                        </div>
                        <div className="manifesto-exhibition__note mono">
                          <span>{section.manifesto.exhibition.note}</span>
                          {onOpenExhibition3D && (
                            <button
                              type="button"
                              className="manifesto-cta cta-aqua mono"
                              onClick={() => onOpenExhibition3D('installazione')}
                            >
                              ESPOSIZIONE 3D ↗
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="manifesto-catalogue">
                        <div className="manifesto-block-label mono">
                          <span>{section.manifesto.catalogueLabel}</span>
                          <span>
                            {String(section.manifesto.catalogue.length).padStart(2, '0')} OPERE
                          </span>
                        </div>
                        <div className="manifesto-catalogue__list">
                          {section.manifesto.catalogue.map((item) => (
                            <div key={item.index} className="manifesto-catalogue__row">
                              <span className="manifesto-catalogue__cell mono">
                                {item.index}
                              </span>
                              <span className="manifesto-catalogue__cell manifesto-catalogue__title">
                                {item.title}
                              </span>
                              <span className="manifesto-catalogue__cell manifesto-catalogue__medium mono">
                                {item.medium}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {section.kind === 'shop' && section.shop && (
              <div className="shop-portal">
                <div className="shop-portal__status mono">{section.shop.statusLabel}</div>
                <div className="shop-portal__center">
                  <h3 className="shop-portal__headline">{section.shop.headline}</h3>
                  <p className="shop-portal__desc">{section.shop.description}</p>
                </div>
                <div className="shop-portal__footer mono">
                  <span>0 ITEMS IN ARCHIVE</span>
                  {section.shop.externalUrl ? (
                    <a
                      href={section.shop.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="masthead__btn"
                    >
                      {section.shop.ctaLabel}
                    </a>
                  ) : (
                    <span>{section.shop.ctaLabel}</span>
                  )}
                </div>
              </div>
            )}
            {section.exhibitionPortal && onOpenExhibition3D && (
              <div className="section-exhibition-portal">
                <div className="section-exhibition-portal__meta">
                  <div className="section-exhibition-portal__top mono">
                    <span>{section.exhibitionPortal.eyebrow}</span>
                    <span className="section-exhibition-portal__badge">
                      {section.exhibitionPortal.badge}
                    </span>
                  </div>
                  <h3 className="section-exhibition-portal__title">
                    {section.exhibitionPortal.title}
                  </h3>
                  <p className="section-exhibition-portal__desc">
                    {section.exhibitionPortal.subtitle}
                  </p>
                </div>

                <button
                  type="button"
                  className="section-exhibition-portal__cta cta-aqua mono"
                  onClick={() => onOpenExhibition3D(section.exhibitionPortal!.roomId)}
                  aria-label={section.exhibitionPortal.title}
                >
                  <span className="section-exhibition-portal__cta-main">
                    ESPOSIZIONE 3D
                  </span>
                  <span className="section-exhibition-portal__cta-sub">
                    {section.exhibitionPortal.ctaLabel}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
