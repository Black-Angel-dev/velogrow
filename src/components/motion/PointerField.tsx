import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion';

/**
 * One shared, smoothed pointer position for a whole scene (-0.5 … 0.5).
 * Every <Depth> layer reads it and moves by its own amount, so layers drift at
 * different speeds and visibly react to the same gesture.
 */
const Ctx = createContext<{ x: MotionValue<number>; y: MotionValue<number> } | null>(null);

export function PointerField({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const x = useSpring(rx, { stiffness: 45, damping: 16, mass: 1 });
  const y = useSpring(ry, { stiffness: 45, damping: 16, mass: 1 });

  // Window-level listener: the scene reacts even when the cursor is over content layered above it.
  useEffect(() => {
    if (reduce) return;
    const move = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      rx.set(Math.max(-0.5, Math.min(0.5, nx)));
      ry.set(Math.max(-0.5, Math.min(0.5, ny)));
    };
    const leave = () => { rx.set(0); ry.set(0); };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => { window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); };
  }, [reduce, rx, ry]);

  return (
    <Ctx.Provider value={{ x, y }}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

/** A layer that translates (and optionally rotates) by `depth` px against the pointer. */
export function Depth({
  children, depth = 20, rotate = 0, className = '', style,
}: { children?: ReactNode; depth?: number; rotate?: number; className?: string; style?: React.CSSProperties }) {
  const c = useContext(Ctx);
  const fallback = useMotionValue(0);
  const x = useTransform(c?.x ?? fallback, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(c?.y ?? fallback, [-0.5, 0.5], [-depth, depth]);
  const r = useTransform(c?.x ?? fallback, [-0.5, 0.5], [-rotate, rotate]);
  return (
    <motion.div style={{ x, y, rotate: r, ...style }} className={className}>
      {children}
    </motion.div>
  );
}
