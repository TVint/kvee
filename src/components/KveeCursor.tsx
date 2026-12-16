import { useEffect, useRef, useState } from 'react';

/**
 * Minimal circular magnifying-lens cursor for KVEE.
 * Uses pure SVG (immune to global 0px border-radius) with mix-blend-mode: difference
 * for crisp automatic contrast over Dark mode, Light mode, and artwork photography.
 */
export function KveeCursor() {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    setEnabled(true);
    document.documentElement.setAttribute('data-kvee-cursor', 'true');

    let x = -200;
    let y = -200;
    let rafId = 0;

    const commitTransform = () => {
      rafId = 0;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX;
      y = e.clientY;
      setVisible(true);

      const target = e.target as Element | null;
      const isClickable = Boolean(
        target?.closest(
          'a, button, [role="button"], input, select, textarea, .artwork-card, .sculpture-intro__canvas-wrap'
        )
      );
      setInteractive(isClickable);

      if (!rafId) {
        rafId = requestAnimationFrame(commitTransform);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      setPressed(true);
    };

    const onPointerUp = () => {
      setPressed(false);
    };

    const onMouseLeave = () => {
      setVisible(false);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.documentElement.removeAttribute('data-kvee-cursor');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  if (!enabled) return null;

  const scale = pressed ? 0.84 : interactive ? 1.55 : 1;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="kvee-cursor"
      style={{
        opacity: visible ? 1 : 0,
      }}
    >
      <div
        className="kvee-cursor__lens"
        style={{
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        <svg
          width="48"
          height="48"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ display: 'block' }}
        >
          {/* Outer minimal lens ring */}
          <circle
            cx="24"
            cy="24"
            r="20"
            stroke="#F4F4F0"
            strokeWidth={interactive ? 1.15 : 1.35}
          />
          {/* Subtle optical reflection arc */}
          <path
            d="M 11.5 16.5 A 14.5 14.5 0 0 1 19 10.4"
            stroke="#F4F4F0"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Minimalist magnifying '+' reticle at center */}
          <line
            x1="24"
            y1={interactive ? '19.5' : '21.5'}
            x2="24"
            y2={interactive ? '28.5' : '26.5'}
            stroke="#F4F4F0"
            strokeWidth="1.15"
          />
          <line
            x1={interactive ? '19.5' : '21.5'}
            y1="24"
            x2={interactive ? '28.5' : '26.5'}
            y2="24"
            stroke="#F4F4F0"
            strokeWidth="1.15"
          />
        </svg>
      </div>
    </div>
  );
}
