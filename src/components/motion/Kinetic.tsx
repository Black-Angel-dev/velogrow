import { motion, useReducedMotion } from 'framer-motion';

const EASE = [0.16, 1, 0.3, 1] as const;

// Kinetic typography: letters rise out of a mask one after another and ripple
// when you move over them. Plain text under "reduce motion".
export function KineticText({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  let n = 0;
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <span key={wi} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden="true">
          {word.split('').map((ch) => {
            const i = n++;
            return (
              <motion.span
                key={i}
                className="inline-block cursor-default"
                initial={{ y: '115%', rotate: 9, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1 }}
                transition={{ duration: 0.9, delay: delay + i * 0.04, ease: EASE }}
                whileHover={{ y: -5, rotate: -4, color: '#10b981', transition: { type: 'spring', stiffness: 500, damping: 14 } }}
              >
                {ch}
              </motion.span>
            );
          })}
          {wi < text.split(' ').length - 1 && <span className="inline-block w-[0.28em]" />}
        </span>
      ))}
    </span>
  );
}

// Sub-lines: words lift and un-blur in sequence.
export function WordsRise({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="mr-[0.28em] inline-block"
          initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, delay: delay + i * 0.045, ease: EASE }}
        >
          {w}
        </motion.span>
      ))}
    </span>
  );
}
