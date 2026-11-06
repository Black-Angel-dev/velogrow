import { useEffect } from 'react';
import { currentZoom } from '@/lib/scale';

// One delegated listener lights whichever card the cursor is over: it writes
// --mx/--my onto the nearest card and the CSS in index.css paints the glow.
// Zero per-card code, so every existing card on the page gets it.
const CARD = '.panel-premium, [class*="shadow-card"][class*="backdrop-blur-xl"]';

export function useSpotlight() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(CARD) as HTMLElement | null;
      if (!el) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const z = currentZoom(); // pointer pixels -> zoomed CSS pixels
        el.style.setProperty('--mx', `${(e.clientX - r.left) / z}px`);
        el.style.setProperty('--my', `${(e.clientY - r.top) / z}px`);
      });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => { document.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);
}
