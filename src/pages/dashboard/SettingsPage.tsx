import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { functionErrorMessage } from '@/lib/fnError';
import { UserGuideCard } from '@/components/help/UserGuideCard';
import { useAuth } from '@/context/AuthContext';
import type { CreditScoreEvent } from '@/lib/types';
import { User, Lock, Bell, Wallet, Scale, Building2, Phone, Mail, Check, Loader2, Award, TrendingUp, TrendingDown, Shield, AlertCircle, MessageSquare, Megaphone, Camera, Sparkles, RefreshCw , Monitor } from 'lucide-react';
import { OtpInput } from '@/components/auth/OtpInput';
import { EmailField } from '@/components/auth/EmailField';
import { SaveButton } from '@/components/motion/SaveButton';
import { DisplayTab } from './DisplaySettings';

type Tab = 'profile' | 'security' | 'notifications' | 'financials' | 'plan' | 'display' | 'legal';

export function SettingsPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('profile');
  const [dir, setDir] = useState(1);
  const isCooperative = profile?.entity_type === 'cooperative';
  const isSeller = profile?.role === 'seller';

  const tabs: { id: Tab; label: string; icon: typeof User }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'financials', label: 'Financials & Payouts', icon: Wallet },
    ...(isSeller ? [{ id: 'plan' as Tab, label: 'Plan', icon: Sparkles }] : []),
    { id: 'display', label: 'Display', icon: Monitor },
    { id: 'legal', label: 'Legal & Disputes', icon: Scale },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-text-muted">Manage your account, security, and preferences</p>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        {/* Tab sidebar */}
        <div className="lg:w-56 lg:shrink-0">
          <div className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setDir(tabs.findIndex((x) => x.id === t.id) >= tabs.findIndex((x) => x.id === tab) ? 1 : -1);
                  setTab(t.id);
                }}
                className={`group relative flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors active:scale-[0.98] ${
                  tab === t.id ? 'text-primary-700 dark:text-primary-400' : 'text-text-muted hover:bg-surface-2 hover:text-text'
                }`}
              >
                {tab === t.id && (
                  <motion.span
                    layoutId="settings-tab"
                    className="absolute inset-0 rounded-lg bg-primary-500/10"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <t.icon size={16} className="relative transition-transform duration-300 group-hover:scale-110" />
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1">
          <motion.div key={tab} initial={{ opacity: 0, x: dir * 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
            {tab === 'profile' && <ProfileTab />}
            {tab === 'security' && <SecurityTab />}
            {tab === 'notifications' && <NotificationsTab />}
            {tab === 'financials' && <FinancialsTab />}
            {tab === 'plan' && <PlanTab />}
            {tab === 'display' && <DisplayTab />}
            {tab === 'legal' && <LegalTab />}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function ProfileTab() {
  const { profile, refreshProfile } = useAuth();
  const [firstName, setFirstName] = useState(profile?.first_name || '');
  const [lastName, setLastName] = useState(profile?.last_name || '');
  const [orgName, setOrgName] = useState(profile?.organization_name || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file || !profile) return;
    setAvatarUploading(true);
    setError('');
    try {
      const path = `${profile.id}/avatar-${Date.now()}.${file.name.split('.').pop() || 'jpg'}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const { error: updateError } = await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', profile.id);
      if (updateError) throw updateError;
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload avatar.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSave = async () => {
    setBusy(true);
    setError('');
    try {
      const { error: updateError } = await supabase.from('profiles').update({
        first_name: firstName || null,
        last_name: lastName || null,
        organization_name: orgName || null,
        username,
        phone: phone || null,
      }).eq('id', profile!.id);
      if (updateError) throw updateError;
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save.');
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return null;
  const isCooperative = profile.entity_type === 'cooperative';

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <h2 className="font-display text-base font-bold">Account Details</h2>
        <p className="mt-1 text-xs text-text-muted">
          {isCooperative ? 'Cooperative / Organization' : 'Individual'} account · {profile.role === 'seller' ? 'Seller' : 'Buyer'}
        </p>

        <div className="mt-5 flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Avatar" className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-500/10 text-xl font-bold text-primary-600 dark:text-primary-400">
                {(profile.organization_name || profile.username)?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <label className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-surface bg-primary-600 text-white hover:bg-primary-700">
              {avatarUploading ? <Loader2 size={11} className="animate-spin" /> : <Camera size={11} />}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={avatarUploading}
                onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
              />
            </label>
          </div>
          <div>
            <p className="text-sm font-semibold">Profile photo</p>
            <p className="text-xs text-text-subtle">JPG or PNG, shown across the dashboard.</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {isCooperative ? (
            <FormField label="Organization name" icon={Building2} value={orgName} onChange={setOrgName} placeholder="Oyo State Farmers Co-op" />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="First name" icon={User} value={firstName} onChange={setFirstName} placeholder="Adebayo" />
              <FormField label="Last name" icon={User} value={lastName} onChange={setLastName} placeholder="Okonkwo" />
            </div>
          )}
          <FormField label="Username" icon={User} value={username} onChange={setUsername} placeholder="adebayo_farms" />
          <FormField label="Email" icon={Mail} value={profile.email} onChange={() => {}} disabled placeholder="Email" />
        </div>
      </div>

      {/* Phone number — for login only */}
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Phone Number</h2>
          {profile.phone_verified ? (
            <span className="flex items-center gap-1 rounded-full bg-success-500/10 px-2.5 py-1 text-xs font-semibold text-success-600 dark:text-success-400">
              <Check size={12} /> Verified
            </span>
          ) : (
            <span className="rounded-full bg-surface-3 px-2.5 py-1 text-xs font-medium text-text-subtle">Optional</span>
          )}
        </div>
        <p className="mt-1 text-xs text-text-muted">Add a phone number to enable phone login. This is used for authentication only — no SMS notifications are sent.</p>

        <div className="mt-4">
          <FormField label="Phone number" icon={Phone} value={phone} onChange={setPhone} placeholder="+234 800 000 0000" />
        </div>
      </div>

      {error && <p className="text-sm text-error-500">{error}</p>}

      <SaveButton busy={busy} saved={saved} onClick={handleSave} label="Save Changes" className="" />
    </div>
  );
}

function ChangeEmailCard() {
  const { profile, refreshProfile } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const sendCode = async () => {
    setError(''); setSuccess('');
    if (!newEmail || newEmail === profile?.email) { setError('Enter a different email address.'); return; }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ email: newEmail });
      if (updateError) throw updateError;
      setSent(true);
      setCooldown(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the email change.');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    setOtpError(false);
    setError('');
    setBusy(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({ email: newEmail, token: code, type: 'email_change' });
      if (verifyError) throw verifyError;
      await refreshProfile();
      setSuccess('Email updated.');
      setSent(false); setNewEmail(''); setOtp('');
    } catch (err) {
      setOtpError(true);
      setOtp('');
      setError(err instanceof Error ? err.message : "That code didn't work — try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
      <h2 className="font-display text-base font-bold">Change Email</h2>
      <p className="mt-1 text-xs text-text-subtle">Currently <strong className="text-text">{profile?.email}</strong></p>
      {!sent ? (
        <div className="mt-4 max-w-sm">
          <EmailField label="New email address" value={newEmail} onChange={setNewEmail} onEnter={sendCode} />
          <button
            onClick={sendCode}
            disabled={busy || !newEmail}
            className="mt-4 flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null} Send code
          </button>
        </div>
      ) : (
        <div className="mt-4 max-w-sm">
          <p className="text-xs text-text-muted">Enter the 6-digit code sent to <strong className="text-text">{newEmail}</strong>.</p>
          <div className="mt-3"><OtpInput value={otp} onChange={(v) => { setOtp(v); setOtpError(false); }} onComplete={verify} error={otpError} disabled={busy} /></div>
          <button
            onClick={() => { if (cooldown === 0) sendCode(); }}
            disabled={cooldown > 0 || busy}
            className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 disabled:text-text-subtle dark:text-primary-400"
          >
            <RefreshCw size={12} /> {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
        </div>
      )}
      {error && <p className="mt-4 text-sm text-error-500">{error}</p>}
      {success && <p className="mt-4 text-sm text-success-600 dark:text-success-400">{success}</p>}
    </div>
  );
}

function SecurityTab() {
  const { profile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChangePassword = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      if (newPassword !== confirmPassword) { setError('New passwords do not match.'); setBusy(false); return; }
      if (newPassword.length < 6) { setError('Password must be at least 6 characters.'); setBusy(false); return; }

      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      setSuccess('Password updated successfully.');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Verification status */}
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <h2 className="font-display text-base font-bold">Verification Status</h2>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3">
            <div className="flex items-center gap-2">
              <Mail size={16} className="text-text-muted" />
              <span className="text-sm font-medium">Email</span>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-success-500/10 px-2.5 py-1 text-xs font-semibold text-success-600 dark:text-success-400">
              <Check size={12} /> Verified
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3">
            <div className="flex items-center gap-2">
              <Phone size={16} className="text-text-muted" />
              <span className="text-sm font-medium">Phone</span>
            </div>
            <span className="rounded-full bg-surface-3 px-2.5 py-1 text-xs font-medium text-text-subtle">
              {profile?.phone_verified ? 'Verified' : 'Not verified'}
            </span>
          </div>
        </div>
      </div>

      {/* Change email */}
      <ChangeEmailCard />

      {/* Change password */}
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <h2 className="font-display text-base font-bold">Change Password</h2>
        <div className="mt-5 space-y-4">
          <FormField label="New password" icon={Lock} type="password" value={newPassword} onChange={setNewPassword} placeholder="At least 6 characters" />
          <FormField label="Confirm new password" icon={Lock} type="password" value={confirmPassword} onChange={setConfirmPassword} placeholder="Re-enter password" />
          {confirmPassword && newPassword !== confirmPassword && (
            <p className="text-xs font-medium text-error-500">Passwords do not match</p>
          )}
        </div>
        {error && <p className="mt-4 text-sm text-error-500">{error}</p>}
        {success && <p className="mt-4 text-sm text-success-600 dark:text-success-400">{success}</p>}
        <button
          onClick={handleChangePassword}
          disabled={busy || !newPassword || !confirmPassword || newPassword !== confirmPassword}
          className="mt-5 flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          Update Password
        </button>
      </div>

      {/* Active sessions */}
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <h2 className="font-display text-base font-bold">Active Sessions</h2>
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between rounded-xl bg-surface-2 p-3">
            <div>
              <p className="text-sm font-semibold">Current session</p>
              <p className="text-xs text-text-subtle">{navigator.userAgent.includes('Mobile') ? 'Mobile browser' : 'Desktop browser'}</p>
            </div>
            <span className="rounded-full bg-success-500/10 px-2.5 py-1 text-xs font-semibold text-success-600 dark:text-success-400">Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationsTab() {
  const { profile, refreshProfile } = useAuth();
  const [prefs, setPrefs] = useState<{ email: boolean; marketing: boolean }>({
    email: profile?.notification_prefs?.email ?? true,
    marketing: profile?.notification_prefs?.marketing ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setPrefs({
      email: profile.notification_prefs?.email ?? true,
      marketing: profile.notification_prefs?.marketing ?? false,
    });
  }, [profile]);

  const handleSave = async () => {
    setBusy(true);
    setError('');
    try {
      const { error } = await supabase.from('profiles').update({ notification_prefs: prefs }).eq('id', profile!.id);
      if (error) throw error;
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setBusy(false);
    }
  };

  const channels = [
    { key: 'email' as const, label: 'Email notifications', desc: 'Contract updates, dispute alerts, and important account activity', icon: Mail },
    { key: 'marketing' as const, label: 'Marketing emails', desc: 'Product updates, tips, and new feature announcements', icon: Megaphone },
  ];

  return (
    <div className="max-w-2xl space-y-6">
      {/* Always-on in-app banner */}
      <div className="flex items-center gap-3 rounded-2xl border border-primary-500/20 bg-primary-500/5 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-500/15 text-primary-600 dark:text-primary-400">
          <Bell size={18} />
        </div>
        <div>
          <p className="text-sm font-bold">In-app notifications are always on</p>
          <p className="text-xs text-text-muted">You'll always see alerts inside VeloGrow, regardless of these settings.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <h2 className="font-display text-base font-bold">Notification Channels</h2>
        <p className="mt-1 text-xs text-text-muted">Choose which emails you want to receive from VeloGrow.</p>

        <div className="mt-5 space-y-3">
          {channels.map((channel) => (
            <div
              key={channel.key}
              className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                prefs[channel.key] ? 'border-primary-500/30 bg-primary-500/5' : 'border-border bg-surface-2'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                  prefs[channel.key] ? 'bg-primary-500/15 text-primary-600 dark:text-primary-400' : 'bg-surface-3 text-text-subtle'
                }`}>
                  <channel.icon size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold">{channel.label}</p>
                  <p className="text-xs text-text-muted">{channel.desc}</p>
                </div>
              </div>
              <Toggle
                checked={prefs[channel.key]}
                onChange={(v) => setPrefs({ ...prefs, [channel.key]: v })}
              />
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-error-500">{error}</p>}

      <SaveButton busy={busy} saved={saved} onClick={handleSave} label="Save Preferences" className="" />
    </div>
  );
}

function FinancialsTab() {
  const { profile } = useAuth();
  const [creditEvents, setCreditEvents] = useState<CreditScoreEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [payoutType, setPayoutType] = useState<'local' | 'international'>('local');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [iban, setIban] = useState('');
  const [bankCountry, setBankCountry] = useState('');
  const [bankAddress, setBankAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    supabase.from('credit_score_events').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
      .then(({ data }) => { setCreditEvents((data as CreditScoreEvent[]) || []); setLoading(false); });
  }, [profile]);

  const handleSaveBank = async () => {
    setBusy(true);
    try {
      // Store bank details in profile metadata (in production, use a secure vault)
      await supabase.from('profiles').update({
        // Store as notification metadata for now — would be a separate table in production
      }).eq('id', profile!.id);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return null;

  const score = profile.credit_score;
  const scoreLabel = score >= 75 ? 'Excellent' : score >= 50 ? 'Good' : 'Building';
  const scoreColor = score >= 75 ? 'text-success-600 dark:text-success-400' : score >= 50 ? 'text-primary-600 dark:text-primary-400' : 'text-gold-600 dark:text-gold-400';

  return (
    <div className="max-w-2xl space-y-6">
      {/* Credit score breakdown */}
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Credit Score</h2>
          <Award size={20} className="text-gold-500" />
        </div>

        <div className="mt-5 flex items-center gap-6">
          <div className="relative flex h-24 w-24 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
              <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="6" className="text-surface-3" />
              <circle
                cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="6"
                className="text-primary-500"
                strokeDasharray={`${(score / 100) * 263.9} 263.9`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="font-display text-2xl font-extrabold">{score}</span>
              <p className="text-[10px] text-text-subtle">/ 100</p>
            </div>
          </div>
          <div>
            <p className={`font-display text-lg font-bold ${scoreColor}`}>{scoreLabel}</p>
            <p className="text-xs text-text-muted">Based on {creditEvents.length} events</p>
          </div>
        </div>

        {/* Score calculation formula */}
        <div className="mt-5 rounded-xl bg-surface-2 p-4">
          <p className="text-xs font-semibold text-text-muted">How your score is calculated:</p>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-text-muted">Base score</span><span className="font-semibold">+50</span></div>
            <div className="flex justify-between"><span className="text-text-muted">Per completed contract</span><span className="font-semibold">+2</span></div>
            <div className="flex justify-between"><span className="text-text-muted">On-time delivery</span><span className="font-semibold">+1</span></div>
            <div className="flex justify-between"><span className="text-text-muted">Dispute loss</span><span className="font-semibold text-error-500">-5</span></div>
            <div className="flex justify-between"><span className="text-text-muted">Dispute win</span><span className="font-semibold text-success-600">+2</span></div>
            <div className="flex justify-between border-t border-border pt-1.5"><span className="font-semibold">Maximum</span><span className="font-bold">100</span></div>
          </div>
        </div>

        {/* Event history */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-text-muted">Score history:</p>
          {loading ? (
            <div className="mt-3 flex justify-center"><Loader2 size={18} className="animate-spin text-primary-500" /></div>
          ) : creditEvents.length === 0 ? (
            <p className="mt-2 text-xs text-text-subtle">No score events yet.</p>
          ) : (
            <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
              {creditEvents.map((event) => (
                <div key={event.id} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2">
                  <div className="flex items-center gap-2">
                    {event.delta >= 0 ? <TrendingUp size={14} className="text-success-500" /> : <TrendingDown size={14} className="text-error-500" />}
                    <span className="text-xs font-medium">{event.event_type.replace(/_/g, ' ')}</span>
                  </div>
                  <span className={`text-xs font-bold ${event.delta >= 0 ? 'text-success-600 dark:text-success-400' : 'text-error-500'}`}>
                    {event.delta >= 0 ? '+' : ''}{event.delta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

const PRO_MONTHLY_PRICE = 5000; // ₦ — TODO: adjust once you've settled on real pricing

function PlanTab() {
  const { profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const tier = profile?.subscription_tier || 'free';

  // Coming back from Paystack's redirect after payment
  useEffect(() => {
    const reference = searchParams.get('reference') || searchParams.get('trxref');
    if (!reference) return;
    searchParams.delete('reference');
    searchParams.delete('trxref');
    setSearchParams(searchParams, { replace: true });

    (async () => {
      setBusy(true);
      try {
        const { data, error } = await supabase.functions.invoke('paystack-verify', { body: { reference } });
        if (error) throw new Error(await functionErrorMessage(error, 'Could not verify payment'));
        if (data?.error) throw new Error(data.error);
        if (data?.verified) {
          await refreshProfile();
          setNotice('Payment confirmed — you are now on Pro.');
        } else {
          setNotice(data?.message || 'Payment was not completed.');
        }
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Could not verify payment.');
      } finally {
        setBusy(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchPlan = async (next: 'free' | 'pro') => {
    if (!profile || busy || tier === next) return;
    setNotice('');

    // Downgrading needs no payment — do it instantly.
    if (next === 'free') {
      setBusy(true);
      await supabase.from('profiles').update({ subscription_tier: 'free' }).eq('id', profile.id);
      await refreshProfile();
      setBusy(false);
      return;
    }

    // Upgrading to Pro is a real charge.
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('paystack-init', {
        body: {
          purpose: 'subscription',
          amount: PRO_MONTHLY_PRICE,
          email: profile.email,
          userId: profile.id,
          origin: window.location.origin,
        },
      });
      if (error) throw new Error(await functionErrorMessage(error, 'Could not start payment'));
      if (data?.error) throw new Error(data.error);

      if (data.demo) {
        setNotice('Paystack key not set on the backend — payment could not be started. Set PAYSTACK_SECRET_KEY as a Supabase secret to enable upgrades.');
        setBusy(false);
        return;
      }

      window.location.href = data.authorization_url;
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not start payment.');
      setBusy(false);
    }
  };

  const plans: { id: 'free' | 'pro'; name: string; price: string; perks: string[] }[] = [
    {
      id: 'free',
      name: 'Free',
      price: '₦0',
      perks: ['Standard marketplace listing', 'Standard 5% facilitation fee', 'Basic analytics'],
    },
    {
      id: 'pro',
      name: 'Pro',
      price: `₦${PRO_MONTHLY_PRICE.toLocaleString('en-NG')}/mo`,
      perks: ['Priority placement in Nexus Hub search', 'Lower facilitation fee', 'Advanced analytics & buyer insights', 'Promote listings at a discount'],
    },
  ];

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold">Your plan</h2>
        <p className="text-sm text-text-muted">
          Upgrading charges your Paystack-linked card. Downgrading is instant and free.
        </p>
      </div>
      {notice && (
        <p className="rounded-xl border border-border bg-surface-2 px-4 py-2.5 text-sm text-text-muted">{notice}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => (
          <div
            key={p.id}
            className={`rounded-2xl border p-5 backdrop-blur-xl shadow-card transition-all duration-300 ${
              tier === p.id ? 'border-primary-500/60 bg-primary-500/5' : 'border-border/70 bg-surface/85 hover:border-primary-500/30'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">{p.name}</h3>
              {tier === p.id && (
                <span className="rounded-full bg-primary-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary-600 dark:text-primary-400">
                  Current
                </span>
              )}
            </div>
            <p className="mt-1 font-display text-xl font-extrabold">{p.price}</p>
            <ul className="mt-3 space-y-1.5">
              {p.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-1.5 text-xs text-text-muted">
                  <Check size={13} className="mt-0.5 shrink-0 text-primary-500" /> {perk}
                </li>
              ))}
            </ul>
            <button
              onClick={() => switchPlan(p.id)}
              disabled={busy || tier === p.id}
              className={`mt-4 w-full rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                tier === p.id
                  ? 'bg-surface-2 text-text-muted'
                  : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {tier === p.id ? 'Current plan' : busy ? 'Working…' : p.id === 'pro' ? `Pay ${p.price} & Upgrade` : `Switch to ${p.name}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function LegalTab() {
  return (
    <div className="max-w-2xl space-y-6">
      <UserGuideCard />
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <div className="flex items-center gap-2">
          <Scale size={20} className="text-primary-500" />
          <h2 className="font-display text-base font-bold">Dispute Preferences</h2>
        </div>
        <p className="mt-2 text-sm text-text-muted">
          VeloGrow's dispute resolution process: buyer disputes open a 48-hour window for seller counter-evidence,
          then a human reviewer assesses both sides and resolves.
        </p>
        <div className="mt-4 rounded-xl bg-surface-2 p-4">
          <div className="flex items-start gap-3">
            <Shield size={16} className="mt-0.5 shrink-0 text-primary-500" />
            <div className="text-xs text-text-muted">
              <p className="font-semibold text-text">Dispute timeline:</p>
              <ol className="mt-1 list-inside list-decimal space-y-0.5">
                <li>Buyer opens dispute within 72h inspection window</li>
                <li>Funds and countdown freeze immediately</li>
                <li>Seller has 48h to submit counter-evidence</li>
                <li>Human reviewer assesses both sides</li>
                <li>Resolution: funds released to seller or refunded to buyer</li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6">
        <h2 className="font-display text-base font-bold">Legal Documents</h2>
        <div className="mt-4 space-y-2">
          {[
            { label: 'Privacy Policy', href: '/privacy' },
            { label: 'Terms of Service', href: '/terms' },
            { label: 'Escrow Agreement', href: '/escrow-agreement' },
            { label: 'Dispute Policy', href: '/dispute-policy' },
          ].map((doc) => (
            <div key={doc.label} className="flex items-center justify-between rounded-xl bg-surface-2 p-3">
              <span className="text-sm font-medium">{doc.label}</span>
              <a
                href={doc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
              >
                View
              </a>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-error-500/20 bg-error-500/5 p-6">
        <div className="flex items-center gap-2">
          <AlertCircle size={18} className="text-error-500" />
          <h2 className="font-display text-base font-bold text-error-600 dark:text-error-400">Danger Zone</h2>
        </div>
        <p className="mt-2 text-xs text-text-muted">Account deletion is permanent and cannot be undone. All contracts must be resolved first.</p>
        <button className="mt-4 rounded-lg border border-error-500/30 px-4 py-2 text-xs font-semibold text-error-600 hover:bg-error-500/10 dark:text-error-400">
          Request Account Deletion
        </button>
      </div>
    </div>
  );
}

// ===== Shared components =====

function FormField({ label, icon: Icon, value, onChange, type = 'text', placeholder, disabled }: {
  label: string; icon: typeof User; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-text-muted">{label}</label>
      <div className="group relative">
        <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle transition-colors duration-300 group-focus-within:text-primary-500" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-10 pr-3 text-sm text-text outline-none transition-all duration-300 focus:border-primary-500 focus:bg-surface focus:shadow-[0_0_0_4px_rgba(16,185,129,0.12)] disabled:opacity-60"
        />
      </div>
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const isOn = Boolean(checked);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => onChange(!isOn)}
      className={`relative flex h-6 w-11 shrink-0 items-center rounded-full border px-0.5 transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
        isOn ? 'justify-end border-primary-500 bg-primary-500' : 'justify-start border-border bg-surface-3'
      }`}
    >
      <motion.span
        layout
        whileTap={{ width: 26 }}
        transition={{ type: 'spring', stiffness: 700, damping: 32 }}
        className="block h-5 w-5 rounded-full bg-white shadow-soft"
      />
    </button>
  );
}
