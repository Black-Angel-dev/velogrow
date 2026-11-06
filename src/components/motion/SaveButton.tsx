import { AnimatePresence, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { CheckDraw } from '@/components/motion/CheckDraw';

// A save button that changes shape with what's happening: label -> spinner ->
// a tick that draws itself, with a soft emerald ring when it lands.
export function SaveButton({
  busy, saved, onClick, label, savedLabel = 'Saved!', className = '',
}: { busy: boolean; saved: boolean; onClick: () => void; label: string; savedLabel?: string; className?: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={busy}
      layout
      whileTap={{ scale: 0.95 }}
      animate={{ boxShadow: saved ? '0 0 0 7px rgba(16,185,129,0.18)' : '0 0 0 0px rgba(16,185,129,0)' }}
      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
      className={`flex items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${saved ? 'bg-emerald-500' : 'bg-primary-600 hover:bg-primary-700'} ${className}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={busy ? 'busy' : saved ? 'saved' : 'idle'}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22 }}
          className="flex items-center gap-2"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : saved ? <CheckDraw size={16} stroke={3.2} /> : null}
          {busy ? 'Saving…' : saved ? savedLabel : label}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
