import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/**
 * Speed-adaptive quality.
 *   high — everything on
 *   mid  — lighter glass blur, hero cursor effect with fewer particles
 *   low  — no glass blur, no cursor particle effect; the looping hero video, light rays and photo drift STAY
 * Every tier keeps the same look; lower tiers only swap the expensive way of drawing it.
 *
 * It starts from what the device reports (cores, memory, Data Saver, "reduce motion"), then
 * MEASURES the real frame rate shortly after load and steps down if the machine struggles.
 * It only ever steps down inside a visit, so the page can't flap between looks. It is deliberately slow to judge:
 * two bad readings in a row are needed, and the first reading waits until the intro animations are over.
 * Settings → Display lets a person pin Auto / Full / Light.
 *
 * Force a tier for testing:  ?perf=low | mid | high   (remembered)   ·   ?perf=auto  (forget)
 */
export type Tier = 'high' | 'mid' | 'low';
const FORCE_KEY = 'vg-perf-force';
export type MotionPref = 'auto' | 'full' | 'light';
export function getMotionPref(): MotionPref {
  try { const v = localStorage.getItem(FORCE_KEY); return v === 'high' ? 'full' : v === 'low' ? 'light' : 'auto'; } catch { return 'auto'; }
}
export function setMotionPref(p: MotionPref) {
  try { if (p === 'auto') localStorage.removeItem(FORCE_KEY); else localStorage.setItem(FORCE_KEY, p === 'full' ? 'high' : 'low'); } catch { /* private mode */ }
  window.dispatchEvent(new Event('vg-perf-change'));
}

const ORDER: Tier[] = ['low', 'mid', 'high'];

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function forced(): Tier | null {
  try {
    const q = new URLSearchParams(window.location.search).get('perf');
    if (q === 'auto') localStorage.removeItem(FORCE_KEY);
    else if (q === 'low' || q === 'mid' || q === 'high') localStorage.setItem(FORCE_KEY, q);
    const v = localStorage.getItem(FORCE_KEY);
    return v === 'low' || v === 'mid' || v === 'high' ? v : null;
  } catch { return null; }
}

function baseTier(): Tier {
  if (typeof window === 'undefined') return 'high';
  const nav = navigator as Nav;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
  if (nav.connection?.saveData) return 'low';
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 8;
  if (cores <= 2 || mem <= 2) return 'low';
  if (cores <= 4 || mem <= 4) return 'mid';
  return 'high';
}

const down = (t: Tier): Tier => ORDER[Math.max(0, ORDER.indexOf(t) - 1)];

/** Average fps over `ms`, ignoring the first frames. Resolves null if the tab was hidden. */
function measureFps(ms: number): Promise<number | null> {
  return new Promise((resolve) => {
    let frames = 0, t0 = 0, skipped = 0, hidden = false;
    const onVis = () => { if (document.hidden) hidden = true; };
    document.addEventListener('visibilitychange', onVis);
    const tick = (now: number) => {
      if (hidden) { document.removeEventListener('visibilitychange', onVis); return resolve(null); }
      if (skipped < 4) { skipped++; requestAnimationFrame(tick); return; }
      if (!t0) t0 = now;
      frames++;
      if (now - t0 >= ms) { document.removeEventListener('visibilitychange', onVis); return resolve((frames * 1000) / (now - t0)); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

const Ctx = createContext<{ tier: Tier; fps: number | null }>({ tier: 'high', fps: null });
export const usePerf = () => useContext(Ctx);

export function PerfProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ tier: Tier; fps: number | null }>(() => ({ tier: forced() ?? baseTier(), fps: null }));
  const [pin, setPin] = useState<Tier | null>(() => forced());

  // Settings → Display changes the preference without a reload
  useEffect(() => {
    const on = () => {
      const f = forced();
      setPin(f);
      setState({ tier: f ?? baseTier(), fps: null });
    };
    window.addEventListener('vg-perf-change', on);
    return () => window.removeEventListener('vg-perf-change', on);
  }, []);

  useEffect(() => { document.documentElement.dataset.perf = state.tier; }, [state.tier]);

  useEffect(() => {
    if (pin) return; // a person chose; never second-guess
    let cancelled = false;
    let bad = 0;
    (async () => {
      await new Promise((r) => setTimeout(r, 3500)); // intro animations first
      for (let round = 0; round < 5 && !cancelled; round++) {
        const fps = await measureFps(2000);
        if (cancelled) return;
        if (fps !== null) {
          setState((s) => ({ ...s, fps: Math.round(fps) }));
          if (fps < 28) bad += 1; else bad = 0;
          if (bad >= 2) {
            setState((s) => ({ ...s, tier: fps < 16 ? 'low' : down(s.tier) }));
            bad = 0;
            if (fps < 16) return;
          }
        }
        await new Promise((r) => setTimeout(r, 8000));
      }
    })();
    return () => { cancelled = true; };
  }, [pin]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
