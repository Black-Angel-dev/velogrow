import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Package, Star, ShieldCheck, ImageOff, BadgeCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Listing, Review, Profile } from '@/lib/types';

function StarRow({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? 'fill-gold-500 text-gold-500' : 'text-border'} />
      ))}
    </div>
  );
}

export function SellerProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const [seller, setSeller] = useState<Profile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!username) return;
    (async () => {
      setLoading(true);
      const { data: profile } = await supabase.from('profiles').select('*').eq('username', username).maybeSingle();
      if (!profile) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setSeller(profile as Profile);

      const [{ data: listingRows }, { data: reviewRows }] = await Promise.all([
        supabase.from('listings').select('*').eq('seller_id', profile.id).in('status', ['active', 'claimed']).order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').eq('reviewee_id', profile.id).order('created_at', { ascending: false }),
      ]);
      setListings((listingRows as Listing[]) || []);
      setReviews((reviewRows as Review[]) || []);
      setLoading(false);
    })();
  }, [username]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-text-subtle">Loading…</div>;
  }

  if (notFound || !seller) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="text-lg font-semibold">Seller not found</p>
        <button onClick={() => navigate('/dashboard/nexus-hub')} className="mt-4 text-sm font-semibold text-primary-600 hover:underline">
          Back to Nexus Hub
        </button>
      </div>
    );
  }

  const displayName = seller.organization_name || [seller.first_name, seller.last_name].filter(Boolean).join(' ') || seller.username;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Link to="/dashboard/nexus-hub" className="flex items-center gap-1.5 text-sm font-semibold text-text-muted hover:text-text">
        <ArrowLeft size={16} /> Back to Nexus Hub
      </Link>

      {/* Header card */}
      <div className="mt-4 rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {seller.avatar_url ? (
              <img src={seller.avatar_url} alt={displayName} className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-500/10 text-xl font-bold text-primary-600 dark:text-primary-400">
                {displayName[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-display text-xl font-extrabold">{displayName}</h1>
              <p className="text-sm text-text-subtle">@{seller.username}</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <StarRow value={seller.review_avg} />
                <span className="text-xs text-text-subtle">
                  {seller.review_count > 0 ? `${seller.review_avg.toFixed(1)} (${seller.review_count} review${seller.review_count === 1 ? '' : 's'})` : 'No reviews yet'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(seller.seller_tier === 'tier2' || seller.seller_tier === 'pro') && (
              <span className="flex items-center gap-1 rounded-full bg-success-500/10 px-3 py-1.5 text-xs font-semibold text-success-600 dark:text-success-400">
                <BadgeCheck size={13} /> Verified
              </span>
            )}
            <span className="flex items-center gap-1 rounded-full bg-primary-500/10 px-3 py-1.5 text-xs font-semibold capitalize text-primary-600 dark:text-primary-400">
              <ShieldCheck size={13} /> {seller.seller_tier} seller
            </span>
            <span className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-text-muted">
              Credit {seller.credit_score}
            </span>
          </div>
        </div>
      </div>

      {/* Listings */}
      <h2 className="mt-8 mb-3 font-display text-lg font-bold">Active listings</h2>
      {listings.length === 0 ? (
        <p className="text-sm text-text-subtle">No active listings right now.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing, i) => (
            <motion.div
              key={listing.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => navigate('/dashboard/nexus-hub')}
              className="cursor-pointer overflow-hidden rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40"
            >
              <div className="relative aspect-[4/3] bg-surface-2">
                {listing.photos?.[0] ? (
                  <img src={listing.photos[0]} alt={listing.title} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-text-subtle"><ImageOff size={28} /></div>
                )}
                {listing.status === 'claimed' && (
                  <span className="absolute right-2 top-2 rounded-full bg-error-600 px-2 py-0.5 text-[10px] font-bold text-white">Sold Out</span>
                )}
              </div>
              <div className="p-4">
                <p className="text-sm font-semibold">{listing.title}</p>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-text-muted">
                  <span className="flex items-center gap-1"><Package size={11} /> {listing.quantity} {listing.unit}</span>
                  {listing.region && <span className="flex items-center gap-1"><MapPin size={11} /> {listing.region}</span>}
                </div>
                <p className="mt-2 font-display text-base font-extrabold">
                  ₦{listing.price_per_unit.toLocaleString('en-NG', { maximumFractionDigits: 0 })}
                  <span className="ml-1 text-xs font-normal text-text-subtle">starting</span>
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Reviews */}
      <h2 className="mt-8 mb-3 font-display text-lg font-bold">Reviews</h2>
      {reviews.length === 0 ? (
        <p className="text-sm text-text-subtle">No reviews yet — be the first to complete a deal with this seller.</p>
      ) : (
        <div className="space-y-2">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-surface p-4">
              <StarRow value={r.rating} size={13} />
              <p className="mt-1 text-[11px] text-text-subtle">by <ReviewerName id={r.reviewer_id} /></p>
              {r.comment && <p className="mt-1.5 text-sm text-text-muted">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewerName({ id }: { id: string }) {
  const [name, setName] = useState('');
  useEffect(() => {
    supabase.from('profiles').select('username').eq('id', id).maybeSingle()
      .then(({ data }) => setName(data?.username || 'A buyer'));
  }, [id]);
  return <span className="font-semibold text-text-muted">{name || '…'}</span>;
}
