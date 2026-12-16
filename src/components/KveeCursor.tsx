import { useEffect, useRef, useState } from 'react';

/**
 * Giant 8-bit pixel-art KVEE arrow cursor on an exact 16x16 bitmap.
 * Rendered at 48x48 (3px per pixel) and 64x64 on hover (4px per pixel)
 * so every pixel block remains perfectly square with zero distortion.
 */

// Exact 16x16 classic 45° stepped 8-bit arrow: '#' = --bg outline, 'X' = --fg fill
const PIXEL_ARROW_16X16 = [
  '##..............',
  '#X#.............',
  '#XX#............',
  '#XXX#...........',
  '#XXXX#..........',
  '#XXXXX#.........',
  '#XXXXXX#........',
  '#XXXXXXX#.......',
  '#XXXXXXXX#......',
  '#XXXXXXXXX#.....',
  '#XXXXXX####.....',
  '#XXX#XX#........',
  '#XX#.#XX#.......',
  '#X#...#XX#......',
  '##.....#XX#.....',
  '........###.....',
];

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

  // Exact integer pixel multiples of 16: 48px (3x) default, 64px (4x) hover, 48px (3x) pressed
  const pixelSize = pressed ? 48 : interactive ? 64 : 48;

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
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 16 16"
        xmlns="http://www.w3.org/2000/svg"
        shapeRendering="crispEdges"
        style={{
          display: 'block',
          imageRendering: 'pixelated',
        }}
      >
        {PIXEL_ARROW_16X16.map((row, y) =>
          Array.from(row).map((cell, x) => {
            if (cell === '.') return null;
            return (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1}
                height={1}
                fill={cell === 'X' ? 'var(--fg)' : 'var(--bg)'}
              />
            );
          })
        )}
      </svg>
    </div>
  );
}
