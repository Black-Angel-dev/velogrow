import { motion, useReducedMotion } from 'framer-motion';

// The life of a contract as a line that DRAWS itself as it scrolls into view:
// a track, an emerald line growing to the current stage, nodes that pop in
// behind it with ticks that draw, and a pulse on the stage you're at.
const STEPS = [
  { key: 'negotiating', label: 'Negotiating' },
  { key: 'funded', label: 'Funded' },
  { key: 'dispatched', label: 'Dispatched' },
  { key: 'inspection', label: 'Inspection' },
  { key: 'cleared', label: 'Cleared' },
];

function position(status: string): { idx: number; bad: boolean } {
  switch (status) {
    case 'negotiating': return { idx: 0, bad: false };
    case 'funded': return { idx: 1, bad: false };
    case 'dispatched':
    case 'delivered': return { idx: 2, bad: false };
    case 'inspection': return { idx: 3, bad: false };
    case 'cleared': return { idx: 4, bad: false };
    case 'disputed': return { idx: 3, bad: true };
    case 'refunded': return { idx: 1, bad: true };
    case 'cancelled': return { idx: 0, bad: true };
    default: return { idx: 0, bad: false };
  }
}

export function LifecycleLine({ status, labels = false, className = '' }: { status: string; labels?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const { idx, bad } = position(status);
  const W = 400, PAD = 14, y = 13;
  const x = (i: number) => PAD + (i * (W - PAD * 2)) / (STEPS.length - 1);
  const H = labels ? 44 : 26;
  const color = bad ? '#ef4444' : '#10b981';
  const fraction = idx / (STEPS.length - 1);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMinYMid meet"
      className={`${labels ? 'w-full' : 'h-[26px] w-full max-w-[380px]'} ${className}`}
      role="img"
      aria-label={`Contract stage: ${status}`}
    >
      <line x1={x(0)} y1={y} x2={x(STEPS.length - 1)} y2={y} stroke="currentColor" strokeOpacity="0.14" strokeWidth="3" strokeLinecap="round" />
      <motion.line
        x1={x(0)} y1={y} x2={x(STEPS.length - 1)} y2={y}
        stroke={color} strokeWidth="3" strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: fraction }}
        viewport={{ once: true, margin: '-30px' }}
        transition={{ duration: 1.1, delay: 0.15, ease: [0.65, 0, 0.35, 1] }}
      />
      {STEPS.map((s, i) => {
        const done = i < idx || (i === idx && status === 'cleared');
        const active = i === idx && status !== 'cleared';
        const cx = x(i);
        return (
          <g key={s.key}>
            {active && !reduce && (
              <motion.circle
                cx={cx} cy={y} r={6} fill="none" stroke={color} strokeWidth="1.5"
                initial={{ scale: 1, opacity: 0.7 }}
                animate={{ scale: [1, 2.1], opacity: [0.7, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: 'center', transformBox: 'fill-box' as never }}
              />
            )}
            <motion.circle
              cx={cx} cy={y} r={6.5}
              fill={done ? color : active ? 'var(--surface, #fff)' : 'var(--surface-3, #e5e7eb)'}
              stroke={done || active ? color : 'transparent'} strokeWidth="2.2"
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.2 + i * 0.12 }}
              style={{ transformOrigin: `${cx}px ${y}px`, transformBox: 'fill-box' as never }}
            />
            {done && (
              <motion.path
                d={`M${cx - 2.8} ${y + 0.2} L${cx - 0.7} ${y + 2.4} L${cx + 3} ${y - 2}`}
                fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                initial={reduce ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.35, delay: 0.5 + i * 0.12 }}
              />
            )}
            {bad && i === idx && (
              <motion.path
                d={`M${cx - 2.6} ${y - 2.6} L${cx + 2.6} ${y + 2.6} M${cx + 2.6} ${y - 2.6} L${cx - 2.6} ${y + 2.6}`}
                fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"
                initial={reduce ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: 0.6 + i * 0.12 }}
              />
            )}
            {labels && (
              <text x={cx} y={H - 5} textAnchor="middle" fontSize="9.5" fontWeight={active ? 700 : 500} fill="currentColor" fillOpacity={active ? 0.95 : 0.55}>
                {s.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
