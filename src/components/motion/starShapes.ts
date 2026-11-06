/**
 * Stardust shape generators (shared by the small accents). Each returns x/y/z targets in roughly
 * [-1, 1] plus a "gold" weight per particle (0 = emerald, 1 = gold).
 */
export type Shape = 'globe' | 'wheat' | 'coin' | 'growth';

export const SHAPE_LABEL: Record<Shape, string> = { globe: 'Connect', wheat: 'Grow', coin: 'Earn', growth: 'Scale' };

const TAU = Math.PI * 2;
export const EMERALD = [52, 211, 153];
export const GOLD = [251, 191, 36];

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let glyphCache: Float32Array | null = null;
function glyphPoints(): Float32Array {
  if (glyphCache) return glyphCache;
  const c = document.createElement('canvas');
  c.width = c.height = 220;
  const g = c.getContext('2d');
  const out: number[] = [];
  if (g) {
    g.fillStyle = '#fff';
    g.font = '700 190px Arial, "Helvetica Neue", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('\u20A6', 110, 118);
    const d = g.getImageData(0, 0, 220, 220).data;
    for (let y = 0; y < 220; y += 2) for (let x = 0; x < 220; x += 2) if (d[(y * 220 + x) * 4 + 3] > 128) out.push((x - 110) / 110, -(y - 110) / 110);
  }
  if (!out.length) for (let i = 0; i < 400; i++) out.push(Math.cos(i) * 0.4, Math.sin(i * 1.7) * 0.5);
  glyphCache = new Float32Array(out);
  return glyphCache;
}

/** Fills `pos` (x,y,z) and `gold` for one formation. Coordinates sit roughly inside [-1, 1]. */
export function build(shape: Shape, n: number, seed: number): { pos: Float32Array; gold: Float32Array } {
  const r = rng(seed);
  const pos = new Float32Array(n * 3);
  const gold = new Float32Array(n);
  const put = (i: number, x: number, y: number, z: number, g: number) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; gold[i] = g; };

  for (let i = 0; i < n; i++) {
    const u = r();
    if (shape === 'globe') {
      if (u < 0.86) { // dense shell
        const th = r() * TAU, ph = Math.acos(2 * r() - 1), rad = 0.9 + (r() - 0.5) * 0.12;
        put(i, rad * Math.sin(ph) * Math.cos(th), rad * Math.cos(ph), rad * Math.sin(ph) * Math.sin(th), r() < 0.08 ? 0.8 : 0.05);
      } else { // tilted trade orbit
        const a = r() * TAU, rad = 1.12 + (r() - 0.5) * 0.05;
        const x = rad * Math.cos(a), z = rad * Math.sin(a);
        put(i, x, z * 0.32 + x * 0.18, z * 0.94, 0.95);
      }
    } else if (shape === 'wheat') {
      if (u < 0.12) { // stalk
        const t = r();
        put(i, 0.045 * Math.sin(t * 5) + (r() - 0.5) * 0.04, -1 + t * 1.38, (r() - 0.5) * 0.05, 0.1);
      } else if (u < 0.34) { // two leaves
        const side = r() < 0.5 ? -1 : 1, t = r();
        put(i, side * (0.06 + 0.78 * t), -0.86 + 0.9 * t - 0.5 * t * t + (r() - 0.5) * 0.03, (r() - 0.5) * 0.09, 0.05);
      } else { // grains: pairs climbing the ear
        const row = Math.floor(r() * 10), side = r() < 0.5 ? -1 : 1;
        const cx = side * (0.17 - row * 0.008), cy = 0.02 + row * 0.092;
        const ang = side * 0.62, a = r() * TAU, rr = Math.sqrt(r());
        const ex = Math.cos(a) * 0.17 * rr, ey = Math.sin(a) * 0.065 * rr;
        put(i, cx + ex * Math.cos(ang) - ey * Math.sin(ang), cy + ex * Math.sin(ang) + ey * Math.cos(ang) + 0.06, (r() - 0.5) * 0.12, 0.75 + r() * 0.25);
      }
    } else if (shape === 'coin') {
      const gp = glyphPoints();
      if (u < 0.24) { const a = r() * TAU, rad = 0.88 + r() * 0.08; put(i, rad * Math.cos(a), rad * Math.sin(a), (r() - 0.5) * 0.14, 1); }
      else if (u < 0.34) { const a = r() * TAU, rad = 0.7 + r() * 0.03; put(i, rad * Math.cos(a), rad * Math.sin(a), (r() - 0.5) * 0.06, 0.8); }
      else { const k = Math.floor(r() * (gp.length / 2)); put(i, gp[k * 2] * 0.62 + (r() - 0.5) * 0.02, gp[k * 2 + 1] * 0.62, (r() - 0.5) * 0.1, 1); }
    } else { // growth: rising bars + climbing curve + arrow head
      if (u < 0.58) {
        const b = Math.floor(r() * 6), h = 0.22 + b * 0.27;
        put(i, -0.86 + b * 0.34 + (r() - 0.5) * 0.2, -0.9 + r() * h, (r() - 0.5) * 0.22, 0.08 + b * 0.02);
      } else if (u < 0.93) {
        const t = r();
        put(i, -0.95 + t * 1.9 + (r() - 0.5) * 0.025, -0.62 + 1.5 * Math.pow(t, 1.7) + (r() - 0.5) * 0.025, (r() - 0.5) * 0.08, 1);
      } else {
        const s = r() < 0.5 ? -1 : 1, t = r() * 0.24;
        put(i, 0.95 - t * 0.9, 0.88 - s * t * 0.75 - 0.04, (r() - 0.5) * 0.06, 1);
      }
    }
  }
  return { pos, gold };
}

