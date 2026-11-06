import { motion } from 'framer-motion';
import { PaystackLogo } from '@/components/landing/PaymentLogos';

export function TrustStrip() {
  return (
    <section className="border-y border-border bg-surface/50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-text-subtle">
          Escrow-protected · 72h inspection window · Credit-scored sellers
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {[
            { Logo: PaystackLogo, w: 'w-24' },
          ].map(({ Logo, w }, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: i * 0.1 }}
              className={`text-text-muted ${w}`}
            >
              <Logo className="h-8 w-full" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
