import { useEffect, useRef, useState } from 'react';

/**
 * Giant 8-bit pixel-art KVEE arrow cursor on a crisp 16x16 pixel grid.
 * Strictly 2-tone (--fg fill with stepped --bg pixel outline), shapeRendering="crispEdges".
 * Active only on fine-pointer desktop devices; hotspot tip sits at (0, 0).
 */

// 16x16 pixel bitmap: '#' = --bg outline, 'X' = --fg fill, '.' = transparent
const PIXEL_ARROW_16X16 = [
  '##..............',
  '#X##............',
  '#XX###..........',
  '#XXXX###........',
  '#XXXXXX###......',
  '#XXXXXXXX###....',
  '#XXXXXXXXXX###..',
  '#XXXXXXXXXXXX##.',
  '#XXXXXXXXXXXXX#.',
  '#XXXXXX########.',
  '#XXX#XX#........',
  '#XX#.#XX#.......',
  '#X#...#XX#......',
  '##.....#XX#.....',
  '........#XX#....',
  '.........###....',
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

  const scale = pressed ? 0.88 : interactive ? 1.16 : 1;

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
        width="56"
        height="56"
        viewBox="0 0 16 16"
        xmlns="http://www.w3.org/2000/svg"
        shapeRendering="crispEdges"
        style={{
          display: 'block',
          imageRendering: 'pixelated',
          transformOrigin: '0 0',
          transform: `scale(${scale})`,
          transition: 'transform 100ms steps(3, end)',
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
