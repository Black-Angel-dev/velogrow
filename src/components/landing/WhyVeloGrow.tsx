import { motion } from 'framer-motion';
import { ShieldCheck, Wallet, Scale, Sprout } from 'lucide-react';

const benefits = [
  {
    icon: ShieldCheck,
    title: 'Escrow protection, both ways',
    desc: 'Buyers never pay for undelivered goods. Sellers never produce without guaranteed payment. Funds are held before fulfillment starts.',
  },
  {
    icon: Wallet,
    title: 'One simple fee — 5%',
    desc: 'No listing fees, no subscriptions, no charge if a deal never funds. We earn only when a contract successfully clears.',
  },
  {
    icon: Scale,
    title: 'Fair dispute resolution',
    desc: 'Buyer disputes open a 48-hour window for seller counter-evidence, then human review. No one is left stuck in a loop.',
  },
  {
    icon: Sprout,
    title: 'Built for real farmers',
    desc: 'Designed for first-time smartphone users in low-connectivity areas, not just tech-savvy urban professionals.',
  },
];

export function WhyVeloGrow() {
  return (
    <section id="why" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Why VeloGrow
          </h2>
          <p className="mt-4 text-lg text-text-muted">
            Informal agricultural trade is built on trust that often breaks down. VeloGrow replaces that trust
            with a system — so both sides can trade with strangers safely.
          </p>
        </motion.div>

        {/* Image collage — sets the "real supply chain" mood before the benefit cards */}
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
        >
          {[
            { img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=700&q=70', cap: 'Local producers, global standards' },
            { img: 'https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?w=700&q=70', cap: 'Direct buyer connections' },
            { img: 'https://images.unsplash.com/photo-1579621970795-87facc2f976d?w=700&q=70', cap: 'Escrow-protected payments' },
          ].map((item) => (
            <div key={item.cap} className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border/60">
              <img
                src={item.img}
                alt={item.cap}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <p className="absolute bottom-2 left-2.5 right-2.5 text-[11px] font-semibold text-white sm:bottom-3 sm:left-3.5 sm:text-xs">
                {item.cap}
              </p>
            </div>
          ))}
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 36, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: i * 0.1 }}
              className="group rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6 transition-all hover:border-primary-500/30 hover:shadow-card"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 transition-colors group-hover:bg-primary-500 group-hover:text-white dark:text-primary-400">
                <b.icon size={24} />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
