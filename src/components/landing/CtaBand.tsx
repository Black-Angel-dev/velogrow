import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function CtaBand() {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-700 via-primary-600 to-accent-600 px-8 py-16 text-center sm:px-16"
        >
          {/* Decorative elements */}
          <div className="absolute inset-0 -z-0 opacity-20">
            <div className="absolute left-0 top-0 h-64 w-64 rounded-full bg-white/20 blur-3xl" />
            <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-gold-400/30 blur-3xl" />
          </div>

          <div className="relative z-10">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Start trading with zero risk
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-primary-100">
              Create your free account today. No listing fees, no subscriptions — you only pay the 5% facilitation
              fee when a contract successfully clears.
            </p>
            <Link
              to="/auth?mode=signup"
              className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-bold text-primary-700 shadow-elevated transition-all hover:shadow-glow"
            >
              Get Started Free
              <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
