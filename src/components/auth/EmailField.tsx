import { useState, useRef, useEffect } from 'react';
import { Mail } from 'lucide-react';

const COMMON_DOMAINS = [
  'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com',
  'aol.com', 'live.com', 'protonmail.com',
];

interface EmailFieldProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  onEnter?: () => void;
}

export function EmailField({ label = 'Email', value, onChange, placeholder = 'you@example.com', autoComplete = 'email', onEnter }: EmailFieldProps) {
  const [highlighted, setHighlighted] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const atIndex = value.indexOf('@');
  const local = atIndex >= 0 ? value.slice(0, atIndex) : '';
  const domainTyped = atIndex >= 0 ? value.slice(atIndex + 1) : '';
  const suggestions = atIndex >= 0 && !dismissed
    ? COMMON_DOMAINS.filter((d) => d.startsWith(domainTyped) && d !== domainTyped).slice(0, 5)
    : [];
  const open = suggestions.length > 0;

  useEffect(() => { setHighlighted(0); }, [value]);
  useEffect(() => { setDismissed(false); }, [atIndex < 0]);

  // Close on outside click so a leftover dropdown never blocks the next field.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setDismissed(true);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const pick = (domain: string) => {
    onChange(`${local}@${domain}`);
    setDismissed(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (open) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setHighlighted((i) => (i + 1) % suggestions.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setHighlighted((i) => (i - 1 + suggestions.length) % suggestions.length); return; }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); pick(suggestions[highlighted]); return; }
      if (e.key === 'Escape') { setDismissed(true); return; }
    } else if (e.key === 'Enter' && onEnter) {
      onEnter();
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      {label && <label className="mb-1.5 block text-xs font-semibold text-text-muted">{label}</label>}
      <div className="relative">
        <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" />
        <input
          type="email"
          value={value}
          onChange={(e) => { onChange(e.target.value); setDismissed(false); }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode="email"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          className="w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-10 pr-3 text-sm text-text outline-none transition-colors focus:border-primary-500 focus:bg-surface"
        />
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-border bg-surface shadow-elevated">
          {suggestions.map((d, i) => (
            <button
              key={d}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); pick(d); }}
              onMouseEnter={() => setHighlighted(i)}
              className={`flex w-full items-center px-3 py-2 text-left text-sm transition-colors ${i === highlighted ? 'bg-primary-500/10 text-primary-700 dark:text-primary-400' : 'text-text-muted hover:bg-surface-2'}`}
            >
              <span className="text-text-subtle">{local}@</span><span className="font-semibold">{d}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
