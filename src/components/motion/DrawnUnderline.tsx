import { motion, useReducedMotion } from 'framer-motion';

// A hand-drawn squiggle that draws itself under a heading (SVG line drawing).
export function DrawnUnderline({ className = '', delay = 0.5 }: { className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 120 10" className={`h-2.5 w-28 text-primary-500 ${className}`} fill="none" aria-hidden="true">
      <motion.path
        d="M2 6 C 14 1, 22 9, 34 5 S 58 1, 70 5 S 96 9, 118 3"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.3, delay, ease: [0.65, 0, 0.35, 1] }}
      />
    </svg>
  );
}
