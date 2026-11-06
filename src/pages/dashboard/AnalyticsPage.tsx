import { useEffect, useMemo, useState } from 'react';
import { StarShape } from '@/components/motion/StarShape';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Contract } from '@/lib/types';
import { BarChart3, TrendingUp, Wallet, Percent, Loader2, PieChart as PieChartIcon } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  negotiating: '#94a3b8',
  funded: '#10b981',
  dispatched: '#14b8a6',
  delivered: '#f59e0b',
  inspection: '#f59e0b',
  cleared: '#22c55e',
  disputed: '#ef4444',
  cancelled: '#94a3b8',
};

export function AnalyticsPage() {
  const { profile } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data } = await supabase
        .from('contracts')
        .select('*')
        .or(`buyer_id.eq.${profile.id},seller_id.eq.${profile.id}`)
        .order('created_at', { ascending: true });
      setContracts((data as Contract[]) || []);
      setLoading(false);
    })();
  }, [profile]);

  const isSeller = profile?.role === 'seller';

  const cleared = useMemo(() => contracts.filter((c) => c.status === 'cleared'), [contracts]);

  const gmv = useMemo(() => cleared.reduce((sum, c) => sum + c.total_amount, 0), [cleared]);
  const feesTotal = useMemo(
    () => cleared.reduce((sum, c) => sum + c.total_amount * c.facilitation_fee_rate, 0),
    [cleared]
  );
  const avgDealSize = cleared.length ? gmv / cleared.length : 0;

  // Monthly volume trend (last 6 months, cleared contracts)
  const monthlyTrend = useMemo(() => {
    const months: { key: string; label: string; volume: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('en-NG', { month: 'short' }), volume: 0 });
    }
    for (const c of cleared) {
      const d = new Date(c.cleared_at || c.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.volume += c.total_amount;
    }
    return months;
  }, [cleared]);

  // Status breakdown
  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of contracts) counts[c.status] = (counts[c.status] || 0) + 1;
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [contracts]);

  // Top commodities by value
  const topCommodities = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const c of contracts) totals[c.commodity_type] = (totals[c.commodity_type] || 0) + c.total_amount;
    return Object.entries(totals)
      .map(([commodity, value]) => ({ commodity, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [contracts]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 size={24} className="animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="relative mb-5 h-24 overflow-hidden rounded-2xl border border-border/60 sm:h-28">
        <img
          src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1600&q=65"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/50 to-transparent" />
      </div>
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Trading Analytics</h1>
        <p className="mt-1 text-sm text-text-muted">
          Your {isSeller ? 'sales' : 'purchasing'} performance across every contract on VeloGrow.
        </p>
      </div>

      {contracts.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-20 text-center">
          <StarShape shape="growth" size={112} count={2400} />
          <p className="mt-2 text-sm font-semibold">No analytics yet</p>
          <p className="mt-1 max-w-xs text-xs text-text-muted">
            Once you complete a few contracts, your volume trends and breakdowns will show up here.
          </p>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Wallet} label="Cleared GMV" value={`₦${gmv.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`} sub={`${cleared.length} cleared contract${cleared.length === 1 ? '' : 's'}`} color="primary" />
            <StatCard icon={TrendingUp} label="Avg. Deal Size" value={`₦${avgDealSize.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`} sub="per cleared contract" color="accent" />
            <StatCard icon={Percent} label={isSeller ? 'Fees Paid' : 'Fees Contributed'} value={`₦${feesTotal.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`} sub="5% facilitation fee" color="gold" />
            <StatCard icon={PieChartIcon} label="Total Contracts" value={String(contracts.length)} sub={`${statusBreakdown.find((s) => s.status === 'disputed')?.count || 0} disputed`} color="success" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Volume trend */}
            <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5 lg:col-span-2">
              <h2 className="font-display text-base font-bold">Cleared Volume — Last 6 Months</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrend}>
                    <defs>
                      <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--tw-border-opacity, #e2e8f0)" opacity={0.3} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={((v: number) => [`₦${Number(v).toLocaleString('en-NG')}`, 'Volume']) as never}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="volume" stroke="#10b981" strokeWidth={2.5} fill="url(#volumeFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Status breakdown */}
            <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5">
              <h2 className="font-display text-base font-bold">Contract Status</h2>
              <div className="mt-2 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusBreakdown}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={2}
                    >
                      {statusBreakdown.map((entry) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={((v: number, n: string) => [`${v} contract${Number(v) === 1 ? '' : 's'}`, n]) as never}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                {statusBreakdown.map((s) => (
                  <div key={s.status} className="flex items-center gap-1.5 text-xs text-text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.status] || '#94a3b8' }} />
                    <span className="capitalize">{s.status}</span>
                    <span className="text-text-subtle">({s.count})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top commodities */}
          {topCommodities.length > 0 && (
            <div className="mt-6 rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5">
              <h2 className="font-display text-base font-bold">Top Commodities by Value</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topCommodities} layout="vertical" margin={{ left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                    <XAxis type="number" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="commodity" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={90} />
                    <Tooltip
                      formatter={((v: number) => [`₦${Number(v).toLocaleString('en-NG')}`, 'Value']) as never}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    />
                    <Bar dataKey="value" fill="#059669" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: typeof Wallet; label: string; value: string; sub: string; color: 'primary' | 'accent' | 'gold' | 'success';
}) {
  const colorMap: Record<string, string> = {
    primary: 'bg-primary-500/10 text-primary-600 dark:text-primary-400',
    accent: 'bg-accent-500/10 text-accent-600 dark:text-accent-400',
    gold: 'bg-gold-500/10 text-gold-600 dark:text-gold-400',
    success: 'bg-success-500/10 text-success-600 dark:text-success-500',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5"
    >
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colorMap[color]}`}>
        <Icon size={20} />
      </div>
      <p className="mt-4 font-display text-2xl font-extrabold">{value}</p>
      <p className="text-xs font-medium text-text-muted">{label}</p>
      <p className="mt-1 text-xs text-text-subtle">{sub}</p>
    </motion.div>
  );
}
