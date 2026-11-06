import { useEffect, useState, useCallback } from 'react';
import { StarShape } from '@/components/motion/StarShape';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { TeamMember, Profile, PayoutRequest } from '@/lib/types';
import { Users, Plus, X, Shield, Eye, Calculator, Loader2, Mail, Check, Clock, AlertCircle, UserCog, ScrollText } from 'lucide-react';
import { EmailField } from '@/components/auth/EmailField';

const roleInfo = {
  manager: { label: 'Manager', icon: UserCog, color: 'bg-primary-500/10 text-primary-600 dark:text-primary-400', desc: 'Can create listings, approve payouts, and invite/remove team' },
  admin: { label: 'Admin', icon: Shield, color: 'bg-error-500/10 text-error-600 dark:text-error-500', desc: 'Manager-equivalent access — can approve payouts and manage listings' },
  support_officer: { label: 'Support Officer', icon: Eye, color: 'bg-accent-500/10 text-accent-600 dark:text-accent-400', desc: 'View access plus can update contract status' },
  financial_auditor: { label: 'Financial Auditor', icon: Calculator, color: 'bg-gold-500/10 text-gold-600 dark:text-gold-400', desc: 'View-only financial records and reviews disputes' },
};

export function TeamPage() {
  const { profile } = useAuth();
  const [members, setMembers] = useState<(TeamMember & { profile?: Profile })[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'payouts' | 'activity'>('members');

  const fetchData = useCallback(async () => {
    if (!profile) return;
    const [membersRes, payoutsRes] = await Promise.all([
      supabase.from('team_members').select('*').eq('organization_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('payout_requests').select('*').eq('seller_id', profile.id).order('created_at', { ascending: false }),
    ]);

    // Fetch profiles for each member
    const membersData = (membersRes.data as TeamMember[]) || [];
    const memberProfiles = await Promise.all(
      membersData.map(async (m) => {
        const { data: p } = await supabase.from('profiles').select('*').eq('id', m.user_id).maybeSingle();
        return { ...m, profile: p as Profile };
      })
    );
    setMembers(memberProfiles);
    setPayouts((payoutsRes.data as PayoutRequest[]) || []);
    setLoading(false);
  }, [profile]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (profile?.entity_type !== 'cooperative') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 text-text-subtle">
          <Users size={32} />
        </div>
        <h2 className="mt-4 font-display text-lg font-bold">Team is for Cooperative accounts</h2>
        <p className="mt-1 max-w-sm text-sm text-text-muted">
          You're on an Individual account. Switch to a Cooperative account in Settings to manage team members and roles.
        </p>
      </div>
    );
  }

  const isManager = true; // Org owner is always manager

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Team</h1>
          <p className="mt-1 text-sm text-text-muted">Manage roles, approvals, and activity for {profile.organization_name || profile.username}</p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          <Plus size={18} /> Invite Member
        </button>
      </div>

      {/* Role legend */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {Object.entries(roleInfo).map(([key, info]) => (
          <div key={key} className="rounded-xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4">
            <div className="flex items-center gap-2">
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${info.color}`}>
                <info.icon size={16} />
              </div>
              <span className="text-sm font-bold">{info.label}</span>
            </div>
            <p className="mt-2 text-xs text-text-muted">{info.desc}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2">
        {(['members', 'payouts', 'activity'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
              activeTab === t ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400' : 'text-text-muted hover:bg-surface-2'
            }`}
          >
            {t === 'payouts' ? 'Payout Approvals' : t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 size={24} className="animate-spin text-primary-500" />
        </div>
      ) : activeTab === 'members' ? (
        <div className="mt-6 space-y-3">
          {/* Owner row */}
          <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-500/10 text-sm font-bold text-primary-600 dark:text-primary-400">
              {(profile.organization_name || profile.username)[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">{profile.organization_name || profile.username} (You)</p>
              <p className="text-xs text-text-subtle">@{profile.username} · Owner</p>
            </div>
            <span className="rounded-full bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">Manager</span>
          </div>

          {members.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
              <StarShape shape="globe" size={96} count={2200} />
              <p className="mt-2 text-sm font-semibold">No team members yet</p>
              <p className="mt-1 text-xs text-text-muted">Invite team members to collaborate on contracts and approvals.</p>
            </div>
          ) : (
            members.map((member, i) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-3 text-sm font-bold text-text-muted">
                  {member.profile?.username?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold">{member.profile?.username || 'Unknown'}</p>
                  <p className="text-xs text-text-subtle">{member.profile?.email || ''}</p>
                </div>
                {isManager && member.status === 'active' ? (
                  <select
                    value={member.role}
                    onChange={async (e) => {
                      await supabase.from('team_members').update({ role: e.target.value }).eq('id', member.id);
                      fetchData();
                    }}
                    className={`rounded-full border-0 px-3 py-1 text-xs font-semibold outline-none ${roleInfo[member.role].color}`}
                  >
                    {Object.entries(roleInfo).map(([key, info]) => (
                      <option key={key} value={key}>{info.label}</option>
                    ))}
                  </select>
                ) : (
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${roleInfo[member.role].color}`}>
                    {roleInfo[member.role].label}
                  </span>
                )}
                {member.status === 'invited' && (
                  <span className="rounded-full bg-gold-500/10 px-2.5 py-0.5 text-xs font-medium text-gold-600 dark:text-gold-400">Pending</span>
                )}
                {isManager && member.status === 'active' && (
                  <button
                    onClick={async () => {
                      await supabase.from('team_members').update({ status: 'removed' }).eq('id', member.id);
                      fetchData();
                    }}
                    className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-text-muted hover:bg-error-500/10 hover:text-error-500"
                  >
                    Remove
                  </button>
                )}
              </motion.div>
            ))
          )}
        </div>
      ) : activeTab === 'payouts' ? (
        <PayoutApprovals payouts={payouts} onUpdate={fetchData} />
      ) : (
        <ActivityLog members={members} />
      )}

      <AnimatePresence>
        {showInvite && <InviteModal onClose={() => { setShowInvite(false); fetchData(); }} />}
      </AnimatePresence>
    </div>
  );
}

function PayoutApprovals({ payouts, onUpdate }: { payouts: PayoutRequest[]; onUpdate: () => void }) {
  const { profile } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);

  const handleApprove = async (payout: PayoutRequest, role: 'manager' | 'auditor') => {
    setBusy(payout.id);
    try {
      const updates: Record<string, unknown> = {};
      if (role === 'manager') {
        updates.manager_approved_by = profile!.id;
        updates.manager_approved_at = new Date().toISOString();
      } else {
        updates.auditor_approved_by = profile!.id;
        updates.auditor_approved_at = new Date().toISOString();
      }

      // Check if both approvals exist
      const managerApproved = role === 'manager' || payout.manager_approved_by;
      const auditorApproved = role === 'auditor' || payout.auditor_approved_by;
      if (managerApproved && auditorApproved) {
        updates.status = 'approved';
      }

      await supabase.from('payout_requests').update(updates).eq('id', payout.id);
      onUpdate();
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(null);
    }
  };

  if (payouts.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
        <StarShape shape="coin" size={88} count={2000} />
        <p className="mt-2 text-sm font-semibold">No payout requests</p>
        <p className="mt-1 max-w-xs text-xs text-text-muted">Payouts above ₦500,000 require both Manager and Financial Auditor approval.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {payouts.map((payout) => (
        <div key={payout.id} className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-extrabold">₦{payout.amount.toLocaleString('en-NG', { maximumFractionDigits: 0 })}</p>
              <p className="text-xs text-text-subtle">
                {new Date(payout.created_at).toLocaleDateString('en-NG', { dateStyle: 'medium' })}
                {payout.bank_name && ` · ${payout.bank_name}`}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              {payout.requires_dual_approval && (
                <span className="rounded-full bg-gold-500/10 px-2.5 py-0.5 text-xs font-semibold text-gold-600 dark:text-gold-400">Dual approval required</span>
              )}
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                payout.status === 'approved' ? 'bg-success-500/10 text-success-600 dark:text-success-400'
                : payout.status === 'pending' ? 'bg-gold-500/10 text-gold-600 dark:text-gold-400'
                : 'bg-surface-3 text-text-subtle'
              }`}>{payout.status}</span>
            </div>
          </div>

          {payout.requires_dual_approval && payout.status === 'pending' && (
            <div className="mt-4 flex items-center gap-3 border-t border-border pt-3">
              <div className="flex items-center gap-1.5 text-xs">
                {payout.manager_approved_by ? (
                  <Check size={14} className="text-success-500" />
                ) : (
                  <Clock size={14} className="text-text-subtle" />
                )}
                <span className={payout.manager_approved_by ? 'text-success-600 dark:text-success-400' : 'text-text-subtle'}>Manager</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {payout.auditor_approved_by ? (
                  <Check size={14} className="text-success-500" />
                ) : (
                  <Clock size={14} className="text-text-subtle" />
                )}
                <span className={payout.auditor_approved_by ? 'text-success-600 dark:text-success-400' : 'text-text-subtle'}>Auditor</span>
              </div>
              <div className="ml-auto flex gap-2">
                <button
                  onClick={() => handleApprove(payout, 'manager')}
                  disabled={busy === payout.id || !!payout.manager_approved_by}
                  className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
                >
                  Approve as Manager
                </button>
                <button
                  onClick={() => handleApprove(payout, 'auditor')}
                  disabled={busy === payout.id || !!payout.auditor_approved_by}
                  className="rounded-lg bg-gold-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-gold-700 disabled:opacity-40"
                >
                  Approve as Auditor
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ActivityLog({ members }: { members: (TeamMember & { profile?: Profile })[] }) {
  // Activity log would come from contract_events and team_member changes
  // For now, show member join history
  return (
    <div className="mt-6">
      <div className="rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-5">
        <h3 className="font-display text-sm font-bold">Team Activity</h3>
        <div className="mt-4 space-y-3">
          {members.length === 0 ? (
            <p className="text-xs text-text-subtle">No activity yet.</p>
          ) : (
            members.map((m) => (
              <div key={m.id} className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400">
                  <ScrollText size={14} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    <span className="font-semibold">{m.profile?.username || 'Unknown'}</span> joined as {roleInfo[m.role].label}
                  </p>
                  <p className="text-xs text-text-subtle">
                    {new Date(m.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
                    {m.status === 'removed' && ' · Removed'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { profile } = useAuth();
  const [inviteMode, setInviteMode] = useState<'existing' | 'referral'>('existing');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'manager' | 'support_officer' | 'financial_auditor'>('support_officer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [referralLink, setReferralLink] = useState('');

  const generateReferralCode = () => {
    return 'VG-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleInvite = async () => {
    setBusy(true);
    setError('');
    try {
      if (!email) { setError('Enter an email or username.'); setBusy(false); return; }
      const needle = email.trim();

      // Find user by email or username — case-insensitive, since the stored
      // email is normalized lowercase by Supabase Auth but what someone types
      // from memory often isn't. A plain .eq match was silently missing real
      // accounts over something as small as "User@x.com" vs "user@x.com",
      // which is exactly what looked like a false "doesn't exist".
      const { data: invitee, error: lookupError } = await supabase
        .from('profiles')
        .select('id, email')
        .or(`email.ilike.${needle},username.ilike.${needle}`)
        .maybeSingle();

      if (lookupError) {
        // Surface the real failure instead of silently treating it as "not found".
        throw lookupError;
      }

      if (!invitee) {
        // Genuinely no account with this email/username — generate a referral code.
        const code = generateReferralCode();
        const { error: referralError } = await supabase.from('referral_invites').insert({
          organization_id: profile!.id,
          email: needle,
          referral_code: code,
          role,
          status: 'pending',
        });
        if (referralError) throw referralError;

        const link = `${window.location.origin}/auth?mode=signup&ref=${code}`;
        setReferralLink(link);

        // Email the invite link directly — don't make the inviter be the delivery mechanism.
        try {
          await supabase.functions.invoke('send-email', {
            body: {
              template: 'general',
              to: needle,
              data: {
                title: `You're invited to join ${profile!.organization_name || profile!.username} on VeloGrow`,
                message: `You've been invited to join as a ${roleInfo[role].label}. Click below to sign up — you'll automatically join the team.`,
                actionLabel: 'Accept invitation',
                actionLink: link,
              },
            },
          });
        } catch { /* link is still shown/copyable in the UI below even if email fails */ }

        setSuccess(true);
        setBusy(false);
        return;
      }

      if (invitee.id === profile!.id) {
        setError('You cannot invite yourself.');
        setBusy(false);
        return;
      }

      const { error: insertError } = await supabase.from('team_members').insert({
        organization_id: profile!.id,
        user_id: invitee.id,
        role,
        invited_by: profile!.id,
        status: 'active',
      });

      if (insertError) {
        if (insertError.code === '23505') {
          setError('This user is already a team member.');
        } else {
          throw insertError;
        }
        setBusy(false);
        return;
      }

      // Notify the invitee in-app AND by email — in-app alone is easy to miss.
      await supabase.from('notifications').insert({
        user_id: invitee.id,
        type: 'team_invite',
        title: `You've been added to ${profile!.organization_name || profile!.username}`,
        body: `You are now a ${roleInfo[role].label} for this cooperative.`,
        link: '/dashboard/team',
        read: false,
      });
      if (invitee.email) {
        try {
          await supabase.functions.invoke('send-email', {
            body: {
              template: 'general',
              to: invitee.email,
              data: {
                title: `You've been added to ${profile!.organization_name || profile!.username}`,
                message: `You are now a ${roleInfo[role].label} for this cooperative on VeloGrow.`,
                actionLabel: 'Open Team page',
                actionLink: `${window.location.origin}/dashboard/team`,
              },
            },
          });
        } catch { /* in-app notification above still landed */ }
      }

      setSuccess(true);
      setTimeout(onClose, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invite.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="fixed inset-0 bg-black/50" />
      <div className="flex min-h-full items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 p-6 shadow-elevated"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Invite Team Member</h2>
          <button onClick={onClose} className="text-text-muted hover:text-text"><X size={20} /></button>
        </div>

        {success && referralLink ? (
          <div className="mt-5 flex flex-col items-center py-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400">
              <Mail size={24} />
            </div>
            <p className="mt-3 text-sm font-semibold">Invite sent to {email}</p>
            <p className="mt-1 text-xs text-text-muted">They don't have a VeloGrow account yet — we've emailed them the invite link directly. You can also copy it below as a backup.</p>
            <div className="mt-3 w-full rounded-xl border border-border bg-surface-2 p-3">
              <p className="break-all text-xs font-mono text-primary-600 dark:text-primary-400">{referralLink}</p>
            </div>
            <button
              onClick={() => { navigator.clipboard.writeText(referralLink); }}
              className="mt-3 rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              Copy Link
            </button>
            <p className="mt-3 text-xs text-text-subtle">When they sign up using this link, they'll automatically join your cooperative as a {roleInfo[role].label}.</p>
          </div>
        ) : success ? (
          <div className="mt-5 flex flex-col items-center py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-500/10 text-success-600 dark:text-success-400">
              <Check size={24} />
            </div>
            <p className="mt-3 text-sm font-semibold">Member added successfully</p>
          </div>
        ) : (
          <>
            {/* Mode tabs */}
            <div className="mt-4 flex gap-1 rounded-xl bg-surface-2 p-1">
              <button
                onClick={() => setInviteMode('existing')}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  inviteMode === 'existing' ? 'bg-surface text-text shadow-soft' : 'text-text-muted'
                }`}
              >
                Existing User
              </button>
              <button
                onClick={() => setInviteMode('referral')}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  inviteMode === 'referral' ? 'bg-surface text-text shadow-soft' : 'text-text-muted'
                }`}
              >
                Invite New Person
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                {inviteMode === 'existing' ? (
                  <>
                    <label className="mb-1.5 block text-xs font-semibold text-text-muted">Email or username</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" />
                      <input
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !busy && email) handleInvite(); }}
                        placeholder="colleague@email.com or username"
                        className="w-full rounded-xl border border-border bg-surface-2 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary-500"
                      />
                    </div>
                  </>
                ) : (
                  <EmailField label="Email address" value={email} onChange={setEmail} placeholder="newperson@email.com" onEnter={() => { if (!busy && email) handleInvite(); }} />
                )}
                {inviteMode === 'referral' && (
                  <p className="mt-1.5 text-xs text-text-subtle">
                    If they don't have an account, we'll generate a referral link they can use to sign up and join your team.
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text-muted">Role</label>
                <div className="space-y-2">
                  {Object.entries(roleInfo).map(([key, info]) => (
                    <button
                      key={key}
                      onClick={() => setRole(key as typeof role)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                        role === key ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:bg-surface-2'
                      }`}
                    >
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${info.color}`}>
                        <info.icon size={16} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold">{info.label}</p>
                        <p className="text-xs text-text-muted">{info.desc}</p>
                      </div>
                      {role === key && <Check size={16} className="text-primary-500" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-error-500/10 p-3 text-sm text-error-600 dark:text-error-500">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}

            <button
              onClick={handleInvite}
              disabled={busy}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              {inviteMode === 'existing' ? 'Add Member' : 'Generate Referral Link'}
            </button>
          </>
        )}
      </motion.div>
      </div>
    </div>
  );
}
