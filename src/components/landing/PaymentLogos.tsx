interface LogoProps {
  className?: string;
}

/**
 * Paystack — brand marks: sky blue #00C3F3 + midnight navy #011B33.
 * Lowercase geometric-rounded wordmark, per current Paystack brand identity.
 */
export function PaystackLogo({ className = '' }: LogoProps) {
  return (
    <svg viewBox="0 0 130 40" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="10" width="20" height="20" rx="6" fill="#00C3F3" />
      <path d="M13 20.5l3.4 3.4 6.6-6.8" stroke="#011B33" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <text x="33" y="26" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontSize="16" fontWeight="800" fill="#011B33" letterSpacing="-0.3">paystack</text>
    </svg>
  );
}

/**
 * Flutterwave — brand marks: golden-orange flourish + dark blue wordmark
 * ("Flutter" bold navy, "wave" lighter blue), per Flutterwave brand identity.
 */
export function FlutterwaveLogo({ className = '' }: LogoProps) {
  return (
    <svg viewBox="0 0 150 40" className={className} xmlns="http://www.w3.org/2000/svg">
      <path
        d="M8 20c2-6 7-10 12-8 4 1.6 3 6-1 7-3.5 1-6-1-5-4 1-3.4 5-5.4 9-4"
        stroke="#F5A623"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="24" cy="14" r="2.4" fill="#F5A623" />
      <text x="34" y="26" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontSize="16" fontWeight="800" fill="#0A2472">Flutter<tspan fill="#3D7BF5" fontWeight="600">wave</tspan></text>
    </svg>
  );
}

/** Stripe — official mark via simple-icons (brand hex #635BFF). */
export function StripeLogo({ className = '' }: LogoProps) {
  return (
    <svg viewBox="0 0 130 40" className={className} xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(6, 8) scale(1)">
        <path
          d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z"
          fill="#635BFF"
        />
      </g>
      <text x="34" y="26" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontSize="16" fontWeight="700" fill="#635BFF" letterSpacing="-0.3">Stripe</text>
    </svg>
  );
}

/** PayPal — official mark via simple-icons (brand hex #002991). */
export function PayPalLogo({ className = '' }: LogoProps) {
  return (
    <svg viewBox="0 0 130 40" className={className} xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(4, 8) scale(1)">
        <path
          d="M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z"
          fill="#002991"
        />
      </g>
      <text x="32" y="26" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontSize="16" fontWeight="800" fill="#002991">Pay<tspan fill="#0070E0">Pal</tspan></text>
    </svg>
  );
}

/** Payoneer — official mark via simple-icons (brand hex #FF4800). */
export function PayoneerLogo({ className = '' }: LogoProps) {
  return (
    <svg viewBox="0 0 140 40" className={className} xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(4, 8) scale(1)">
        <path
          d="M1.474 3.31c.234 1.802 1.035 5.642 1.398 7.263.095.459.201.853.298 1.013.501.865.907-.287.907-.287C5.644 6.616 3.17 3.597 2.38 2.787c-.139-.15-.384-.332-.608-.396-.32-.095-.374.086-.374.236.01.148.065.565.075.682zm21.835-1.463c.31.224 1.386 1.355 0 1.526-1.984.234-5.76.373-12.022 5.61C8.92 10.968 3.607 16.311.76 22.957a.181.181 0 01-.216.106c-.255-.074-.714-.352-.48-1.418.32-1.44 3.201-8.938 10.817-15.552 2.485-2.155 8.416-7.232 12.426-4.245z"
          fill="#FF4800"
        />
      </g>
      <text x="32" y="26" fontFamily="'Plus Jakarta Sans', Arial, sans-serif" fontSize="16" fontWeight="700" fill="currentColor">Payoneer</text>
    </svg>
  );
}
