import { useEffect, useState } from 'react';
import { Check, Monitor, Zap } from 'lucide-react';
import { SCALE_OPTIONS, getStoredScale, resolveZoom, setScale, type ScaleKey } from '@/lib/scale';
import { getMotionPref, setMotionPref, usePerf, type MotionPref } from '@/lib/perf';

const MOTION_OPTIONS: { key: MotionPref; label: string; hint: string }[] = [
  { key: 'auto', label: 'Auto', hint: 'Adjusts to how fast your device is (recommended)' },
  { key: 'full', label: 'Full', hint: 'Every effect on, including the glass blur' },
  { key: 'light', label: 'Light', hint: 'Fewer effects — smoothest on older devices' },
];

function Choice({ active, label, hint, onClick }: { active: boolean; label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative flex flex-1 flex-col items-start rounded-xl border p-3 text-left transition-all duration-300 ${
        active ? 'border-primary-500/50 bg-primary-500/10 shadow-glow' : 'border-border bg-surface-2 hover:border-primary-500/30'
      }`}
    >
      <span className="flex w-full items-center justify-between text-sm font-bold">
        {label}
        {active && <Check size={14} className="text-primary-600 dark:text-primary-400" />}
      </span>
      <span className="mt-0.5 text-[11px] text-text-muted">{hint}</span>
    </button>
  );
}

export function DisplayTab() {
  const { tier } = usePerf();
  const [scale, setScaleState] = useState<ScaleKey | 'auto'>(() => getStoredScale() ?? 'auto');
  const [motion, setMotionState] = useState<MotionPref>(() => getMotionPref());
  const [zoom, setZoom] = useState(() => resolveZoom());

  useEffect(() => {
    const on = () => setZoom(resolveZoom());
    window.addEventListener('vg-scale-change', on);
    return () => window.removeEventListener('vg-scale-change', on);
  }, []);

  const pickScale = (k: ScaleKey) => { setScale(k); setScaleState(k); };
  const effective: ScaleKey | 'auto' = scale === 'auto' ? (String(Math.round(zoom * 100)) as ScaleKey) : scale;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500/15 text-primary-600 dark:text-primary-400"><Monitor size={18} /></div>
          <div>
            <h2 className="font-display text-base font-bold">Size</h2>
            <p className="text-xs text-text-muted">How large everything appears. Compact is the default on computers.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          {SCALE_OPTIONS.map((o) => (
            <Choice key={o.key} active={effective === o.key} label={o.label} hint={o.hint} onClick={() => pickScale(o.key)} />
          ))}
        </div>
        <p className="mt-3 text-[11px] text-text-subtle">Phones and small tablets always use their normal size.</p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500/15 text-gold-600 dark:text-gold-400"><Zap size={18} /></div>
          <div>
            <h2 className="font-display text-base font-bold">Motion &amp; effects</h2>
            <p className="text-xs text-text-muted">Currently running in <span className="font-semibold text-text">{tier}</span> mode.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          {MOTION_OPTIONS.map((o) => (
            <Choice key={o.key} active={motion === o.key} label={o.label} hint={o.hint} onClick={() => { setMotionPref(o.key); setMotionState(o.key); }} />
          ))}
        </div>
      </div>
    </div>
  );
}
