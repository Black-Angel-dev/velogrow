import { useEffect, useRef } from 'react';
import { currentZoom } from '@/lib/scale';

/**
 * The hero photo made of particles.
 *  - INTRO: the photo assembles itself out of dust (left to right), then the crisp photo takes over.
 *  - CURSOR: moving the mouse melts the photo under it into colour dust; a second image shows through the holes.
 *            The dust drifts, then springs back and the photo heals. Click/tap = a bigger burst.
 *  - WIND: now and then a soft gust sweeps across on its own, so the hero is alive even when nobody touches it.
 * It sits exactly on top of the <img> (same box, same drift transform), only ever draws what is disturbed,
 * and stops its animation loop completely when everything has settled — zero cost at rest.
 * If anything can't run (image blocked, no canvas) it calls onFail and the plain photo is simply shown.
 */
type Props = {
  src: string;
  revealSrc: string | null;
  maxCells: number;          // detail: more cells = finer dust (and more work)
  intro: boolean;            // assemble from dust at load
  gusts: boolean;            // occasional self-moving wind
  onAssembled: () => void;
  onFail: (why: string) => void;
  className?: string;
};

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.decoding = 'async';
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('image failed to load'));
    i.src = url;
  });

/** Average colour per cell, with the same "cover" crop the CSS photo uses. May throw SecurityError if CORS is blocked. */
function sample(image: HTMLImageElement, cols: number, rows: number): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = cols; c.height = rows;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) throw new Error('no 2d context');
  const s = Math.max(cols / image.width, rows / image.height);
  const sw = cols / s, sh = rows / s;
  x.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, cols, rows);
  return x.getImageData(0, 0, cols, rows).data;
}

/** Fallback underlying image: an emerald-to-gold "market view" of the same photo. */
function gradeMarket(a: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(a.length);
  for (let i = 0; i < a.length; i += 4) {
    const l = Math.min(1, (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 200);
    const t = Math.pow(l, 0.8);
    // dark emerald -> emerald -> gold
    const r = t < 0.55 ? 6 + t * 40 : 28 + (t - 0.55) * 520;
    const g = t < 0.55 ? 40 + t * 260 : 183 + (t - 0.55) * 20;
    const b = t < 0.55 ? 34 + t * 150 : 116 - (t - 0.55) * 160;
    out[i] = Math.min(255, r); out[i + 1] = Math.min(255, g); out[i + 2] = Math.max(0, Math.min(255, b)); out[i + 3] = 255;
  }
  return out;
}

export function LivingPhoto(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      let A: HTMLImageElement, B: HTMLImageElement | null = null;
      try {
        [A, B] = await Promise.all([loadImage(props.src), props.revealSrc ? loadImage(props.revealSrc).catch(() => null) : Promise.resolve(null)]);
      } catch (e) { if (!disposed) live.current.onFail('photo could not be loaded for the particle effect'); return; }
      if (disposed) return;
      try { cleanup = start(cv, A, B, live); } catch (e) { if (!disposed) live.current.onFail(`particle effect unavailable: ${(e as Error).message}`); }
    })();

    return () => { disposed = true; cleanup(); };
  }, [props.src, props.revealSrc, props.maxCells, props.intro, props.gusts]);

  return <canvas ref={ref} aria-hidden="true" className={props.className} />;
}

function start(cv: HTMLCanvasElement, A: HTMLImageElement, B: HTMLImageElement | null, live: { current: Props }): () => void {
  const ctx = cv.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('no 2d context');

  let W = 0, H = 0, g = 5, cols = 0, rows = 0, N = 0;
  let colA: Uint8ClampedArray = new Uint8ClampedArray(0), colB: Uint8ClampedArray = new Uint8ClampedArray(0);
  let ox = new Float32Array(0), oy = new Float32Array(0), vx = new Float32Array(0), vy = new Float32Array(0), delay = new Float32Array(0);
  let on = new Uint8Array(0), active = new Int32Array(0), nActive = 0;
  let img: ImageData, buf: Uint32Array;
  let introMode = false, introT = 0, introDone = true, introStart = 0;
  let raf = 0, running = false, visible = true, lastT = 0, holdTimer = 0, gustTimer = 0;
  let prev = { x0: 0, y0: 0, x1: 0, y1: 0 }; // previous dirty rect
  let lastP: { x: number; y: number } | null = null;
  let building = false;

  const build = (withIntro: boolean) => {
    const z = currentZoom();
    W = Math.max(2, Math.min(1700, Math.round(cv.offsetWidth * z)));
    H = Math.max(2, Math.round(cv.offsetHeight * z));
    cv.width = W; cv.height = H;
    g = Math.max(4, Math.ceil(Math.sqrt((W * H) / live.current.maxCells)));
    cols = Math.ceil(W / g); rows = Math.ceil(H / g); N = cols * rows;
    colA = sample(A, cols, rows);                           // throws if the browser blocks pixel access
    colB = B ? sample(B, cols, rows) : gradeMarket(colA);
    ox = new Float32Array(N); oy = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
    delay = new Float32Array(N); on = new Uint8Array(N); active = new Int32Array(N); nActive = 0;
    img = ctx.createImageData(W, H);
    buf = new Uint32Array(img.data.buffer);
    prev = { x0: 0, y0: 0, x1: W, y1: H };
    introMode = false; introDone = true;
    if (withIntro) {
      introMode = true; introDone = false; introT = 0; introStart = performance.now();
      for (let i = 0; i < N; i++) {
        const c = i % cols, r = (i / cols) | 0, a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 520;
        ox[i] = Math.cos(a) * d; oy[i] = Math.sin(a) * d * 0.7 + 120; // dust rises from below and around
        delay[i] = (c / cols) * 1.0 + Math.random() * 0.55;
        on[i] = 1; active[nActive++] = i;
      }
    }
  };

  // --- disturbance ------------------------------------------------------------------------------
  const activate = (i: number) => { if (!on[i]) { on[i] = 1; active[nActive++] = i; } };
  const stir = (px: number, py: number, R: number, S: number, swirl: number) => {
    const c0 = Math.max(0, Math.floor((px - R) / g)), c1 = Math.min(cols - 1, Math.floor((px + R) / g));
    const r0 = Math.max(0, Math.floor((py - R) / g)), r1 = Math.min(rows - 1, Math.floor((py + R) / g));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const cx = c * g + g / 2, cy = r * g + g / 2, dx = cx - px, dy = cy - py, d2 = dx * dx + dy * dy;
      if (d2 > R * R) continue;
      const i = r * cols + c;
      if (!on[i] && Math.random() > 0.62) continue;           // not every cell at once: a natural, grainy edge
      const d = Math.sqrt(d2) + 0.001, f = Math.pow(1 - d / R, 1.15), j = 0.7 + Math.random() * 0.6;
      activate(i);
      vx[i] += ((dx / d) * S + (-dy / d) * S * swirl) * f * j;
      vy[i] += ((dy / d) * S + (dx / d) * S * swirl) * f * j;
    }
  };
  const disturb = (x0: number, y0: number, x1: number, y1: number, speed: number, strength = 1) => {
    const R = (64 + Math.min(speed, 46) * 1.6) * strength, S = (150 + Math.min(speed, 60) * 6) * strength;
    const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(len / (R * 0.45)));
    for (let s = 1; s <= steps; s++) stir(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, R, S, 0.55);
    kick();
  };

  // --- frame ------------------------------------------------------------------------------------
  const fillBlock = (x: number, y: number, w: number, h: number, abgr: number) => {
    const xa = Math.max(0, x), ya = Math.max(0, y), xb = Math.min(W, x + w), yb = Math.min(H, y + h);
    for (let yy = ya; yy < yb; yy++) { const row = yy * W; for (let xx = xa; xx < xb; xx++) buf[row + xx] = abgr; }
  };

  const frame = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (!visible) return;
    if (introMode) {
      introT += dt;
      // Hard limit: however slow the device, the assembly never runs past ~3.4s of real time — remaining dust snaps home.
      if (now - introStart > 3400) { for (let n = 0; n < nActive; n++) { const i = active[n]; ox[i] = oy[i] = vx[i] = vy[i] = 0; on[i] = 0; } nActive = 0; }
    }

    const k = introMode ? 4.4 : 9.5, c = introMode ? 3.3 : 3.5;
    for (let n = 0; n < nActive; ) {
      const i = active[n];
      if (introMode && introT < delay[i]) { n++; continue; }
      vx[i] += (-ox[i] * k - vx[i] * c) * dt; vy[i] += (-oy[i] * k - vy[i] * c) * dt;
      ox[i] += vx[i] * dt; oy[i] += vy[i] * dt;
      if (Math.abs(ox[i]) < 0.3 && Math.abs(oy[i]) < 0.3 && Math.abs(vx[i]) < 2 && Math.abs(vy[i]) < 2) {
        ox[i] = oy[i] = vx[i] = vy[i] = 0; on[i] = 0; active[n] = active[--nActive]; continue;
      }
      n++;
    }

    // draw: first the holes (underlying image), then the dust on top
    buf.fill(0);
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    const grow = (x: number, y: number, s: number) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x + s > x1) x1 = x + s; if (y + s > y1) y1 = y + s; };
    if (!introMode) {
      for (let n = 0; n < nActive; n++) {
        const i = active[n], a = Math.min(1, Math.hypot(ox[i], oy[i]) / (g * 3.2));
        if (a < 0.05) continue;
        const hx = (i % cols) * g, hy = ((i / cols) | 0) * g, p = i * 4;
        fillBlock(hx, hy, g, g, ((a * 255) << 24) | (colB[p + 2] << 16) | (colB[p + 1] << 8) | colB[p]);
        grow(hx, hy, g);
      }
    }
    const size = introMode ? g : Math.max(2, Math.round(g * 0.62)); // flying dust = fine specks; reveal cells stay solid
    for (let n = 0; n < nActive; n++) {
      const i = active[n];
      if (introMode && introT < delay[i]) continue;
      const hx = (i % cols) * g + ox[i], hy = ((i / cols) | 0) * g + oy[i], p = i * 4;
      const boost = introMode ? 1 : 1.3, add = introMode ? 0 : 12;
      const r = Math.min(255, colA[p] * boost + add), gg = Math.min(255, colA[p + 1] * boost + add), b = Math.min(255, colA[p + 2] * boost + add);
      const px = hx | 0, py = hy | 0;
      fillBlock(px, py, size, size, (255 << 24) | (b << 16) | (gg << 8) | r);
      grow(px, py, size);
    }

    // upload only the area that changed (this frame + last frame), so leftovers are cleared
    const ux0 = Math.max(0, Math.min(x0, prev.x0)), uy0 = Math.max(0, Math.min(y0, prev.y0));
    const ux1 = Math.min(W, Math.max(x1, prev.x1)), uy1 = Math.min(H, Math.max(y1, prev.y1));
    if (ux1 > ux0 && uy1 > uy0) ctx.putImageData(img, 0, 0, ux0, uy0, ux1 - ux0, uy1 - uy0);
    prev = { x0, y0, x1, y1 };

    if (introMode && nActive === 0) {
      introMode = false; introDone = true;
      live.current.onAssembled();
      holdTimer = window.setTimeout(() => { if (nActive === 0) { ctx.clearRect(0, 0, W, H); prev = { x0: 0, y0: 0, x1: 0, y1: 0 }; } }, 1100);
    }
    if (nActive === 0 && !introMode) { running = false; cancelAnimationFrame(raf); }
  };
  function kick() { if (running) return; running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); }

  // --- input ------------------------------------------------------------------------------------
  const toCanvas = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const onMove = (e: PointerEvent) => {
    if (introMode || !visible) return;
    const p = toCanvas(e);
    if (!p) { lastP = null; return; }
    if (lastP) { const sp = Math.hypot(p.x - lastP.x, p.y - lastP.y); if (sp > 1.5) disturb(lastP.x, lastP.y, p.x, p.y, sp); }
    lastP = p;
  };
  const onDown = (e: PointerEvent) => { if (introMode) return; const p = toCanvas(e); if (p) disturb(p.x, p.y, p.x + 1, p.y, 40, 2.2); };
  const onLeave = () => { lastP = null; };

  // wind: a soft gust crosses the photo every so often
  const scheduleGust = (first: boolean) => {
    gustTimer = window.setTimeout(() => {
      if (visible && !introMode && !document.hidden) {
        const y = H * (0.25 + Math.random() * 0.5), dir = Math.random() < 0.5 ? 1 : -1, t0 = performance.now(), dur = 1700;
        let lx = dir > 0 ? -40 : W + 40;
        const tick = () => {
          const t = (performance.now() - t0) / dur;
          if (t >= 1 || disposed) return;
          const x = (dir > 0 ? -40 : W + 40) + dir * (W + 80) * t, yy = y + Math.sin(t * 6) * H * 0.06;
          disturb(lx, yy, x, yy, 16, 0.75); lx = x;
          requestAnimationFrame(tick);
        };
        tick();
      }
      scheduleGust(false);
    }, first ? 4200 : 9000 + Math.random() * 6000);
  };

  let disposed = false;
  let resizeT = 0;
  const rebuild = () => { clearTimeout(resizeT); resizeT = window.setTimeout(() => { if (disposed || building) return; building = true; try { build(false); live.current.onAssembled(); } catch { live.current.onFail('rebuild failed'); } building = false; }, 220); };

  build(live.current.intro);
  const ro = new ResizeObserver(rebuild); ro.observe(cv);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
  io.observe(cv);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('vg-scale-change', rebuild);
  if (live.current.gusts) scheduleGust(true);
  if (introMode) kick(); else live.current.onAssembled();

  return () => {
    disposed = true; running = false;
    cancelAnimationFrame(raf); clearTimeout(holdTimer); clearTimeout(gustTimer); clearTimeout(resizeT);
    ro.disconnect(); io.disconnect();
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerleave', onLeave); window.removeEventListener('vg-scale-change', rebuild);
    void introDone;
  };
}
