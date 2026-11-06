import { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * Quiet, functional ambient background: small geometric shapes (squares/diamonds)
 * that slowly rotate and morph their corner-radius, scattered sparsely across the
 * hero. Replaces the louder dot-and-line network with something smaller and calmer.
 */
export function MorphShapes({ className = '' }: { className?: string }) {
  const shapes = useMemo(() => {
    const seeded = (seed: number) => {
      const x = Math.sin(seed * 999) * 10000;
      return x - Math.floor(x);
    };
    return Array.from({ length: 16 }, (_, i) => ({
      id: i,
      x: seeded(i * 3.1) * 100,
      y: seeded(i * 7.3) * 100,
      size: 10 + seeded(i * 5.7) * 16,
      duration: 14 + seeded(i * 2.9) * 16,
      delay: seeded(i * 4.4) * 6,
      opacity: 0.12 + seeded(i * 6.6) * 0.16,
    }));
  }, []);

  return (
    <div className={className} aria-hidden="true">
      {shapes.map((s) => (
        <motion.div
          key={s.id}
          className="absolute border border-current"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
          }}
          animate={{
            rotate: [0, 90, 180, 270, 360],
            borderRadius: ['15%', '50%', '15%', '50%', '15%'],
          }}
          transition={{
            duration: s.duration,
            delay: s.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}
