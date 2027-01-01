import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../data/kvee';

interface BackgroundParticlesProps {
  theme: ThemeMode;
}

interface StarNode {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  depth: number; // 0.25 (far) -> 1.0 (near)
  size: number;
  baseAlpha: number;
  phase: number;
  twinkleSpeed: number;
}

/**
 * Spatial constellation field with depth parallax and scroll-reactive acceleration.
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

    // Balanced spatial star density for crisp constellations without clutter
    const count = width < 640 ? 48 : 96;
    const stars: StarNode[] = Array.from({ length: count }, () => {
      const depth = 0.28 + Math.random() * 0.72;
      const x = Math.random() * width;
      const y = Math.random() * height;
      const angle = Math.random() * Math.PI * 2;
      const baseSpeed = (0.08 + Math.random() * 0.18) * depth;

      return {
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed - 0.06 * depth,
        depth,
        size: depth > 0.82 ? 2.6 : depth > 0.52 ? 1.8 : 1.2,
        baseAlpha: 0.18 + depth * 0.34,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.025,
      };
    });

    // Track scroll velocity for spatial acceleration & parallax drift
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      // Inject momentum clamped to keep motion smooth and controlled
      scrollVelocity = Math.max(-55, Math.min(55, scrollVelocity + delta * 0.28));
    };

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });

    const maxLinkDist = width < 640 ? 96 : 132;
    const maxLinkDistSq = maxLinkDist * maxLinkDist;
    let tick = 0;

    const render = () => {
      rafId = requestAnimationFrame(render);
      tick += 1;

      // Smooth exponential decay of scroll boost
      scrollVelocity *= 0.91;
      if (Math.abs(scrollVelocity) < 0.02) scrollVelocity = 0;

      const speedBoost = 1 + Math.min(4.2, Math.abs(scrollVelocity) * 0.12);

      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === 'dark';
      const rgb = isDark ? '244, 244, 240' : '10, 10, 10';

      // 1. Update star positions with depth parallax + scroll acceleration
      for (const s of stars) {
        s.prevX = s.x;
        s.prevY = s.y;

        s.x += s.vx * speedBoost;
        s.y += s.vy * speedBoost - scrollVelocity * s.depth * 0.34;

        let wrapped = false;
        if (s.y < -12) {
          s.y = height + 12;
          s.x = Math.random() * width;
          wrapped = true;
        } else if (s.y > height + 12) {
          s.y = -12;
          s.x = Math.random() * width;
          wrapped = true;
        }
        if (s.x < -12) {
          s.x = width + 12;
          wrapped = true;
        } else if (s.x > width + 12) {
          s.x = -12;
          wrapped = true;
        }

        if (wrapped) {
          s.prevX = s.x;
          s.prevY = s.y;
        }
      }

      // 2. Draw spatial constellation links between nearby stars
      ctx.lineWidth = 0.7;
      for (let i = 0; i < stars.length; i++) {
        const a = stars[i];
        for (let j = i + 1; j < stars.length; j++) {
          const b = stars[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDistSq) {
            const dist = Math.sqrt(distSq);
            const closeness = 1 - dist / maxLinkDist;
            const avgDepth = (a.depth + b.depth) * 0.5;
            const linkAlpha = closeness * 0.2 * avgDepth;
            if (linkAlpha > 0.015) {
              ctx.strokeStyle = `rgba(${rgb}, ${linkAlpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      // 3. Draw stars & subtle warp trails during fast scrolling
      const isScrollingFast = Math.abs(scrollVelocity) > 1.2;
      for (const s of stars) {
        const twinkle = 0.78 + 0.22 * Math.sin(tick * s.twinkleSpeed + s.phase);
        const alpha = Math.min(0.85, s.baseAlpha * twinkle);

        if (isScrollingFast) {
          ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, s.size * 0.65);
          ctx.beginPath();
          ctx.moveTo(s.prevX, s.prevY);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.fillRect(
          Math.round(s.x - s.size * 0.5),
          Math.round(s.y - s.size * 0.5),
          s.size,
          s.size
        );
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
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
