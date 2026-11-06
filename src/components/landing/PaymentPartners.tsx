import { motion } from 'framer-motion';
import { PaystackLogo } from '@/components/landing/PaymentLogos';

const partners = [
  { Logo: PaystackLogo, name: 'Paystack', region: 'Local / African', note: 'Test mode active', w: 'w-28' },
];

export function PaymentPartners() {
  return (
    <section id="partners" className="border-y border-border bg-surface/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Escrow payments, handled securely
          </h2>
          <p className="mt-4 text-lg text-text-muted">
            Every contract runs through Paystack, with more local payment rails on the roadmap as we scale.
          </p>
        </motion.div>

        <div className="mt-14 flex justify-center">
          <div className="grid gap-4 sm:grid-cols-1" style={{ maxWidth: '260px', width: '100%' }}>
          {partners.map((p, i) => (
            <motion.div
              key={p.name}
              initial={{ opacity: 0, y: 36, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
              className="flex flex-col items-center rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6 text-center"
            >
              <div className={`text-text-muted ${p.w}`}>
                <p.Logo className="h-10 w-full" />
              </div>
              <span className="mt-3 text-xs font-medium text-text-subtle">{p.region}</span>
              {p.note === 'Test mode active' ? (
                <span className="mt-2 rounded-full bg-primary-500/10 px-2.5 py-0.5 text-xs font-semibold text-primary-600 dark:text-primary-400">
                  {p.note}
                </span>
              ) : (
                <span className="mt-2 rounded-full bg-surface-3 px-2.5 py-0.5 text-xs font-medium text-text-subtle">
                  {p.note}
                </span>
              )}
            </motion.div>
          ))}
          </div>
        </div>
      </div>
    </section>
  );
}
