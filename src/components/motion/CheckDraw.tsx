import { motion, useReducedMotion } from 'framer-motion';

// A tick that draws itself.
export function CheckDraw({ size = 18, stroke = 3, delay = 0 }: { size?: number; stroke?: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <motion.path
        d="M4.5 12.5 L9.8 17.5 L19.5 6.5"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, delay, ease: 'easeOut' }}
      />
    </svg>
  );
}
