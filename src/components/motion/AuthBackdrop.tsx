import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Lock, ShieldCheck, Timer } from 'lucide-react';
import { Aurora } from './Aurora';
import { PointerField, Depth } from './PointerField';
import { ImageReel } from './ImageReel';
import { ParticleField } from './ParticleField';
import { AUTH_REEL } from '@/lib/images';

/**
 * Full-screen auth scene: graded photo, independent light sources, and three glass
 * chips on different depth planes that shift against the cursor.
 */
export function AuthBackdrop() {
  const reduce = useReducedMotion();
  // Feeds the cursor position to any `.spotlight` card (border light follows the pointer).
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('.spotlight') as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return (
    <PointerField className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#050906]">
      <Depth depth={10} className="absolute -inset-8">
        <ImageReel images={AUTH_REEL} interval={9000} origin="50% 40%" className="opacity-75" />
      </Depth>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,9,6,0.7),rgba(5,9,6,0.92))]" />
      <Aurora tone={0} className="absolute inset-0 mix-blend-screen" />
      <ParticleField count={13000} size={0.56} hold={7} />
      <div className="grid-overlay absolute inset-0 opacity-[0.06] [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)]" />

      <div className="absolute inset-0 hidden lg:block">
        <Depth depth={36} className="absolute left-[9%] top-[24%]">
          <motion.div animate={reduce ? undefined : { y: [0, -9, 0] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} className="glass-ink flex items-center gap-2 rounded-xl px-3 py-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-400/20 text-primary-300"><Lock size={14} /></span>
            <div><p className="text-[11px] font-semibold text-white">Escrow funded</p><p className="text-[10px] text-white/50">₦450,000 held securely</p></div>
          </motion.div>
        </Depth>
        <Depth depth={52} className="absolute bottom-[22%] right-[8%]">
          <motion.div animate={reduce ? undefined : { y: [0, 10, 0] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }} className="glass-ink flex items-center gap-2 rounded-xl px-3 py-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold-400/20 text-gold-300"><Timer size={14} /></span>
            <div><p className="text-[11px] font-semibold text-white">72h inspection window</p><p className="text-[10px] text-white/50">Starts at delivery proof</p></div>
          </motion.div>
        </Depth>
        <Depth depth={24} className="absolute right-[14%] top-[16%]">
          <motion.div animate={reduce ? undefined : { y: [0, -6, 0] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 2 }} className="glass-ink flex items-center gap-2 rounded-xl px-3 py-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-400/20 text-accent-300"><ShieldCheck size={14} /></span>
            <p className="text-[11px] font-semibold text-white">Credit-scored sellers</p>
          </motion.div>
        </Depth>
      </div>
    </PointerField>
  );
}
