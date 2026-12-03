import { useEffect, useState, useCallback, type KeyboardEvent } from 'react';
import { StarShape } from '@/components/motion/StarShape';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { functionErrorMessage } from '@/lib/fnError';
import { useAuth } from '@/context/AuthContext';
import { sendNotification } from '@/lib/notifications';
import type { Listing, DemandTicket, DemandQuote, Review, ListingPackage, GroupPoolSummary, PriceSummaryRow } from '@/lib/types';
import { PriceTrends } from '@/components/nexus/PriceTrends';
import { KineticText, WordsRise } from '@/components/motion/Kinetic';
import { NEXUS_BANNER_URL } from '@/lib/media';
import { Wheat, Pencil, RefreshCw, Hourglass, Infinity as InfinityIcon } from 'lucide-react';
import { Store, Plus, Search, Filter, Package, ShoppingBag, X, MapPin, Tag, Calendar, TrendingUp, Loader2, ImageOff, FileText, Send, Check, XCircle, Clock, ArrowRight, ImagePlus, Trash2, Layers, ListChecks, ChevronDown, Star, MessageCircle, ChevronLeft, ChevronRight, User, Sparkles, AlertCircle, Users, FlaskConical, Sprout, Leaf } from 'lucide-react';

type Tab = 'listings' | 'demands' | 'quotes' | 'prices';

export function NexusHubPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('listings');
  const [listings, setListings] = useState<Listing[]>([]);
  const [demands, setDemands] = useState<DemandTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [detailListing, setDetailListing] = useState<Listing | null>(null);
  const [detailDemand, setDetailDemand] = useState<DemandTicket | null>(null);
  const [search, setSearch] = useState('');
  const [commodityFilter, setCommodityFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [quoteModalTicket, setQuoteModalTicket] = useState<DemandTicket | null>(null);
  const [myQuoteTicketIds, setMyQuoteTicketIds] = useState<Set<string>>(new Set());
  const [searchParams, setSearchParams] = useSearchParams();
  const [promoNotice, setPromoNotice] = useState('');
  const [editListing, setEditListing] = useState<Listing | null>(null);

  const isSeller = profile?.role === 'seller';

  const fetchData = useCallback(async () => {
    setLoading(true);
    if (tab === 'listings') {
      const { data } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'active')
        .order('is_promoted', { ascending: false })
        .order('created_at', { ascending: false });
      const now = Date.now();
      setListings(((data as Listing[]) || []).filter((l) => !(l.listing_term === 'short' && l.status === 'active' && l.expires_at && new Date(l.expires_at).getTime() < now && l.seller_id !== profile?.id)));
    } else if (tab === 'demands') {
      const { data } = await supabase
        .from('demand_tickets')
        .select('*')
        .eq('status', 'open')
        .order('is_urgent', { ascending: false })
        .order('created_at', { ascending: false });
      setDemands((data as DemandTicket[]) || []);

      // For sellers, track which open tickets they've already quoted on
      // so the card can show "Quote submitted" instead of the button.
      if (profile?.role === 'seller') {
        const { data: myQuotes } = await supabase
          .from('demand_quotes')
          .select('demand_ticket_id')
          .eq('seller_id', profile.id);
        setMyQuoteTicketIds(new Set((myQuotes || []).map((q) => q.demand_ticket_id as string)));
      }
    }
    setLoading(false);
  }, [tab, profile]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // A search or commodity/region filter picked on one tab was hiding items on the other tab
  // (e.g. a commodity chosen on Listings hiding your Demands). Reset them when switching tabs.
  useEffect(() => { setSearch(''); setCommodityFilter('all'); setRegionFilter('all'); }, [tab]);

  // Coming back from Paystack after paying to promote a listing
  useEffect(() => {
    const reference = searchParams.get('reference') || searchParams.get('trxref');
    if (!reference) return;
    searchParams.delete('reference');
    searchParams.delete('trxref');
    setSearchParams(searchParams, { replace: true });

    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('paystack-verify', { body: { reference } });
        if (error) throw new Error(await functionErrorMessage(error, 'Could not verify payment'));
        if (data?.error) throw new Error(data.error);
        if (data?.verified) {
          setPromoNotice('Payment confirmed — your listing is now promoted for 7 days.');
          fetchData();
        } else {
          setPromoNotice(data?.message || 'Payment was not completed.');
        }
      } catch (err) {
        setPromoNotice(err instanceof Error ? err.message : 'Could not verify payment.');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Deep link: /dashboard/nexus-hub?listing=<id> opens that listing (used by "Order in bulk").
  useEffect(() => {
    const listingId = searchParams.get('listing');
    if (!listingId) return;
    (async () => {
      const { data } = await supabase.from('listings').select('*').eq('id', listingId).maybeSingle();
      if (data) setDetailListing(data as Listing);
      const next = new URLSearchParams(searchParams);
      next.delete('listing');
      setSearchParams(next, { replace: true });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Get unique commodities and regions for filters
  const commodities = tab === 'listings'
    ? [...new Set(listings.map((l) => l.commodity_type))]
    : [...new Set(demands.map((d) => d.commodity_type))];
  const regions = tab === 'listings'
    ? [...new Set(listings.map((l) => l.region).filter(Boolean) as string[])]
    : [...new Set(demands.map((d) => d.region).filter(Boolean) as string[])];

  const filteredListings = listings.filter((l) => {
    if (search && !l.title.toLowerCase().includes(search.toLowerCase()) && !l.commodity_type.toLowerCase().includes(search.toLowerCase())) return false;
    if (commodityFilter !== 'all' && l.commodity_type !== commodityFilter) return false;
    if (regionFilter !== 'all' && l.region !== regionFilter) return false;
    return true;
  });

  const filteredDemands = demands.filter((d) => {
    if (search && !d.commodity_type.toLowerCase().includes(search.toLowerCase())) return false;
    if (commodityFilter !== 'all' && d.commodity_type !== commodityFilter) return false;
    if (regionFilter !== 'all' && d.region !== regionFilter) return false;
    return true;
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {promoNotice && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-2 px-4 py-2.5 text-sm text-text-muted">
          <span>{promoNotice}</span>
          <button onClick={() => setPromoNotice('')} className="text-text-subtle hover:text-text">✕</button>
        </div>
      )}
      {/* Ambient banner image */}
      <div className="relative mb-5 h-24 overflow-hidden rounded-2xl border border-border/60 sm:h-28">
        <img
          src={NEXUS_BANNER_URL}
          alt=""
          aria-hidden="true"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/50 to-transparent" />
      </div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight"><KineticText text="Nexus Hub" /></h1>
          <p className="mt-1 text-sm text-text-muted">
            <WordsRise
              delay={0.45}
              text={isSeller ? 'Browse buyer demands and manage your listings' : 'Browse available stock and post your demands'}
            />
          </p>
        </div>
        {((tab === 'listings' && isSeller) || (tab === 'demands' && !isSeller)) && (
          <button
            onClick={() => setShowCreate(true)}
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:bg-primary-700 active:scale-95"
          >
            <Plus size={18} className="transition-transform duration-300 group-hover:rotate-90" />
            {tab === 'listings' ? 'New Listing' : 'New Demand'}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-6 grid grid-cols-4 gap-1 rounded-xl bg-surface-2 p-1">
        {([
          { key: 'listings', icon: <Package size={16} />, label: <><span className="hidden sm:inline">Seller </span>Listings</> },
          { key: 'demands', icon: <ShoppingBag size={16} />, label: <><span className="hidden sm:inline">Buyer </span>Demands</> },
          { key: 'quotes', icon: <FileText size={16} />, label: isSeller ? <><span className="hidden sm:inline">My </span>Quotes</> : <>Quotes<span className="hidden sm:inline"> Received</span></> },
          { key: 'prices', icon: <TrendingUp size={16} />, label: <>Prices</> },
        ] as { key: Tab; icon: JSX.Element; label: JSX.Element }[]).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-lg px-1 py-2.5 text-[11px] font-semibold transition-colors active:scale-[0.97] sm:flex-row sm:gap-2 sm:text-sm ${
              tab === t.key ? 'text-text' : 'text-text-muted hover:text-text'
            }`}
          >
            {tab === t.key && (
              <motion.span
                layoutId="hub-tab"
                className="absolute inset-0 rounded-lg bg-surface shadow-soft"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative flex flex-col items-center gap-1 sm:flex-row sm:gap-2">{t.icon} <span>{t.label}</span></span>
          </button>
        ))}
      </div>

      {/* Filters */}
      {(tab === 'listings' || tab === 'demands') && (
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by commodity or title..."
            className="w-full rounded-xl border border-border bg-surface-2 shadow-card transition-shadow duration-300 hover:shadow-elevated hover:border-primary-500/50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary-500"
          />
        </div>
        <div className="relative">
          <select
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="w-full appearance-none rounded-xl border border-border bg-surface-2 shadow-card transition-shadow duration-300 hover:shadow-elevated hover:border-primary-500/50 py-2.5 pl-3 pr-9 text-sm outline-none focus:border-primary-500"
          >
            <option value="all">All Commodities</option>
            {commodities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle" />
        </div>
        <div className="relative">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="w-full appearance-none rounded-xl border border-border bg-surface-2 shadow-card transition-shadow duration-300 hover:shadow-elevated hover:border-primary-500/50 py-2.5 pl-3 pr-9 text-sm outline-none focus:border-primary-500"
          >
            <option value="all">All Regions</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle" />
        </div>
      </div>
      )}

      {/* Content */}
      <div className="mt-6">
        {tab === 'prices' ? (
          <PriceTrends />
        ) : tab === 'quotes' ? (
          <QuotesPanel isSeller={isSeller} onContractCreated={fetchData} />
        ) : loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 size={24} className="animate-spin text-primary-500" />
          </div>
        ) : tab === 'listings' ? (
          filteredListings.length === 0 ? (
            <EmptyHubState type="listings" isSeller={isSeller} />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-3">
              {filteredListings.map((listing, i) => (
                <ListingCard key={listing.id} listing={listing} index={i} onOpen={() => setDetailListing(listing)} onEdit={() => setEditListing(listing)} currentUserId={profile?.id} currentUserEmail={profile?.email} onChanged={fetchData} />
              ))}
            </div>
          )
        ) : (
          filteredDemands.length === 0 ? (
            <EmptyHubState type="demands" isSeller={isSeller} />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
              {filteredDemands.map((demand, i) => (
                <DemandCard
                  key={demand.id}
                  demand={demand}
                  index={i}
                  isSeller={isSeller}
                  alreadyQuoted={myQuoteTicketIds.has(demand.id)}
                  onQuote={() => setQuoteModalTicket(demand)}
                  onOpen={() => setDetailDemand(demand)}
                  currentUserId={profile?.id}
                  onChanged={fetchData}
                />
              ))}
            </div>
          )
        )}
      </div>

      {/* Edit modal (owner changes an existing listing) */}
      <AnimatePresence>
        {editListing && (
          <PostModal defaultMode="selling" editing={editListing} onClose={() => { setEditListing(null); fetchData(); }} />
        )}
      </AnimatePresence>

      {/* Create modal */}
      <AnimatePresence>
        {showCreate && (
          <PostModal defaultMode={tab === 'listings' ? 'selling' : 'buying'} onClose={() => { setShowCreate(false); fetchData(); }} />
        )}
      </AnimatePresence>

      {/* Submit quote modal (seller responding to an open demand ticket) */}
      <AnimatePresence>
        {quoteModalTicket && (
          <QuoteModal
            ticket={quoteModalTicket}
            onClose={() => setQuoteModalTicket(null)}
            onSubmitted={() => { setQuoteModalTicket(null); fetchData(); }}
          />
        )}
      </AnimatePresence>

      {/* Listing detail — gallery, packages, seller, Message Seller */}
      <AnimatePresence>
        {detailListing && (
          <ListingDetailModal listing={detailListing} onClose={() => setDetailListing(null)} />
        )}
      </AnimatePresence>

      {/* Demand detail — reference photos, buyer info, Message Buyer */}
      <AnimatePresence>
        {detailDemand && (
          <DemandDetailModal
            demand={detailDemand}
            isSeller={isSeller}
            alreadyQuoted={myQuoteTicketIds.has(detailDemand.id)}
            onClose={() => setDetailDemand(null)}
            onQuote={() => { setQuoteModalTicket(detailDemand); setDetailDemand(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ListingCard({ listing, index, onOpen, onEdit, currentUserId, currentUserEmail, onChanged }: { listing: Listing; index: number; onOpen: () => void; onEdit?: () => void; currentUserId?: string; currentUserEmail?: string; onChanged?: () => void }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isOwn = currentUserId && listing.seller_id === currentUserId;
  const PROMOTE_PRICE = 2000; // ₦ per 7 days — TODO: adjust once pricing is finalized

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmingDelete) { setConfirmingDelete(true); return; }
    setDeleting(true);
    await supabase.from('listings').delete().eq('id', listing.id);
    onChanged?.();
  };

  const togglePromote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (promoting || !currentUserId) return;
    setPromoting(true);
    try {
      if (listing.is_promoted) {
        // Un-promoting early is free — no refund logic needed for that direction.
        await supabase.from('listings').update({ is_promoted: false, promoted_until: null }).eq('id', listing.id);
        onChanged?.();
        return;
      }
      const { data, error } = await supabase.functions.invoke('paystack-init', {
        body: {
          purpose: 'listing_promotion',
          listingId: listing.id,
          amount: PROMOTE_PRICE,
          email: currentUserEmail,
          userId: currentUserId,
          origin: window.location.origin,
        },
      });
      if (error) throw new Error(await functionErrorMessage(error, 'Could not start promotion'));
      if (data?.error) throw new Error(data.error);

      if (data.demo) {
        // No Paystack key configured on the backend — the security trigger would reject
        // a free flip anyway, so just tell the seller honestly rather than fake success.
        return;
      }

      window.location.href = data.authorization_url;
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not start promotion.');
    } finally {
      setPromoting(false);
    }
  };
  const photo = listing.photos?.[0];
  const daysLeft = listing.listing_term === 'short' && listing.expires_at ? Math.ceil((new Date(listing.expires_at).getTime() - Date.now()) / 86400000) : null;
  const expiringSoon = daysLeft !== null && daysLeft <= 5;

  const handleRenew = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setRenewing(true);
    await supabase.rpc('renew_listing', { p_listing_id: listing.id });
    setRenewing(false);
    onChanged?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-30px' }}
      whileHover={{ y: -3, transition: { type: 'spring', stiffness: 380, damping: 26 } }}
      whileTap={{ scale: 0.99 }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: Math.min(index % 6, 5) * 0.05 }}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border/70 bg-surface/85 shadow-card transition-shadow duration-300 hover:border-primary-500/40 hover:shadow-elevated"
    >
      {/* thumbnail — like a gig thumbnail: small, 16:11, name tag on top */}
      <div className="relative aspect-[16/11] overflow-hidden bg-surface-2">
        {photo && !photoFailed ? (
          <img src={photo} alt={listing.title} loading="lazy" onError={() => setPhotoFailed(true)} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white">
            <Wheat size={44} strokeWidth={1.2} className="absolute -right-3 -top-2 rotate-12 opacity-15" />
            <Wheat size={26} strokeWidth={1.6} className="text-primary-200" />
            <span className="mt-1 text-[11px] font-bold tracking-wide text-primary-100">{listing.commodity_type}</span>
            <span className="text-[9px] text-primary-200/70">No photo yet</span>
          </div>
        )}
        <span className="absolute left-2 top-2 max-w-[70%] truncate rounded-md bg-surface/90 px-1.5 py-0.5 text-[10px] font-semibold text-text backdrop-blur-sm">{listing.commodity_type}</span>
        {listing.status === 'claimed' && (
          <span className="absolute right-2 top-2 rounded-md bg-error-600 px-1.5 py-0.5 text-[10px] font-bold text-white">Sold out</span>
        )}
        <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
          {listing.is_promoted && <span className="flex items-center gap-0.5 rounded-md bg-gold-500 px-1.5 py-0.5 text-[9px] font-bold text-white"><Sparkles size={9} /> Promoted</span>}
          {listing.min_order_qty && listing.group_unit_price ? <span className="flex items-center gap-0.5 rounded-md bg-primary-600 px-1.5 py-0.5 text-[9px] font-bold text-white"><Users size={9} /> Group</span> : null}
          {(listing.farm_name || listing.harvest_date || listing.batch_code) && <span className="flex items-center gap-0.5 rounded-md bg-surface/90 px-1.5 py-0.5 text-[9px] font-bold text-primary-600 backdrop-blur-sm dark:text-primary-400"><Leaf size={9} /> Traceable</span>}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-2.5">
        <p className="flex items-center gap-1 text-[10px] text-text-subtle">
          {listing.region ? (<><MapPin size={10} /> <span className="truncate">{listing.region}</span></>) : <span>Nigeria</span>}
          <span className="ml-auto shrink-0 rounded bg-surface-3 px-1 py-px font-semibold text-text-muted">Grade {listing.grade}</span>
        </p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.15rem] text-[12px] font-semibold leading-snug">{listing.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-[10px] text-text-muted"><Package size={10} /> {listing.quantity} {listing.unit} available</p>

        {isOwn && (
          <p className={`mt-1.5 flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold ${expiringSoon ? 'bg-gold-500/15 text-gold-700 dark:text-gold-400' : 'bg-surface-2 text-text-muted'}`}>
            {listing.listing_term === 'short' ? <Hourglass size={10} /> : <InfinityIcon size={10} />}
            {listing.listing_term === 'short'
              ? (daysLeft !== null && daysLeft <= 0 ? 'Expires today' : `Perishable · ${daysLeft ?? listing.listing_days ?? 21}d left`)
              : 'Long-lasting · stays until sold'}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between border-t border-border/70 pt-2">
          <span className="text-[9px] font-semibold uppercase tracking-wide text-text-subtle">Starting at</span>
          <span className="font-display text-[13px] font-extrabold">₦{listing.price_per_unit.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
        </div>

        {isOwn && (
          <div className="mt-2 flex min-w-0 gap-1">
            {onEdit && (
              <button onClick={(e) => { e.stopPropagation(); onEdit(); }} title="Edit listing" className={`flex items-center justify-center gap-1 rounded-md border border-border px-1.5 py-1 text-[10px] font-semibold text-text-muted hover:bg-surface-2 ${listing.listing_term === 'short' ? '' : 'flex-1'}`}>
                <Pencil size={10} />{listing.listing_term === 'short' ? null : ' Edit'}
              </button>
            )}
            {listing.listing_term === 'short' && (
              <button onClick={handleRenew} disabled={renewing} title="Keep it up for 3 more weeks" className={`flex flex-1 items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-semibold disabled:opacity-60 ${expiringSoon ? 'border-gold-500/50 bg-gold-500/10 text-gold-700 dark:text-gold-400' : 'border-border text-text-muted hover:bg-surface-2'}`}>
                {renewing ? <Loader2 size={10} className="animate-spin" /> : <RefreshCw size={10} />} Renew
              </button>
            )}
            <button
              onClick={togglePromote}
              disabled={promoting}
              title={listing.is_promoted ? 'Promoted' : `Promote · ₦${PROMOTE_PRICE.toLocaleString('en-NG')}/7d`}
              className={`flex items-center justify-center rounded-md border px-1.5 py-1 text-[10px] font-semibold disabled:opacity-60 ${listing.is_promoted ? 'border-gold-500/40 bg-gold-500/10 text-gold-600 dark:text-gold-400' : 'border-border text-text-muted hover:bg-surface-2'}`}
            >
              <Sparkles size={10} />
            </button>
            <button
              onClick={handleDelete}
              onMouseLeave={() => setConfirmingDelete(false)}
              disabled={deleting}
              title="Delete listing"
              className={`flex items-center justify-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-semibold transition-colors disabled:opacity-60 ${confirmingDelete ? 'border-error-500/50 bg-error-500/10 text-error-500' : 'border-border text-text-subtle hover:border-error-500/40 hover:text-error-500'}`}
            >
              {deleting ? <Loader2 size={10} className="animate-spin" /> : <Trash2 size={10} />}
              {confirmingDelete ? 'Sure?' : ''}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function StarRating({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= Math.round(value) ? 'fill-gold-500 text-gold-500' : 'text-border'}
        />
      ))}
    </div>
  );
}

function ListingDetailModal({ listing, onClose }: { listing: Listing; onClose: () => void }) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [packages, setPackages] = useState<ListingPackage[]>([]);
  const [selectedPkg, setSelectedPkg] = useState<ListingPackage | null>(null);
  const [seller, setSeller] = useState<{ username: string; avatar_url: string | null; review_avg: number; review_count: number; seller_tier: string; credit_score: number } | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [messaging, setMessaging] = useState(false);
  const [error, setError] = useState('');

  const isOwnListing = profile?.id === listing.seller_id;
  const photos = listing.photos || [];

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [{ data: pkgs }, { data: sellerProfile }, { data: reviewRows }] = await Promise.all([
        supabase.from('listing_packages').select('*').eq('listing_id', listing.id).order('price', { ascending: true }),
        supabase.from('profiles').select('username, avatar_url, review_avg, review_count, seller_tier, credit_score').eq('id', listing.seller_id).maybeSingle(),
        supabase.from('reviews').select('*').eq('reviewee_id', listing.seller_id).order('created_at', { ascending: false }).limit(5),
      ]);
      setPackages(pkgs || []);
      setSelectedPkg((pkgs && pkgs[0]) || null);
      setSeller(sellerProfile || null);
      setReviews(reviewRows || []);
      setLoading(false);
    })();
  }, [listing.id, listing.seller_id]);

  const handleMessageSeller = async () => {
    if (!profile) return;
    setMessaging(true);
    setError('');
    try {
      // Reuse an existing open conversation for this listing instead of spawning duplicates
      const isSample = !!selectedPkg?.is_sample;
      const { data: existing } = await supabase
        .from('contracts')
        .select('id')
        .eq('listing_id', listing.id)
        .eq('buyer_id', profile.id)
        .eq('is_sample', isSample)
        .in('status', ['negotiating', 'funded', 'dispatched', 'delivered', 'inspection'])
        .limit(1)
        .maybeSingle();

      if (existing) {
        navigate(`/dashboard/contracts?open=${existing.id}`);
        onClose();
        return;
      }

      const qty = selectedPkg?.quantity || 1;
      const unitPrice = selectedPkg ? selectedPkg.price / qty : listing.price_per_unit;
      const unit = selectedPkg?.unit || listing.unit;
      const totalAmount = selectedPkg?.price ?? listing.price_per_unit * qty;

      const { data: contract, error: insertError } = await supabase
        .from('contracts')
        .insert({
          buyer_id: profile.id,
          seller_id: listing.seller_id,
          listing_id: listing.id,
          listing_package_id: selectedPkg?.id || null,
          title: isSample ? `Sample — ${listing.title}` : listing.title,
          is_sample: isSample,
          commodity_type: listing.commodity_type,
          grade: listing.grade,
          quantity: qty,
          unit,
          unit_price: unitPrice,
          total_amount: totalAmount,
          status: 'negotiating',
        })
        .select()
        .single();
      if (insertError) {
        if ((insertError as { code?: string }).code === '23505') {
          throw new Error('You already have a sample order on this listing. Once it is done you can order in bulk.');
        }
        throw insertError;
      }

      const { error: msgError } = await supabase.from('messages').insert({
        contract_id: contract.id,
        sender_id: profile.id,
        body: selectedPkg
          ? `Hi, I'd like to order the "${selectedPkg.name}" ${isSample ? 'sample ' : ''}package of "${listing.title}".`
          : `Hi, I'm interested in "${listing.title}".`,
      });

      if (msgError) throw new Error(msgError.message);

      await sendNotification({
        userId: listing.seller_id,
        template: 'general',
        data: {
          title: 'New buyer inquiry',
          message: `${profile.username} messaged you about "${listing.title}".`,
          actionLabel: 'View conversation',
          actionLink: '/dashboard/contracts',
        },
      });

      navigate(`/dashboard/contracts?open=${contract.id}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start conversation.');
    } finally {
      setMessaging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="fixed inset-0 bg-black/60" />
      <div className="flex min-h-full items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-elevated"
        >
          <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-surface/90 p-1.5 text-text-muted backdrop-blur-sm hover:text-text">
            <X size={18} />
          </button>

          {/* Image gallery */}
          <div className="relative aspect-[16/9] bg-surface-2">
            {photos.length > 0 ? (
              <>
                <img src={photos[photoIndex]} alt={listing.title} className="h-full w-full object-cover" />
                {photos.length > 1 && (
                  <>
                    <button
                      onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"
                    ><ChevronLeft size={18} /></button>
                    <button
                      onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"
                    ><ChevronRight size={18} /></button>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                      {photos.map((_, i) => (
                        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === photoIndex ? 'bg-white' : 'bg-white/40'}`} />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-text-subtle">
                <ImageOff size={40} />
              </div>
            )}
          </div>

          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold">{listing.title}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-text-muted">
                  <span className="flex items-center gap-1"><Tag size={12} /> Grade {listing.grade}</span>
                  <span className="flex items-center gap-1"><Package size={12} /> {listing.quantity} {listing.unit} available</span>
                  {listing.region && <span className="flex items-center gap-1"><MapPin size={12} /> {listing.region}</span>}
                </div>
              </div>
              {listing.status === 'claimed' && (
                <span className="shrink-0 rounded-full bg-error-600 px-3 py-1 text-xs font-bold text-white">Sold Out</span>
              )}
            </div>

            {listing.description && (
              <p className="mt-4 text-sm text-text-muted">{listing.description}</p>
            )}

            {listing.seo_tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {listing.seo_tags.map((t) => (
                  <span key={t} className="rounded-full bg-surface-3 px-2.5 py-1 text-xs font-semibold text-text-subtle">#{t}</span>
                ))}
              </div>
            )}

            {listing.requirements && (
              <div className="mt-4 rounded-xl bg-surface-2 p-3">
                <p className="text-xs font-semibold text-text-muted">What the seller needs from you</p>
                <p className="mt-1 text-sm">{listing.requirements}</p>
              </div>
            )}

            {/* Provenance */}
            {(listing.farm_name || listing.origin_location || listing.harvest_date || listing.batch_code) && (
              <div className="mt-4 rounded-xl border border-primary-500/20 bg-primary-500/5 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400"><Sprout size={13} /> Where this batch comes from</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  {listing.farm_name && <div><dt className="text-text-subtle">Farm / source</dt><dd className="font-semibold">{listing.farm_name}</dd></div>}
                  {listing.origin_location && <div><dt className="text-text-subtle">Origin</dt><dd className="font-semibold">{listing.origin_location}</dd></div>}
                  {listing.harvest_date && <div><dt className="text-text-subtle">Harvested</dt><dd className="font-semibold">{new Date(listing.harvest_date).toLocaleDateString('en-NG', { dateStyle: 'medium' })}</dd></div>}
                  {listing.batch_code && <div><dt className="text-text-subtle">Batch code</dt><dd className="font-semibold">{listing.batch_code}</dd></div>}
                </dl>
                <p className="mt-2 text-[10px] text-text-subtle">Declared by the seller. Check it against what arrives during inspection.</p>
              </div>
            )}

            {/* Group buying */}
            {!isOwnListing && listing.status === 'active' && listing.min_order_qty && listing.group_unit_price ? (
              <GroupBuyPanel listing={listing} onDone={onClose} />
            ) : null}

            {/* Packages */}
            {packages.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text-muted"><Layers size={13} /> Packages</p>
                <div className="space-y-2">
                  {packages.map((pkg) => (
                    <button
                      key={pkg.id}
                      onClick={() => setSelectedPkg(pkg)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${selectedPkg?.id === pkg.id ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-surface-2'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-semibold">
                          {pkg.name}
                          {pkg.is_sample && <span className="flex items-center gap-1 rounded-full bg-gold-500/15 px-2 py-0.5 text-[10px] font-bold text-gold-600 dark:text-gold-400"><FlaskConical size={10} /> Sample</span>}
                        </span>
                        <span className="font-display text-sm font-extrabold">₦{pkg.price.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-text-subtle">
                        {pkg.quantity && <span>{pkg.quantity} {pkg.unit}</span>}
                        {pkg.delivery_days && <span className="flex items-center gap-1"><Clock size={11} /> {pkg.delivery_days} day delivery</span>}
                      </div>
                      {pkg.description && <p className="mt-1.5 text-xs text-text-muted">{pkg.description}</p>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Seller info */}
            {seller && (
              <button
                onClick={() => { navigate(`/dashboard/sellers/${seller.username}`); onClose(); }}
                className="mt-5 flex w-full items-center justify-between rounded-xl bg-surface-2 p-3 text-left transition-colors hover:bg-surface-3"
              >
                <div className="flex items-center gap-3">
                  {seller.avatar_url ? (
                    <img src={seller.avatar_url} alt={seller.username} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-500/10 text-sm font-bold text-primary-600 dark:text-primary-400">
                      {seller.username[0]?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold">@{seller.username}</p>
                    <div className="flex items-center gap-1.5">
                      <StarRating value={seller.review_avg} />
                      <span className="text-xs text-text-subtle">
                        {seller.review_count > 0 ? `${seller.review_avg.toFixed(1)} (${seller.review_count})` : 'No reviews yet'}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-primary-500/10 px-2.5 py-1 text-xs font-semibold capitalize text-primary-600 dark:text-primary-400">
                  {seller.seller_tier}
                </span>
              </button>
            )}

            {reviews.length > 0 && (
              <div className="mt-4 space-y-2">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-border p-3">
                    <StarRating value={r.rating} size={12} />
                    <p className="mt-1 text-[11px] text-text-subtle">by <ReviewerName id={r.reviewer_id} /></p>
                    {r.comment && <p className="mt-1 text-xs text-text-muted">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}

            {error && <p className="mt-4 text-sm text-error-500">{error}</p>}

            {!isOwnListing && listing.status !== 'claimed' && (
              <button
                onClick={handleMessageSeller}
                disabled={messaging || loading}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {messaging ? <Loader2 size={16} className="animate-spin" /> : selectedPkg?.is_sample ? <FlaskConical size={16} /> : <MessageCircle size={16} />}
                {selectedPkg?.is_sample ? 'Order Sample' : 'Message Seller'}
              </button>
            )}
            {listing.status === 'claimed' && (
              <div className="mt-5 rounded-xl bg-surface-2 p-3 text-center text-sm text-text-muted">
                This listing is sold out.
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function DemandCard({ demand, index, isSeller, alreadyQuoted, onQuote, onOpen, currentUserId, onChanged }: {
  demand: DemandTicket; index: number; isSeller: boolean; alreadyQuoted: boolean; onQuote: () => void; onOpen: () => void;
  currentUserId?: string; onChanged?: () => void;
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isOwn = currentUserId && demand.buyer_id === currentUserId;
  const photo = demand.photos?.[0];

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmingDelete) { setConfirmingDelete(true); return; }
    setDeleting(true);
    await supabase.from('demand_tickets').delete().eq('id', demand.id);
    onChanged?.();
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 36, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-40px' }}
      whileHover={{ y: -5, transition: { type: 'spring', stiffness: 380, damping: 24 } }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: (index % 3) * 0.08 }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}
      className="cursor-pointer rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5 transition-all hover:shadow-card"
    >
      {photo && (
        <div className="-mx-5 -mt-5 mb-4 h-32 overflow-hidden rounded-t-2xl">
          <img src={photo} alt="Reference" loading="lazy" className="h-full w-full object-cover" />
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          {demand.is_urgent && (
            <span className="flex items-center gap-1 rounded-full bg-error-500/15 px-2 py-1 text-xs font-bold text-error-600 dark:text-error-400">
              <AlertCircle size={11} /> Urgent
            </span>
          )}
          <span className="rounded-full bg-accent-500/10 px-2.5 py-1 text-xs font-semibold text-accent-600 dark:text-accent-400">
            {demand.commodity_type}
          </span>
        </span>
        <span className="rounded-full bg-surface-3 px-2.5 py-1 text-xs font-semibold text-text-subtle">
          Grade {demand.grade}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-3 text-xs text-text-muted">
        <span className="flex items-center gap-1"><Package size={12} /> {demand.quantity} {demand.unit}</span>
        {demand.region && <span className="flex items-center gap-1"><MapPin size={12} /> {demand.region}</span>}
      </div>
      {demand.notes && <p className="mt-3 text-sm text-text-muted">{demand.notes}</p>}
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <div>
          {demand.target_price_per_unit ? (
            <>
              <p className="font-display text-lg font-extrabold">
                ₦{demand.target_price_per_unit.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
              </p>
              <p className="text-xs text-text-subtle">target per {demand.unit}</p>
            </>
          ) : (
            <p className="text-sm font-semibold text-text-muted">Open to offers</p>
          )}
        </div>
        {demand.timeline && (
          <span className="flex items-center gap-1 text-xs text-text-subtle">
            <Calendar size={12} /> {demand.timeline}
          </span>
        )}
      </div>
      {isSeller && (
        <button
          onClick={(e) => { e.stopPropagation(); onQuote(); }}
          disabled={alreadyQuoted}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
            alreadyQuoted
              ? 'cursor-not-allowed bg-surface-2 text-text-subtle'
              : 'bg-primary-600 text-white hover:bg-primary-700'
          }`}
        >
          {alreadyQuoted ? (
            <><Check size={16} /> Quote Submitted</>
          ) : (
            <><Send size={16} /> Submit Quote</>
          )}
        </button>
      )}
      {isOwn && (
        <button
          onClick={handleDelete}
          onMouseLeave={() => setConfirmingDelete(false)}
          disabled={deleting}
          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
            confirmingDelete ? 'border-error-500/50 bg-error-500/10 text-error-500' : 'border-border text-text-subtle hover:border-error-500/40 hover:text-error-500'
          }`}
        >
          {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
          {confirmingDelete ? 'Really delete this demand?' : 'Delete demand'}
        </button>
      )}
    </motion.div>
  );
}

function DemandDetailModal({ demand, isSeller, alreadyQuoted, onClose, onQuote }: {
  demand: DemandTicket; isSeller: boolean; alreadyQuoted: boolean; onClose: () => void; onQuote: () => void;
}) {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [buyer, setBuyer] = useState<{ username: string; avatar_url: string | null; review_avg: number; review_count: number } | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [messaging, setMessaging] = useState(false);
  const [error, setError] = useState('');

  const isOwnDemand = profile?.id === demand.buyer_id;
  const photos = demand.photos || [];

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('username, avatar_url, review_avg, review_count')
        .eq('id', demand.buyer_id)
        .maybeSingle();
      setBuyer(data || null);
    })();
  }, [demand.buyer_id]);

  const handleMessageBuyer = async () => {
    if (!profile) return;
    setMessaging(true);
    setError('');
    try {
      const { data: existing } = await supabase
        .from('contracts')
        .select('id')
        .eq('demand_ticket_id', demand.id)
        .eq('seller_id', profile.id)
        .in('status', ['negotiating', 'funded', 'dispatched', 'delivered', 'inspection'])
        .maybeSingle();

      if (existing) {
        navigate(`/dashboard/contracts?open=${existing.id}`);
        onClose();
        return;
      }

      const unitPrice = demand.target_price_per_unit || 0;
      const { data: contract, error: insertError } = await supabase
        .from('contracts')
        .insert({
          buyer_id: demand.buyer_id,
          seller_id: profile.id,
          demand_ticket_id: demand.id,
          title: `Grade ${demand.grade} ${demand.commodity_type} — ${demand.quantity}${demand.unit}`,
          commodity_type: demand.commodity_type,
          grade: demand.grade,
          quantity: demand.quantity,
          unit: demand.unit,
          unit_price: unitPrice,
          total_amount: unitPrice * demand.quantity,
          status: 'negotiating',
        })
        .select()
        .single();
      if (insertError) throw insertError;

      await supabase.from('messages').insert({
        contract_id: contract.id,
        sender_id: profile.id,
        body: `Hi, I can supply your demand for ${demand.commodity_type} (${demand.quantity}${demand.unit}). Let's talk details.`,
      });

      await supabase.from('notifications').insert({
        user_id: demand.buyer_id,
        type: 'contract',
        title: 'A seller reached out',
        body: `${profile.username} messaged you about your ${demand.commodity_type} demand.`,
        link: '/dashboard/contracts',
      });

      navigate(`/dashboard/contracts?open=${contract.id}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start conversation.');
    } finally {
      setMessaging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="fixed inset-0 bg-black/60" />
      <div className="flex min-h-full items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-elevated"
        >
          <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-surface/90 p-1.5 text-text-muted backdrop-blur-sm hover:text-text">
            <X size={18} />
          </button>

          {photos.length > 0 && (
            <div className="relative aspect-[16/9] bg-surface-2">
              <img src={photos[photoIndex]} alt="Reference" className="h-full w-full object-cover" />
              {photos.length > 1 && (
                <>
                  <button onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"><ChevronLeft size={18} /></button>
                  <button onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70"><ChevronRight size={18} /></button>
                </>
              )}
            </div>
          )}

          <div className="p-6">
            <h2 className="font-display text-xl font-extrabold">
              Grade {demand.grade} {demand.commodity_type} — {demand.quantity}{demand.unit}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-text-muted">
              <span className="flex items-center gap-1"><Package size={12} /> {demand.quantity} {demand.unit} needed</span>
              {demand.region && <span className="flex items-center gap-1"><MapPin size={12} /> {demand.region}</span>}
              {demand.timeline && <span className="flex items-center gap-1"><Calendar size={12} /> {demand.timeline}</span>}
            </div>

            <div className="mt-4">
              {demand.target_price_per_unit ? (
                <p className="font-display text-lg font-extrabold">
                  ₦{demand.target_price_per_unit.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
                  <span className="ml-1 text-xs font-normal text-text-subtle">target per {demand.unit}</span>
                </p>
              ) : (
                <p className="text-sm font-semibold text-text-muted">Open to offers</p>
              )}
            </div>

            {demand.notes && (
              <div className="mt-4 rounded-xl bg-surface-2 p-3">
                <p className="text-xs font-semibold text-text-muted">Buyer's notes</p>
                <p className="mt-1 text-sm">{demand.notes}</p>
              </div>
            )}

            {buyer && (
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-surface-2 p-3">
                {buyer.avatar_url ? (
                  <img src={buyer.avatar_url} alt={buyer.username} className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-500/10 text-sm font-bold text-accent-600 dark:text-accent-400">
                    {buyer.username[0]?.toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">@{buyer.username}</p>
                  <p className="text-xs text-text-subtle">Buyer</p>
                </div>
              </div>
            )}

            {error && <p className="mt-4 text-sm text-error-500">{error}</p>}

            {isSeller && !isOwnDemand && (
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  onClick={handleMessageBuyer}
                  disabled={messaging}
                  className="flex items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  {messaging ? <Loader2 size={16} className="animate-spin" /> : <MessageCircle size={16} />}
                  Message Buyer
                </button>
                <button
                  onClick={onQuote}
                  disabled={alreadyQuoted}
                  className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-colors ${
                    alreadyQuoted ? 'cursor-not-allowed bg-surface-2 text-text-subtle' : 'bg-surface-2 text-text hover:bg-surface-3'
                  }`}
                >
                  {alreadyQuoted ? <><Check size={16} /> Quoted</> : <><Send size={16} /> Submit Quote</>}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function GroupBuyPanel({ listing, onDone }: { listing: Listing; onDone: () => void }) {
  const navigate = useNavigate();
  const [pool, setPool] = useState<GroupPoolSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const target = Number(listing.min_order_qty);
  const price = Number(listing.group_unit_price);

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('get_group_pool', { p_listing_id: listing.id });
    setPool((data as GroupPoolSummary | null) || null);
    setLoading(false);
  }, [listing.id]);

  useEffect(() => { load(); }, [load]);

  const total = pool ? Number(pool.total_qty) : 0;
  const pct = Math.min(100, (total / target) * 100);
  const daysLeft = pool ? Math.max(0, Math.ceil((new Date(pool.expires_at).getTime() - Date.now()) / 86400000)) : 7;

  const join = async () => {
    setError('');
    const n = parseFloat(qty);
    if (!n || n <= 0) { setError('Enter how much you want.'); return; }
    setBusy(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('join_group_pool', { p_listing_id: listing.id, p_quantity: n });
      if (rpcError) throw rpcError;
      if ((data as { status: string }).status === 'filled') {
        navigate('/dashboard/contracts');
        onDone();
        return;
      }
      setQty('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join the group buy.');
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    setBusy(true);
    await supabase.rpc('leave_group_pool', { p_listing_id: listing.id });
    await load();
    setBusy(false);
  };

  return (
    <div className="mt-4 rounded-xl border border-border bg-surface-2 p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-text-muted"><Users size={13} /> Group buy — small orders, bulk price</p>
      <p className="mt-1 text-xs text-text-muted">
        The seller needs <strong>{target.toLocaleString()} {listing.unit}</strong> minimum. Join with a smaller amount at{' '}
        <strong>₦{price.toLocaleString('en-NG', { maximumFractionDigits: 0 })}/{listing.unit}</strong>. When the group reaches the minimum, everyone gets their own contract and funds their own escrow.
      </p>
      {loading ? (
        <Loader2 size={16} className="mt-3 animate-spin text-primary-500" />
      ) : (
        <>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-text-subtle">
            {total.toLocaleString()} of {target.toLocaleString()} {listing.unit} joined
            {pool ? ` · ${pool.buyers} buyer${pool.buyers === 1 ? '' : 's'} · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left` : ' · be the first to start this pool'}
          </p>
          {pool?.my_quantity ? (
            <div className="mt-3 flex items-center justify-between rounded-lg bg-primary-500/10 px-3 py-2 text-xs">
              <span className="font-semibold text-primary-600 dark:text-primary-400">You're in with {Number(pool.my_quantity).toLocaleString()} {listing.unit}</span>
              <button onClick={leave} disabled={busy} className="font-semibold text-text-muted hover:text-error-500 disabled:opacity-50">Leave</button>
            </div>
          ) : null}
          <div className="mt-3 flex gap-2">
            <input
              type="number"
              min="0"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder={`Your quantity (${listing.unit})`}
              className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary-500"
            />
            <button onClick={join} disabled={busy} className="rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
              {busy ? <Loader2 size={14} className="animate-spin" /> : pool?.my_quantity ? 'Update' : 'Join'}
            </button>
          </div>
        </>
      )}
      {error && <p className="mt-2 text-xs text-error-500">{error}</p>}
    </div>
  );
}

function EmptyHubState({ type, isSeller }: { type: 'listings' | 'demands'; isSeller: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
      <StarShape shape={type === 'listings' ? 'wheat' : 'growth'} size={104} count={2200} />
      <p className="mt-2 text-sm font-semibold">
        {type === 'listings' ? 'No seller listings yet' : 'No buyer demands yet'}
      </p>
      <p className="mt-1 max-w-xs text-xs text-text-muted">
        {isSeller
          ? type === 'listings' ? 'Be the first to post available stock on the Nexus Hub.' : 'No buyer demands right now. Check back soon.'
          : type === 'demands' ? 'Be the first to post a demand ticket.' : 'No listings available yet. Check back soon.'}
      </p>
    </div>
  );
}

// ===== Unified Post form — one flow, toggle between selling and buying =====

type DraftPackage = {
  key: string;
  name: string;
  description: string;
  price: string;
  unit: string;
  quantity: string;
  delivery_days: string;
  is_sample: boolean;
};

function newDraftPackage(): DraftPackage {
  return {
    key: Math.random().toString(36).slice(2),
    name: '',
    description: '',
    price: '',
    unit: 'kg',
    quantity: '',
    delivery_days: '',
    is_sample: false,
  };
}

function PostModal({ defaultMode, onClose, editing }: { defaultMode: 'selling' | 'buying'; onClose: () => void; editing?: Listing }) {
  const { profile } = useAuth();
  const mode = defaultMode; // fixed by which button opened this — no in-modal switching anymore
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Shared fields
  const [commodityType, setCommodityType] = useState(editing?.commodity_type ?? '');
  const [grade, setGrade] = useState(editing?.grade ?? 'A');
  const [quantity, setQuantity] = useState(editing ? String(editing.quantity) : '');
  const [unit, setUnit] = useState(editing?.unit ?? 'kg');
  const [region, setRegion] = useState(editing?.region ?? '');
  const [timeline, setTimeline] = useState(editing?.timeline ?? '');
  const [photos, setPhotos] = useState<string[]>(editing?.photos ?? []);

  // Selling-only
  const [description, setDescription] = useState(editing?.description ?? '');
  const [packaging, setPackaging] = useState(editing?.packaging ?? '');
  const [requirements, setRequirements] = useState(editing?.requirements ?? '');
  const [tagInput, setTagInput] = useState('');
  const [seoTags, setSeoTags] = useState<string[]>(editing?.seo_tags ?? []);
  const [packages, setPackages] = useState<DraftPackage[]>([newDraftPackage()]);

  // Selling-only: provenance, group buying, market guide
  const [farmName, setFarmName] = useState(editing?.farm_name ?? '');
  const [originLocation, setOriginLocation] = useState(editing?.origin_location ?? '');
  const [harvestDate, setHarvestDate] = useState(editing?.harvest_date ?? '');
  const [batchCode, setBatchCode] = useState(editing?.batch_code ?? '');
  const [minOrderQty, setMinOrderQty] = useState(editing?.min_order_qty != null ? String(editing.min_order_qty) : '');
  const [groupPrice, setGroupPrice] = useState(editing?.group_unit_price != null ? String(editing.group_unit_price) : '');
  const [marketRows, setMarketRows] = useState<PriceSummaryRow[]>([]);

  // How long a selling listing stays up: short-term is removed after 3 weeks if unclaimed; long-term stays until claimed
  const [term, setTerm] = useState<'short' | 'long'>(editing?.listing_term ?? 'short');
  // Perishable listings expire after this many days if nobody claims them (7, 14, 21 or 30).
  const [listingDays, setListingDays] = useState<number>(editing?.listing_days ?? 21);

  // Editing: load this listing's packages so they can be changed
  useEffect(() => {
    if (!editing) return;
    supabase.from('listing_packages').select('*').eq('listing_id', editing.id).order('sort_order', { ascending: true }).then(({ data }) => {
      const rows = (data as ListingPackage[]) || [];
      if (rows.length) {
        setPackages(rows.map((r) => ({ ...newDraftPackage(), name: r.name, description: r.description ?? '', price: String(r.price), unit: r.unit, quantity: r.quantity != null ? String(r.quantity) : '', delivery_days: r.delivery_days != null ? String(r.delivery_days) : '', is_sample: r.is_sample })));
      }
    });
  }, [editing]);

  // Buying-only
  const [targetPrice, setTargetPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);

  // Fair-price hint: what similar listings are asking right now (aggregate, anonymous).
  useEffect(() => {
    if (mode !== 'selling' || commodityType.trim().length < 3) { setMarketRows([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('market_price_summary', { p_commodity: commodityType.trim(), p_days: 90 });
      setMarketRows(((data as PriceSummaryRow[]) || []).slice(0, 3));
    }, 500);
    return () => clearTimeout(t);
  }, [commodityType, mode]);

  const addTag = () => {
    const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (clean && !seoTags.includes(clean)) setSeoTags((prev) => [...prev, clean]);
    setTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || !files.length || !profile) return;
    setUploading(true);
    setError('');
    try {
      for (const file of Array.from(files)) {
        const path = `${profile.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from('listing-photos').upload(path, file);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('listing-photos').getPublicUrl(path);
        setPhotos((prev) => [...prev, data.publicUrl]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const updatePackage = (key: string, patch: Partial<DraftPackage>) => {
    setPackages((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  };

  const removePackage = (key: string) => {
    setPackages((prev) => (prev.length > 1 ? prev.filter((p) => p.key !== key) : prev));
  };

  const autoTitle = () => `Grade ${grade} ${commodityType || 'Commodity'} — ${quantity || '?'}${unit}`;

  const handleSubmit = async () => {
    setError('');
    if (!commodityType || !quantity) {
      setError('Commodity type and quantity are required.');
      return;
    }

    if (mode === 'selling') {
      const validPackages = packages.filter((p) => p.name.trim() && p.price.trim());
      if (validPackages.length === 0) {
        setError('Add at least one package with a name and price.');
        return;
      }
      const minPrice = Math.min(...validPackages.map((p) => parseFloat(p.price) || Infinity));
      if ((minOrderQty && !groupPrice) || (!minOrderQty && groupPrice)) {
        setError('For group buying, fill in both the minimum order and the group price (or leave both empty).');
        return;
      }

      setBusy(true);
      try {
        if (editing) {
          const editFields = {
            title: autoTitle(), commodity_type: commodityType, grade, quantity: parseFloat(quantity), unit, price_per_unit: minPrice,
            packaging: packaging || null, timeline: timeline || null, region: region || null, photos, description: description || null,
            requirements: requirements || null, farm_name: farmName.trim() || null, origin_location: originLocation.trim() || null,
            harvest_date: harvestDate || null, batch_code: batchCode.trim() || null,
            min_order_qty: minOrderQty ? parseFloat(minOrderQty) : null, group_unit_price: groupPrice ? parseFloat(groupPrice) : null,
            seo_tags: seoTags, listing_term: term, listing_days: listingDays,
          };
          let { error: updateError } = await supabase.from('listings').update(editFields).eq('id', editing.id);
          if (updateError && /listing_term/i.test(updateError.message)) {
            const { listing_term: _ignored, ...withoutTerm } = editFields;
            void _ignored;
            ({ error: updateError } = await supabase.from('listings').update(withoutTerm).eq('id', editing.id));
          }
          if (updateError) throw updateError;
          const { error: clearError } = await supabase.from('listing_packages').delete().eq('listing_id', editing.id);
          if (clearError) throw clearError;
          const { error: pkgUpdateError } = await supabase.from('listing_packages').insert(validPackages.map((p, i) => ({
            listing_id: editing.id, name: p.name, description: p.description || null, price: parseFloat(p.price), unit: p.unit,
            quantity: p.quantity ? parseFloat(p.quantity) : null, delivery_days: p.delivery_days ? parseInt(p.delivery_days, 10) : null,
            is_sample: p.is_sample, sort_order: i,
          })));
          if (pkgUpdateError) throw pkgUpdateError;
          onClose();
          return;
        }
        const newFields = {
            seller_id: profile!.id,
            title: autoTitle(),
            commodity_type: commodityType,
            grade,
            quantity: parseFloat(quantity),
            unit,
            price_per_unit: minPrice,
            packaging: packaging || null,
            timeline: timeline || null,
            region: region || null,
            photos,
            description: description || null,
            requirements: requirements || null,
            farm_name: farmName.trim() || null,
            origin_location: originLocation.trim() || null,
            harvest_date: harvestDate || null,
            batch_code: batchCode.trim() || null,
            min_order_qty: minOrderQty ? parseFloat(minOrderQty) : null,
            group_unit_price: groupPrice ? parseFloat(groupPrice) : null,
            seo_tags: seoTags,
            listing_term: term,
            listing_days: listingDays,
            status: 'active' as const,
          };
        let { data: listing, error: insertError } = await supabase.from('listings').insert(newFields).select().single();
        if (insertError && /listing_term/i.test(insertError.message)) {
          // database migration 0018 not applied yet: publish without the term rather than fail
          const { listing_term: _ignored, ...withoutTerm } = newFields;
          void _ignored;
          ({ data: listing, error: insertError } = await supabase.from('listings').insert(withoutTerm).select().single());
        }
        if (insertError) throw insertError;

        const packageRows = validPackages.map((p, i) => ({
          listing_id: listing.id,
          name: p.name,
          description: p.description || null,
          price: parseFloat(p.price),
          unit: p.unit,
          quantity: p.quantity ? parseFloat(p.quantity) : null,
          delivery_days: p.delivery_days ? parseInt(p.delivery_days, 10) : null,
          is_sample: p.is_sample,
          sort_order: i,
        }));
        const { error: pkgError } = await supabase.from('listing_packages').insert(packageRows);
        if (pkgError) throw pkgError;

        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to publish listing. Please try again.');
      } finally {
        setBusy(false);
      }
    } else {
      setBusy(true);
      try {
        const { error: insertError } = await supabase.from('demand_tickets').insert({
          buyer_id: profile!.id,
          commodity_type: commodityType,
          grade,
          quantity: parseFloat(quantity),
          unit,
          target_price_per_unit: targetPrice ? parseFloat(targetPrice) : null,
          timeline: timeline || null,
          region: region || null,
          notes: notes || null,
          photos,
          status: 'open',
          is_urgent: isUrgent,
        });
        if (insertError) throw insertError;
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create. Please try again.');
      } finally {
        setBusy(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60"
      />
      <div className="flex min-h-full items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-elevated"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">{mode === 'selling' ? (editing ? 'Edit Listing' : 'New Listing') : 'New Demand'}</h2>
            <button onClick={onClose} className="text-text-muted hover:text-text"><X size={20} /></button>
          </div>

          <div className="mt-5 space-y-4">
            {/* Shared fields */}
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Commodity type" value={commodityType} onChange={setCommodityType} placeholder="e.g. Maize" />
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">Grade</label>
                <select value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500">
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                  <option value="C">Grade C</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <FormField label={mode === 'selling' ? 'Total stock' : 'Quantity needed'} value={quantity} onChange={setQuantity} placeholder="500" type="number" />
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">Unit</label>
                <select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500">
                  <option value="kg">kg</option>
                  <option value="tons">tons</option>
                  <option value="bags">bags</option>
                  <option value="crates">crates</option>
                </select>
              </div>
              {mode === 'selling' ? (
                <FormField label="Packaging" value={packaging} onChange={setPackaging} placeholder="e.g. 50kg bags" />
              ) : (
                <FormField label="Target price" value={targetPrice} onChange={setTargetPrice} placeholder="optional" type="number" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Region" value={region} onChange={setRegion} placeholder="e.g. Oyo State" />
              <FormField label="Timeline" value={timeline} onChange={setTimeline} placeholder="e.g. 2 weeks" />
            </div>

            {mode === 'selling' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">What kind of produce is this?</label>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { key: 'short' as const, icon: Hourglass, title: 'Perishable', desc: 'Tomatoes, leafy vegetables, fresh fruit, fish. It expires after the days you choose if nobody claims it. You get a reminder 3 days before.' },
                    { key: 'long' as const, icon: InfinityIcon, title: 'Long-lasting', desc: 'Rice, beans, garri, maize, cocoa, sesame. It stays up until it is claimed or sold out. You can edit it any time.' },
                  ]).map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setTerm(o.key)}
                      aria-pressed={term === o.key}
                      className={`rounded-xl border p-3 text-left transition-all duration-300 ${term === o.key ? 'border-primary-500/60 bg-primary-500/10 shadow-glow' : 'border-border bg-surface-2 hover:border-primary-500/30'}`}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-bold"><o.icon size={14} /> {o.title}{term === o.key && <Check size={13} className="ml-auto text-primary-600 dark:text-primary-400" />}</span>
                      <span className="mt-1 block text-[11px] leading-snug text-text-muted">{o.desc}</span>
                    </button>
                  ))}
                </div>
                {term === 'short' && (
                  <div className="mt-3">
                    <label className="mb-1.5 block text-xs font-semibold text-text-muted">Let it expire after</label>
                    <div className="flex flex-wrap gap-2">
                      {[7, 14, 21, 30].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setListingDays(d)}
                          aria-pressed={listingDays === d}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${listingDays === d ? 'border-primary-500/60 bg-primary-500/10 text-primary-700 dark:text-primary-400' : 'border-border text-text-muted hover:bg-surface-2'}`}
                        >
                          {d} days
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-text-subtle">If nobody claims it by then, the listing is removed. You can renew it from its card.</p>
                  </div>
                )}
              </div>
            )}

            {mode === 'selling' ? (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-muted">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell buyers what makes this stock stand out — sourcing, storage, quality checks..."
                    rows={3}
                    className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-muted">Requirements from buyer</label>
                  <textarea
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="e.g. Buyer must arrange own logistics from Oyo depot."
                    rows={2}
                    className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-text-muted">SEO tags</label>
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 py-2.5">
                    {seoTags.map((t) => (
                      <span key={t} className="flex items-center gap-1 rounded-full bg-primary-500/10 px-2.5 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">
                        #{t}
                        <button type="button" onClick={() => setSeoTags((prev) => prev.filter((x) => x !== t))} className="hover:text-error-500">
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      onBlur={addTag}
                      placeholder={seoTags.length === 0 ? 'organic, non-gmo — press Enter to add' : 'add another...'}
                      className="min-w-[140px] flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-subtle"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional requirements..."
                  rows={3}
                  className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500"
                />
              </div>
            )}

            {mode === 'selling' && (
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text-muted"><Sprout size={13} /> Traceability <span className="font-normal text-text-subtle">(optional — builds buyer trust)</span></p>
                <div className="grid grid-cols-2 gap-2">
                  <FormField label="Farm / source name" value={farmName} onChange={setFarmName} placeholder="e.g. Adeyemi Farms" />
                  <FormField label="Origin (town / LGA)" value={originLocation} onChange={setOriginLocation} placeholder="e.g. Saki, Oyo" />
                  <FormField label="Harvest date" value={harvestDate} onChange={setHarvestDate} type="date" />
                  
                </div>
              </div>
            )}

            {mode === 'selling' && (
              <div className="rounded-xl border border-border bg-surface-2 p-3">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-text-muted"><Users size={13} /> Group buying <span className="font-normal text-text-subtle">(optional)</span></p>
                <p className="mb-2 text-[11px] text-text-subtle">Let several small buyers pool their orders to reach your minimum. Each buyer still gets their own escrow contract.</p>
                <div className="grid grid-cols-2 gap-2">
                  <FormField label={`Minimum order (${unit})`} value={minOrderQty} onChange={setMinOrderQty} placeholder="e.g. 1000" type="number" />
                  <FormField label={`Group price (₦ per ${unit})`} value={groupPrice} onChange={setGroupPrice} placeholder="e.g. 650" type="number" />
                </div>
              </div>
            )}

            {/* Photos — shared, optional for both */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text-muted">
                Photos {mode === 'buying' && <span className="font-normal text-text-subtle">(reference images, optional)</span>}
              </label>
              <div className="flex flex-wrap gap-2">
                {photos.map((url) => (
                  <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-border">
                    <img src={url} alt="Upload" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))}
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-text-subtle hover:border-primary-500 hover:text-primary-500">
                  {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                  <span className="text-[10px] font-semibold">{uploading ? 'Uploading' : 'Add photo'}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handlePhotoUpload(e.target.files)} disabled={uploading} />
                </label>
              </div>
            </div>

            {/* Packages — selling only */}
            {mode === 'selling' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                    <Layers size={13} /> Packages
                  </label>
                  <button type="button" onClick={() => setPackages((prev) => [...prev, newDraftPackage()])} className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
                    <Plus size={13} /> Add package
                  </button>
                </div>
                <p className="mb-3 text-[11px] text-text-subtle">Add as many pricing tiers as you like.</p>
                {marketRows.length > 0 && (
                  <div className="mb-3 rounded-lg bg-primary-500/5 px-3 py-2 text-[11px] text-text-muted">
                    <span className="font-semibold text-primary-600 dark:text-primary-400">Market guide:</span>{' '}
                    {marketRows.map((r, i) => (
                      <span key={i}>
                        {i > 0 && ' · '}
                        {r.commodity_type} ({r.region}) averages ₦{Number(r.avg_ask).toLocaleString('en-NG', { maximumFractionDigits: 0 })}/{r.unit} across {r.n_ask} package{Number(r.n_ask) === 1 ? '' : 's'}
                      </span>
                    ))}
                    . Price per unit = package price ÷ quantity.
                  </div>
                )}
                <div className="space-y-3">
                  {packages.map((pkg, i) => (
                    <div key={pkg.key} className="rounded-xl border border-border bg-surface-2 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-1 text-xs font-bold text-text-subtle"><ListChecks size={12} /> Tier {i + 1}</span>
                        <button type="button" onClick={() => removePackage(pkg.key)} disabled={packages.length === 1} className="text-text-subtle hover:text-error-500 disabled:cursor-not-allowed disabled:opacity-30">
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <FormField label="Package name" value={pkg.name} onChange={(v) => updatePackage(pkg.key, { name: v })} placeholder="e.g. Bulk Container" />
                        <FormField label="Price (₦)" value={pkg.price} onChange={(v) => updatePackage(pkg.key, { price: v })} placeholder="900000" type="number" />
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <FormField label="Quantity" value={pkg.quantity} onChange={(v) => updatePackage(pkg.key, { quantity: v })} placeholder="5" type="number" />
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-text-muted">Unit</label>
                          <select value={pkg.unit} onChange={(e) => updatePackage(pkg.key, { unit: e.target.value })} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500">
                            <option value="kg">kg</option>
                            <option value="tons">tons</option>
                            <option value="bags">bags</option>
                            <option value="crates">crates</option>
                          </select>
                        </div>
                        <FormField label="Delivery (days)" value={pkg.delivery_days} onChange={(v) => updatePackage(pkg.key, { delivery_days: v })} placeholder="7" type="number" />
                      </div>
                      <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-text-muted">
                        <input type="checkbox" checked={pkg.is_sample} onChange={(e) => updatePackage(pkg.key, { is_sample: e.target.checked })} className="h-4 w-4 accent-primary-600" />
                        <FlaskConical size={12} /> This is a <strong>sample</strong> package (small quantity, one per buyer)
                      </label>
                      <div className="mt-2">
                        <label className="mb-1.5 block text-xs font-semibold text-text-muted">What's included</label>
                        <textarea
                          value={pkg.description}
                          onChange={(e) => updatePackage(pkg.key, { description: e.target.value })}
                          placeholder="e.g. 5 tons Grade-A maize, bagged, loaded at Oyo depot"
                          rows={2}
                          className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text outline-none focus:border-primary-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {mode === 'buying' && (
            <label className="mt-4 flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm">
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="h-4 w-4 accent-error-500"
              />
              <span className="font-medium">Mark as urgent</span>
              <span className="text-xs text-text-subtle">— shows an urgent badge and sorts to the top for sellers</span>
            </label>
          )}

          {error && <p className="mt-4 text-sm text-error-500">{error}</p>}

          <button
            onClick={handleSubmit}
            disabled={busy || uploading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            {mode === 'selling' ? (editing ? 'Save changes' : 'Publish Listing') : 'Post Demand'}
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

// ===== Demand Quotes =====

function QuoteModal({ ticket, onClose, onSubmitted }: {
  ticket: DemandTicket; onClose: () => void; onSubmitted: () => void;
}) {
  const { profile } = useAuth();
  const [quantity, setQuantity] = useState(String(ticket.quantity));
  const [price, setPrice] = useState(ticket.target_price_per_unit ? String(ticket.target_price_per_unit) : '');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setBusy(true);
    setError('');
    try {
      if (!quantity || !price) { setError('Quantity and price are required.'); setBusy(false); return; }

      const { error: insertError } = await supabase.from('demand_quotes').insert({
        demand_ticket_id: ticket.id,
        seller_id: profile!.id,
        quantity_offered: parseFloat(quantity),
        unit: ticket.unit,
        price_per_unit: parseFloat(price),
        message: message || null,
        status: 'pending',
      });
      if (insertError) {
        if (insertError.code === '23505') throw new Error("You've already quoted on this ticket.");
        throw insertError;
      }

      await sendNotification({
        userId: ticket.buyer_id,
        template: 'general',
        data: {
          title: 'New quote on your demand',
          message: `${profile?.organization_name || profile?.username} offered ₦${parseFloat(price).toLocaleString('en-NG')}/${ticket.unit} for your ${ticket.commodity_type} demand ticket.`,
          actionLabel: 'Review quote',
          actionLink: `${window.location.origin}/dashboard/nexus-hub`,
        },
      });

      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quote.');
    } finally {
      setBusy(false);
    }
  };

  const total = (parseFloat(quantity) || 0) * (parseFloat(price) || 0);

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
          <h2 className="font-display text-lg font-bold">Submit Quote</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text"><X size={20} /></button>
        </div>
        <p className="mt-2 text-xs text-text-muted">
          Responding to a demand ticket for <strong className="text-text">{ticket.commodity_type} — Grade {ticket.grade}</strong>
          {ticket.region ? ` in ${ticket.region}` : ''}. Buyer wants {ticket.quantity} {ticket.unit}
          {ticket.target_price_per_unit ? `, targeting ₦${ticket.target_price_per_unit.toLocaleString('en-NG')}/${ticket.unit}.` : '.'}
        </p>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label={`Quantity you can supply (${ticket.unit})`} value={quantity} onChange={setQuantity} type="number" />
            <FormField label={`Your price per ${ticket.unit} (₦)`} value={price} onChange={setPrice} type="number" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text-muted">Message to buyer (optional)</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Can deliver within 5 days, packaging included..."
              rows={3}
              className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          {total > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3 text-sm">
              <span className="text-text-muted">Total offer value</span>
              <span className="font-display font-bold">₦{total.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</span>
            </div>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-error-500">{error}</p>}

        <button
          onClick={handleSubmit}
          disabled={busy}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          Submit Quote
        </button>
      </motion.div>
      </div>
    </div>
  );
}

function QuotesPanel({ isSeller, onContractCreated }: { isSeller: boolean; onContractCreated: () => void }) {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<DemandTicket[]>([]);
  const [quotesByTicket, setQuotesByTicket] = useState<Record<string, DemandQuote[]>>({});
  const [myQuotes, setMyQuotes] = useState<(DemandQuote & { demand_tickets: DemandTicket | null })[]>([]);
  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null);

  const fetchBuyerInbox = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const { data: myTickets } = await supabase
      .from('demand_tickets')
      .select('*')
      .eq('buyer_id', profile.id)
      .order('created_at', { ascending: false });
    const list = (myTickets as DemandTicket[]) || [];
    setTickets(list);

    if (list.length > 0) {
      const { data: quotes } = await supabase
        .from('demand_quotes')
        .select('*')
        .in('demand_ticket_id', list.map((t) => t.id))
        .order('price_per_unit', { ascending: true });
      const grouped: Record<string, DemandQuote[]> = {};
      for (const q of (quotes as DemandQuote[]) || []) {
        grouped[q.demand_ticket_id] = grouped[q.demand_ticket_id] || [];
        grouped[q.demand_ticket_id].push(q);
      }
      setQuotesByTicket(grouped);
    }
    setLoading(false);
  }, [profile]);

  const fetchSellerQuotes = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const { data } = await supabase
      .from('demand_quotes')
      .select('*, demand_tickets(*)')
      .eq('seller_id', profile.id)
      .order('created_at', { ascending: false });
    setMyQuotes((data as (DemandQuote & { demand_tickets: DemandTicket | null })[]) || []);
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    if (isSeller) fetchSellerQuotes();
    else fetchBuyerInbox();
  }, [isSeller, fetchSellerQuotes, fetchBuyerInbox]);

  const handleWithdrawQuote = async (quoteId: string) => {
    setBusyQuoteId(quoteId);
    await supabase.from('demand_quotes').update({ status: 'withdrawn' }).eq('id', quoteId);
    await fetchSellerQuotes();
    setBusyQuoteId(null);
  };

  const handleAccept = async (quote: DemandQuote) => {
    setBusyQuoteId(quote.id);
    try {
      const { error } = await supabase.rpc('accept_demand_quote', { quote_id: quote.id });
      if (error) throw error;

      await sendNotification({
        userId: quote.seller_id,
        template: 'general',
        data: {
          title: 'Your quote was accepted!',
          message: `Your quote of ₦${quote.price_per_unit.toLocaleString('en-NG')}/${quote.unit} was accepted. A new contract has been created — head to Contracts to fund escrow.`,
          actionLabel: 'View contract',
          actionLink: `${window.location.origin}/dashboard/contracts`,
        },
      });

      await fetchBuyerInbox();
      onContractCreated();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to accept quote.');
    } finally {
      setBusyQuoteId(null);
    }
  };

  const handleReject = async (quote: DemandQuote) => {
    setBusyQuoteId(quote.id);
    try {
      const { error } = await supabase.from('demand_quotes').update({ status: 'rejected' }).eq('id', quote.id);
      if (error) throw error;
      await fetchBuyerInbox();
    } finally {
      setBusyQuoteId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary-500" />
      </div>
    );
  }

  // ---- Seller view: quotes I've submitted ----
  if (isSeller) {
    if (myQuotes.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-text-subtle">
            <FileText size={28} />
          </div>
          <p className="mt-4 text-sm font-semibold">No quotes submitted yet</p>
          <p className="mt-1 max-w-xs text-xs text-text-muted">
            Browse Buyer Demands and submit a quote on any open Buyer Demand to see it here.
          </p>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {myQuotes.map((q, i) => (
          <motion.div
            key={q.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold">
                  {q.demand_tickets?.commodity_type || 'Demand ticket'} — Grade {q.demand_tickets?.grade}
                </p>
                <p className="mt-0.5 text-xs text-text-muted">
                  Quoted {q.quantity_offered} {q.unit} at ₦{q.price_per_unit.toLocaleString('en-NG')}/{q.unit}
                </p>
              </div>
              <QuoteStatusBadge status={q.status} />
            </div>
            {q.message && <p className="mt-2 text-xs text-text-muted">"{q.message}"</p>}
            {q.status === 'accepted' && (
              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success-600 dark:text-success-500">
                <ArrowRight size={12} /> Contract created — check the Contracts tab to fund escrow.
              </p>
            )}
            {q.status === 'pending' && (
              <button
                onClick={() => handleWithdrawQuote(q.id)}
                disabled={busyQuoteId === q.id}
                className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-text-subtle hover:text-error-500 disabled:opacity-50"
              >
                {busyQuoteId === q.id ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />} Withdraw quote
              </button>
            )}
          </motion.div>
        ))}
      </div>
    );
  }

  // ---- Buyer view: my tickets and the quotes on each ----
  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2 text-text-subtle">
          <FileText size={28} />
        </div>
        <p className="mt-4 text-sm font-semibold">No demand tickets yet</p>
        <p className="mt-1 max-w-xs text-xs text-text-muted">
          Post a demand ticket from the Buyer Demands tab to start receiving quotes from sellers.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {tickets.map((ticket, i) => {
        const quotes = quotesByTicket[ticket.id] || [];
        return (
          <motion.div
            key={ticket.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold">{ticket.commodity_type} — Grade {ticket.grade}</p>
                <p className="mt-0.5 text-xs text-text-muted">
                  {ticket.quantity} {ticket.unit}{ticket.region ? ` · ${ticket.region}` : ''}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                ticket.status === 'open' ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                : ticket.status === 'fulfilled' ? 'bg-success-500/10 text-success-600 dark:text-success-500'
                : 'bg-surface-3 text-text-subtle'
              }`}>
                {ticket.status === 'open' ? `${quotes.length} quote${quotes.length === 1 ? '' : 's'} received` : ticket.status}
              </span>
            </div>

            {quotes.length === 0 ? (
              <p className="mt-3 text-xs text-text-subtle">No quotes yet — sellers will see this in their Buyer Demands feed.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {quotes.map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-2 p-3.5">
                    <div>
                      <p className="text-sm font-bold">
                        ₦{q.price_per_unit.toLocaleString('en-NG')} <span className="font-normal text-text-muted">/ {q.unit}</span>
                      </p>
                      <p className="text-xs text-text-subtle">{q.quantity_offered} {q.unit} offered</p>
                      {q.message && <p className="mt-1 text-xs text-text-muted">"{q.message}"</p>}
                    </div>
                    {q.status === 'pending' && ticket.status === 'open' ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleReject(q)}
                          disabled={busyQuoteId === q.id}
                          className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text-muted hover:bg-surface-3 disabled:opacity-50"
                        >
                          <XCircle size={13} /> Reject
                        </button>
                        <button
                          onClick={() => handleAccept(q)}
                          disabled={busyQuoteId === q.id}
                          className="flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                        >
                          {busyQuoteId === q.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Accept
                        </button>
                      </div>
                    ) : (
                      <QuoteStatusBadge status={q.status} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function QuoteStatusBadge({ status }: { status: DemandQuote['status'] }) {
  const map: Record<string, { label: string; className: string; icon: typeof Check }> = {
    pending: { label: 'Pending', className: 'bg-gold-500/10 text-gold-600 dark:text-gold-400', icon: Clock },
    accepted: { label: 'Accepted', className: 'bg-success-500/10 text-success-600 dark:text-success-500', icon: Check },
    rejected: { label: 'Rejected', className: 'bg-error-500/10 text-error-500', icon: XCircle },
    withdrawn: { label: 'Withdrawn', className: 'bg-surface-3 text-text-subtle', icon: XCircle },
  };
  const { label, className, icon: Icon } = map[status] || map.pending;
  return (
    <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      <Icon size={12} /> {label}
    </span>
  );
}
// Shows the username of whoever wrote a review (profiles are readable by signed-in users).
function ReviewerName({ id }: { id: string }) {
  const [name, setName] = useState('');
  useEffect(() => {
    supabase.from('profiles').select('username').eq('id', id).maybeSingle()
      .then(({ data }) => setName(data?.username || 'A buyer'));
  }, [id]);
  return <span className="font-semibold text-text-muted">{name || '…'}</span>;
}
