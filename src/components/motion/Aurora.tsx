import { motion, useReducedMotion } from 'framer-motion';

/**
 * Independent light sources. Each glow drifts on its own period and path, and its colour
 * cross-fades when `tone` changes — the scene "relights" instead of cutting.
 * Built from radial gradients (no CSS blur filter) so it stays smooth on modest phones.
 */
const TONES = [
  ['#34d399', '#fbbf24', '#14b8a6'], // emerald · gold · teal
  ['#fbbf24', '#34d399', '#6ee7b7'], // harvest
  ['#14b8a6', '#34d399', '#fbbf24'], // transit
];

export function Aurora({ tone = 0, className = '' }: { tone?: number; className?: string }) {
  const reduce = useReducedMotion();
  const [a, b, c] = TONES[tone % TONES.length];
  const glow = 'absolute rounded-full will-change-transform [background:radial-gradient(circle,currentColor_0%,transparent_68%)]';
  return (
    <div aria-hidden className={`pointer-events-none overflow-hidden ${className}`}>
      <motion.div
        className={`${glow} left-[2%] top-[-18%] h-[640px] w-[640px]`}
        animate={reduce ? { color: a } : { color: a, x: [0, 70, -30, 0], y: [0, 40, 80, 0], scale: [1, 1.12, 0.94, 1], opacity: [0.3, 0.45, 0.32, 0.3] }}
        transition={{ color: { duration: 2.4, ease: 'easeInOut' }, default: { duration: 23, repeat: Infinity, ease: 'easeInOut' } }}
      />
      <motion.div
        className={`${glow} right-[-4%] top-[10%] h-[540px] w-[540px]`}
        animate={reduce ? { color: b } : { color: b, x: [0, -60, 20, 0], y: [0, 70, -20, 0], scale: [1, 0.92, 1.1, 1], opacity: [0.2, 0.3, 0.18, 0.2] }}
        transition={{ color: { duration: 2.8, ease: 'easeInOut' }, default: { duration: 31, repeat: Infinity, ease: 'easeInOut' } }}
      />
      <motion.div
        className={`${glow} bottom-[-26%] left-[34%] h-[600px] w-[600px]`}
        animate={reduce ? { color: c } : { color: c, x: [0, 50, -70, 0], y: [0, -50, 20, 0], scale: [1, 1.14, 0.96, 1], opacity: [0.16, 0.26, 0.14, 0.16] }}
        transition={{ color: { duration: 3.2, ease: 'easeInOut' }, default: { duration: 37, repeat: Infinity, ease: 'easeInOut' } }}
      />
    </div>
  );
}
