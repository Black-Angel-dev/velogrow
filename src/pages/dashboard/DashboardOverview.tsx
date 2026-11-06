import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { CountUp } from '@/components/motion/CountUp';
import { useAuth } from '@/context/AuthContext';
import { Wallet, FileText, Award, TrendingUp, ArrowRight, Store, Plus, Clock, CheckCircle2, AlertCircle, Shield, Star, Crown } from 'lucide-react';
import type { Contract, CreditScoreEvent, SellerTier } from '@/lib/types';

export function DashboardOverview() {
  const { profile } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [availableBalance, setAvailableBalance] = useState(0);
  const [creditEvents, setCreditEvents] = useState<CreditScoreEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const userId = profile.id;
      const isSeller = profile.role === 'seller';

      const [contractsRes, eventsRes] = await Promise.all([
        supabase
          .from('contracts')
          .select('*')
          .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('credit_score_events')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
      ]);

      setContracts((contractsRes.data as Contract[]) || []);

      // Sellers: money they can actually withdraw = cleared sales (after fee) minus withdrawals already requested/paid.
      // Uses every contract (not the 10 shown above), so the number matches the Wallet.
      if (isSeller) {
        const [{ data: cleared }, { data: payoutRows }] = await Promise.all([
          supabase.from('contracts').select('total_amount, facilitation_fee_rate').eq('seller_id', userId).eq('status', 'cleared'),
          supabase.from('payout_requests').select('amount, status').eq('seller_id', userId),
        ]);
        const net = (cleared || []).reduce((sum, c) => sum + Number(c.total_amount) * (1 - Number(c.facilitation_fee_rate)), 0);
        const used = (payoutRows || [])
          .filter((p) => ['pending', 'approved', 'processing', 'paid'].includes(p.status))
          .reduce((sum, p) => sum + Number(p.amount), 0);
        setAvailableBalance(Math.max(0, net - used));
      }
      setCreditEvents((eventsRes.data as CreditScoreEvent[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  if (!profile) return null;

  const isSeller = profile.role === 'seller';
  const isCooperative = profile.entity_type === 'cooperative';

  const displayName = isCooperative
    ? profile.organization_name || profile.username
    : [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.username;

  // Calculate stats
  const activeContracts = contracts.filter((c) => !['cleared', 'cancelled'].includes(c.status));
  const clearedContracts = contracts.filter((c) => c.status === 'cleared');
  const escrowBalance = contracts
    .filter((c) => ['funded', 'dispatched', 'delivered', 'inspection'].includes(c.status))
    .reduce((sum, c) => sum + (isSeller && c.seller_id === profile.id ? c.total_amount : 0) + (!isSeller && c.buyer_id === profile.id ? c.total_amount : 0), 0);

  const creditBreakdown = creditEvents.slice(0, 10);

  const stats = [
    {
      label: isSeller ? 'Available to withdraw' : 'Funds in Escrow',
      num: isSeller ? availableBalance : escrowBalance,
      prefix: '₦',
      sub: `${activeContracts.length} active contract${activeContracts.length !== 1 ? 's' : ''}`,
      icon: Wallet,
      color: 'primary',
    },
    {
      label: 'Active Contracts',
      num: activeContracts.length,
      prefix: '',
      sub: `${clearedContracts.length} completed`,
      icon: FileText,
      color: 'accent',
    },
    {
      label: 'Credit Score',
      num: Number(profile.credit_score) || 0,
      prefix: '',
      sub: `out of 100`,
      icon: Award,
      color: 'gold',
    },
    {
      label: 'On-time Deliveries',
      num: creditEvents.filter((e) => e.event_type === 'on_time_delivery').length,
      prefix: '',
      sub: 'this period',
      icon: TrendingUp,
      color: 'success',
    },
  ];

  const colorMap: Record<string, string> = {
    primary: 'bg-primary-500/10 text-primary-600 dark:text-primary-400',
    accent: 'bg-accent-500/10 text-accent-600 dark:text-accent-400',
    gold: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
    success: 'bg-success-500/10 text-success-600 dark:text-success-400',
  };

  const statusColors: Record<string, string> = {
    negotiating: 'bg-surface-3 text-text-subtle',
    funded: 'bg-primary-500/10 text-primary-600 dark:text-primary-400',
    dispatched: 'bg-accent-500/10 text-accent-600 dark:text-accent-400',
    delivered: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
    inspection: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
    cleared: 'bg-success-500/10 text-success-600 dark:text-success-400',
    disputed: 'bg-error-500/10 text-error-600 dark:text-error-400',
    cancelled: 'bg-surface-3 text-text-subtle',
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Welcome header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel-premium relative mb-8 overflow-hidden rounded-3xl p-6 sm:p-8"
      >
        <motion.img
          src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1600&q=70"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-100"
          animate={{ scale: [1.06, 1.14, 1.06], x: ['0%', '-2%', '0%'] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/80 to-surface/20 dark:from-surface dark:via-surface/75 dark:to-transparent" />
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary-500/10 blur-3xl animate-glow-pulse" />
        <div className="relative">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1.5 text-sm text-text-muted">
            {isCooperative ? 'Cooperative' : 'Individual'} {isSeller ? 'Seller' : 'Buyer'} account &middot; @{profile.username}
          </p>
        </div>
      </motion.div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            whileHover={{ y: -4 }}
            className="group rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5"
          >
            <div className="flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ring-1 ring-inset ring-white/5 transition-transform duration-300 group-hover:scale-110 ${colorMap[stat.color]}`}>
                <stat.icon size={20} />
              </div>
            </div>
            <p className="mt-4 font-display text-2xl font-extrabold tabular-nums"><CountUp to={stat.num} prefix={stat.prefix} /></p>
            <p className="text-xs font-medium text-text-muted">{stat.label}</p>
            <p className="mt-1 text-xs text-text-subtle">{stat.sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent contracts */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Recent Contracts</h2>
              <Link to="/dashboard/contracts" className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
                View all <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="flex h-40 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
              </div>
            ) : contracts.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No contracts yet"
                desc={isSeller ? 'Create a listing on the Nexus Hub to attract buyers.' : 'Browse the Nexus Hub and fund your first contract.'}
                actionLabel={isSeller ? 'Create Listing' : 'Browse Hub'}
                actionTo="/dashboard/nexus-hub"
              />
            ) : (
              <div className="mt-4 space-y-2">
                {contracts.slice(0, 6).map((contract) => (
                  <Link
                    key={contract.id}
                    to="/dashboard/contracts"
                    className="flex items-center justify-between rounded-xl border border-border px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{contract.title}</p>
                      <p className="mt-0.5 text-xs text-text-subtle">
                        ₦{contract.total_amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })} &middot; {new Date(contract.created_at).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <span className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColors[contract.status] || statusColors.negotiating}`}>
                      {contract.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Credit score breakdown */}
        <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5">
          <h2 className="font-display text-base font-bold">Credit Score</h2>
          <div className="mt-4 flex items-center gap-4">
            <div className="relative flex h-20 w-20 items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="6" className="text-surface-3" />
                <circle
                  cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="6"
                  className="text-primary-500 transition-all"
                  strokeDasharray={`${(profile.credit_score / 100) * 213.6} 213.6`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute font-display text-xl font-extrabold">{profile.credit_score}</span>
            </div>
            <div className="flex-1">
              <p className="text-xs text-text-muted">Out of 100</p>
              <p className="text-xs text-text-subtle">
                {profile.credit_score >= 75 ? 'Excellent' : profile.credit_score >= 50 ? 'Good' : 'Building'}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {creditBreakdown.length === 0 ? (
              <p className="text-xs text-text-subtle">No score events yet. Complete contracts to build your score.</p>
            ) : (
              creditBreakdown.slice(0, 5).map((event) => (
                <div key={event.id} className="flex items-center justify-between text-xs">
                  <span className="text-text-muted">{event.event_type.replace(/_/g, ' ')}</span>
                  <span className={event.delta >= 0 ? 'font-semibold text-success-600' : 'font-semibold text-error-500'}>
                    {event.delta >= 0 ? '+' : ''}{event.delta}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Seller Tier Badge */}
        {isSeller && (
          <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5">
            <h2 className="font-display text-base font-bold">Seller Tier</h2>
            <div className="mt-4">
              <SellerTierBadge tier={profile.seller_tier} completed={profile.completed_contracts_count ?? 0} />
            </div>
            <div className="mt-4 space-y-2">
              <TierMilestone label="Tier 1" threshold={4} completed={profile.completed_contracts_count ?? 0} icon={Shield} color="text-blue-600 dark:text-blue-400" />
              <TierMilestone label="Tier 2" threshold={8} completed={profile.completed_contracts_count ?? 0} icon={Star} color="text-accent-600 dark:text-accent-400" />
              <TierMilestone label="Pro Seller" threshold={18} completed={profile.completed_contracts_count ?? 0} icon={Crown} color="text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <QuickAction
          icon={isSeller ? Plus : Store}
          title={isSeller ? 'New Listing' : 'Browse Hub'}
          desc={isSeller ? 'Post available stock' : 'Find commodities'}
          to="/dashboard/nexus-hub"
        />
        <QuickAction
          icon={FileText}
          title="View Contracts"
          desc="Track escrow status"
          to="/dashboard/contracts"
        />
        <QuickAction
          icon={Award}
          title="Credit Score"
          desc="See your breakdown"
          to="/dashboard/settings"
        />
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, desc, actionLabel, actionTo }: {
  icon: typeof FileText; title: string; desc: string; actionLabel: string; actionTo: string;
}) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-text-subtle">
        <Icon size={24} />
      </div>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-text-muted">{desc}</p>
      <Link to={actionTo} className="mt-4 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700">
        {actionLabel}
      </Link>
    </div>
  );
}

function QuickAction({ icon: Icon, title, desc, to }: {
  icon: typeof FileText; title: string; desc: string; to: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4 transition-all hover:border-primary-500/30 hover:shadow-card"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400">
        <Icon size={20} />
      </div>
      <div className="flex-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="text-xs text-text-muted">{desc}</p>
      </div>
      <ArrowRight size={16} className="text-text-subtle transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function SellerTierBadge({ tier, completed }: { tier: SellerTier; completed: number }) {
  const config: Record<SellerTier, { label: string; icon: typeof Shield; bg: string; text: string; ring: string }> = {
    standard: { label: 'Standard Seller', icon: Shield, bg: 'bg-surface-3', text: 'text-text-muted', ring: 'ring-surface-3' },
    tier1: { label: 'Tier 1 Seller', icon: Shield, bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', ring: 'ring-blue-500/20' },
    tier2: { label: 'Tier 2 Seller', icon: Star, bg: 'bg-accent-500/10', text: 'text-accent-600 dark:text-accent-400', ring: 'ring-accent-500/20' },
    pro: { label: 'Pro Seller', icon: Crown, bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', ring: 'ring-amber-500/20' },
  };

  const c = config[tier] || config.standard;
  const Icon = c.icon;

  return (
    <div className={`flex items-center gap-3 rounded-xl ${c.bg} p-3 ring-1 ${c.ring}`}>
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${c.bg} ${c.text}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className={`text-sm font-bold ${c.text}`}>{c.label}</p>
        <p className="text-xs text-text-subtle">{completed} completed contract{completed !== 1 ? 's' : ''}</p>
      </div>
    </div>
  );
}

function TierMilestone({ label, threshold, completed, icon: Icon, color }: {
  label: string; threshold: number; completed: number; icon: typeof Shield; color: string;
}) {
  const reached = completed >= threshold;
  const progress = Math.min((completed / threshold) * 100, 100);

  return (
    <div className="flex items-center gap-3">
      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${reached ? 'bg-success-500/10' : 'bg-surface-2'} ${reached ? 'text-success-600 dark:text-success-400' : 'text-text-subtle'}`}>
        <Icon size={16} />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${reached ? color : 'text-text-subtle'}`}>{label}</span>
          <span className="text-xs text-text-subtle">{completed}/{threshold}</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <div
            className={`h-full rounded-full transition-all ${reached ? 'bg-success-500' : 'bg-primary-500'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
