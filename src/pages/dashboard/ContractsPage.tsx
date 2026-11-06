import { useEffect, useState, useCallback, useRef } from 'react';
import { StarShape } from '@/components/motion/StarShape';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { LifecycleLine } from '@/components/motion/LifecycleLine';
import { DrawnUnderline } from '@/components/motion/DrawnUnderline';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Contract, ContractEvent, Message, Review } from '@/lib/types';
import { FileText, Plus, X, Clock, CheckCircle2, AlertCircle, Truck, Camera, Shield, Loader2, ArrowRight, Package, MessageSquare, Send, Star, ImagePlus, Trash2, Users, FlaskConical } from 'lucide-react';
import { sendNotification } from '@/lib/notifications';
import { functionErrorMessage } from '@/lib/fnError';
import { useTyping } from '@/lib/useTyping';

type ContractStatus = Contract['status'];

const statusFlow: ContractStatus[] = ['negotiating', 'funded', 'dispatched', 'delivered', 'inspection', 'cleared'];
const statusLabels: Record<ContractStatus, string> = {
  negotiating: 'Negotiating',
  funded: 'Escrow Funded',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  inspection: 'Inspection',
  cleared: 'Cleared',
  disputed: 'Disputed',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

const statusColors: Record<ContractStatus, string> = {
  negotiating: 'bg-surface-3 text-text-subtle',
  funded: 'bg-primary-500/10 text-primary-600 dark:text-primary-400',
  dispatched: 'bg-accent-500/10 text-accent-600 dark:text-accent-400',
  delivered: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
  inspection: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
  cleared: 'bg-success-500/10 text-success-600 dark:text-success-400',
  disputed: 'bg-error-500/10 text-error-600 dark:text-error-400',
  refunded: 'bg-error-500/10 text-error-600 dark:text-error-400',
  cancelled: 'bg-surface-3 text-text-subtle',
};

export function ContractsPage() {
  const { profile } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Contract | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'cleared' | 'disputed'>('all');
  const [searchParams, setSearchParams] = useSearchParams();
  const [paymentBanner, setPaymentBanner] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const reference = searchParams.get('reference') || searchParams.get('trxref');
    if (!reference) return;

    (async () => {
      searchParams.delete('reference');
      searchParams.delete('trxref');
      setSearchParams(searchParams, { replace: true });

      const { data, error } = await supabase.functions.invoke('paystack-verify', { body: { reference } });
      if (error || data?.error) {
        setPaymentBanner({ ok: false, message: error ? await functionErrorMessage(error, 'Could not verify payment.') : data.error });
        return;
      }
      if (data.verified) {
        setPaymentBanner({ ok: true, message: data.alreadyProcessed ? 'This payment was already confirmed.' : 'Payment confirmed — escrow is now funded!' });
        fetchContracts();
      } else {
        setPaymentBanner({ ok: false, message: data.message || 'Payment was not completed — nothing was charged and no funds moved.' });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const openId = searchParams.get('open');
    if (openId && contracts.length > 0) {
      const match = contracts.find((c) => c.id === openId);
      if (match) {
        setSelected(match);
        searchParams.delete('open');
        setSearchParams(searchParams, { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contracts]);

  const fetchContracts = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('contracts')
      .select('*')
      .or(`buyer_id.eq.${profile.id},seller_id.eq.${profile.id}`)
      .order('created_at', { ascending: false });
    setContracts((data as Contract[]) || []);
    setLoading(false);
  }, [profile]);

  useEffect(() => { fetchContracts(); }, [fetchContracts]);

  const filtered = contracts.filter((c) => {
    if (filter === 'active') return !['cleared', 'cancelled'].includes(c.status);
    if (filter === 'cleared') return c.status === 'cleared';
    if (filter === 'disputed') return c.status === 'disputed';
    return true;
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Contracts</h1>
          <DrawnUnderline className="-mt-0.5" />
          <p className="mt-1 text-sm text-text-muted">Track every contract from escrow to payout</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-4 py-2.5 text-sm font-semibold text-text-muted transition-colors hover:bg-surface-3 hover:text-text"
        >
          <Plus size={18} /> Direct Contract
        </button>
      </div>
      <p className="mt-2 text-xs text-text-subtle">
        Most deals start from a listing or demand ticket on the Nexus Hub — use "Direct Contract" only if you already know exactly who you're dealing with.
      </p>

      {paymentBanner && (
        <div className={`mt-4 flex items-center justify-between rounded-xl border p-3 text-sm font-semibold ${
          paymentBanner.ok ? 'border-success-500/30 bg-success-500/10 text-success-700 dark:text-success-400' : 'border-error-500/30 bg-error-500/10 text-error-600 dark:text-error-500'
        }`}>
          <span>{paymentBanner.message}</span>
          <button onClick={() => setPaymentBanner(null)} className="text-text-subtle hover:text-text"><X size={16} /></button>
        </div>
      )}

      {/* Filter tabs */}
      <div className="mt-6 flex gap-2">
        {(['all', 'active', 'cleared', 'disputed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filter === f ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400' : 'text-text-muted hover:bg-surface-2'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Contract list */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 size={24} className="animate-spin text-primary-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
          <StarShape shape="coin" size={104} count={2200} />
          <p className="mt-2 text-sm font-semibold">No contracts yet</p>
          <p className="mt-1 max-w-xs text-xs text-text-muted">Create a contract to start an escrow-protected transaction.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((contract, i) => {
            const isSeller = contract.seller_id === profile?.id;
            return (
              <motion.button
                key={contract.id}
                initial={{ opacity: 0, x: -28 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                whileHover={{ x: 5, transition: { type: 'spring', stiffness: 400, damping: 26 } }}
                whileTap={{ scale: 0.99 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 5) * 0.06 }}
                onClick={() => setSelected(contract)}
                className="flex w-full items-center justify-between rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4 text-left transition-all hover:border-primary-500/30 hover:shadow-card"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-display text-sm font-bold">{contract.title}</p>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColors[contract.status]}`}>
                      {statusLabels[contract.status]}
                    </span>
                    {contract.is_sample && <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold-500/15 px-2 py-0.5 text-[10px] font-bold text-gold-600 dark:text-gold-400"><FlaskConical size={10} /> Sample</span>}
                    {contract.is_group && <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary-500/10 px-2 py-0.5 text-[10px] font-bold text-primary-600 dark:text-primary-400"><Users size={10} /> Group buy</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-text-subtle">
                    <span>{contract.commodity_type} · Grade {contract.grade}</span>
                    <span>{contract.quantity} {contract.unit}</span>
                    <span className={isSeller ? 'text-primary-600 dark:text-primary-400' : ''}>
                      {isSeller ? 'You are seller' : 'You are buyer'}
                    </span>
                  </div>
                  <LifecycleLine status={contract.status} className="mt-3 text-text" />
                </div>
                <div className="ml-4 text-right">
                  <p className="font-display text-base font-extrabold">
                    ₦{contract.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
                  </p>
                  <p className="text-xs text-text-subtle">
                    {new Date(contract.created_at).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Detail drawer */}
      <AnimatePresence>
        {selected && (
          <ContractDetail
            contract={selected}
            onClose={() => { setSelected(null); fetchContracts(); }}
          />
        )}
      </AnimatePresence>

      {/* Create modal */}
      <AnimatePresence>
        {showCreate && (
          <CreateContractModal
            onClose={() => { setShowCreate(false); fetchContracts(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ContractDetail({ contract, onClose }: { contract: Contract; onClose: () => void }) {
  const { profile } = useAuth();
  const [events, setEvents] = useState<ContractEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [sellerResponse, setSellerResponse] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [showResponse, setShowResponse] = useState(false);
  const navigate = useNavigate();
  const [proofPhotos, setProofPhotos] = useState<string[]>([]);
  const [proofNote, setProofNote] = useState('');
  const [proofUploading, setProofUploading] = useState(false);
  const [proofError, setProofError] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [showDispatchForm, setShowDispatchForm] = useState(false);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [payError, setPayError] = useState('');
  const [existingReview, setExistingReview] = useState<Review | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewLoaded, setReviewLoaded] = useState(false);

  const isSeller = contract.seller_id === profile?.id;
  const isBuyer = contract.buyer_id === profile?.id;

  const fetchEvents = useCallback(async () => {
    const { data } = await supabase
      .from('contract_events')
      .select('*')
      .eq('contract_id', contract.id)
      .order('created_at', { ascending: true });
    setEvents((data as ContractEvent[]) || []);
  }, [contract.id]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  useEffect(() => {
    if (contract.status !== 'cleared') { setReviewLoaded(true); return; }
    (async () => {
      const { data } = await supabase.from('reviews').select('*').eq('contract_id', contract.id).maybeSingle();
      setExistingReview(data || null);
      setReviewLoaded(true);
    })();
  }, [contract.id, contract.status]);

  const submitReview = async () => {
    if (!profile) return;
    setSubmittingReview(true);
    try {
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          contract_id: contract.id,
          reviewer_id: profile.id,
          reviewee_id: contract.seller_id,
          rating: reviewRating,
          comment: reviewComment.trim() || null,
        })
        .select()
        .single();
      if (error) throw error;
      setExistingReview(data);
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const logEvent = async (eventType: string, fromStatus: string, toStatus: string, note?: string) => {
    await supabase.from('contract_events').insert({
      contract_id: contract.id,
      actor_id: profile!.id,
      event_type: eventType,
      from_status: fromStatus,
      to_status: toStatus,
      note: note || null,
    });
  };

  const fundEscrow = async () => {
    if (!profile?.email) {
      setPayError('Your account is missing an email address — check Settings before funding escrow.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('paystack-init', {
        body: {
          contractId: contract.id,
          amount: contract.total_amount,
          email: profile.email,
          userId: profile.id,
          origin: window.location.origin,
        },
      });
      if (fnError) throw new Error(await functionErrorMessage(fnError, 'Payment initialization failed'));
      if (data?.error) throw new Error(data.error);

      if (data.demo) {
        // Demo mode — completed server-side (the client can no longer set
        // a contract to 'funded' directly; see migration 0009).
        const { data: fundData, error: fundError } = await supabase.functions.invoke('paystack-demo-fund', {
          body: { contractId: contract.id },
        });
        if (fundError) throw new Error(await functionErrorMessage(fundError, 'Could not fund escrow'));
        if (fundData?.error) throw new Error(fundData.error);
        await fetchEvents();
        onClose();
      } else {
        // Redirect to Paystack checkout
        window.location.href = data.authorization_url;
      }
    } catch (err) {
      console.error('Paystack init failed:', err);
      setPayError(err instanceof Error ? err.message : 'Payment failed to initialize.');
    }
  };

  const updateStatus = async (newStatus: ContractStatus, eventType: string, note?: string) => {
    setBusy(true);
    try {
      const updates: Record<string, unknown> = { status: newStatus };

      if (newStatus === 'dispatched') {
        if (driverName.trim()) updates.driver_name = driverName.trim();
        if (driverPhone.trim()) updates.driver_phone = driverPhone.trim();
      }
      if (newStatus === 'delivered') {
        updates.delivery_proof_uploaded_at = new Date().toISOString();
        updates.inspection_deadline = new Date(Date.now() + contract.inspection_window_hours * 3600 * 1000).toISOString();
      }
      if (newStatus === 'disputed') {
        updates.dispute_opened_at = new Date().toISOString();
        updates.dispute_status = 'open';
        updates.dispute_reason = disputeReason;
      }
      if (newStatus === 'cleared') {
        updates.cleared_at = new Date().toISOString();
        updates.cleared_by = 'buyer_approved';
      }

      const { error } = await supabase.from('contracts').update(updates).eq('id', contract.id);
      if (error) throw error;

      await logEvent(eventType, contract.status, newStatus, note);

      // Send email + in-app notification to the other party
      const otherPartyId = isSeller ? contract.buyer_id : contract.seller_id;
      const dashboardLink = `${window.location.origin}/dashboard/contracts`;

      const templateMap: Record<string, { template: string; data: Record<string, unknown> }> = {
        funded: {
          template: 'contract_funded',
          data: { title: contract.title, totalAmount: contract.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 }), dashboardLink, link: '/dashboard/contracts' },
        },
        dispatched: {
          template: 'contract_dispatched',
          data: { title: contract.title, dashboardLink, link: '/dashboard/contracts' },
        },
        inspection: {
          template: 'contract_inspection',
          data: { title: contract.title, hours: String(contract.inspection_window_hours), dashboardLink, link: '/dashboard/contracts' },
        },
        cleared: {
          template: 'contract_cleared',
          data: {
            title: contract.title,
            totalAmount: contract.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 }),
            fee: (contract.total_amount * contract.facilitation_fee_rate).toLocaleString('en-NG', { maximumFractionDigits: 0 }),
            released: (contract.total_amount - contract.total_amount * contract.facilitation_fee_rate).toLocaleString('en-NG', { maximumFractionDigits: 0 }),
            isSeller,
            dashboardLink,
            link: '/dashboard/contracts',
          },
        },
        disputed: {
          template: 'contract_disputed',
          data: { title: contract.title, isSeller, dashboardLink, link: '/dashboard/contracts' },
        },
      };

      const notif = templateMap[newStatus];
      if (notif && otherPartyId) {
        await sendNotification({
          userId: otherPartyId,
          template: notif.template,
          data: notif.data,
        });
      }

      // Credit score, seller-tier, and dispute-win side effects are now handled
      // by the on_contract_cleared DB trigger, so they fire identically whether
      // the buyer clicked Approve here or the 72-hour auto-release cron did it.

      await fetchEvents();
      onClose();
    } catch (err) {
      console.error('Failed to update contract:', err);
    } finally {
      setBusy(false);
    }
  };

  const handleDisputeResponse = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.from('contracts').update({
        dispute_seller_response: sellerResponse,
        dispute_seller_responded_at: new Date().toISOString(),
        dispute_status: 'seller_responded',
      }).eq('id', contract.id);
      if (error) throw error;
      await logEvent('dispute_response', contract.status, contract.status, 'Seller submitted counter-evidence');
      await fetchEvents();
      setShowResponse(false);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  const handleProofFiles = async (files: FileList | null) => {
    if (!files || !files.length || !profile) return;
    setProofUploading(true);
    setProofError('');
    try {
      for (const file of Array.from(files)) {
        const path = `${profile.id}/proof-${contract.id.slice(0, 8)}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from('listing-photos').upload(path, file);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('listing-photos').getPublicUrl(path);
        setProofPhotos((prev) => [...prev, data.publicUrl]);
      }
    } catch (err) {
      setProofError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setProofUploading(false);
    }
  };

  const handleUploadProof = async () => {
    setProofError('');
    if (proofPhotos.length < 2) {
      setProofError('Upload at least 2 photos of the delivered goods.');
      return;
    }
    if (proofNote.trim().length < 10) {
      setProofError('Add a short note on how delivery happened (at least 10 characters).');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from('contracts').update({
        delivery_proof_photos: [...contract.delivery_proof_photos, ...proofPhotos],
        delivery_note: proofNote.trim(),
        delivery_proof_uploaded_at: new Date().toISOString(),
        status: 'inspection',
        inspection_deadline: new Date(Date.now() + contract.inspection_window_hours * 3600 * 1000).toISOString(),
      }).eq('id', contract.id);
      if (error) throw error;
      await logEvent('delivery_proof', contract.status, 'inspection', `Delivery proof uploaded (${proofPhotos.length} photos)`);
      if (contract.buyer_id) {
        await sendNotification({
          userId: contract.buyer_id,
          template: 'contract_inspection',
          data: { title: contract.title, hours: String(contract.inspection_window_hours), dashboardLink: `${window.location.origin}/dashboard/contracts`, link: '/dashboard/contracts' },
        });
      }
      await fetchEvents();
      setShowUpload(false);
      setProofPhotos([]);
      setProofNote('');
      onClose();
    } catch (err) {
      console.error(err);
      setProofError(err instanceof Error ? err.message : 'Could not save delivery proof.');
    } finally {
      setBusy(false);
    }
  };

  const inspectionActive = contract.status === 'inspection' && contract.inspection_deadline;
  const timeRemaining = inspectionActive
    ? Math.max(0, new Date(contract.inspection_deadline!).getTime() - Date.now())
    : 0;
  const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60));
  const minutesRemaining = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));

  const fee = contract.total_amount * contract.facilitation_fee_rate;
  const sellerReceives = contract.total_amount - fee;

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/50"
      />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 250 }}
        className="fixed right-0 top-0 z-50 h-screen w-full max-w-xl overflow-y-auto border-l border-border bg-surface"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-6 py-4">
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColors[contract.status]}`}>
              {statusLabels[contract.status]}
            </span>
            <p className="text-xs text-text-subtle">#{contract.id.slice(0, 8)}</p>
            {contract.is_sample && <span className="flex items-center gap-1 rounded-full bg-gold-500/15 px-2 py-0.5 text-[10px] font-bold text-gold-600 dark:text-gold-400"><FlaskConical size={10} /> Sample</span>}
            {contract.is_group && <span className="flex items-center gap-1 rounded-full bg-primary-500/10 px-2 py-0.5 text-[10px] font-bold text-primary-600 dark:text-primary-400"><Users size={10} /> Group buy</span>}
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text"><X size={20} /></button>
        </div>

        <div className="relative p-6">
          {/* Cleared: a one-time coin burst settles beside the title */}
          {contract.status === 'cleared' && <StarShape shape="coin" from="burst" size={84} count={1800} className="absolute right-4 top-3" title="Contract cleared" />}
          {/* Title */}
          <h2 className={`font-display text-xl font-extrabold ${contract.status === 'cleared' ? 'pr-20' : ''}`}>{contract.title}</h2>
          <p className="mt-1 text-sm text-text-muted">
            {contract.commodity_type} · Grade {contract.grade} · {contract.quantity} {contract.unit}
          </p>

          {/* Financial summary */}
          <div className="mt-5 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-muted">Contract amount</span>
              <span className="font-bold">₦{contract.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-text-muted">Facilitation fee ({(contract.facilitation_fee_rate * 100).toFixed(1)}%)</span>
              <span className="font-semibold text-gold-600 dark:text-gold-400">₦{fee.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
            </div>
            <div className="mt-2 border-t border-border pt-2 flex items-center justify-between">
              <span className="text-sm font-medium text-text-muted">Seller receives</span>
              <span className="font-display text-lg font-extrabold">₦{sellerReceives.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
            </div>
          </div>

          {/* Progress tracker */}
          <div className="mt-6">
            <h3 className="font-display text-sm font-bold">Contract Progress</h3>
            <LifecycleLine status={contract.status} labels className="mt-3 text-text" />
          </div>


          {/* Driver / delivery contact */}
          {(contract.driver_name || contract.driver_phone) && (
            <div className="mt-5 rounded-2xl border border-accent-500/30 bg-accent-500/5 p-4">
              <div className="flex items-center gap-2">
                <Truck size={18} className="text-accent-600 dark:text-accent-400" />
                <span className="text-sm font-semibold text-accent-700 dark:text-accent-400">Delivery driver</span>
              </div>
              <p className="mt-1 text-sm">
                {contract.driver_name || 'Driver'}{contract.driver_phone ? ` — ${contract.driver_phone}` : ''}
              </p>
            </div>
          )}

          {/* Review — buyer rates the seller once cleared */}
          {contract.status === 'cleared' && reviewLoaded && isBuyer && (
            <div className="mt-5 rounded-2xl border border-border bg-surface-2 p-4">
              {existingReview ? (
                <>
                  <p className="text-sm font-semibold">Your review</p>
                  <div className="mt-1.5 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={16} className={n <= existingReview.rating ? 'fill-gold-500 text-gold-500' : 'text-border'} />
                    ))}
                  </div>
                  {existingReview.comment && <p className="mt-2 text-sm text-text-muted">{existingReview.comment}</p>}
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold">Rate this seller</p>
                  <div className="mt-2 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setReviewRating(n)}>
                        <Star size={22} className={n <= reviewRating ? 'fill-gold-500 text-gold-500' : 'text-border'} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="How was this deal? (optional)"
                    rows={2}
                    className="mt-2 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary-500"
                  />
                  <button
                    onClick={submitReview}
                    disabled={submittingReview}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                  >
                    {submittingReview ? <Loader2 size={14} className="animate-spin" /> : <Star size={14} />}
                    Submit Review
                  </button>
                </>
              )}
            </div>
          )}

          {/* Inspection countdown */}
          {inspectionActive && (
            <div className="mt-5 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-4">
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-gold-600 dark:text-gold-400" />
                <span className="text-sm font-semibold text-gold-700 dark:text-gold-400">Inspection Window Active</span>
              </div>
              <p className="mt-2 text-2xl font-display font-extrabold tabular-nums">
                {hoursRemaining}h {minutesRemaining}m remaining
              </p>
              <p className="mt-1 text-xs text-text-muted">
                The buyer has until {contract.inspection_deadline && new Date(contract.inspection_deadline).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })} to approve or dispute.
                If no action is taken, funds auto-clear to the seller.
              </p>
            </div>
          )}

          {/* Delivery proof */}
          {contract.delivery_proof_photos.length > 0 && (
            <div className="mt-5">
              <h3 className="font-display text-sm font-bold">Delivery Proof</h3>
              <p className="text-xs text-text-subtle">Uploaded {contract.delivery_proof_uploaded_at && new Date(contract.delivery_proof_uploaded_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              {contract.delivery_note && (
                <div className="mt-2 rounded-xl bg-surface-2 p-3">
                  <p className="text-xs font-semibold text-text-muted">Seller's delivery note</p>
                  <p className="mt-1 text-sm">{contract.delivery_note}</p>
                </div>
              )}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {contract.delivery_proof_photos.map((photo, i) => (
                  <a key={i} href={photo} target="_blank" rel="noopener noreferrer" className="aspect-square overflow-hidden rounded-lg border border-border">
                    <img src={photo} alt={`Proof ${i + 1}`} className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-6 space-y-2">
            {/* Buyer: Fund escrow */}
            {isBuyer && contract.status === 'negotiating' && (
              <button onClick={() => fundEscrow()} disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Shield size={16} />}
                Fund Escrow (₦{contract.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })})
              </button>
            )}

            {/* Seller: Mark dispatched */}
            {isSeller && contract.status === 'funded' && !showDispatchForm && (
              <button onClick={() => setShowDispatchForm(true)} disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 py-3 text-sm font-semibold text-white hover:bg-accent-700 disabled:opacity-50">
                <Truck size={16} /> Mark as Dispatched
              </button>
            )}
            {isSeller && contract.status === 'funded' && showDispatchForm && (
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="mb-2 text-xs font-semibold text-text-muted">Driver details (optional, shown to the buyer)</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    placeholder="Driver name"
                    className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary-500"
                  />
                  <input
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    placeholder="Driver phone"
                    className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary-500"
                  />
                </div>
                <button
                  onClick={() => { setShowDispatchForm(false); updateStatus('dispatched', 'dispatched', 'Goods dispatched'); }}
                  disabled={busy}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 py-3 text-sm font-semibold text-white hover:bg-accent-700 disabled:opacity-50"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Truck size={16} />}
                  Confirm Dispatch
                </button>
              </div>
            )}

            {/* Seller: Upload delivery proof */}
            {isSeller && (contract.status === 'dispatched' || contract.status === 'delivered') && contract.delivery_proof_photos.length === 0 && (
              <button onClick={() => setShowUpload(true)} disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                <Camera size={16} /> Upload Delivery Proof
              </button>
            )}

            {/* Buyer: sample cleared -> order in bulk */}
            {isBuyer && contract.is_sample && contract.status === 'cleared' && contract.listing_id && (
              <button onClick={() => navigate(`/dashboard/nexus-hub?listing=${contract.listing_id}`)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700">
                <Package size={16} /> Happy with the sample? Order in bulk
              </button>
            )}

            {/* Buyer: Approve delivery */}
            {isBuyer && contract.status === 'inspection' && (
              <button onClick={() => updateStatus('cleared', 'approved', 'Buyer confirmed receipt')} disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-success-600 py-3 text-sm font-semibold text-white hover:bg-success-700 disabled:opacity-50">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                I've Received It — Release Funds
              </button>
            )}

            {/* Buyer: Dispute */}
            {isBuyer && contract.status === 'inspection' && !showDispute && (
              <button onClick={() => setShowDispute(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-error-500/30 py-3 text-sm font-semibold text-error-600 hover:bg-error-500/5 dark:text-error-400">
                <AlertCircle size={16} /> Open Dispute
              </button>
            )}

            {/* Seller: Respond to dispute */}
            {isSeller && contract.status === 'disputed' && contract.dispute_status === 'open' && !showResponse && (
              <button onClick={() => setShowResponse(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700">
                <ArrowRight size={16} /> Submit Counter-Evidence
              </button>
            )}

            {/* Platform admin: resolve the dispute */}
            {profile?.is_platform_admin && contract.status === 'disputed' && (
              <AdminDisputeResolution contractId={contract.id} onResolved={() => { fetchEvents(); onClose(); }} />
            )}
          </div>

          {/* Payment error */}
          {payError && (
            <div className="mt-4 rounded-xl bg-error-500/10 p-3 text-sm text-error-600 dark:text-error-500">
              {payError}
            </div>
          )}

          {/* Dispute form */}
          {showDispute && (
            <div className="mt-4 rounded-xl border border-error-500/30 bg-error-500/5 p-4">
              <p className="text-sm font-semibold text-error-600 dark:text-error-400">Open a Dispute</p>
              <p className="mt-1 text-xs text-text-muted">This will freeze the inspection countdown. The seller will have 48 hours to respond with counter-evidence.</p>
              <textarea
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Describe the issue with the delivery..."
                rows={4}
                className="mt-3 w-full rounded-lg border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 px-3 py-2 text-sm outline-none focus:border-primary-500"
              />
              <div className="mt-3 flex gap-2">
                <button onClick={() => setShowDispute(false)} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text-muted hover:bg-surface-2">Cancel</button>
                <button
                  onClick={() => { if (disputeReason) updateStatus('disputed', 'dispute_opened', `Dispute: ${disputeReason}`); }}
                  disabled={busy || !disputeReason}
                  className="flex-1 rounded-lg bg-error-600 px-4 py-2 text-xs font-semibold text-white hover:bg-error-700 disabled:opacity-50">
                  {busy ? <Loader2 size={14} className="animate-spin" /> : null} Submit Dispute
                </button>
              </div>
            </div>
          )}

          {/* Seller dispute response form */}
          {showResponse && (
            <div className="mt-4 rounded-xl border border-primary-500/30 bg-primary-500/5 p-4">
              <p className="text-sm font-semibold text-primary-700 dark:text-primary-400">Counter-Evidence</p>
              <p className="mt-1 text-xs text-text-muted">Provide your response to the buyer's dispute. A human reviewer will assess both sides.</p>
              <textarea
                value={sellerResponse}
                onChange={(e) => setSellerResponse(e.target.value)}
                placeholder="Describe your evidence..."
                rows={4}
                className="mt-3 w-full rounded-lg border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 px-3 py-2 text-sm outline-none focus:border-primary-500"
              />
              <div className="mt-3 flex gap-2">
                <button onClick={() => setShowResponse(false)} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text-muted hover:bg-surface-2">Cancel</button>
                <button onClick={handleDisputeResponse} disabled={busy || !sellerResponse}
                  className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                  {busy ? <Loader2 size={14} className="animate-spin" /> : null} Submit Response
                </button>
              </div>
            </div>
          )}

          {/* Upload proof form */}
          {showUpload && (
            <div className="mt-4 rounded-xl border border-primary-500/30 bg-primary-500/5 p-4">
              <p className="text-sm font-semibold">Upload Delivery Proof</p>
              <p className="mt-1 text-xs text-text-muted">Upload at least 2 photos of the goods as delivered, and describe how delivery happened. The buyer sees both. This starts the {contract.inspection_window_hours}-hour inspection window.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {proofPhotos.map((url) => (
                  <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-border">
                    <img src={url} alt="Delivery proof" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => setProofPhotos((prev) => prev.filter((u) => u !== url))}
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white">
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
                <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-text-subtle hover:border-primary-500 hover:text-primary-500">
                  {proofUploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                  <span className="text-[10px] font-semibold">{proofUploading ? 'Uploading' : 'Add photo'}</span>
                  <input type="file" accept="image/*" multiple capture="environment" className="hidden" onChange={(e) => handleProofFiles(e.target.files)} disabled={proofUploading} />
                </label>
              </div>
              <p className="mt-1.5 text-[11px] text-text-subtle">{proofPhotos.length} of 2 minimum photos added</p>
              <textarea
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                placeholder="e.g. Delivered to the buyer's warehouse in Ibadan at 2pm by driver Musa, received by Mr. Ade."
                rows={3}
                className="mt-3 w-full rounded-lg border border-border/70 bg-surface/85 px-3 py-2 text-sm outline-none focus:border-primary-500"
              />
              {proofError && <p className="mt-2 text-xs text-error-500">{proofError}</p>}
              <div className="mt-3 flex gap-2">
                <button onClick={() => { setShowUpload(false); setProofError(''); }} className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text-muted hover:bg-surface-2">Cancel</button>
                <button onClick={handleUploadProof} disabled={busy || proofUploading || proofPhotos.length < 2 || proofNote.trim().length < 10}
                  className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />} Upload & Start Inspection
                </button>
              </div>
            </div>
          )}

          {/* Dispute info */}
          {contract.status === 'disputed' && (
            <div className="mt-5 rounded-2xl border border-error-500/30 bg-error-500/5 p-4">
              <div className="flex items-center gap-2">
                <AlertCircle size={18} className="text-error-600 dark:text-error-400" />
                <span className="text-sm font-semibold text-error-600 dark:text-error-400">Dispute Open</span>
              </div>
              <p className="mt-2 text-sm text-text-muted">{contract.dispute_reason}</p>
              {contract.dispute_seller_response && (
                <div className="mt-3 border-t border-error-500/20 pt-3">
                  <p className="text-xs font-semibold text-text-muted">Seller's Response:</p>
                  <p className="mt-1 text-sm text-text-muted">{contract.dispute_seller_response}</p>
                </div>
              )}
              <p className="mt-3 text-xs text-text-subtle">
                Status: {contract.dispute_status?.replace(/_/g, ' ') || 'open'}
                {!contract.dispute_seller_response && ' · Waiting for seller response (48h)'}
              </p>
            </div>
          )}

          {/* Messages */}
          <ContractMessages contractId={contract.id} otherPartyId={isSeller ? contract.buyer_id : contract.seller_id} />

          {/* Audit trail */}
          <div className="mt-6">
            <h3 className="font-display text-sm font-bold">Audit Trail</h3>
            <div className="mt-3 space-y-3">
              {events.length === 0 ? (
                <p className="text-xs text-text-subtle">No events recorded yet.</p>
              ) : (
                events.map((event, i) => (
                  <div key={event.id} className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400">
                      <span className="text-xs font-bold">{i + 1}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{event.note || event.event_type.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-text-subtle">
                        {new Date(event.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}

async function updateCreditScore(userId: string, eventType: string, delta: number, contractId: string, note: string) {
  // Insert credit score event
  await supabase.from('credit_score_events').insert({
    user_id: userId,
    contract_id: contractId,
    event_type: eventType,
    delta,
    note,
  });
  // Update profile credit score (capped at 100, min 0)
  const { data: profile } = await supabase.from('profiles').select('credit_score').eq('id', userId).maybeSingle();
  if (profile) {
    const newScore = Math.max(0, Math.min(100, profile.credit_score + delta));
    await supabase.from('profiles').update({ credit_score: newScore }).eq('id', userId);
  }
}

function AdminDisputeResolution({ contractId, onResolved }: { contractId: string; onResolved: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'refund_buyer' | 'release_seller' | null>(null);
  const [error, setError] = useState('');

  const resolve = async (action: 'refund_buyer' | 'release_seller') => {
    setBusy(action);
    setError('');
    try {
      const { data, error: fnError } = await supabase.functions.invoke('paystack-refund', {
        body: { contractId, action, note: note || undefined },
      });
      if (fnError) throw new Error(fnError.message || 'Failed to resolve dispute');
      if (data?.error) throw new Error(data.error);
      onResolved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve dispute.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-gold-500/30 bg-gold-500/5 p-4">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-gold-700 dark:text-gold-400">
        <Shield size={14} /> Platform Admin — Resolve Dispute
      </p>
      <p className="mt-1 text-xs text-text-muted">This is final — it either refunds the buyer via Paystack or releases escrow to the seller.</p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Resolution note (optional, shown to both parties)"
        rows={2}
        className="mt-2 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary-500"
      />
      {error && <p className="mt-2 text-xs text-error-500">{error}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          onClick={() => resolve('refund_buyer')}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-error-600 py-2.5 text-sm font-semibold text-white hover:bg-error-700 disabled:opacity-50"
        >
          {busy === 'refund_buyer' ? <Loader2 size={14} className="animate-spin" /> : null}
          Refund Buyer
        </button>
        <button
          onClick={() => resolve('release_seller')}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-success-600 py-2.5 text-sm font-semibold text-white hover:bg-success-700 disabled:opacity-50"
        >
          {busy === 'release_seller' ? <Loader2 size={14} className="animate-spin" /> : null}
          Release to Seller
        </button>
      </div>
    </div>
  );
}

function ContractMessages({ contractId, otherPartyId }: { contractId: string; otherPartyId: string }) {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const { someoneTyping, notifyTyping } = useTyping(contractId, profile?.id);
  const listRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true); // true = user is near the bottom, so keep following new messages

  useEffect(() => {
    const el = listRef.current;
    if (el && pinnedRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, someoneTyping]);

  const fetchMessages = useCallback(async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('contract_id', contractId)
      .order('created_at', { ascending: true });
    setMessages((data as Message[]) || []);
    setLoading(false);
  }, [contractId]);

  useEffect(() => {
    fetchMessages();

    // Realtime — new messages appear instantly for both parties
    const channel = supabase
      .channel(`contract-messages-${contractId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `contract_id=eq.${contractId}` },
        (payload) => {
          setMessages((prev) => (prev.some((m) => m.id === (payload.new as Message).id) ? prev : [...prev, payload.new as Message]));
        }
      )
      .subscribe();

    // Fallback poll in case Realtime isn't enabled on this project yet
    const interval = setInterval(fetchMessages, 8000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [fetchMessages, contractId]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setText('');
    pinnedRef.current = true;
    try {
      const { error } = await supabase.from('messages').insert({
        contract_id: contractId,
        sender_id: profile!.id,
        body,
      });
      if (error) throw error;

      // In-app notification only (no email) — keeps chat lightweight.
      await supabase.from('notifications').insert({
        user_id: otherPartyId,
        type: 'contract_message',
        title: 'New message on your contract',
        body: body.length > 100 ? body.slice(0, 100) + '…' : body,
        link: '/dashboard/contracts',
      });

      await fetchMessages();
    } catch (err) {
      console.error('Failed to send message:', err);
      setText(body);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-6">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold">
        <MessageSquare size={15} /> Messages
      </h3>
      <div className="mt-3 rounded-2xl border border-border bg-surface-2/50">
        <div
          ref={listRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          }}
          className="max-h-64 space-y-2.5 overflow-y-auto p-3.5"
        >
          {loading ? (
            <div className="flex h-16 items-center justify-center">
              <Loader2 size={16} className="animate-spin text-text-subtle" />
            </div>
          ) : messages.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-subtle">
              No messages yet — say hello to coordinate delivery details.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.sender_id === profile?.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                    mine ? 'bg-primary-600 text-white' : 'bg-surface text-text'
                  }`}>
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-text-subtle'}`}>
                      {new Date(m.created_at).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {someoneTyping && (
          <div className="flex items-center gap-2 px-3.5 pb-1 text-xs text-text-subtle">
            <span className="flex gap-0.5">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-subtle [animation-delay:300ms]" />
            </span>
            typing…
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-border p-2.5">
          <input
            value={text}
            onChange={(e) => { setText(e.target.value); notifyTyping(); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder="Type a message..."
            className="flex-1 rounded-lg border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 px-3 py-2 text-xs outline-none focus:border-primary-500"
          />
          <button
            onClick={handleSend}
            disabled={sending || !text.trim()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-40"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

function CreateContractModal({ onClose }: { onClose: () => void }) {
  const { profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [commodityType, setCommodityType] = useState('');
  const [grade, setGrade] = useState('A');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [unitPrice, setUnitPrice] = useState('');
  const [counterpartyEmail, setCounterpartyEmail] = useState('');

  const handleSubmit = async () => {
    setBusy(true);
    setError('');
    try {
      if (!title || !commodityType || !quantity || !unitPrice || !counterpartyEmail) {
        setError('Please fill in all fields.');
        setBusy(false);
        return;
      }

      const totalAmount = parseFloat(quantity) * parseFloat(unitPrice);

      // Find counterparty by email or username
      const { data: counterparty } = await supabase
        .from('profiles')
        .select('id')
        .or(`email.eq.${counterpartyEmail},username.eq.${counterpartyEmail}`)
        .maybeSingle();

      if (!counterparty) {
        setError('Counterparty not found. They need a VeloGrow account first.');
        setBusy(false);
        return;
      }

      const isSeller = profile!.role === 'seller';
      const sellerId = isSeller ? profile!.id : counterparty.id;
      const buyerId = isSeller ? counterparty.id : profile!.id;

      const { data: contract, error: insertError } = await supabase
        .from('contracts')
        .insert({
          buyer_id: buyerId,
          seller_id: sellerId,
          title,
          commodity_type: commodityType,
          grade,
          quantity: parseFloat(quantity),
          unit,
          unit_price: parseFloat(unitPrice),
          total_amount: totalAmount,
          status: 'negotiating',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Log initial event
      await supabase.from('contract_events').insert({
        contract_id: contract.id,
        actor_id: profile!.id,
        event_type: 'contract_created',
        to_status: 'negotiating',
        note: 'Contract created',
      });

      // Notify the counterparty
      const counterpartyId = isSeller ? buyerId : sellerId;
      const dashboardLink = `${window.location.origin}/dashboard/contracts`;
      await sendNotification({
        userId: counterpartyId,
        template: 'contract_created',
        data: {
          title,
          commodityType,
          grade,
          quantity,
          unit,
          totalAmount: (parseFloat(quantity) * parseFloat(unitPrice)).toLocaleString('en-NG', { maximumFractionDigits: 0 }),
          isSeller,
          dashboardLink,
          link: '/dashboard/contracts',
        },
      });

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create contract.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="fixed inset-0 bg-black/50" />
      <div className="flex min-h-full items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6 shadow-elevated"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Direct Contract</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text"><X size={20} /></button>
        </div>

        <p className="mt-2 text-xs text-text-muted">
          You are creating this contract as the {profile?.role === 'seller' ? 'Seller' : 'Buyer'}. Enter the counterparty's email or username.
        </p>

        <div className="mt-5 space-y-4">
          <FormField label="Contract title" value={title} onChange={setTitle} placeholder="e.g. Premium Maize — 500kg" />
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Commodity" value={commodityType} onChange={setCommodityType} placeholder="Maize" />
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">Grade</label>
              <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500">
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Quantity" value={quantity} onChange={setQuantity} placeholder="500" type="number" />
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">Unit</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500">
                <option value="kg">kg</option>
                <option value="tons">tons</option>
                <option value="bags">bags</option>
                <option value="crates">crates</option>
              </select>
            </div>
            <FormField label="Unit price (₦)" value={unitPrice} onChange={setUnitPrice} placeholder="900" type="number" />
          </div>
          <FormField label="Counterparty email/username" value={counterpartyEmail} onChange={setCounterpartyEmail} placeholder="buyer@email.com or username" />

          {quantity && unitPrice && (
            <div className="rounded-xl bg-surface-2 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Total contract amount</span>
                <span className="font-bold">₦{(parseFloat(quantity) * parseFloat(unitPrice)).toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-text-muted">Facilitation fee (5%)</span>
                <span className="font-semibold text-gold-600 dark:text-gold-400">₦{(parseFloat(quantity) * parseFloat(unitPrice) * 0.05).toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
              </div>
            </div>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-error-500">{error}</p>}

        <button onClick={handleSubmit} disabled={busy}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          Create Contract
        </button>
      </motion.div>
      </div>
    </div>
  );
}

function FormField({ label, value, onChange, placeholder, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-text-muted">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500"
      />
    </div>
  );
}
