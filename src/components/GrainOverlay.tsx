import type { ThemeMode } from '../data/kvee';

interface GrainOverlayProps {
  theme: ThemeMode;
}

/**
 * Fixed, non-interactive monochromatic tactile grain layer.
 * Tuned with coarser fractal frequency and crisp contrast for a materic paper/stone feel
 * across both Dark and Light modes.
 */
export function GrainOverlay({ theme }: GrainOverlayProps) {
  const opacity = theme === 'dark' ? 0.14 : 0.12;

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
            baseFrequency="0.62"
            numOctaves="4"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="1.75" intercept="-0.38" />
            <feFuncG type="linear" slope="1.75" intercept="-0.38" />
            <feFuncB type="linear" slope="1.75" intercept="-0.38" />
          </feComponentTransfer>
        </filter>
        <rect width="100%" height="100%" filter="url(#kvee-mono-grain)" />
      </svg>
    </div>
  );
}
