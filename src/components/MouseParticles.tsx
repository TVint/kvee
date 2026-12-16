import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../data/kvee';

interface MouseParticlesProps {
  theme: ThemeMode;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  kind: 'solid' | 'frame' | 'cross';
}

const MAX_PARTICLES = 140;

/**
 * Strict 2-tone Swiss/Brutalist mouse-following particle field.
 * Zero blurs, zero gradients, zero shadows — crisp 0px geometric particles in --fg.
 */
export function MouseParticles({ theme }: MouseParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = [];
    let lastX: number | null = null;
    let lastY: number | null = null;

    const kinds: Particle['kind'][] = ['solid', 'frame', 'cross'];

    const spawn = (x: number, y: number, vxBase: number, vyBase: number, count: number) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) {
          particles.shift();
        }
        const angle = Math.random() * Math.PI * 2;
        const spread = 0.4 + Math.random() * 1.4;
        particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: vxBase * 0.22 + Math.cos(angle) * spread,
          vy: vyBase * 0.22 + Math.sin(angle) * spread,
          size: 3 + Math.random() * 6,
          life: 0,
          maxLife: 24 + Math.random() * 26,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const x = e.clientX;
      const y = e.clientY;
      if (lastX !== null && lastY !== null) {
        const dx = x - lastX;
        const dy = y - lastY;
        const dist = Math.hypot(dx, dy);
        if (dist >= 4) {
          const count = Math.min(4, Math.max(1, Math.floor(dist / 12)));
          spawn(x, y, dx * 0.12, dy * 0.12, count);
          lastX = x;
          lastY = y;
        }
      } else {
        lastX = x;
        lastY = y;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      spawn(e.clientX, e.clientY, 0, 0, 10);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', resize);

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      ctx.clearRect(0, 0, width, height);

      if (particles.length === 0) return;

      const fg = themeRef.current === 'dark' ? '#F4F4F0' : '#0A0A0A';
      ctx.fillStyle = fg;
      ctx.strokeStyle = fg;
      ctx.lineWidth = 1;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;

        const progress = p.life / p.maxLife;
        const currentSize = Math.max(1, p.size * (1 - progress));
        const half = currentSize * 0.5;
        const px = Math.round(p.x);
        const py = Math.round(p.y);

        if (p.kind === 'solid') {
          ctx.fillRect(px - half, py - half, currentSize, currentSize);
        } else if (p.kind === 'frame') {
          ctx.strokeRect(
            Math.round(px - half) + 0.5,
            Math.round(py - half) + 0.5,
            Math.max(2, Math.round(currentSize)),
            Math.max(2, Math.round(currentSize))
          );
        } else {
          // Sharp 1px Swiss crosshair tick
          const arm = Math.max(2, Math.round(currentSize * 0.75));
          ctx.beginPath();
          ctx.moveTo(px - arm, py + 0.5);
          ctx.lineTo(px + arm + 1, py + 0.5);
          ctx.moveTo(px + 0.5, py - arm);
          ctx.lineTo(px + 0.5, py + arm + 1);
          ctx.stroke();
        }
      }
    };

    tick();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9990,
        pointerEvents: 'none',
      }}
    />
  );
}
