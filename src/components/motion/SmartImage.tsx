import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';

/**
 * Image with: shimmer skeleton → blur-up reveal, graceful gradient fallback if the host
 * blocks it, a brand-tinted grade so mixed stock photos look like one set, and an
 * optional scroll parallax (image drifts slower than its frame).
 */
export function SmartImage({
  src, alt, className = '', parallax = 0, tint = true, eager = false, drift = false, seed = 0,
}: { src: string; alt: string; className?: string; parallax?: number; tint?: boolean; eager?: boolean; drift?: boolean; seed?: number }) {
  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`]);

  return (
    <div ref={frame} className={`relative overflow-hidden bg-surface-3 ${className}`}>
      {!loaded && !failed && <div className="absolute inset-0 animate-shimmer bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.18)_50%,transparent_70%)] bg-[length:200%_100%]" />}
      {failed ? (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#34d39955,transparent_60%),linear-gradient(135deg,#022c22,#0c130e)]" />
      ) : (
        <motion.div
          className="absolute inset-0"
          animate={drift && !reduce ? { scale: [1.04, 1.16, 1.04], x: ['-1.8%', '1.8%', '-1.8%'], y: ['1.2%', '-1.2%', '1.2%'] } : undefined}
          transition={{ duration: 22 + (seed % 5) * 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.img
            src={src}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            initial={false}
            animate={{ opacity: loaded ? 1 : 0, filter: loaded ? 'blur(0px)' : 'blur(14px)', scale: loaded ? 1 : 1.08 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            style={reduce || !parallax ? undefined : { y, scale: 1 + parallax / 50 }}
            className="h-full w-full object-cover"
          />
        </motion.div>
      )}
      {tint && <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-primary-950/30 via-transparent to-gold-500/10 mix-blend-multiply" />}
    </div>
  );
}
