import { motion, useReducedMotion } from 'framer-motion';
import { EASE } from './tokens';

/**
 * Masked word-by-word headline reveal. Words rise out of a clipped line with a
 * tiny rotation. Wrap words in *asterisks* for the serif-italic accent style.
 */
export function SplitWords({
  text, className = '', delay = 0, inView = true, as = 'h2',
}: { text: string; className?: string; delay?: number; inView?: boolean; as?: 'h1' | 'h2' | 'h3' | 'p' }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  const tokens = text.split(/(\s+)/).filter((t) => t.length > 0);
  let wordIndex = 0;
  let accent = false;

  const trigger = inView
    ? { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-12% 0px' } }
    : { initial: 'hidden', animate: 'show' };

  return (
    <Tag
      {...trigger}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: delay } } }}
      className={className}
      aria-label={text.replace(/\*/g, '')}
    >
      {tokens.map((tok, i) => {
        if (/^\s+$/.test(tok)) return <span key={i}> </span>;
        let word = tok;
        if (word.startsWith('*')) accent = true;
        const isAccent = accent;
        word = word.replace(/\*/g, '');
        if (tok.endsWith('*')) accent = false;
        const k = wordIndex++;
        return (
          <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden="true">
            <motion.span
              variants={
                reduce
                  ? { hidden: { opacity: 0 }, show: { opacity: 1 } }
                  : {
                      hidden: { y: '115%', rotate: 4, opacity: 0 },
                      show: { y: '0%', rotate: 0, opacity: 1, transition: { duration: 0.95, ease: EASE.out } },
                    }
              }
              style={{ transformOrigin: '0% 100%' }}
              className={`inline-block ${isAccent ? 'font-serif font-normal italic tracking-tight gradient-text' : ''}`}
              data-k={k}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}
