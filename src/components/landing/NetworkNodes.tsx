import { motion } from 'framer-motion';
import { useMemo } from 'react';

/**
 * Animated node network — represents the producers/cooperatives/buyers graph
 * that VeloGrow connects, with pulses traveling along trade routes.
 * Pure SVG + framer-motion so it's cheap to render and themes automatically.
 */

interface Node {
  id: number;
  x: number;
  y: number;
  r: number;
  delay: number;
}

interface Edge {
  from: number;
  to: number;
  delay: number;
  duration: number;
}

// Deterministic layout (no Math.random) so SSR/CSR and re-renders stay stable.
const NODES: Node[] = [
  { id: 0, x: 40, y: 60, r: 4, delay: 0 },
  { id: 1, x: 140, y: 30, r: 3, delay: 0.4 },
  { id: 2, x: 230, y: 90, r: 5, delay: 0.8 },
  { id: 3, x: 100, y: 160, r: 3.5, delay: 0.2 },
  { id: 4, x: 320, y: 50, r: 4, delay: 1.1 },
  { id: 5, x: 260, y: 200, r: 3, delay: 0.6 },
  { id: 6, x: 370, y: 170, r: 5, delay: 0.3 },
  { id: 7, x: 40, y: 230, r: 3.5, delay: 1.4 },
  { id: 8, x: 190, y: 250, r: 4, delay: 0.9 },
  { id: 9, x: 400, y: 260, r: 3, delay: 0.5 },
  { id: 10, x: 300, y: 320, r: 4.5, delay: 1.6 },
  { id: 11, x: 120, y: 330, r: 3, delay: 1.0 },
];

const EDGES: Edge[] = [
  { from: 0, to: 1, delay: 0, duration: 3 },
  { from: 1, to: 2, delay: 0.6, duration: 3.4 },
  { from: 2, to: 4, delay: 1.2, duration: 2.8 },
  { from: 0, to: 3, delay: 0.3, duration: 3.6 },
  { from: 3, to: 5, delay: 1.6, duration: 3.2 },
  { from: 2, to: 5, delay: 0.9, duration: 3 },
  { from: 4, to: 6, delay: 0.4, duration: 3.4 },
  { from: 5, to: 6, delay: 1.8, duration: 2.6 },
  { from: 6, to: 9, delay: 0.7, duration: 3.8 },
  { from: 3, to: 7, delay: 1.1, duration: 3 },
  { from: 7, to: 8, delay: 0.2, duration: 3.4 },
  { from: 5, to: 8, delay: 1.4, duration: 2.9 },
  { from: 8, to: 10, delay: 0.5, duration: 3.6 },
  { from: 9, to: 10, delay: 1.7, duration: 2.7 },
  { from: 8, to: 11, delay: 0.8, duration: 3.3 },
];

export function NetworkNodes({ className = '' }: { className?: string }) {
  const nodeById = useMemo(() => new Map(NODES.map((n) => [n.id, n])), []);

  return (
    <svg
      viewBox="0 0 420 380"
      className={className}
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Static faint edges (always visible, gives the "graph" shape) */}
      {EDGES.map((e, i) => {
        const from = nodeById.get(e.from)!;
        const to = nodeById.get(e.to)!;
        return (
          <line
            key={`static-${i}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="currentColor"
            strokeWidth="1.1"
            className="text-primary-500/12"
          />
        );
      })}

      {/* Animated pulses traveling along each edge, like trade/payment flow */}
      {EDGES.map((e, i) => {
        const from = nodeById.get(e.from)!;
        const to = nodeById.get(e.to)!;
        return (
          <motion.line
            key={`pulse-${i}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeDasharray="5 240"
            className="text-primary-500/80"
            initial={{ strokeDashoffset: 0, opacity: 0 }}
            animate={{ strokeDashoffset: -246, opacity: [0, 1, 1, 0] }}
            transition={{
              duration: e.duration,
              delay: e.delay,
              repeat: Infinity,
              repeatDelay: 1.2,
              ease: 'linear',
            }}
          />
        );
      })}

      {/* Nodes, pulsing gently to suggest live activity */}
      {NODES.map((n) => (
        <g key={n.id}>
          <motion.circle
            cx={n.x}
            cy={n.y}
            r={n.r + 5}
            className="fill-primary-500/10"
            animate={{ opacity: [0.3, 0.7, 0.3], scale: [1, 1.3, 1] }}
            transition={{ duration: 3, delay: n.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: `${n.x}px ${n.y}px` }}
          />
          <circle cx={n.x} cy={n.y} r={n.r} className="fill-primary-500/75" />
        </g>
      ))}
    </svg>
  );
}
