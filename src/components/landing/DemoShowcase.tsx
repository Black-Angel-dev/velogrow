import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { BarChart3, Wallet, FileText, TrendingUp } from 'lucide-react';

export function DemoShowcase() {
  // The copy and the dashboard mockup travel at different speeds as the
  // section scrolls through, so they slide past each other.
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const copyY = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const mockY = useTransform(scrollYProgress, [0, 1], [-40, 50]);

  return (
    <section ref={ref} className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -60, scale: 0.97 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: true, margin: '-70px' }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            style={{ y: copyY }}
          >
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              A dashboard built for decisions
            </h2>
            <p className="mt-4 text-lg text-text-muted">
              Whether you're a solo farmer or a cooperative managing dozens of contracts, VeloGrow's dashboard
              gives you the numbers that matter — escrow balances, active contracts, credit score, and team activity.
            </p>
            <div className="mt-8 space-y-4">
              {[
                { icon: BarChart3, title: 'Real-time overview', desc: 'Active contracts, escrow balance, and credit score at a glance.' },
                { icon: Wallet, title: 'Wallet & payouts', desc: 'Track cleared funds and request payouts with multi-approval for large amounts.' },
                { icon: FileText, title: 'Contract lifecycle', desc: 'Every status change logged in an immutable audit trail.' },
                { icon: TrendingUp, title: 'Credit score breakdown', desc: 'See exactly how your score was calculated — every point accounted for.' },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400">
                    <item.icon size={18} />
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold">{item.title}</h4>
                    <p className="mt-0.5 text-sm text-text-muted">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Dashboard mockup */}
          <motion.div
            initial={{ opacity: 0, x: 60, scale: 0.97 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: true, margin: '-70px' }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            style={{ y: mockY }}
            className="relative"
          >
            <div className="overflow-hidden rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 shadow-elevated">
              {/* Mock header */}
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-error-500/60" />
                  <div className="h-3 w-3 rounded-full bg-gold-500/60" />
                  <div className="h-3 w-3 rounded-full bg-primary-500/60" />
                </div>
                <span className="text-xs font-medium text-text-subtle">app.velogrow.com/dashboard</span>
              </div>

              {/* Mock content */}
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-text-subtle">Welcome back</p>
                    <p className="font-display text-lg font-bold">Adebayo Farms Co-op</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="rounded-lg bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">Seller Mode</span>
                  </div>
                </div>

                {/* Stat cards */}
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    { label: 'Escrow Balance', value: '₦1.2M', sub: '+₦450K this week' },
                    { label: 'Active Contracts', value: '7', sub: '3 in inspection' },
                    { label: 'Credit Score', value: '78', sub: '↑ +4 this month' },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl bg-surface-2 p-3">
                      <p className="text-[10px] font-medium text-text-subtle">{stat.label}</p>
                      <p className="mt-1 font-display text-lg font-extrabold">{stat.value}</p>
                      <p className="mt-0.5 text-[10px] text-primary-600 dark:text-primary-400">{stat.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Mock contract list */}
                <div className="mt-5 space-y-2">
                  {[
                    { title: 'Grade-A Maize — 500kg', status: 'Inspection', color: 'bg-gold-500/10 text-gold-600 dark:text-gold-400' },
                    { title: 'Soybeans — 1,200kg', status: 'Funded', color: 'bg-primary-500/10 text-primary-600 dark:text-primary-400' },
                    { title: 'Cassava — 800kg', status: 'Cleared', color: 'bg-success-500/10 text-success-600 dark:text-success-400' },
                  ].map((c) => (
                    <div key={c.title} className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                      <span className="text-xs font-medium">{c.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${c.color}`}>{c.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
