import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type ConfirmState = 'verifying' | 'confirmed' | 'expired';

export function ConfirmPage() {
  const [state, setState] = useState<ConfirmState>('verifying');
  const navigate = useNavigate();

  useEffect(() => {
    let settled = false;

    const markConfirmed = () => {
      if (settled) return;
      settled = true;
      setState('confirmed');
      setTimeout(() => navigate('/dashboard', { replace: true }), 1800);
    };

    const markExpired = () => {
      if (settled) return;
      settled = true;
      setState('expired');
    };

    // Supabase appends ?error=...&error_code=otp_expired... on a dead/used link.
    const params = new URLSearchParams(window.location.search || window.location.hash.replace('#', '?'));
    if (params.get('error') || params.get('error_code')) {
      markExpired();
      return;
    }

    // If a session already exists (client parsed the link on load), we're done.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) markConfirmed();
    });

    // Otherwise wait for the client to finish exchanging the link for a session.
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) markConfirmed();
    });

    // Give the link exchange a reasonable window before calling it expired.
    const timeout = setTimeout(() => markExpired(), 8000);

    return () => {
      listener.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-2 px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm rounded-3xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-8 text-center shadow-elevated"
      >
        {state === 'verifying' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-600 dark:text-primary-400">
              <Loader2 size={32} className="animate-spin" />
            </div>
            <h1 className="mt-5 font-display text-xl font-extrabold">Verifying your email...</h1>
            <p className="mt-2 text-sm text-text-muted">Hang tight, this only takes a second.</p>
          </>
        )}

        {state === 'confirmed' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-500/10 text-success-600 dark:text-success-400">
              <CheckCircle2 size={32} />
            </div>
            <h1 className="mt-5 font-display text-xl font-extrabold">Email confirmed!</h1>
            <p className="mt-2 text-sm text-text-muted">Taking you to your dashboard...</p>
          </>
        )}

        {state === 'expired' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-error-500/10 text-error-600 dark:text-error-500">
              <XCircle size={32} />
            </div>
            <h1 className="mt-5 font-display text-xl font-extrabold">Link expired or already used</h1>
            <p className="mt-2 text-sm text-text-muted">
              This confirmation link is no longer valid. Links expire after 15 minutes — log in and we'll send you a fresh one.
            </p>
            <Link
              to="/auth"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700"
            >
              Back to login <ArrowRight size={16} />
            </Link>
          </>
        )}
      </motion.div>
    </div>
  );
}
