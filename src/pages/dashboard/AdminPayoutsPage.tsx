import { useEffect, useState, useCallback } from 'react';
import { StarShape } from '@/components/motion/StarShape';
import { Banknote, Loader2, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { functionErrorMessage } from '@/lib/fnError';
import type { PayoutRequest } from '@/lib/types';

type Row = PayoutRequest & { seller_name?: string };

export function AdminPayoutsPage() {
  const [approved, setApproved] = useState<Row[]>([]);
  const [pendingRows, setPendingRows] = useState<Row[]>([]);
  const [processing, setProcessing] = useState<Row[]>([]);
  const [recent, setRecent] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState<string | null>(null);
  const [message, setMessage] = useState<{ id: string; text: string; ok: boolean } | null>(null);

  const fetchData = useCallback(async () => {
    const select = '*, profiles!payout_requests_seller_id_fkey(organization_name, first_name, last_name)';
    const [{ data: approvedRows }, { data: recentRows }, { data: processingRows }, { data: pendingData }] = await Promise.all([
      supabase.from('payout_requests').select(select).eq('status', 'approved').order('created_at', { ascending: true }),
      supabase.from('payout_requests').select(select).in('status', ['paid', 'failed']).order('updated_at', { ascending: false }).limit(20),
      supabase.from('payout_requests').select(select).eq('status', 'processing').order('processing_started_at', { ascending: true }),
      supabase.from('payout_requests').select(select).eq('status', 'pending').eq('requires_dual_approval', false).order('created_at', { ascending: true }),
    ]);
    const withName = (rows: unknown[]) =>
      (rows as (PayoutRequest & { profiles?: { organization_name: string | null; first_name: string | null; last_name: string | null } })[]).map((r) => ({
        ...r,
        seller_name: r.profiles?.organization_name || [r.profiles?.first_name, r.profiles?.last_name].filter(Boolean).join(' ') || 'Unknown seller',
      }));
    setApproved(withName(approvedRows || []));
    setProcessing(withName(processingRows || []));
    setRecent(withName(recentRows || []));
    setPendingRows(withName(pendingData || []));
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const pay = async (id: string) => {
    setPaying(id);
    setMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke('paystack-payout', { body: { payoutRequestId: id } });
      if (error) throw new Error(await functionErrorMessage(error, 'Payout failed'));
      if (data?.error) throw new Error(data.error);
      if (data?.paid) {
        setMessage({ id, text: `Paid — reference ${data.reference}`, ok: true });
      } else if (data?.processing || data?.requiresOtp) {
        setMessage({ id, text: data.message || 'Sent to Paystack. It will show as paid once the bank confirms.', ok: !data.requiresOtp });
      } else {
        setMessage({ id, text: data?.message || 'Request sent.', ok: true });
      }
      await fetchData();
    } catch (err) {
      setMessage({ id, text: err instanceof Error ? err.message : 'Payout failed', ok: false });
    } finally {
      setPaying(null);
    }
  };

  const decide = async (id: string, action: 'approve' | 'reject') => {
    setPaying(id);
    setMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke('paystack-payout', { body: { payoutRequestId: id, action } });
      if (error) throw new Error(await functionErrorMessage(error, 'Could not update this request'));
      if (data?.error) throw new Error(data.error);
      setMessage({ id, text: data?.message || 'Done', ok: true });
      await fetchData();
    } catch (err) {
      setMessage({ id, text: err instanceof Error ? err.message : 'Could not update this request', ok: false });
    } finally {
      setPaying(null);
    }
  };

  const checkStatus = async (id: string) => {
    setPaying(id);
    setMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke('paystack-payout', { body: { payoutRequestId: id, action: 'check' } });
      if (error) throw new Error(await functionErrorMessage(error, 'Could not check'));
      if (data?.error) throw new Error(data.error);
      const text = data?.state === 'paid' ? 'Confirmed paid.'
        : data?.state === 'failed' ? 'Paystack says it failed — the money is back in the seller’s balance.'
        : data?.state === 'released' ? data.message
        : data?.message || 'Still processing with the bank. Check again in a few minutes.';
      setMessage({ id, text, ok: data?.state === 'paid' });
      await fetchData();
    } catch (err) {
      setMessage({ id, text: err instanceof Error ? err.message : 'Could not check', ok: false });
    } finally {
      setPaying(null);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-text-subtle">Loading…</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold"><Banknote size={24} /> Payouts</h1>
      <p className="mt-1 text-sm text-text-subtle">Approved withdrawals waiting to be paid out via Paystack. Each click makes a real transfer.</p>

      <h2 className="mt-6 text-sm font-semibold text-text-muted">Awaiting your approval ({pendingRows.length})</h2>
      {pendingRows.length === 0 ? (
        <p className="mt-3 text-sm text-text-subtle">No new withdrawal requests.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {pendingRows.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{r.seller_name}</p>
                  <p className="text-xs text-text-subtle">{r.bank_name} · {r.account_number} · {r.account_name}</p>
                </div>
                <p className="shrink-0 font-display text-base font-extrabold">₦{Number(r.amount).toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => decide(r.id, 'approve')}
                  disabled={paying === r.id}
                  className="rounded-lg bg-success-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-success-700 disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => decide(r.id, 'reject')}
                  disabled={paying === r.id}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text-muted hover:bg-surface-2 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
              {message?.id === r.id && (
                <p className={`mt-2 text-xs ${message.ok ? 'text-success-600 dark:text-success-400' : 'text-error-500'}`}>{message.text}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-6 text-sm font-semibold text-text-muted">Awaiting payout ({approved.length})</h2>
      {approved.length === 0 ? (
        <div className="mt-3 flex items-center gap-3"><StarShape shape="coin" size={64} count={1400} /><p className="text-sm text-text-subtle">Nothing waiting right now.</p></div>
      ) : (
        <div className="mt-3 space-y-2">
          {approved.map((r, i) => (
            <div key={r.id} style={{ animationDelay: `${i * 70}ms` }} className="row-rise rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">{r.seller_name}</p>
                  <p className="text-xs text-text-subtle">{r.bank_name} · {r.account_number} · {r.account_name}</p>
                </div>
                <p className="font-display text-lg font-extrabold">₦{Number(r.amount).toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>
              </div>
              {!r.bank_code && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-gold-600 dark:text-gold-400"><AlertCircle size={13} /> No bank code on file — this request predates the bank picker. Ask the seller to resubmit.</p>
              )}
              <button
                onClick={() => pay(r.id)}
                disabled={paying === r.id || !r.bank_code}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {paying === r.id ? <Loader2 size={15} className="animate-spin" /> : <Banknote size={15} />}
                Pay via Paystack
              </button>
              {message?.id === r.id && (
                <p className={`mt-2 flex items-center gap-1.5 text-xs ${message.ok ? 'text-success-600 dark:text-success-400' : 'text-error-500'}`}>
                  {message.ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />} {message.text}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {processing.length > 0 && (
        <>
          <h2 className="mt-8 text-sm font-semibold text-text-muted">Sending to bank ({processing.length})</h2>
          <p className="mt-1 text-xs text-text-subtle">Paystack has these. They turn to paid or failed on their own when the bank confirms — “Check status” asks Paystack right now.</p>
          <div className="mt-3 space-y-2">
            {processing.map((r) => (
              <div key={r.id} className="rounded-xl border border-gold-500/30 bg-gold-500/5 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">{r.seller_name}</p>
                    <p className="text-xs text-text-subtle">{r.bank_name} · {r.account_number} · started {r.processing_started_at ? new Date(r.processing_started_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</p>
                    {r.transfer_failure_reason && <p className="mt-1 text-xs text-gold-600 dark:text-gold-400">{r.transfer_failure_reason}</p>}
                  </div>
                  <p className="font-display text-lg font-extrabold">₦{Number(r.amount).toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>
                </div>
                <button
                  onClick={() => checkStatus(r.id)}
                  disabled={paying === r.id}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 py-2 text-sm font-semibold hover:border-primary-500/40 disabled:opacity-50"
                >
                  {paying === r.id ? <Loader2 size={15} className="animate-spin" /> : <Clock size={15} />}
                  Check status
                </button>
                {message?.id === r.id && (
                  <p className={`mt-2 flex items-center gap-1.5 text-xs ${message.ok ? 'text-success-600 dark:text-success-400' : 'text-error-500'}`}>
                    {message.ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />} {message.text}
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-8 text-sm font-semibold text-text-muted">Recent (paid / failed)</h2>
      {recent.length === 0 ? (
        <p className="mt-3 text-sm text-text-subtle">Nothing yet.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {recent.map((r, i) => (
            <div key={r.id} style={{ animationDelay: `${i * 50}ms` }} className="row-rise flex items-center justify-between rounded-xl border border-border bg-surface p-3">
              <div>
                <p className="text-sm font-semibold">{r.seller_name}</p>
                <p className="flex items-center gap-1 text-xs text-text-subtle">
                  <Clock size={11} /> {new Date(r.updated_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
                  {r.transfer_failure_reason && ` · ${r.transfer_failure_reason}`}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.status === 'paid' ? 'bg-success-500/10 text-success-600 dark:text-success-400' : 'bg-error-500/10 text-error-500'}`}>
                {r.status === 'paid' ? `₦${Number(r.amount).toLocaleString('en-NG', { maximumFractionDigits: 0 })}` : 'Failed'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
