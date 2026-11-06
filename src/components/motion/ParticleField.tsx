import { useEffect, useRef } from 'react';

// Drifting pollen / fireflies for the auth screen. Different language from the
// hero's flowing silk: small points of light that float upward, twinkle, and
// lean away from the cursor. Plain 2D canvas, ~70 particles, pauses offscreen.
type P = { x: number; y: number; r: number; vy: number; vx: number; ph: number; sp: number; depth: number };

export function ParticleField({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

    const make = (): P => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 0.6 + Math.random() * 1.8,
      vy: -(0.08 + Math.random() * 0.28), vx: (Math.random() - 0.5) * 0.12,
      ph: Math.random() * Math.PI * 2, sp: 0.4 + Math.random() * 1.2,
      depth: 0.3 + Math.random() * 0.7,
    });
    let parts: P[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(30, (w * h) / 16000)));
      parts = Array.from({ length: count }, make);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
    };
    if (!reduced) window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0, visible = true, t0 = performance.now();
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
      ctx.clearRect(0, 0, w, h);
      const dark = document.documentElement.classList.contains('dark');
      for (const p of parts) {
        if (!reduced) {
          p.y += p.vy * p.depth * 1.4;
          p.x += p.vx + Math.sin(t * p.sp + p.ph) * 0.18 * p.depth;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 14000) { const f = (1 - d2 / 14000) * 1.6; p.x += (dx / Math.sqrt(d2 + 1)) * f; p.y += (dy / Math.sqrt(d2 + 1)) * f; }
          if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
          if (p.x < -8) p.x = w + 8; else if (p.x > w + 8) p.x = -8;
        }
        const tw = 0.45 + 0.55 * Math.sin(t * p.sp * 1.6 + p.ph);
        const a = Math.max(0.2, tw) * (0.5 + p.depth * 0.5);   // brighter floor: every speck stays visible
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        const k = dark ? 1 : 1.25;
        g.addColorStop(0, dark ? `rgba(167,243,208,${Math.min(1, a * 1.15)})` : `rgba(4,120,87,${Math.min(1, a * k)})`);
        g.addColorStop(0.35, dark ? `rgba(52,211,153,${a * 0.35})` : `rgba(5,150,105,${a * 0.3})`);
        g.addColorStop(1, 'rgba(16,185,129,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2); ctx.fill();
        // a crisp core so each speck reads as a point of light (dark mode: glowing mint, light mode: deep emerald)
        ctx.fillStyle = dark ? `rgba(236,253,245,${Math.min(1, a * 1.15)})` : `rgba(4,95,70,${Math.min(1, a * 1.25)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.9 + 0.5, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (reduced) { frame(performance.now()); cancelAnimationFrame(raf); return; }
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    io.observe(canvas);
    document.addEventListener('visibilitychange', run);
    run();

    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
