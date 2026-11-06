import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/Logo';

interface Section {
  heading: string;
  body: string[];
}

interface LegalDoc {
  title: string;
  updated: string;
  intro: string;
  sections: Section[];
}

const DOCS: Record<string, LegalDoc> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: July 2026',
    intro: 'This policy explains what information VeloGrow collects, why we collect it, and how it is used and protected.',
    sections: [
      { heading: '1. Information We Collect', body: [
        'Account information you provide directly: name, organization name, email, phone number, entity type (individual or cooperative), and role (buyer or seller).',
        'Transaction information: listings, demand tickets, contract terms, delivery confirmations, and payment records processed through our escrow partner, Paystack.',
        'Usage information: pages visited within the dashboard, actions taken (e.g. contract status changes), and device/browser information for security purposes.',
      ]},
      { heading: '2. How We Use Your Information', body: [
        'To operate the marketplace: matching buyers and sellers, facilitating escrow-protected contracts, and calculating credit scores based on completed contract history.',
        'To communicate with you: transactional emails (contract updates, dispute notices, account verification) and, where you opt in, marketing updates.',
        'To generate AI-assisted quality briefs and chatbot responses (via Google Gemini) — these use contract and listing details you provide, not your private account credentials.',
      ]},
      { heading: '3. Sharing of Information', body: [
        'Your organization name and listing/demand details are visible to other VeloGrow users as part of the marketplace by design.',
        'Payment processing is handled by Paystack; we do not store your card details on VeloGrow servers.',
        'We do not sell personal information to third parties.',
      ]},
      { heading: '4. Data Security', body: [
        'Data is stored with Supabase using Row Level Security, meaning your private data (e.g. contract details) is only accessible to you and the counterparty on that contract.',
        'We encourage strong, unique passwords and support Google OAuth as an alternative sign-in method.',
      ]},
      { heading: '5. Your Rights', body: [
        'You may request a copy of your data, request corrections, or request account deletion by contacting support through the AI Support page or your registered email.',
      ]},
    ],
  },
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: July 2026',
    intro: 'These Terms govern your use of the VeloGrow platform. By creating an account, you agree to them.',
    sections: [
      { heading: '1. The Service', body: [
        'VeloGrow is a marketplace connecting agricultural producers/cooperatives ("Sellers") with commercial buyers ("Buyers") through escrow-protected Milestone Contracts.',
        'VeloGrow facilitates transactions but is not itself a buyer, seller, or party to the underlying trade of goods.',
      ]},
      { heading: '2. Accounts', body: [
        'You must provide accurate information when registering. Cooperative accounts may designate team members with Admin, Manager, or Support roles, each with different platform permissions.',
        'You are responsible for maintaining the confidentiality of your account credentials.',
      ]},
      { heading: '3. Fees', body: [
        'VeloGrow charges a facilitation fee of 5% on the value of successfully cleared contracts. No fee is charged for listing goods or posting demand tickets.',
        'Sellers may optionally subscribe to VeloGrow Pro (billed monthly) for priority placement, a reduced facilitation fee, and advanced analytics, or pay a one-time fee to promote an individual listing for a fixed period. Both are optional, self-service, and can be cancelled at any time — cancelling stops future billing but does not refund the current period.',
        'Payment processing fees charged by our escrow partner (Paystack) may apply separately and are disclosed at checkout.',
      ]},
      { heading: '4. Escrow & Delivery', body: [
        'Funds for a contract are held in escrow once funded by the Buyer and are only released to the Seller after the delivery inspection window (standard 72 hours from delivery photo upload) closes without an unresolved dispute.',
        'Sellers are responsible for uploading delivery proof; Buyers are responsible for raising any dispute within the inspection window.',
      ]},
      { heading: '5. Disputes', body: [
        'Disputes are handled per our separate Dispute Resolution Policy. VeloGrow may request evidence (photos, delivery documentation) from both parties before making a determination.',
      ]},
      { heading: '6. Termination', body: [
        'VeloGrow may suspend or terminate accounts that violate these Terms, engage in fraudulent activity, or repeatedly fail to honor contract obligations.',
      ]},
    ],
  },
  'escrow-agreement': {
    title: 'Escrow Agreement',
    updated: 'Last updated: July 2026',
    intro: 'This agreement describes how funds are held, released, and protected for every Milestone Contract on VeloGrow.',
    sections: [
      { heading: '1. How Escrow Works', body: [
        'When a Buyer and Seller agree on contract terms, the Buyer funds the full contract value into escrow via Paystack before the Seller is expected to dispatch goods.',
        'Funds are held by VeloGrow\'s payment processing partner and are not accessible to either party until the conditions below are met.',
      ]},
      { heading: '2. Milestones', body: [
        'A contract moves through five stages: Escrow Funded → Goods Dispatched → Delivery Proof Uploaded → Inspection Window → Funds Released.',
        'Each stage is logged in the contract\'s audit trail, visible to both parties, with the identity of the actor and timestamp.',
      ]},
      { heading: '3. Release of Funds', body: [
        'Funds are automatically released to the Seller, minus VeloGrow\'s 5% facilitation fee, once the inspection window (standard 72 hours from delivery proof upload) closes without a dispute being raised.',
        'If a dispute is raised within the window, funds remain in escrow until the dispute is resolved.',
      ]},
      { heading: '4. Cancellations', body: [
        'Contracts may be cancelled by mutual agreement before escrow is funded at no cost. Cancellation after funding follows the Dispute Resolution Policy.',
      ]},
    ],
  },
  'dispute-policy': {
    title: 'Dispute Resolution Policy',
    updated: 'Last updated: July 2026',
    intro: 'This policy explains how disagreements over delivered goods, quantities, or quality are handled.',
    sections: [
      { heading: '1. Raising a Dispute', body: [
        'A Buyer may open a dispute during the inspection window (standard 72 hours after delivery proof is uploaded) if the goods received do not match the agreed contract terms — e.g. short delivery, quality grade mismatch, or non-delivery.',
      ]},
      { heading: '2. Evidence', body: [
        'Both parties may submit evidence: delivery photos, waybill/receipt photos, and written explanations. This evidence is attached to the contract\'s audit trail.',
      ]},
      { heading: '3. Resolution', body: [
        'VeloGrow reviews submitted evidence and determines an outcome: full release to Seller, partial release, or full refund to Buyer, proportional to the shortfall or issue identified.',
        'A Seller\'s credit score is reduced when a dispute is resolved against them; a Buyer who raises a dispute later found to be unfounded may also see their standing affected.',
      ]},
      { heading: '4. Timelines', body: [
        'VeloGrow aims to resolve disputes within 5 business days of all evidence being submitted by both parties.',
      ]},
    ],
  },
};

export function LegalPage({ slug }: { slug: keyof typeof DOCS }) {
  const doc = DOCS[slug];

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
          <Link to="/"><Logo /></Link>
          <Link to="/" className="flex items-center gap-1.5 text-sm font-semibold text-text-muted hover:text-text">
            <ArrowLeft size={16} /> Back home
          </Link>
        </div>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl px-4 py-12 sm:px-6"
      >
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{doc.title}</h1>
        <p className="mt-2 text-sm text-text-subtle">{doc.updated}</p>
        <p className="mt-6 text-text-muted">{doc.intro}</p>

        <div className="mt-10 space-y-8">
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-display text-lg font-bold">{s.heading}</h2>
              <div className="mt-2 space-y-2">
                {s.body.map((p, i) => (
                  <p key={i} className="text-sm leading-relaxed text-text-muted">{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-xl border border-border bg-surface-2 p-4 text-xs text-text-subtle">
          This document is a template provided for platform-launch purposes and does not constitute legal advice.
          Before relying on it for a live commercial launch, have it reviewed by a qualified lawyer familiar with
          Nigerian commerce and data protection law (NDPR).
        </div>
      </motion.main>
    </div>
  );
}
