import { motion, useReducedMotion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE } from './tokens';

/**
 * Depth reveal — content doesn't fade in flat. It arrives from "behind" the page:
 * slightly rotated on X, pushed down, softly out of focus, then settles.
 */
const item: Variants = {
  hidden: { opacity: 0, y: 26, rotateX: -12, scale: 0.975, filter: 'blur(6px)' },
  show: {
    opacity: 1, y: 0, rotateX: 0, scale: 1, filter: 'blur(0px)',
    transition: { duration: 0.9, ease: EASE.out },
  },
};

const still: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } };

export function Reveal({
  children, delay = 0, className = '', as = 'div',
}: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      variants={reduce ? still : item}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-10% 0px -8% 0px' }}
      transition={{ delay }}
      style={{ transformPerspective: 1100, transformOrigin: '50% 100%' }}
      className={className}
    >
      {children}
    </Comp>
  );
}

const group: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

export function Stagger({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      variants={group}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-10% 0px -8% 0px' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      variants={reduce ? still : item}
      style={{ transformPerspective: 1100, transformOrigin: '50% 100%' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
