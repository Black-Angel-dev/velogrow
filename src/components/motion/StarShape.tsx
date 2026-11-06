import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { usePerf } from '@/lib/perf';
import { build, rng, EMERALD, GOLD, type Shape } from './starShapes';

/**
 * A small stardust picture (wheat, ₦ coin, growth chart) that forms itself once, then RESTS —
 * no animation loop is left running, so it costs nothing afterwards.
 *   scatter: particles drift in from a loose cloud (empty states)
 *   burst:   particles shoot out from the centre and settle into the shape (celebrations)
 * Hover re-ripples it. Low-power tier / reduced motion: just the finished picture, drawn once.
 */
/** Follows the app's light/dark class without needing a context provider. */
function useIsDark() {
  const [dark, setDark] = useState(() => typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

export function StarShape({
  shape, size = 120, count = 2400, from = 'scatter', className = '', title,
}: { shape: Shape; size?: number; count?: number; from?: 'scatter' | 'burst'; className?: string; title?: string }) {
  const reduce = !!useReducedMotion();
  const { tier } = usePerf();
  const dark = useIsDark();
  const ref = useRef<HTMLCanvasElement>(null);
  const still = reduce || tier === 'low';
  const n = tier === 'mid' ? Math.round(count * 0.6) : count;

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr);

    const f = build(shape, n, 211);
    const r = rng(5);
    const px = new Float32Array(n * 3), vel = new Float32Array(n * 3), g = new Float32Array(n), delay = new Float32Array(n);
    const init = () => {
      for (let i = 0; i < n; i++) {
        const i3 = i * 3;
        delay[i] = r() * 0.45;
        if (from === 'burst') { px[i3] = (r() - 0.5) * 0.04; px[i3 + 1] = (r() - 0.5) * 0.04; px[i3 + 2] = 0; }
        else { const a = r() * Math.PI * 2, rad = 1.4 + r() * 1.1; px[i3] = Math.cos(a) * rad; px[i3 + 1] = (r() - 0.5) * 2.6; px[i3 + 2] = Math.sin(a) * rad * 0.6; }
        vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0;
        g[i] = f.gold[i];
        if (from === 'burst') { const a = r() * Math.PI * 2, m = 1.2 + r() * 2.2; vel[i3] = Math.cos(a) * m; vel[i3 + 1] = Math.sin(a) * m; vel[i3 + 2] = (r() - 0.5) * m; }
      }
    };
    // dark: glowing additive stardust. light: deeper emerald→amber, drawn normally so it stays readable on white.
    const A = dark ? EMERALD : [5, 150, 105], B = dark ? GOLD : [217, 119, 6];
    const colors: string[] = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; colors.push(`rgba(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)},${dark ? 0.95 : 0.9})`); }

    const S = size * dpr * 0.4, c0 = size * dpr * 0.5;
    const draw = (yaw: number) => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      for (let k = 0; k <= 5; k++) {
        ctx.fillStyle = colors[k];
        for (let i = 0; i < n; i++) {
          if (Math.round(g[i] * 5) !== k) continue;
          const i3 = i * 3, x1 = px[i3] * cy + px[i3 + 2] * sy, z1 = -px[i3] * sy + px[i3 + 2] * cy;
          const persp = 2.7 / (2.7 - z1 * 0.9), s = (0.9 + (z1 + 1) * 0.5) * dpr * (size / 110 > 1 ? 1.2 : 1) * (dark ? 1 : 1.2);
          ctx.fillRect(c0 + x1 * persp * S, c0 - px[i3 + 1] * persp * S, s, s);
        }
      }
    };

    // finished picture (used directly when still)
    const settle = () => { for (let i = 0; i < n * 3; i++) px[i] = f.pos[i]; };
    init();
    if (still) { settle(); draw(0); return; }

    let raf = 0, t = 0, last = 0, running = false, visible = false, played = false, kick = 0;
    const loop = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      for (let i = 0; i < n; i++) {
        if (t < delay[i] && from === 'scatter') continue;
        const i3 = i * 3, k = 6;
        vel[i3] += (f.pos[i3] - px[i3]) * k * dt; vel[i3 + 1] += (f.pos[i3 + 1] - px[i3 + 1]) * k * dt; vel[i3 + 2] += (f.pos[i3 + 2] - px[i3 + 2]) * k * dt;
        const d = Math.pow(0.035, dt); vel[i3] *= d; vel[i3 + 1] *= d; vel[i3 + 2] *= d;
        px[i3] += vel[i3] * dt * 3.2; px[i3 + 1] += vel[i3 + 1] * dt * 3.2; px[i3 + 2] += vel[i3 + 2] * dt * 3.2;
      }
      draw(Math.sin(t * 1.3) * 0.35 * Math.max(0, 1 - (t - kick) / 3.2));
      if (t - kick > 3.4) { running = false; settle(); draw(0); } // rest: nothing keeps running
    };
    const start = () => { if (running || !visible) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !played) { played = true; start(); } }, { threshold: 0.2 });
    io.observe(cv);
    draw(0);
    const ripple = () => {
      if (running) return;
      kick = t; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, m = 0.5 + r() * 0.9; vel[i * 3] += Math.cos(a) * m; vel[i * 3 + 1] += Math.sin(a) * m; vel[i * 3 + 2] += (r() - 0.5) * m; }
      start();
    };
    cv.addEventListener('pointerenter', ripple);
    return () => { running = false; cancelAnimationFrame(raf); io.disconnect(); cv.removeEventListener('pointerenter', ripple); };
  }, [shape, size, n, from, still, dark]);

  return <canvas ref={ref} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} style={{ width: size, height: size }} className={className} />;
}
