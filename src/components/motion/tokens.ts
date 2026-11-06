import type { Transition } from 'framer-motion';

type Bezier = [number, number, number, number];

/** Easing: every curve starts AND ends soft — nothing linear or mechanical. */
export const EASE = {
  out: [0.16, 1, 0.3, 1] as Bezier,      // fast start, long soft landing
  inOut: [0.65, 0, 0.35, 1] as Bezier,   // gentle both ends (large transitions)
  soft: [0.22, 1, 0.36, 1] as Bezier,
};

/** Springs: depth moves "breathe" (low stiffness), UI feedback is snappy. */
export const SPRING = {
  depth: { type: 'spring', stiffness: 70, damping: 17, mass: 1.1 } as Transition,
  soft: { type: 'spring', stiffness: 140, damping: 22, mass: 0.9 } as Transition,
  snappy: { type: 'spring', stiffness: 420, damping: 32 } as Transition,
};
