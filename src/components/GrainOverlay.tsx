import type { ThemeMode } from '../data/kvee';

interface GrainOverlayProps {
  theme: ThemeMode;
}

/**
 * Fixed, non-interactive monochromatic tactile grain layer.
 * Fine archival frequency (1.15) with crisp monochromatic contrast for an evident,
 * tactile background texture across both Dark and Light modes.
 */
export function GrainOverlay({ theme }: GrainOverlayProps) {
  const opacity = theme === 'dark' ? 0.19 : 0.17;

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
            baseFrequency="1.15"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="2.1" intercept="-0.55" />
            <feFuncG type="linear" slope="2.1" intercept="-0.55" />
            <feFuncB type="linear" slope="2.1" intercept="-0.55" />
          </feComponentTransfer>
        </filter>
        <rect width="100%" height="100%" filter="url(#kvee-mono-grain)" />
      </svg>
    </div>
  );
}
