import { useEffect, useState, useCallback } from 'react';
import { StarShape } from '@/components/motion/StarShape';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, TrendingUp, Clock, CheckCircle2, XCircle, Send, Loader2, ShieldCheck, ArrowDownCircle, ArrowUpCircle, Sprout } from 'lucide-react';
import { CountUp } from '@/components/motion/CountUp';
import { CheckDraw } from '@/components/motion/CheckDraw';
import { DrawnUnderline } from '@/components/motion/DrawnUnderline';
import { supabase } from '@/lib/supabase';
import { functionErrorMessage } from '@/lib/fnError';
import { useAuth } from '@/context/AuthContext';
import type { Contract, PayoutRequest } from '@/lib/types';

interface Bank { name: string; code: string; }

// Wallet's motion is deliberately slow and soft — it's people's money, so it
// breathes and reassures rather than bounces.
function BreathingGlow() {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary-500/25 blur-3xl"
      animate={{ scale: [1, 1.3, 1], opacity: [0.45, 0.95, 0.45] }}
      transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
    />
  );
}

function PulseDot({ className = 'bg-primary-500' }: { className?: string }) {
  return (
    <span className="relative flex h-2 w-2">
      <motion.span
        className={`absolute inline-flex h-full w-full rounded-full ${className} opacity-60`}
        animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
      />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${className}`} />
    </span>
  );
}

// Earnings over time, drawn as a line that traces itself.
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const W = 140, H = 36, P = 3;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => [P + (i / (values.length - 1)) * (W - P * 2), H - P - ((v - min) / span) * (H - P * 2)]);
  const line = 'M' + pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L');
  const area = `${line} L${W - P} ${H} L${P} ${H} Z`;
  const [ex, ey] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-9 w-full text-primary-500" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path d={area} fill="url(#spark-fill)" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.9, duration: 0.8 }} />
      <motion.path d={line} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }} />
      <motion.circle cx={ex} cy={ey} r="3" fill="currentColor" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 1.3, type: 'spring', stiffness: 400, damping: 16 }} />
    </svg>
  );
}

const statusColor: Record<string, string> = {
  pending: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
  approved: 'bg-primary-500/10 text-primary-600 dark:text-primary-400',
  processing: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
  paid: 'bg-success-500/10 text-success-600 dark:text-success-400',
  failed: 'bg-error-500/10 text-error-600 dark:text-error-500',
  rejected: 'bg-error-500/10 text-error-600 dark:text-error-500',
  cancelled: 'bg-surface-3 text-text-subtle',
};

export function WalletPage() {
  const { profile } = useAuth();
  const isSeller = profile?.role === 'seller';
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRequest, setShowRequest] = useState(false);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    const [{ data: contractRows }, { data: payoutRows }] = await Promise.all([
      supabase.from('contracts').select('*').or(`buyer_id.eq.${profile.id},seller_id.eq.${profile.id}`),
      isSeller ? supabase.from('payout_requests').select('*').eq('seller_id', profile.id).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
    ]);
    setContracts((contractRows as Contract[]) || []);
    setPayouts((payoutRows as PayoutRequest[]) || []);
    setLoading(false);
  }, [profile, isSeller]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-text-subtle">Loading…</div>;
  }

  if (isSeller) {
    const clearedAsSeller = contracts.filter((c) => c.seller_id === profile!.id && c.status === 'cleared');
    const netEarned = clearedAsSeller.reduce((sum, c) => sum + c.total_amount * (1 - c.facilitation_fee_rate), 0);
    const paidOut = payouts.filter((p) => ['approved', 'processing', 'paid'].includes(p.status)).reduce((sum, p) => sum + p.amount, 0);
    const pendingRequests = payouts.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);
    const available = Math.max(0, netEarned - paidOut - pendingRequests);

    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Wallet</h1>
        <DrawnUnderline className="-mt-0.5" delay={0.3} />
        <p className="mt-1 text-sm text-text-muted">Your earnings from cleared contracts, minus the 5% facilitation fee.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-5">
            {available > 0 && <BreathingGlow />}
            {available > 0 && <StarShape shape="coin" size={72} count={1700} className="absolute right-1.5 top-1.5" title="Gold coin made of stardust" />}
            <p className="relative flex items-center gap-1.5 text-xs font-semibold text-text-muted"><Wallet size={13} /> Available balance</p>
            <p className="relative mt-2 font-display text-2xl font-extrabold tabular-nums text-primary-600 dark:text-primary-400">
              <CountUp to={available} prefix="₦" />
            </p>
            {available > 0 && (
              <p className="relative mt-1.5 flex items-center gap-2 text-xs text-text-muted"><PulseDot /> Ready to withdraw</p>
            )}
          </div>
          <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted"><TrendingUp size={13} /> Lifetime earned</p>
            <p className="mt-2 font-display text-2xl font-extrabold tabular-nums"><CountUp to={netEarned} prefix="₦" /></p>
            <Sparkline
              values={[...clearedAsSeller]
                .sort((a, b) => new Date(a.cleared_at || a.updated_at).getTime() - new Date(b.cleared_at || b.updated_at).getTime())
                .reduce<number[]>((acc, c) => [...acc, (acc[acc.length - 1] || 0) + c.total_amount * (1 - c.facilitation_fee_rate)], [])}
            />
          </div>
          <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted"><CheckCircle2 size={13} /> Already withdrawn</p>
            <p className="mt-2 font-display text-2xl font-extrabold tabular-nums"><CountUp to={paidOut} prefix="₦" /></p>
          </div>
        </div>

        <button
          onClick={() => setShowRequest(true)}
          disabled={available <= 0}
          className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send size={16} /> Request Withdrawal
        </button>
        {available <= 0 && (
          <div className="mt-3 flex items-center gap-2.5 text-xs text-text-subtle">
            <motion.span
              className="inline-flex origin-bottom text-primary-500"
              animate={{ rotate: [-7, 7, -7] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Sprout size={18} />
            </motion.span>
            No available balance yet — complete a contract to earn.
          </div>
        )}

        <TransactionHistory contracts={contracts} payouts={payouts} userId={profile?.id ?? ''} isSeller />

        <h2 className="mt-8 mb-3 font-display text-lg font-bold">Withdrawal history</h2>
        {payouts.length === 0 ? (
          <p className="text-sm text-text-subtle">No withdrawal requests yet.</p>
        ) : (
          <div className="space-y-2">
            {payouts.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 5) * 0.06 }}
                className="flex items-center justify-between rounded-xl border border-border bg-surface p-4"
              >
                <div>
                  <p className="text-sm font-semibold">₦{p.amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>
                  <p className="text-xs text-text-subtle">{p.bank_name} · {p.account_number} · {new Date(p.created_at).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColor[p.status]}`}>
                  {(p.status === 'pending' || p.status === 'processing') && <PulseDot className="bg-gold-500" />}
                  {p.status === 'processing' ? 'Sending to bank' : p.status === 'failed' ? 'Failed · back in balance' : p.status}
                </span>
              </motion.div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {showRequest && (
            <RequestPayoutModal
              maxAmount={available}
              onClose={() => setShowRequest(false)}
              onSubmitted={() => { setShowRequest(false); fetchData(); }}
            />
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Buyer view — money in escrow + refund history
  const inEscrow = contracts.filter((c) => c.buyer_id === profile!.id && ['funded', 'dispatched', 'delivered', 'inspection'].includes(c.status));
  const escrowTotal = inEscrow.reduce((sum, c) => sum + c.total_amount, 0);
  const refunded = contracts.filter((c) => c.buyer_id === profile!.id && c.status === 'refunded');
  const refundedTotal = refunded.reduce((sum, c) => sum + c.total_amount, 0);
  const spent = contracts.filter((c) => c.buyer_id === profile!.id && c.status === 'cleared');
  const spentTotal = spent.reduce((sum, c) => sum + c.total_amount, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">My Deposits</h1>
      <p className="mt-1 text-sm text-text-muted">Money you've put into escrow across your contracts.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
            <motion.span className="inline-flex text-primary-500" animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}><ShieldCheck size={13} /></motion.span>
            Currently in escrow
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-primary-600 dark:text-primary-400"><CountUp to={escrowTotal} prefix="₦" /></p>
          <p className="mt-1 text-xs text-text-subtle">{inEscrow.length} active contract{inEscrow.length === 1 ? '' : 's'} — locked until delivery is confirmed</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted"><ArrowUpCircle size={13} /> Total spent (cleared)</p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums"><CountUp to={spentTotal} prefix="₦" /></p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted"><ArrowDownCircle size={13} /> Refunded to you</p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums"><CountUp to={refundedTotal} prefix="₦" /></p>
        </div>
      </div>

      <TransactionHistory contracts={contracts} payouts={payouts} userId={profile?.id ?? ''} isSeller={false} />

      <h2 className="mt-8 mb-3 font-display text-lg font-bold">Escrow-held contracts</h2>
      {inEscrow.length === 0 ? (
        <p className="text-sm text-text-subtle">Nothing currently in escrow.</p>
      ) : (
        <div className="space-y-2">
          {inEscrow.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div>
                <p className="text-sm font-semibold">{c.title}</p>
                <p className="text-xs text-text-subtle capitalize">{c.status}</p>
              </div>
              <p className="font-display text-sm font-bold">₦{c.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>
            </div>
          ))}
        </div>
      )}

      {refunded.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 font-display text-lg font-bold">Refunds</h2>
          <div className="space-y-2">
            {refunded.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
                <div>
                  <p className="text-sm font-semibold">{c.title}</p>
                  <p className="text-xs text-text-subtle">{c.refunded_at ? new Date(c.refunded_at).toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</p>
                </div>
                <p className="font-display text-sm font-bold text-success-600 dark:text-success-400">
                  +₦{c.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function RequestPayoutModal({ maxAmount, onClose, onSubmitted }: { maxAmount: number; onClose: () => void; onSubmitted: () => void }) {
  const { profile } = useAuth();
  const [amount, setAmount] = useState(String(Math.floor(maxAmount)));
  const [banks, setBanks] = useState<Bank[]>([]);
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifiedName, setVerifiedName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.functions.invoke('paystack-banks');
      setBanks((data?.banks as Bank[]) || []);
    })();
  }, []);

  // Asks the bank (via Paystack) whether this account exists, and fills in the real name.
  const verifyAccount = async () => {
    setError('');
    setVerifiedName(null);
    setVerifying(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('paystack-resolve-account', {
        body: { accountNumber: accountNumber.trim(), bankCode },
      });
      if (fnError) throw new Error(await functionErrorMessage(fnError, 'Could not check this account'));
      if (data?.error) throw new Error(data.error);
      setVerifiedName(data.accountName);
      setAccountName(data.accountName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check this account');
    } finally {
      setVerifying(false);
    }
  };

  const submit = async () => {
    setError('');
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || amt > maxAmount) {
      setError(`Enter an amount up to ₦${maxAmount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}.`);
      return;
    }
    const bank = banks.find((b) => b.code === bankCode);
    if (!verifiedName) {
      setError('Check the account first with “Verify account name”.');
      return;
    }
    if (!bank || !accountNumber.trim() || !accountName.trim()) {
      setError('Bank, account number, and account name are all required.');
      return;
    }
    setBusy(true);
    try {
      const requiresDual = profile!.entity_type === 'cooperative' && amt > 500000;
      const { error: insertError } = await supabase.from('payout_requests').insert({
        seller_id: profile!.id,
        amount: amt,
        bank_name: bank.name,
        bank_code: bank.code,
        account_number: accountNumber.trim(),
        account_name: verifiedName ?? '',
        status: requiresDual ? 'pending' : 'approved',
        requires_dual_approval: requiresDual,
      });
      if (insertError) throw insertError;
      setDone(true);
      setTimeout(onSubmitted, 1700);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-black/60" />
      <div className="flex min-h-full items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated"
        >
          <AnimatePresence>
            {done && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-surface px-8 text-center"
              >
                <motion.div
                  initial={{ scale: 0.4 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400"
                >
                  <CheckDraw size={34} stroke={2.6} delay={0.25} />
                </motion.div>
                <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-4 font-display text-lg font-bold">
                  Your request is in
                </motion.p>
                <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-1 text-sm text-text-muted">
                  We'll let you know the moment it's on its way.
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Request Withdrawal</h2>
            <button onClick={onClose} className="text-text-muted hover:text-text"><XCircle size={20} /></button>
          </div>
          <p className="mt-1 text-xs text-text-subtle">Available: ₦{maxAmount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">Amount (₦)</label>
              <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">Bank</label>
              <select value={bankCode} onChange={(e) => setBankCode(e.target.value)} className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500">
                <option value="">{banks.length === 0 ? 'Loading banks…' : 'Select your bank'}</option>
                {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
              </select>
              {banks.length === 0 && <p className="mt-1 text-[11px] text-text-subtle">If this stays empty, the Paystack key may not be set on the backend yet.</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">Account number</label>
                <input value={accountNumber} onChange={(e) => { setAccountNumber(e.target.value); setVerifiedName(null); }} placeholder="0123456789" className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">Account name</label>
                <input value={accountName} readOnly placeholder="Filled in after verification" className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={verifyAccount}
            disabled={verifying || !bankCode || accountNumber.trim().length < 10}
            className={`mt-3 w-full rounded-xl border py-2 text-xs font-semibold disabled:opacity-50 ${
              verifiedName ? 'border-success-500 text-success-600 dark:text-success-400' : 'border-border text-text-muted hover:bg-surface-2'
            }`}
          >
            {verifying ? 'Checking with the bank…' : verifiedName ? `✓ Verified: ${verifiedName}` : 'Verify account name'}
          </button>
          {error && <p className="mt-3 text-sm text-error-500">{error}</p>}

          <button
            onClick={submit}
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Submit Request
          </button>
          <p className="mt-2 text-center text-[11px] text-text-subtle">
            <Clock size={11} className="mr-1 inline" />
            {profile?.entity_type === 'cooperative' ? 'Requests over ₦500,000 need manager + auditor approval.' : 'Your withdrawal will be processed to the account above.'}
          </p>
        </motion.div>
      </div>
    </div>
  );
}

// Every money movement on this account, newest first: escrow payments, releases to the seller,
// refunds, and withdrawals. Built from the contracts and payouts already loaded on this page.
function TransactionHistory({ contracts, payouts, userId, isSeller }: { contracts: Contract[]; payouts: PayoutRequest[]; userId: string; isSeller: boolean }) {
  type TxRow = { key: string; at: string; title: string; amount: number; sign: '+' | '-' | ''; note: string };
  const rows: TxRow[] = [];

  for (const c of contracts) {
    const amount = Number(c.total_amount);
    if (c.funded_at) {
      rows.push(isSeller && c.seller_id === userId
        ? { key: `${c.id}-fund`, at: c.funded_at, title: `Buyer paid into escrow: ${c.title}`, amount, sign: '', note: 'Held until delivery is confirmed' }
        : { key: `${c.id}-fund`, at: c.funded_at, title: `You paid into escrow: ${c.title}`, amount, sign: '-', note: 'Held until delivery is confirmed' });
    }
    if (c.cleared_at && isSeller && c.seller_id === userId) {
      const fee = Number(c.facilitation_fee_rate);
      rows.push({
        key: `${c.id}-clear`, at: c.cleared_at, title: `Released to you: ${c.title}`,
        amount: amount * (1 - fee), sign: '+', note: `after the ${Math.round(fee * 100)}% platform fee`,
      });
    }
    if (c.refunded_at && c.buyer_id === userId) {
      rows.push({ key: `${c.id}-refund`, at: c.refunded_at, title: `Refunded to you: ${c.title}`, amount, sign: '+', note: 'Sent back to your original payment method' });
    }
  }

  const payoutNote: Record<string, string> = {
    pending: 'Waiting for admin approval',
    approved: 'Approved, waiting to be paid',
    processing: 'Being sent to your bank',
    paid: 'Paid to your bank',
    failed: 'Failed, money returned to your balance',
    rejected: 'Rejected, money stays in your balance',
    cancelled: 'Cancelled',
  };
  for (const p of payouts) {
    const money_out = !['failed', 'rejected', 'cancelled'].includes(p.status);
    rows.push({
      key: `${p.id}-payout`, at: p.created_at,
      title: `Withdrawal to ${p.bank_name ?? 'bank'} ••••${String(p.account_number ?? '').slice(-4)}`,
      amount: Number(p.amount), sign: money_out ? '-' : '', note: payoutNote[p.status] ?? p.status,
    });
  }

  rows.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <>
      <h2 className="mt-8 mb-3 font-display text-lg font-bold">Transaction history</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-text-subtle">No transactions yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{r.title}</p>
                <p className="text-xs text-text-subtle">
                  {new Date(r.at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })} · {r.note}
                </p>
              </div>
              <p className={`shrink-0 font-display text-sm font-extrabold ${r.sign === '+' ? 'text-success-600 dark:text-success-400' : r.sign === '-' ? 'text-error-500' : 'text-text'}`}>
                {r.sign}₦{r.amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
              </p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
