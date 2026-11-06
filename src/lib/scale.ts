/**
 * App size ("zoom"). The whole interface is drawn at 67% by default on desktop — the same look as browser
 * zoom 67% — and people can change it in Settings → Display.
 *   '67'  Compact (default on desktop)   '80'  Standard   '100'  Comfortable
 * Phones/small tablets are never shrunk. Uses the CSS `zoom` property (Chrome, Edge, Safari, Firefox 126+);
 * where it isn't supported the app simply stays at 100%.
 * index.html runs the same logic before first paint so there is no flash of the big size.
 */
export type ScaleKey = '67' | '80' | '100';
const KEY = 'vg-scale';

export const SCALE_OPTIONS: { key: ScaleKey; label: string; hint: string }[] = [
  { key: '67', label: 'Compact', hint: '67% — most on screen' },
  { key: '80', label: 'Standard', hint: '80% — balanced' },
  { key: '100', label: 'Comfortable', hint: '100% — largest text' },
];

const supportsZoom = () => typeof CSS !== 'undefined' && !!CSS.supports && CSS.supports('zoom', '1');

export function getStoredScale(): ScaleKey | null {
  try { const v = localStorage.getItem(KEY); return v === '67' || v === '80' || v === '100' ? v : null; } catch { return null; }
}

export function resolveZoom(): number {
  if (!supportsZoom()) return 1;
  const stored = getStoredScale();
  if (stored) return Number(stored) / 100;
  const w = window.innerWidth;
  return w >= 1024 ? 0.67 : w >= 768 ? 0.8 : 1; // default shrinks desktop only
}

export function applyScale() {
  document.documentElement.style.setProperty('--app-zoom', String(resolveZoom()));
}

export function setScale(key: ScaleKey | 'auto') {
  try { if (key === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, key); } catch { /* private mode */ }
  applyScale();
  window.dispatchEvent(new Event('vg-scale-change'));
}

/** The zoom currently applied (for code that converts pointer pixels into zoomed CSS pixels). */
export function currentZoom(): number {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-zoom'));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

/** Keep the automatic default right when the window crosses a breakpoint (only when the user hasn't chosen). */
export function watchScale() {
  const on = () => { if (!getStoredScale()) applyScale(); };
  window.addEventListener('resize', on);
  return () => window.removeEventListener('resize', on);
}
