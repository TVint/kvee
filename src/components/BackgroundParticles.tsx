import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../data/kvee';

interface BackgroundParticlesProps {
  theme: ThemeMode;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  swayAmp: number;
  swaySpeed: number;
}

/**
 * Subtle, non-invasive ambient background particles.
 * Strict 2-tone (#F4F4F0 / #0A0A0A), 0px crisp square geometry, slow organic drift.
 */
export function BackgroundParticles({ theme }: BackgroundParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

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

    // Responsive ambient particle density — richer atmospheric field
    const count = width < 640 ? 60 : 120;
    const motes: AmbientMote[] = Array.from({ length: count }, () => {
      const r = Math.random();
      const size = r > 0.86 ? 3.5 : r > 0.52 ? 2.5 : 1.5;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -(0.14 + Math.random() * 0.34),
        size,
        alpha: 0.22 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 0.18 + Math.random() * 0.42,
        swaySpeed: 0.008 + Math.random() * 0.014,
      };
    });

    window.addEventListener('resize', resize);

    let tickCount = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      tickCount += 1;

      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === 'dark';
      const rgb = isDark ? '244, 244, 240' : '10, 10, 10';

      for (const m of motes) {
        m.x += m.vx + Math.sin(tickCount * m.swaySpeed + m.phase) * m.swayAmp * 0.35;
        m.y += m.vy;

        // Seamless wrap around viewport edges
        if (m.y < -8) {
          m.y = height + 8;
          m.x = Math.random() * width;
        } else if (m.y > height + 8) {
          m.y = -8;
        }
        if (m.x < -8) m.x = width + 8;
        if (m.x > width + 8) m.x = -8;

        ctx.fillStyle = `rgba(${rgb}, ${m.alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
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
        zIndex: 82,
        pointerEvents: 'none',
      }}
    />
  );
}
