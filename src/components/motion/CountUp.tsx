import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

// Numbers that tick up to their value instead of just appearing. Re-animates
// from wherever it currently is when the value changes (e.g. when data finishes
// loading), so it never snaps back to zero.
export function CountUp({
  to,
  prefix = '',
  suffix = '',
  duration = 1.4,
  locale = 'en-NG',
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  locale?: string;
}) {
  const reduce = !!useReducedMotion();
  const [shown, setShown] = useState(reduce ? to : 0);
  const from = useRef(reduce ? to : 0);

  useEffect(() => {
    if (reduce) { setShown(to); return; }
    const controls = animate(from.current, to, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => { from.current = v; setShown(v); },
    });
    return () => controls.stop();
  }, [to, duration, reduce]);

  return <>{prefix}{Math.round(shown).toLocaleString(locale)}{suffix}</>;
}
