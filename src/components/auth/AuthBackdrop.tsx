import { motion } from 'framer-motion';
import { ParticleField } from '@/components/motion/ParticleField';

// Auth screens get their own atmosphere (the hero is flowing silk; this is
// drifting light + pollen). Sits behind the card; the parent needs `isolate`.
export function AuthBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <motion.div
        className="absolute left-[6%] top-[-10%] h-[540px] w-[540px] rounded-full bg-emerald-500/20 blur-[130px]"
        animate={{ x: [0, 70, -20, 0], y: [0, 40, 12, 0], scale: [1, 1.12, 0.95, 1] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-[-12%] right-[4%] h-[480px] w-[480px] rounded-full bg-teal-400/15 blur-[130px]"
        animate={{ x: [0, -60, 20, 0], y: [0, -30, -10, 0], scale: [1, 0.94, 1.1, 1] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
      />
      <ParticleField className="absolute inset-0 h-full w-full" />
    </div>
  );
}
