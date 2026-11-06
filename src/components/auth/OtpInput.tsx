import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
}

export function OtpInput({ length = 6, value, onChange, onComplete, disabled, error }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  useEffect(() => {
    if (value.length === length) onComplete?.(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const setDigit = (idx: number, digit: string) => {
    const next = digits.slice();
    next[idx] = digit;
    onChange(next.join(''));
  };

  const handleChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) { setDigit(idx, ''); return; }
    if (clean.length > 1) {
      // Pasted or autofilled block of digits — distribute from this box onward.
      const next = digits.slice();
      for (let i = 0; i < clean.length && idx + i < length; i++) next[idx + i] = clean[i];
      onChange(next.join(''));
      const landAt = Math.min(idx + clean.length, length - 1);
      refs.current[landAt]?.focus();
      return;
    }
    setDigit(idx, clean);
    if (idx < length - 1) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
      setDigit(idx - 1, '');
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      refs.current[idx + 1]?.focus();
    }
  };

  return (
    <div className="flex justify-center gap-2.5" onPaste={(e) => { e.preventDefault(); handleChange(0, e.clipboardData.getData('text')); }}>
      {digits.map((digit, idx) => (
        <motion.input
          key={idx}
          ref={(el) => { refs.current[idx] = el; }}
          value={digit}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onFocus={() => setFocusedIdx(idx)}
          onBlur={() => setFocusedIdx((cur) => (cur === idx ? null : cur))}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          animate={{
            scale: focusedIdx === idx ? 1.06 : 1,
            borderColor: error
              ? 'rgb(239 68 68 / 0.6)'
              : focusedIdx === idx
              ? 'rgb(5 150 105 / 0.9)'
              : digit
              ? 'rgb(5 150 105 / 0.35)'
              : 'rgb(148 163 158 / 0.3)',
            y: error ? [0, -3, 3, -2, 2, 0] : 0,
          }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="h-12 w-10 rounded-xl border bg-surface-2 text-center font-display text-xl font-bold text-text outline-none transition-colors sm:h-14 sm:w-12"
        />
      ))}
    </div>
  );
}
