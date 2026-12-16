import type { ThemeMode } from '../data/kvee';

interface GrainOverlayProps {
  theme: ThemeMode;
}

/**
 * Fixed, non-interactive monochromatic tactile grain layer.
 * Calibrated within 0.045–0.06 opacity for both Dark and Light modes.
 */
export function GrainOverlay({ theme }: GrainOverlayProps) {
  const opacity = theme === 'dark' ? 0.055 : 0.048;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        opacity,
        mixBlendMode: theme === 'dark' ? 'screen' : 'multiply',
      }}
    >
      <svg
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block', width: '100%', height: '100%' }}
      >
        <filter id="kvee-mono-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#kvee-mono-grain)" />
      </svg>
    </div>
  );
}
