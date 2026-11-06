import { motion } from 'framer-motion';
import { FileText, Wallet, Truck, Camera, Clock, CheckCircle2 } from 'lucide-react';

const steps = [
  {
    icon: FileText,
    title: 'Post or Browse',
    desc: 'Sellers list available stock on the Nexus Hub. Buyers post demand tickets for what they need. Both are free.',
    phase: '01',
  },
  {
    icon: Wallet,
    title: 'Fund the Escrow',
    desc: 'Once terms are agreed, the buyer funds the contract. The total amount is held securely — the seller can see it\'s there before producing.',
    phase: '02',
  },
  {
    icon: Truck,
    title: 'Dispatch',
    desc: 'The seller dispatches the goods and marks the contract as dispatched. AI alerts can flag weather or logistics risks on the delivery route.',
    phase: '03',
  },
  {
    icon: Camera,
    title: 'Delivery Proof',
    desc: 'On delivery, the seller uploads real photo proof. This starts the inspection countdown — not the original order date.',
    phase: '04',
  },
  {
    icon: Clock,
    title: 'Inspection Window',
    desc: 'A 72-hour countdown begins. The buyer inspects the goods and either approves or disputes. If disputed, the countdown freezes.',
    phase: '05',
  },
  {
    icon: CheckCircle2,
    title: 'Funds Released',
    desc: 'If the window passes with no dispute (or the buyer approves), funds clear to the seller. The 5% facilitation fee is deducted automatically.',
    phase: '06',
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="border-y border-border bg-surface/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            How a contract lives
          </h2>
          <p className="mt-4 text-lg text-text-muted">
            From posting to payment — every step is visible, tracked, and protected.
          </p>
        </motion.div>

        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
              className="relative rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6"
            >
              <span className="absolute right-5 top-5 font-display text-3xl font-extrabold text-surface-3">
                {step.phase}
              </span>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400">
                <step.icon size={24} />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{step.desc}</p>

              {/* Connector line */}
              {i < steps.length - 1 && (
                <div className="absolute -right-3 top-1/2 hidden h-px w-6 bg-border lg:block" />
              )}
            </motion.div>
          ))}
        </div>

        {/* Live escrow tracker preview */}
        <motion.div
          initial={{ opacity: 0, y: 46, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-70px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 overflow-hidden rounded-3xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            <div className="flex-1">
              <h3 className="font-display text-xl font-bold">Live Escrow Tracker</h3>
              <p className="mt-2 text-sm text-text-muted">
                Every contract has a visible timeline. Both parties can see exactly where funds are,
                what's been uploaded, and what happens next — no black boxes.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {['Funded', 'Dispatched', 'Delivered', 'Inspection', 'Cleared'].map((label, idx) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      idx < 3 ? 'bg-primary-500 text-white' : idx === 3 ? 'border-2 border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-400' : 'bg-surface-3 text-text-subtle'
                    }`}>
                      {idx < 3 ? '✓' : idx + 1}
                    </div>
                    <span className={`text-xs font-medium ${idx < 3 ? 'text-text' : 'text-text-subtle'}`}>{label}</span>
                    {idx < 4 && <div className="mx-1 h-px w-4 bg-border" />}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 rounded-2xl bg-surface-2 p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-text-muted">Contract amount</span>
                <span className="font-bold">₦450,000</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-text-muted">In escrow</span>
                <span className="font-bold text-primary-600 dark:text-primary-400">₦450,000</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-text-muted">Facilitation fee (5%)</span>
                <span className="font-semibold text-gold-600 dark:text-gold-400">₦22,500</span>
              </div>
              <div className="mt-3 border-t border-border pt-3 flex items-center justify-between">
                <span className="text-sm font-medium text-text-muted">Seller receives</span>
                <span className="font-display text-lg font-bold">₦427,500</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
