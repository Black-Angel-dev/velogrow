import { motion } from 'framer-motion';
import { Store, Lock, FileCheck, Award, Bell, Scale } from 'lucide-react';

const features = [
  {
    icon: Store,
    title: 'Nexus Hub Marketplace',
    desc: 'A two-sided marketplace where sellers list available stock and buyers post demand tickets — both completely free.',
    image: 'https://images.pexels.com/photos/440731/pexels-photo-440731.jpeg?auto=compress&cs=tinysrgb&w=700',
  },
  {
    icon: Lock,
    title: 'Escrow System',
    desc: 'Buyer funds are held in a secure escrow balance before the seller starts. Released only when delivery is confirmed.',
    image: 'https://images.pexels.com/photos/4968391/pexels-photo-4968391.jpeg?auto=compress&cs=tinysrgb&w=700',
  },
  {
    icon: FileCheck,
    title: 'AI Quality Briefs',
    desc: 'When a seller accepts a contract, Vela generates a specific checklist for grading, packaging, and preparing goods to meet that buyer\'s requirements.',
    image: 'https://images.pexels.com/photos/2284166/pexels-photo-2284166.jpeg?auto=compress&cs=tinysrgb&w=700',
  },
  {
    icon: Award,
    title: 'Credit Score System',
    desc: 'A reputation score built from completed contracts, on-time delivery, and dispute history — visible with a full breakdown.',
    image: 'https://images.pexels.com/photos/1112080/pexels-photo-1112080.jpeg?auto=compress&cs=tinysrgb&w=700',
  },
  {
    icon: Bell,
    title: 'Smart Notification Routing',
    desc: 'In-app alerts, email, and SMS (once phone is verified) — each routed to the right channel based on urgency and user preferences.',
    image: 'https://images.pexels.com/photos/607812/pexels-photo-607812.jpeg?auto=compress&cs=tinysrgb&w=700',
  },
  {
    icon: Scale,
    title: 'Dispute Mediation',
    desc: 'Buyer disputes freeze the countdown. The seller gets 48 hours to respond with counter-evidence, then a human reviews and resolves.',
    image: 'https://images.pexels.com/photos/5668858/pexels-photo-5668858.jpeg?auto=compress&cs=tinysrgb&w=700',
  },
];

export function FeatureShowcase() {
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
            Three pillars, one platform
          </h2>
          <p className="mt-3 text-base text-text-muted">
            Agriculture, finance, and education — working together on every contract.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 36, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: (i % 3) * 0.08 }}
              className="group overflow-hidden rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40"
            >
              <div className="overflow-hidden">
                <img
                  src={f.image}
                  alt={f.title}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400">
                  <f.icon size={18} />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold tracking-tight">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-text-muted">{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
