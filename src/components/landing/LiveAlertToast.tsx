import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';

const ALERTS = [
  { title: 'WhatsApp Alert', body: 'Aminu T. — Escrow of ₦1,250,000 confirmed for Contract VG-0047' },
  { title: 'Payment Cleared', body: 'Folake A. — ₦931,000 cleared to bank account' },
  { title: 'Contract Approved', body: 'Emeka O. approved delivery — funds releasing' },
];

export function LiveAlertToast() {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const start = setTimeout(() => setVisible(true), 1400);
    const cycle = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx((p) => (p + 1) % ALERTS.length);
        setVisible(true);
      }, 350);
    }, 5200);
    return () => {
      clearTimeout(start);
      clearInterval(cycle);
    };
  }, []);

  const alert = ALERTS[idx];

  return (
    <div className="pointer-events-none absolute -bottom-6 -right-4 hidden max-w-[280px] sm:block">
      <AnimatePresence mode="wait">
        {visible && (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.35 }}
            className="flex items-start gap-3 rounded-2xl border border-white/10 bg-surface/95 backdrop-blur-xl p-3.5 shadow-elevated"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
              <MessageCircle size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-primary-400">{alert.title}</p>
              <p className="mt-0.5 text-xs leading-snug text-text-muted">{alert.body}</p>
              <p className="mt-1 text-[10px] font-medium text-text-subtle">via WhatsApp &middot; just now</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
