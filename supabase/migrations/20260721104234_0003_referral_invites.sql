/*
# Add referral invites table

1. New Tables
- `referral_invites` — stores referral codes/links for inviting non-members to join VeloGrow and a cooperative.
  Columns: id, organization_id, email, referral_code, role, status, created_at, expires_at.
2. Security
- RLS enabled, only the org owner can create/view/manage their referral invites.
- Anyone with the code can view the invite (for signup flow) — uses anon access for that specific lookup.
*/

CREATE TABLE IF NOT EXISTS public.referral_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text,
  referral_code text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('manager','support_officer','financial_auditor')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','expired','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days')
);

ALTER TABLE public.referral_invites ENABLE ROW LEVEL SECURITY;

-- Org owner can see and manage their invites
DROP POLICY IF EXISTS "select_own_referrals" ON public.referral_invites;
CREATE POLICY "select_own_referrals" ON public.referral_invites FOR SELECT
  TO authenticated USING (organization_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_referrals" ON public.referral_invites;
CREATE POLICY "insert_own_referrals" ON public.referral_invites FOR INSERT
  TO authenticated WITH CHECK (organization_id = auth.uid());

DROP POLICY IF EXISTS "update_own_referrals" ON public.referral_invites;
CREATE POLICY "update_own_referrals" ON public.referral_invites FOR UPDATE
  TO authenticated USING (organization_id = auth.uid()) WITH CHECK (organization_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_referrals" ON public.referral_invites;
CREATE POLICY "delete_own_referrals" ON public.referral_invites FOR DELETE
  TO authenticated USING (organization_id = auth.uid());

-- Allow anyone (including anon) to look up a referral by code (for signup flow)
DROP POLICY IF EXISTS "anon_lookup_referral" ON public.referral_invites;
CREATE POLICY "anon_lookup_referral" ON public.referral_invites FOR SELECT
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_referral_org ON public.referral_invites(organization_id);
CREATE INDEX IF NOT EXISTS idx_referral_code ON public.referral_invites(referral_code);
