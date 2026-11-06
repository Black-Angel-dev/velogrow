import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE } from './tokens';

/** Image "curtain": the frame starts as a smaller, tighter crop and opens to full size as it enters view. */
export function Curtain({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={{ clipPath: 'inset(16% 12% 16% 12% round 30px)', scale: 0.93, opacity: 0.35 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 16px)', scale: 1, opacity: 1 }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 1.35, ease: EASE.out, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
