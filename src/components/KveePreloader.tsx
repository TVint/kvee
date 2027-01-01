import { useEffect, useState } from 'react';
import { KVEE_SITE } from '../data/kvee';
import { KveeLogo } from './KveeLogo';

interface KveePreloaderProps {
  onDone: () => void;
}

export function KveePreloader({ onDone }: KveePreloaderProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reducedMotion ? 260 : 1050;
    const fadeMs = reducedMotion ? 180 : 420;

    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, holdMs);

    const doneTimer = window.setTimeout(() => {
      onDone();
    }, holdMs + fadeMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  const bgSrc = import.meta.env.DEV
    ? `${KVEE_SITE.backgroundTexture}&t=${Date.now()}`
    : KVEE_SITE.backgroundTexture;

  return (
    <div
      className={`kvee-preloader${exiting ? ' kvee-preloader--exiting' : ''}`}
      role="status"
      aria-label="Caricamento archivio KVEE"
    >
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        className="kvee-preloader__bg"
      />
      <div className="kvee-preloader__inner">
        <div className="kvee-preloader__logo-loader">
          <div className="kvee-preloader__logo-base" aria-hidden="true">
            <KveeLogo height={162} />
          </div>
          <div className="kvee-preloader__logo-fill">
            <KveeLogo height={162} />
          </div>
        </div>
        <span className="kvee-preloader__caption mono">ENRICO GIOVANNI VIANELLO</span>
      </div>
    </div>
  );
}
