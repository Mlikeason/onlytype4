import React, { useEffect, useRef } from 'react';
import type { AtmosphereTheme } from '../themes/backgrounds';
import type { AmbientTrackId } from '../audio/ambientEngine';

interface AtmosphereCanvasProps {
  theme: AtmosphereTheme;
  ambientTrack: AmbientTrackId;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export const AtmosphereCanvas: React.FC<AtmosphereCanvasProps> = ({
  theme,
  ambientTrack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isRain = ambientTrack === 'midnight-rain';
    const effect = isRain ? 'rain' : theme.particles;

    if (prefersReducedMotion || effect === 'none') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count =
      effect === 'stars'
        ? 68
        : effect === 'snow'
          ? 52
          : effect === 'rain'
            ? 56
            : 24;

    const particles: Particle[] = Array.from({ length: count }, () => {
      if (effect === 'stars') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.6 + Math.random() * 1.3,
          vx: 0,
          vy: 0,
          alpha: 0.18 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (effect === 'rain') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 12 + Math.random() * 18,
          vx: -0.45,
          vy: 4.5 + Math.random() * 3.5,
          alpha: 0.08 + Math.random() * 0.14,
          phase: 0,
        };
      }
      if (effect === 'snow') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.2 + Math.random() * 2.4,
          vx: (Math.random() - 0.5) * 0.25,
          vy: 0.28 + Math.random() * 0.5,
          alpha: 0.2 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
        };
      }
      // Gentle mist motes
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.5 + Math.random() * 3.2,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.1 - Math.random() * 0.16,
        alpha: 0.12 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let lastTime = performance.now();

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        animId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (effect === 'stars') {
          p.phase += 0.012 * dt;
          const twinkle = 0.45 + 0.55 * Math.sin(p.phase);
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = theme.particleColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (effect === 'rain') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y > height + 30) {
            p.y = -30;
            p.x = Math.random() * (width + 80);
          }
          ctx.globalAlpha = p.alpha;
          ctx.strokeStyle =
            theme.mode === 'dark'
              ? 'rgba(210, 222, 240, 0.35)'
              : 'rgba(110, 126, 142, 0.32)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 3, p.y + p.r);
          ctx.stroke();
          continue;
        }

        // Snow & Mist
        p.phase += 0.01 * dt;
        p.x += (p.vx + Math.sin(p.phase) * 0.12) * dt;
        p.y += p.vy * dt;

        if (p.y > height + 12) {
          p.y = -12;
          p.x = Math.random() * width;
        } else if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x > width + 12) p.x = -12;
        if (p.x < -12) p.x = width + 12;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = theme.particleColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, ambientTrack]);

  return (
    <canvas
      ref={canvasRef}
      className="atmosphere-canvas"
      aria-hidden="true"
    />
  );
};
