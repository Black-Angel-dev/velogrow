import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Sprout, ShieldCheck, GraduationCap, Mail, MessageCircle } from 'lucide-react';

const columns = [
  {
    title: 'Platform',
    links: [
      { label: 'Nexus Hub', href: '/auth' },
      { label: 'Escrow System', href: '/auth' },
      { label: 'Credit Scoring', href: '/auth' },
      { label: 'AI Quality Briefs', href: '/auth' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Log In', href: '/auth' },
      { label: 'Get Started', href: '/auth?mode=signup' },
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'AI Support', href: '/dashboard/ai-support' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms of Service', href: '/terms' },
      { label: 'Escrow Agreement', href: '/escrow-agreement' },
      { label: 'Dispute Policy', href: '/dispute-policy' },
    ],
  },
];

const CONTACT_EMAIL = 'velogrowescrow@gmail.com';
const WHATSAPP_NUMBER = '2349059033855'; // +234 905 903 3855 — digits only for wa.me links

const pillars = [
  { icon: Sprout, label: 'Agriculture' },
  { icon: ShieldCheck, label: 'Finance' },
  { icon: GraduationCap, label: 'Education' },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Logo size={36} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-text-muted">
              B2B agricultural supply chain platform with escrow-protected milestone contracts.
              Trade safely, get paid reliably.
            </p>
            <div className="mt-6 flex gap-4">
              {pillars.map((p) => (
                <div key={p.label} className="flex items-center gap-1.5 text-xs font-medium text-text-subtle">
                  <p.icon size={14} className="text-primary-500" />
                  {p.label}
                </div>
              ))}
            </div>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-6 flex items-center gap-2 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
            >
              <Mail size={15} /> {CONTACT_EMAIL}
            </a>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center gap-2 text-sm font-medium text-primary-600 hover:underline dark:text-primary-400"
            >
              <MessageCircle size={15} /> Chat on WhatsApp
            </a>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="font-display text-sm font-bold">{col.title}</h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-text-muted transition-colors hover:text-text"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
          <p className="text-xs text-text-subtle">
            © 2026 VeloGrow. All rights reserved.
          </p>
          <p className="flex items-center gap-1.5 rounded-full bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
            Live Demo — escrow runs on Paystack test transactions
          </p>
        </div>
      </div>
    </footer>
  );
}
