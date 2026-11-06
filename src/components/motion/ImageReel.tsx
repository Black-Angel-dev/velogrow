import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE } from './tokens';

/**
 * Photos as a living scene. When the index changes, the new photo opens like an iris
 * (clip-path circle) from `origin` while it settles from a deeper zoom, and the old
 * one dims and recedes beneath it. Every photo also drifts slowly (Ken Burns).
 * Controlled: pass `index`. Or autoplay: pass `interval` (ms) and leave `index` out.
 */
export function ImageReel({
  images, index, interval, origin = '72% 46%', className = '',
}: { images: string[]; index?: number; interval?: number; origin?: string; className?: string }) {
  const reduce = useReducedMotion();
  const [auto, setAuto] = useState(0);
  const [bad, setBad] = useState<Record<number, boolean>>({});
  const current = (index ?? auto) % images.length;

  useEffect(() => {
    if (index !== undefined || !interval || reduce) return;
    const t = setInterval(() => setAuto((n) => (n + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [index, interval, reduce, images.length]);

  // Warm the next images so the iris never opens onto a blank frame.
  useEffect(() => { images.forEach((src) => { const i = new Image(); i.src = src; }); }, [images]);

  return (
    <div className={`absolute inset-0 overflow-hidden bg-[#050906] ${className}`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={current}
          className="absolute inset-0"
          initial={reduce ? { opacity: 0 } : { clipPath: `circle(0% at ${origin})`, scale: 1.22, filter: 'saturate(1.4) brightness(1.25)' }}
          animate={reduce ? { opacity: 1 } : { clipPath: `circle(150% at ${origin})`, scale: 1, filter: 'saturate(1) brightness(1)' }}
          exit={reduce ? { opacity: 0 } : { scale: 0.94, filter: 'saturate(0.6) brightness(0.55)', transition: { duration: 1.5, ease: EASE.inOut } }}
          transition={{ duration: 1.6, ease: EASE.inOut }}
        >
          {bad[current] ? (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#34d39966,transparent_60%),linear-gradient(135deg,#022c22,#0c130e)]" />
          ) : (
            <motion.img
              src={images[current]}
              alt=""
              decoding="async"
              onError={() => setBad((b) => ({ ...b, [current]: true }))}
              animate={reduce ? undefined : { scale: [1.05, 1.17, 1.05], x: ['-2%', '2%', '-2%'], y: ['1.5%', '-1.5%', '1.5%'] }}
              transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
              className="h-full w-full object-cover"
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
