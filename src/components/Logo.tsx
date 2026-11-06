import { useTheme } from '@/context/ThemeContext';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: number;
}

export function LogoMark({ className = '', size = 40 }: { className?: string; size?: number }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="vg-leaf" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10b981" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
        <linearGradient id="vg-stem" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#059669" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Rounded square background */}
      <rect width="48" height="48" rx="12" fill={isDark ? '#0f1814' : '#ffffff'} />
      <rect x="0.5" y="0.5" width="47" height="47" rx="11.5" stroke={isDark ? '#1f2e27' : '#e0e8e4'} />
      {/* Stylized leaf + growth arrow */}
      <path
        d="M14 34 C14 24, 20 18, 30 14 C32 20, 30 28, 22 32 C18 33, 15 33, 14 34 Z"
        fill="url(#vg-leaf)"
      />
      <path
        d="M30 14 C33 13, 35 14, 34 16"
        stroke="url(#vg-stem)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Growth line */}
      <path
        d="M16 36 L24 28 L29 32 L36 22"
        stroke="#fbbf24"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="22" r="2.5" fill="#f59e0b" />
    </svg>
  );
}

export function Logo({ className = '', showText = true, size = 40 }: LogoProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      {showText && (
        <span className="font-display text-xl font-extrabold tracking-tight">
          Velo<span className="gradient-text">Grow</span>
        </span>
      )}
    </div>
  );
}
