import { useEffect, useRef, useState } from 'react';

/**
 * Giant KVEE-style brutalist arrow cursor.
 * Strictly 2-tone (--fg fill with --bg mitered outline for contrast over photos & dark/light bg).
 * Active only on fine-pointer desktop devices; hotspot tip sits at (0, 0).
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
        target?.closest('a, button, [role="button"], input, select, textarea, .sculpture-intro__canvas-wrap')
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

  const scale = pressed ? 0.86 : interactive ? 1.18 : 1;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="kvee-cursor"
      style={{
        opacity: visible ? 1 : 0,
      }}
    >
      <svg
        width="54"
        height="54"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          display: 'block',
          transformOrigin: '2px 2px',
          transform: `scale(${scale})`,
          transition: 'transform 120ms cubic-bezier(0.2, 0, 0, 1)',
        }}
      >
        {/* Giant angular brutalist arrow silhouette inspired by KVEE Logo.svg */}
        <polygon
          points="2,2 56,20 35,28 58,51 47,62 24,39 16,58"
          fill="var(--fg)"
          stroke="var(--bg)"
          strokeWidth="2.5"
          strokeLinejoin="miter"
        />
        {/* Brutalist KVEE bar notches echoing the two rects in Logo.svg */}
        <polygon
          points="41,38 49,38 54,43 46,43"
          fill="var(--bg)"
        />
        <polygon
          points="47,45 55,45 59,49 51,49"
          fill="var(--bg)"
        />
      </svg>
    </div>
  );
}
