import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

const testimonials = [
  {
    name: 'Adebayo Okonkwo',
    role: 'Cooperative Manager, Oyo State',
    avatar: 'https://images.pexels.com/photos/2380794/pexels-photo-2380794.jpeg?auto=compress&cs=tinysrgb&w=200',
    quote: 'Before VeloGrow, we lost ₦2.3M to a buyer who never paid after delivery. Since joining, we\'ve completed 14 contracts with zero payment issues. The escrow system changed everything for our 40-member cooperative.',
    metric: '14 contracts',
    result: '₦8.9M in cleared escrow',
  },
  {
    name: 'Funmi Adebola',
    role: 'Procurement Lead, Lagos Hotels Group',
    avatar: 'https://images.pexels.com/photos/3760263/pexels-photo-3760263.jpeg?auto=compress&cs=tinysrgb&w=200',
    quote: 'We source produce for 12 hotels across Lagos. VeloGrow\'s demand tickets let us post exactly what we need, and the inspection window means we can verify quality before a single Naira leaves escrow. No more paying for substandard goods.',
    metric: '12 hotels served',
    result: '₦15.4M sourced safely',
  },
  {
    name: 'Ibrahim Sani',
    role: 'Solo Grain Farmer, Kaduna State',
    avatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=200',
    quote: 'I use a basic Android phone in a village with poor network. VeloGrow works for me. When I upload delivery photos, the buyer has 72 hours to check. If they don\'t dispute, I get paid. Simple. My credit score is now 82 — buyers trust me before we even speak.',
    metric: 'Credit score 82',
    result: '9 on-time deliveries',
  },
];

export function Testimonials() {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            How VeloGrow protects real trades
          </h2>
          <p className="mt-4 text-lg text-text-muted">
            Example scenarios showing how escrow, inspection windows, and credit scoring work for different traders on the platform.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 46, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: i * 0.12 }}
              className="flex flex-col rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6"
            >
              <div className="flex items-center gap-1 text-gold-500">
                {[...Array(5)].map((_, idx) => (
                  <Star key={idx} size={16} fill="currentColor" />
                ))}
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-text-muted">"{t.quote}"</p>

              <div className="mt-5 flex items-center gap-3 border-t border-border pt-5">
                <img src={t.avatar} alt={t.name} loading="lazy" className="h-11 w-11 rounded-full object-cover" />
                <div className="flex-1">
                  <p className="font-display text-sm font-bold">{t.name}</p>
                  <p className="text-xs text-text-subtle">{t.role}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 p-3">
                <div>
                  <p className="text-xs text-text-subtle">Track record</p>
                  <p className="font-display text-sm font-bold text-primary-600 dark:text-primary-400">{t.metric}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-text-subtle">Outcome</p>
                  <p className="font-display text-sm font-bold">{t.result}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
