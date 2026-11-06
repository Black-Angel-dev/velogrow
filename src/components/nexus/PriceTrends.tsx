import { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Loader2, TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { PriceTrendRow } from '@/lib/types';
import { CountUp } from '@/components/motion/CountUp';

const naira = (n: number) => `₦${n.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

export function PriceTrends() {
  const [rows, setRows] = useState<PriceTrendRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commodity, setCommodity] = useState('');
  const [unit, setUnit] = useState('');
  const [region, setRegion] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      const { data, error: rpcError } = await supabase.rpc('market_price_trends', {
        p_commodity: null,
        p_region: region.trim() || null,
        p_days: 180,
      });
      if (cancelled) return;
      if (rpcError) {
        setError(/market_price_trends/i.test(rpcError.message) ? 'Price data is not set up yet — run migration 0008 in Supabase.' : rpcError.message);
        setRows([]);
      } else {
        setRows((data as PriceTrendRow[]) || []);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [region]);

  const commodities = useMemo(() => [...new Set(rows.map((r) => r.commodity_type))].sort(), [rows]);

  useEffect(() => {
    if (!commodity && commodities.length > 0) setCommodity(commodities[0]);
    if (commodity && commodities.length > 0 && !commodities.includes(commodity)) setCommodity(commodities[0]);
  }, [commodities, commodity]);

  const units = useMemo(
    () => [...new Set(rows.filter((r) => r.commodity_type === commodity).map((r) => r.unit))],
    [rows, commodity]
  );

  useEffect(() => {
    if (units.length > 0 && !units.includes(unit)) setUnit(units[0]);
  }, [units, unit]);

  const series = useMemo(() => {
    const byWeek = new Map<string, { week: string; asking?: number; deal?: number }>();
    rows
      .filter((r) => r.commodity_type === commodity && r.unit === unit)
      .forEach((r) => {
        const entry = byWeek.get(r.week_start) || { week: r.week_start };
        if (r.kind === 'asking') entry.asking = Number(r.avg_price);
        else entry.deal = Number(r.avg_price);
        byWeek.set(r.week_start, entry);
      });
    return [...byWeek.values()].sort((a, b) => a.week.localeCompare(b.week));
  }, [rows, commodity, unit]);

  const askRows = rows.filter((r) => r.commodity_type === commodity && r.unit === unit && r.kind === 'asking');
  const dealRows = rows.filter((r) => r.commodity_type === commodity && r.unit === unit && r.kind === 'deal');
  const askN = askRows.reduce((sum, r) => sum + Number(r.n), 0);
  const askAvg = askN ? askRows.reduce((sum, r) => sum + Number(r.avg_price) * Number(r.n), 0) / askN : 0;
  const askMin = askRows.length ? Math.min(...askRows.map((r) => Number(r.min_price))) : 0;
  const askMax = askRows.length ? Math.max(...askRows.map((r) => Number(r.max_price))) : 0;
  const dealN = dealRows.reduce((sum, r) => sum + Number(r.n), 0);

  const first = series.find((s) => s.asking !== undefined)?.asking;
  const last = [...series].reverse().find((s) => s.asking !== undefined)?.asking;
  const change = first && last && first !== 0 ? ((last - first) / first) * 100 : null;

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 size={24} className="animate-spin text-primary-500" /></div>;
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <select value={commodity} onChange={(e) => setCommodity(e.target.value)} disabled={commodities.length === 0}
          className="rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500">
          {commodities.length === 0 && <option value="">No data yet</option>}
          {commodities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={unit} onChange={(e) => setUnit(e.target.value)} disabled={units.length === 0}
          className="rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500">
          {units.map((u) => <option key={u} value={u}>per {u}</option>)}
        </select>
        <input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Filter by region, e.g. Kaduna"
          className="flex-1 rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-primary-500" />
      </div>

      {error && <p className="mt-4 text-sm text-error-500">{error}</p>}

      {!error && commodities.length === 0 && (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border py-16 text-center">
          <TrendingUp size={28} className="text-text-subtle" />
          <p className="mt-3 text-sm font-semibold">No price data yet</p>
          <p className="mt-1 max-w-xs text-xs text-text-muted">Prices appear here as sellers post listings with packages. The more listings, the better the trend.</p>
        </div>
      )}

      {commodities.length > 0 && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Average asking" value={askN ? naira(askAvg) : '—'} count={askN ? askAvg : undefined} sub={`per ${unit}`} />
            <Stat label="Lowest asking" value={askN ? naira(askMin) : '—'} count={askN ? askMin : undefined} sub={`per ${unit}`} />
            <Stat label="Highest asking" value={askN ? naira(askMax) : '—'} count={askN ? askMax : undefined} sub={`per ${unit}`} />
            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <p className="text-xs font-semibold text-text-muted">Trend</p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-xl font-extrabold">
                {change === null ? <Minus size={18} className="text-text-subtle" /> : change > 0.5 ? <TrendingUp size={18} className="text-error-500" /> : change < -0.5 ? <TrendingDown size={18} className="text-success-500" /> : <Minus size={18} className="text-text-subtle" />}
                {change === null ? '—' : `${change > 0 ? '+' : ''}${change.toFixed(1)}%`}
              </p>
              <p className="text-[11px] text-text-subtle">since first week shown</p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-surface-2 p-4">
            {series.length < 2 ? (
              <p className="py-10 text-center text-sm text-text-muted">Only one week of data so far — the line chart appears once prices span two or more weeks.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#9ca3af33" />
                    <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={(v: string) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} width={64} tickFormatter={(v: number) => naira(v)} />
                    <Tooltip formatter={(v) => naira(Number(v))} labelFormatter={(l) => `Week of ${String(l)}`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="asking" name="Asking price" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                    <Line type="monotone" dataKey="deal" name="Deal price" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-text-subtle">
            <Info size={12} className="mt-0.5 shrink-0" />
            Asking prices come from {askN} listing package{askN === 1 ? '' : 's'}. Deal prices come from real contracts{dealN > 0 ? ` (${dealN} deals)` : ''} and only appear for weeks with at least 2 deals, so no single trade is exposed.
          </p>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub, count }: { label: string; value: string; sub: string; count?: number }) {
  return (
    <div className="rounded-2xl border border-border bg-surface-2 p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-1 font-display text-xl font-extrabold tabular-nums">{count !== undefined ? <CountUp to={count} prefix="₦" /> : value}</p>
      <p className="text-[11px] text-text-subtle">{sub}</p>
    </div>
  );
}
