import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ArrowLeft, ArrowRight, Check, Mail, Lock, User, Building2, ShoppingBag, Tractor, Loader2, AlertCircle, MailCheck, RefreshCw, Eye, EyeOff, ShieldCheck, KeyRound } from 'lucide-react';
import { OtpInput } from '@/components/auth/OtpInput';
import { EmailField } from '@/components/auth/EmailField';
import { AuthBackdrop } from '@/components/auth/AuthBackdrop';
import { useSpotlight } from '@/components/motion/useSpotlight';

type Step = 'credentials' | 'entity' | 'role' | 'details';
type Mode = 'login' | 'signup';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session, profile, needsSetup, refreshProfile, loading } = useAuth();
  useSpotlight();

  const [mode, setMode] = useState<Mode>(searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [step, setStep] = useState<Step>('credentials');
  const [referralCode, setReferralCode] = useState(searchParams.get('ref') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [entityType, setEntityType] = useState<'individual' | 'cooperative' | null>(null);
  const [role, setRole] = useState<'seller' | 'buyer' | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetOtpError, setResetOtpError] = useState(false);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const [pendingVerification, setPendingVerification] = useState(false);
  const [signupOtp, setSignupOtp] = useState('');
  const [signupOtpBusy, setSignupOtpBusy] = useState(false);
  const [signupOtpError, setSignupOtpError] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingEmail, setPendingEmail] = useState('');

  // Redirect if already logged in
  useEffect(() => {
    if (session && !loading) {
      if (needsSetup || (profile && !profile.username)) {
        // stay on page for finish-setup
      } else {
        navigate('/dashboard');
      }
    }
  }, [session, profile, needsSetup, loading, navigate]);

  // If logged in but needs setup (Google signup without metadata), show finish-setup
  const showFinishSetup = session && needsSetup;

  // Prefill name from Google's OAuth metadata (given_name/family_name,
  // falling back to splitting full_name/name) so it's saved to the profile
  // without ever asking the user to type it — this screen never shows name
  // fields, since Google already handles that.
  useEffect(() => {
    if (!showFinishSetup || !session?.user) return;
    if (firstName || lastName) return; // don't clobber anything already set

    const meta = session.user.user_metadata || {};
    let gFirst = meta.given_name || '';
    let gLast = meta.family_name || '';
    if (!gFirst && !gLast) {
      const full = meta.full_name || meta.name || '';
      if (full) {
        const parts = full.trim().split(/\s+/);
        gFirst = parts[0] || '';
        gLast = parts.slice(1).join(' ') || '';
      }
    }
    if (gFirst || gLast) {
      setFirstName(gFirst);
      setLastName(gLast);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFinishSetup, session]);

  const handleEmailAuth = async () => {
    setError('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setBusy(false);
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setBusy(false);
          return;
        }
        // Sign up with metadata so the trigger can create the profile
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/confirm`,
            data: {
              username: username || email.split('@')[0],
              entity_type: entityType || 'individual',
              role: role || 'seller',
              first_name: firstName || null,
              last_name: lastName || null,
              organization_name: organizationName || null,
            },
          },
        });
        if (signUpError) throw signUpError;

        // Use the user ID from the signUp response directly (getUser() returns null for unconfirmed users)
        const newUserId = signUpData.user?.id;

        // Fire welcome email (non-blocking — won't block login if it fails)
        if (newUserId) {
          try {
            const displayName = (entityType || 'individual') === 'cooperative'
              ? (organizationName || username || email.split('@')[0])
              : (firstName || username || email.split('@')[0]);
            await supabase.functions.invoke('send-email', {
              body: {
                template: 'welcome',
                to: email,
                userId: newUserId,
                data: {
                  displayName,
                  username: username || email.split('@')[0],
                  roleLabel: (role || 'seller') === 'seller' ? 'Seller / Supplier' : 'Buyer',
                  entityLabel: (entityType || 'individual') === 'cooperative' ? 'Cooperative / Organization' : 'Individual',
                  link: '/dashboard',
                },
              },
            });
          } catch { /* welcome email is non-blocking */ }
        }

        // Process referral code if present
        if (referralCode) {
          try {
            const { data: referral } = await supabase
              .from('referral_invites')
              .select('*')
              .eq('referral_code', referralCode)
              .eq('status', 'pending')
              .maybeSingle();
            if (referral) {
              const userId = newUserId;
              if (userId) {
                await supabase.from('team_members').insert({
                  organization_id: referral.organization_id,
                  user_id: userId,
                  role: referral.role,
                  invited_by: referral.organization_id,
                  status: 'active',
                });
                await supabase.from('referral_invites').update({ status: 'accepted' }).eq('id', referral.id);
                await supabase.from('notifications').insert({
                  user_id: referral.organization_id,
                  type: 'team_join',
                  title: 'A team member joined via referral',
                  body: `${username || email} joined your cooperative as ${referral.role.replace(/_/g, ' ')}.`,
                  link: '/dashboard/team',
                  read: false,
                });
                // Notify org owner via email (non-blocking)
                try {
                  const { data: orgProfile } = await supabase
                    .from('profiles')
                    .select('email')
                    .eq('id', referral.organization_id)
                    .maybeSingle();
                  if (orgProfile?.email) {
                    await supabase.functions.invoke('send-email', {
                      body: {
                        template: 'general',
                        to: orgProfile.email,
                        userId: referral.organization_id,
                        data: {
                          title: 'New Team Member Joined',
                          message: `<strong style="color:#047857;">${username || email}</strong> has joined your cooperative as <strong style="color:#047857;">${referral.role.replace(/_/g, ' ')}</strong>. You can now assign them tasks, share contracts, and collaborate on listings from your team dashboard.`,
                          actionLabel: 'View Team',
                          actionLink: `${window.location.origin}/dashboard/team`,
                          link: '/dashboard/team',
                        },
                      },
                    });
                  }
                } catch { /* org owner email is non-blocking */ }
              }
            }
          } catch { /* referral processing is non-blocking */ }
        }
        // Show pending verification screen instead of switching to login
        setPendingEmail(email);
        setPendingVerification(true);
      } else {
        // Login — try email, then username resolution
        let loginEmail = email;
        if (!email.includes('@')) {
          // resolve username to email
          const { data: profileData } = await supabase
            .from('profiles')
            .select('email')
            .eq('username', email)
            .maybeSingle();
          if (profileData?.email) loginEmail = profileData.email;
          else {
            setError('No account found with that username.');
            setBusy(false);
            return;
          }
        }
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        });
        if (signInError) throw signInError;
        // Check if email is verified
        if (signInData.user && !signInData.user.email_confirmed_at) {
          await supabase.auth.signOut();
          setPendingEmail(loginEmail);
          setPendingVerification(true);
          setBusy(false);
          return;
        }
        // AuthContext will handle redirect
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setResetError('');
    if (!resetEmail || !resetEmail.includes('@')) {
      setResetError('Enter a valid email address.');
      return;
    }
    setResetBusy(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth?mode=login`,
      });
      if (resetErr) throw resetErr;
      setResetSent(true);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not send reset email. Try again.');
    } finally {
      setResetBusy(false);
    }
  };

  useEffect(() => {
    if (resendCooldown <= 0 && resetCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((c) => Math.max(0, c - 1));
      setResetCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown, resetCooldown]);

  const verifyResetOtp = async (code: string) => {
    setResetOtpError(false);
    setResetError('');
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: resetEmail,
        token: code,
        type: 'recovery',
      });
      if (verifyError) throw verifyError;
    } catch (err) {
      setResetOtpError(true);
      setResetOtp('');
      setResetError(err instanceof Error ? err.message : "That code didn't work — try again.");
    }
  };

  const submitNewPassword = async () => {
    setResetError('');
    if (resetNewPassword.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    setResetBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: resetNewPassword });
      if (updateError) throw updateError;
      setResetDone(true);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not set new password.');
    } finally {
      setResetBusy(false);
    }
  };

  const resendResetOtp = async () => {
    if (resetCooldown > 0) return;
    setResetBusy(true);
    try {
      await supabase.auth.resetPasswordForEmail(resetEmail);
      setResetCooldown(30);
    } finally {
      setResetBusy(false);
    }
  };

  const closeForgotPassword = () => {
    setShowForgotPassword(false);
    setResetSent(false);
    setResetDone(false);
    setResetOtp('');
    setResetNewPassword('');
    setResetError('');
  };

  const handleGoogleAuth = async () => {
    setError('');
    setBusy(true);
    try {
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (googleError) throw googleError;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setBusy(false);
    }
  };

  const handleFinishSetup = async () => {
    setError('');
    setBusy(true);
    try {
      if (!entityType || !role || !username) {
        setError('Please fill in all required fields.');
        setBusy(false);
        return;
      }
      if (entityType === 'cooperative' && !organizationName) {
        setError('Please enter your organization name.');
        setBusy(false);
        return;
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          username,
          entity_type: entityType,
          role,
          first_name: entityType === 'individual' ? (firstName.trim() || null) : null,
          last_name: entityType === 'individual' ? (lastName.trim() || null) : null,
          organization_name: entityType === 'cooperative' ? organizationName : null,
        })
        .eq('id', session!.user.id);

      if (updateError) throw updateError;
      await refreshProfile();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
      setBusy(false);
    }
  };

  const passwordsMatch = mode !== 'signup' || password === confirmPassword;
  const canSubmitCredentials = mode === 'login'
    ? email && password
    : email && password && confirmPassword && passwordsMatch && username;

  // ===== Finish Setup (Google signup without metadata) =====
  if (showFinishSetup) {
    return (
      <FinishSetup
        entityType={entityType}
        setEntityType={setEntityType}
        role={role}
        setRole={setRole}
        organizationName={organizationName}
        setOrganizationName={setOrganizationName}
        username={username}
        setUsername={setUsername}
        error={error}
        busy={busy}
        onSubmit={handleFinishSetup}
      />
    );
  }

  // ===== Pending Email Verification =====
  if (pendingVerification) {
    const verifySignupOtp = async (code: string) => {
      setSignupOtpBusy(true);
      setSignupOtpError(false);
      setError('');
      try {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          email: pendingEmail,
          token: code,
          type: 'signup',
        });
        if (verifyError) throw verifyError;
        await refreshProfile();
        navigate('/dashboard');
      } catch (err) {
        setSignupOtpError(true);
        setSignupOtp('');
        setError(err instanceof Error ? err.message : 'That code didn\'t work — try again.');
      } finally {
        setSignupOtpBusy(false);
      }
    };

    const resend = async () => {
      if (resendCooldown > 0) return;
      setBusy(true);
      setError('');
      try {
        const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: pendingEmail });
        if (resendError) throw resendError;
        setInfo('New code sent — check your inbox.');
        setResendCooldown(30);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to resend.');
      } finally {
        setBusy(false);
      }
    };

    return (
      <OtpScreen
        icon={<ShieldCheck size={26} />}
        title="Enter your code"
        subtitle={<>We sent a 6-digit code to <strong className="text-text">{pendingEmail}</strong>.</>}
        otp={signupOtp}
        onOtpChange={setSignupOtp}
        onComplete={verifySignupOtp}
        busy={signupOtpBusy}
        error={signupOtpError}
        info={info}
        errorMessage={error}
        onResend={resend}
        resendCooldown={resendCooldown}
        onBack={() => { setPendingVerification(false); setMode('login'); setStep('credentials'); setSignupOtp(''); setError(''); setInfo(''); }}
      />
    );
  }

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-8">
      <AuthBackdrop />

      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <Link to="/" className="absolute left-4 top-4 flex items-center gap-2 text-sm text-text-muted hover:text-text">
        <ArrowLeft size={16} /> Home
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 36, scale: 0.96, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformPerspective: 1100 }}
        className="w-full max-w-md"
      >
        <div className="ring-border rounded-3xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-8 shadow-elevated">
          <div className="flex flex-col items-center text-center">
            <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
              <Logo size={44} showText={false} />
            </motion.div>
            <h1 className="mt-4 font-display text-2xl font-extrabold">
              {mode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-1.5 text-sm text-text-muted">
              {mode === 'signup' ? 'Free to start. No listing fees.' : 'Log in to your VeloGrow account.'}
            </p>
          </div>

          {/* Mode tabs */}
          <div className="mt-6 flex rounded-xl bg-surface-2 p-1">
            <button
              onClick={() => { setMode('login'); setStep('credentials'); setError(''); setInfo(''); }}
              className={`relative flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
                mode === 'login' ? 'text-text' : 'text-text-muted hover:text-text'
              }`}
            >
              {mode === 'login' && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-lg bg-surface shadow-soft" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">Log In</span>
            </button>
            <button
              onClick={() => { setMode('signup'); setStep('credentials'); setError(''); setInfo(''); }}
              className={`relative flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
                mode === 'signup' ? 'text-text' : 'text-text-muted hover:text-text'
              }`}
            >
              {mode === 'signup' && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-lg bg-surface shadow-soft" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">Sign Up</span>
            </button>
          </div>

          {/* Google button (always available) */}
          <button
            onClick={handleGoogleAuth}
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-3 rounded-xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 py-3 text-sm font-semibold transition-colors hover:bg-surface-2 disabled:opacity-50"
          >
            <GoogleIcon />
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium text-text-subtle">or</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          {/* Signup steps */}
          <AnimatePresence mode="wait">
            {mode === 'signup' && step === 'credentials' && (
              <motion.form
                key="cred" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4"
                onSubmit={(e) => { e.preventDefault(); if (canSubmitCredentials) { setError(''); setStep('entity'); } }}
              >
                <Field icon={User} label="Username" value={username} onChange={setUsername} placeholder="e.g. adebayo_farms" autoComplete="username" />
                <EmailField value={email} onChange={setEmail} />
                <Field icon={Lock} label="Password" type="password" value={password} onChange={setPassword} placeholder="At least 6 characters" autoComplete="new-password" />
                <div>
                  <Field icon={Lock} label="Confirm password" type="password" value={confirmPassword} onChange={setConfirmPassword} placeholder="Re-enter password" autoComplete="new-password" />
                  {confirmPassword && !passwordsMatch && (
                    <p className="mt-1.5 text-xs font-medium text-error-500">Passwords do not match</p>
                  )}
                  {confirmPassword && passwordsMatch && (
                    <p className="mt-1.5 text-xs font-medium text-success-600">Passwords match</p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!canSubmitCredentials}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-40"
                >
                  Continue <ArrowRight size={16} />
                </button>
              </motion.form>
            )}

            {mode === 'signup' && step === 'entity' && (
              <motion.div key="entity" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <p className="text-sm font-medium text-text-muted">What best describes you?</p>
                <ChoiceCard
                  icon={User}
                  title="Individual"
                  desc="A single farmer, trader, or buyer acting on your own."
                  selected={entityType === 'individual'}
                  onClick={() => setEntityType('individual')}
                />
                <ChoiceCard
                  icon={Building2}
                  title="Cooperative / Organization"
                  desc="A group of farmers or a company with multiple team members."
                  selected={entityType === 'cooperative'}
                  onClick={() => setEntityType('cooperative')}
                />
                <div className="flex gap-3">
                  <button onClick={() => setStep('credentials')} className="rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-muted hover:bg-surface-2">
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    onClick={() => { if (entityType) { setError(''); setStep('role'); } }}
                    disabled={!entityType}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {mode === 'signup' && step === 'role' && (
              <motion.div key="role" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <p className="text-sm font-medium text-text-muted">Are you selling or buying?</p>
                <ChoiceCard
                  icon={Tractor}
                  title="Seller / Supplier"
                  desc="You produce or aggregate agricultural goods for sale."
                  selected={role === 'seller'}
                  onClick={() => setRole('seller')}
                />
                <ChoiceCard
                  icon={ShoppingBag}
                  title="Buyer"
                  desc="You procure agricultural goods for your business."
                  selected={role === 'buyer'}
                  onClick={() => setRole('buyer')}
                />
                <div className="flex gap-3">
                  <button onClick={() => setStep('entity')} className="rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-muted hover:bg-surface-2">
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    onClick={() => { if (role) { setError(''); setStep('details'); } }}
                    disabled={!role}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {mode === 'signup' && step === 'details' && (
              <motion.form
                key="details" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4"
                onSubmit={(e) => { e.preventDefault(); if (!busy && (entityType === 'individual' ? firstName && lastName : organizationName)) handleEmailAuth(); }}
              >
                {entityType === 'individual' ? (
                  <>
                    <Field icon={User} label="First name" value={firstName} onChange={setFirstName} placeholder="Adebayo" autoComplete="given-name" />
                    <Field icon={User} label="Last name" value={lastName} onChange={setLastName} placeholder="Okonkwo" autoComplete="family-name" />
                  </>
                ) : (
                  <Field icon={Building2} label="Organization name" value={organizationName} onChange={setOrganizationName} placeholder="Oyo State Farmers Co-op" autoComplete="organization" />
                )}
                <div className="rounded-xl bg-surface-2 p-3 text-xs text-text-muted">
                  <p><span className="font-semibold text-text">Username:</span> {username}</p>
                  <p><span className="font-semibold text-text">Type:</span> {entityType === 'individual' ? 'Individual' : 'Cooperative'}</p>
                  <p><span className="font-semibold text-text">Role:</span> {role === 'seller' ? 'Seller / Supplier' : 'Buyer'}</p>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep('role')} className="rounded-xl border border-border px-4 py-3 text-sm font-semibold text-text-muted hover:bg-surface-2">
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    type="submit"
                    disabled={busy || (entityType === 'individual' ? !firstName || !lastName : !organizationName)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                    Create Account
                  </button>
                </div>
              </motion.form>
            )}

            {mode === 'login' && (
              <motion.form
                key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4"
                onSubmit={(e) => { e.preventDefault(); if (!busy && email && password) handleEmailAuth(); }}
              >
                <Field icon={Mail} label="Email or username" value={email} onChange={setEmail} placeholder="you@example.com or adebayo_farms" autoComplete="username" />
                <Field icon={Lock} label="Password" type="password" value={password} onChange={setPassword} placeholder="Your password" autoComplete="current-password" />
                <button
                  type="button"
                  onClick={() => { setShowForgotPassword(true); setResetEmail(email); setResetSent(false); setResetError(''); }}
                  className="-mt-2 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
                  Forgot password?
                </button>
                <button
                  type="submit"
                  disabled={busy || !email || !password}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : null}
                  Log In
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Error / Info */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-error-500/10 p-3 text-sm text-error-600 dark:text-error-500">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {info && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-primary-500/10 p-3 text-sm text-primary-700 dark:text-primary-400">
              <Check size={16} className="mt-0.5 shrink-0" />
              <span>{info}</span>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-text-subtle">
          By continuing, you agree to VeloGrow's{' '}
          <Link to="/auth" className="underline hover:text-text">Terms</Link> and{' '}
          <Link to="/auth" className="underline hover:text-text">Privacy Policy</Link>.
        </p>
      </motion.div>

      {/* Forgot password modal — email, then a 6-digit code + new password, then done */}
      <AnimatePresence>
        {showForgotPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={closeForgotPassword}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm overflow-hidden rounded-2xl border border-border/70 bg-surface/95 backdrop-blur-xl p-6 shadow-elevated"
            >
              <AnimatePresence mode="wait">
                {resetDone ? (
                  <motion.div key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
                    <motion.div
                      initial={{ scale: 0.6, rotate: -8 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                      className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400"
                    >
                      <Check size={22} />
                    </motion.div>
                    <h3 className="mt-3 font-display text-base font-bold">Password updated</h3>
                    <p className="mt-1 text-xs text-text-muted">You're signed in with your new password.</p>
                    <button
                      onClick={() => { closeForgotPassword(); navigate('/dashboard'); }}
                      className="mt-4 w-full rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
                    >
                      Continue
                    </button>
                  </motion.div>
                ) : resetSent ? (
                  <motion.div key="otp" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400"><KeyRound size={16} /></div>
                      <div>
                        <h3 className="font-display text-sm font-bold">Enter your code</h3>
                        <p className="text-xs text-text-subtle">Sent to {resetEmail}</p>
                      </div>
                    </div>

                    <div className="mt-5"><OtpInput value={resetOtp} onChange={(v) => { setResetOtp(v); setResetOtpError(false); }} onComplete={verifyResetOtp} error={resetOtpError} /></div>

                    {resetOtp.length === 6 && !resetOtpError && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 overflow-hidden">
                        <label className="mb-1.5 block text-xs font-semibold text-text-muted">New password</label>
                        <div className="relative">
                          <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" />
                          <input type="password" value={resetNewPassword} onChange={(e) => setResetNewPassword(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !resetBusy && resetNewPassword.length >= 6) submitNewPassword(); }}
                            autoComplete="new-password" placeholder="At least 6 characters"
                            className="w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary-500" />
                        </div>
                      </motion.div>
                    )}

                    {resetError && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-error-500/10 p-2.5 text-xs text-error-600">
                        <AlertCircle size={14} className="shrink-0" /><span>{resetError}</span>
                      </div>
                    )}

                    {resetOtp.length === 6 && !resetOtpError && (
                      <button
                        onClick={submitNewPassword}
                        disabled={resetBusy || resetNewPassword.length < 6}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                      >
                        {resetBusy ? <Loader2 size={15} className="animate-spin" /> : null} Set new password
                      </button>
                    )}

                    <button
                      onClick={resendResetOtp}
                      disabled={resetCooldown > 0 || resetBusy}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 disabled:text-text-subtle dark:text-primary-400"
                    >
                      <RefreshCw size={12} /> {resetCooldown > 0 ? `Resend in ${resetCooldown}s` : 'Resend code'}
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="email" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}
                    onSubmit={async (e) => { e.preventDefault(); if (!resetBusy && resetEmail) { await handleForgotPassword(); setResetCooldown(30); } }}
                  >
                    <h3 className="font-display text-base font-bold">Reset your password</h3>
                    <p className="mt-1 text-xs text-text-muted">We'll send a 6-digit code to your email.</p>
                    <div className="mt-4">
                      <EmailField value={resetEmail} onChange={setResetEmail} />
                    </div>
                    {resetError && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-error-500/10 p-2.5 text-xs text-error-600">
                        <AlertCircle size={14} className="shrink-0" /><span>{resetError}</span>
                      </div>
                    )}
                    <div className="mt-5 flex gap-2">
                      <button type="button" onClick={closeForgotPassword} className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold hover:bg-surface-2">Cancel</button>
                      <button
                        type="submit"
                        disabled={resetBusy}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                      >
                        {resetBusy ? <Loader2 size={15} className="animate-spin" /> : null} Send code
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ===== Sub-components =====

function Field({
  icon: Icon, label, value, onChange, type = 'text', placeholder, autoComplete,
}: {
  icon: typeof User; label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; autoComplete?: string;
}) {
  const [reveal, setReveal] = useState(false);
  const isPassword = type === 'password';

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-text-muted">{label}</label>
      <div className="relative">
        <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" />
        <input
          type={isPassword && reveal ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={type === 'email' ? 'email' : undefined}
          className={`w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-10 text-sm text-text outline-none transition-colors focus:border-primary-500 focus:bg-surface focus:shadow-[0_0_0_4px_rgba(16,185,129,0.12)] ${isPassword ? 'pr-10' : 'pr-3'}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text"
            tabIndex={-1}
          >
            {reveal ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

function ChoiceCard({
  icon: Icon, title, desc, selected, onClick,
}: {
  icon: typeof User; title: string; desc: string; selected: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-all ${
        selected ? 'border-primary-500 bg-primary-500/5 ring-1 ring-primary-500' : 'border-border bg-surface-2 hover:border-border-strong'
      }`}
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-primary-500 text-white' : 'bg-surface-3 text-text-muted'}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="font-display text-sm font-bold">{title}</p>
        <p className="mt-0.5 text-xs text-text-muted">{desc}</p>
      </div>
      {selected && <Check size={18} className="ml-auto text-primary-500" />}
    </button>
  );
}

function FinishSetup({
  entityType, setEntityType, role, setRole,
  organizationName, setOrganizationName, username, setUsername, error, busy, onSubmit,
}: {
  entityType: 'individual' | 'cooperative' | null;
  setEntityType: (v: 'individual' | 'cooperative') => void;
  role: 'seller' | 'buyer' | null;
  setRole: (v: 'seller' | 'buyer') => void;
  organizationName: string; setOrganizationName: (v: string) => void;
  username: string; setUsername: (v: string) => void;
  error: string; busy: boolean; onSubmit: () => void;
}) {
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-8">
      <AuthBackdrop />
      <div className="absolute right-4 top-4"><ThemeToggle /></div>

      <motion.div
        initial={{ opacity: 0, y: 36, scale: 0.96, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformPerspective: 1100 }}
        className="w-full max-w-md"
      >
        <div className="ring-border rounded-3xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-8 shadow-elevated">
          <div className="text-center">
            <Logo size={44} showText={false} />
            <h1 className="mt-4 font-display text-2xl font-extrabold">Finish setting up</h1>
            <p className="mt-1.5 text-sm text-text-muted">Tell us a bit more to complete your account.</p>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold text-text-muted">Account type</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setEntityType('individual')} className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${entityType === 'individual' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-surface-2'}`}>
                  <User size={16} /> Individual
                </button>
                <button onClick={() => setEntityType('cooperative')} className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${entityType === 'cooperative' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-surface-2'}`}>
                  <Building2 size={16} /> Cooperative
                </button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-text-muted">Your role</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setRole('seller')} className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${role === 'seller' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-surface-2'}`}>
                  <Tractor size={16} /> Seller
                </button>
                <button onClick={() => setRole('buyer')} className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-semibold transition-all ${role === 'buyer' ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-surface-2'}`}>
                  <ShoppingBag size={16} /> Buyer
                </button>
              </div>
            </div>

            {entityType === 'cooperative' ? (
              <Field icon={Building2} label="Organization name" value={organizationName} onChange={setOrganizationName} placeholder="Oyo State Farmers Co-op" autoComplete="organization" />
            ) : null}

            <Field icon={User} label="Username" value={username} onChange={setUsername} placeholder="adebayo_farms" autoComplete="username" />
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-error-500/10 p-3 text-sm text-error-600 dark:text-error-500">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={onSubmit}
            disabled={busy}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Complete Setup
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
      <path d="M16.51 8.18c0-.55-.05-1.08-.14-1.59H9v3.01h4.21c-.18.97-.74 1.79-1.58 2.34v1.95h2.55c1.49-1.37 2.33-3.4 2.33-5.71z" fill="#4285F4" />
      <path d="M9 17c2.13 0 3.92-.71 5.22-1.92l-2.55-1.95c-.71.47-1.61.75-2.67.75-2.05 0-3.79-1.39-4.41-3.25H1.96v2.02C3.25 15.19 5.97 17 9 17z" fill="#34A853" />
      <path d="M4.59 10.63c-.16-.47-.25-.97-.25-1.63s.09-1.16.25-1.63V5.35H1.96C1.43 6.4 1.12 7.66 1.12 9s.31 2.6.84 3.65l2.63-2.02z" fill="#FBBC05" />
      <path d="M9 4.75c1.16 0 2.2.4 3.02 1.18l2.27-2.27C12.92 2.4 11.13 1.7 9 1.7c-3.03 0-5.75 1.81-7.04 4.45l2.63 2.02C5.21 6.14 6.95 4.75 9 4.75z" fill="#EA4335" />
    </svg>
  );
}

function OtpScreen({
  icon, title, subtitle, otp, onOtpChange, onComplete, busy, error, errorMessage, info, onResend, resendCooldown, onBack,
}: {
  icon: React.ReactNode; title: string; subtitle: React.ReactNode;
  otp: string; onOtpChange: (v: string) => void; onComplete: (code: string) => void;
  busy: boolean; error: boolean; errorMessage: string; info: string;
  onResend: () => void; resendCooldown: number; onBack: () => void;
}) {
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-bg px-4 py-8">
      <AuthBackdrop />
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <Link to="/" className="absolute left-4 top-4 flex items-center gap-2 text-sm text-text-muted hover:text-text">
        <ArrowLeft size={15} /> Home
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="w-full max-w-[380px]"
      >
        <div className="ring-border rounded-2xl border border-border/70 bg-surface/90 backdrop-blur-xl shadow-elevated p-6">
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.7, rotate: -6 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 14, delay: 0.1 }}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400"
            >
              {icon}
            </motion.div>
            <h1 className="mt-4 font-display text-lg font-bold">{title}</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-text-muted">{subtitle}</p>
          </div>

          <div className="mt-6">
            <OtpInput value={otp} onChange={onOtpChange} onComplete={onComplete} disabled={busy} error={error} />
          </div>

          {busy && (
            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-text-subtle">
              <Loader2 size={13} className="animate-spin" /> Verifying…
            </div>
          )}

          {errorMessage && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 flex items-start gap-2 overflow-hidden rounded-xl bg-error-500/10 p-2.5 text-xs text-error-600 dark:text-error-500">
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </motion.div>
          )}
          {info && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 flex items-start gap-2 overflow-hidden rounded-xl bg-primary-500/10 p-2.5 text-xs text-primary-700 dark:text-primary-400">
              <Check size={13} className="mt-0.5 shrink-0" />
              <span>{info}</span>
            </motion.div>
          )}

          <button
            onClick={onResend}
            disabled={resendCooldown > 0 || busy}
            className="mt-5 flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 disabled:text-text-subtle dark:text-primary-400"
          >
            <RefreshCw size={12} /> {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Didn't get it? Resend code"}
          </button>
          <button
            onClick={onBack}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-xs font-semibold text-text-muted hover:bg-surface-2"
          >
            <ArrowLeft size={13} /> Back to login
          </button>
        </div>
      </motion.div>
    </div>
  );
}