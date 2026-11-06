/*
# Dispute resolution + real refunds + platform admin

## Purpose
Two things existed in name only until now:
1. Disputes could be opened and responded to, but nothing could ever
   conclude one — no refund, no release, dead end forever.
2. `payout_requests` had full RLS and a table, but no UI anywhere ever
   created one — sellers had literally no way to ask for their money.

This migration adds the pieces the resolution flow needs. The actual
refund call to Paystack happens in a new edge function
(`paystack-refund`), triggered from a small admin-only resolution screen.

## Who resolves a dispute?
There's no multi-admin moderation queue here — for a two-sided escrow
platform this size, a single trusted resolver (the platform owner) is
the same pattern Fiverr/Upwork use under the hood (their support team
makes the same kind of judgment call). `is_platform_admin` marks that
account. It's off by default and only settable directly in the database
— never through the app — so nobody can grant it to themselves.
*/

-- ============================================================
-- 1. Platform admin flag (dispute resolver)
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_platform_admin boolean NOT NULL DEFAULT false;

-- ============================================================
-- 2. Contracts — refund tracking + a real 'refunded' end state
-- ============================================================
ALTER TABLE public.contracts DROP CONSTRAINT IF EXISTS contracts_status_check;
ALTER TABLE public.contracts ADD CONSTRAINT contracts_status_check
  CHECK (status IN ('negotiating','funded','dispatched','delivered','inspection','cleared','disputed','refunded','cancelled'));

ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_reference text;

-- Platform admins can update ANY disputed contract to resolve it —
-- everyone else is still limited to their own contracts (existing policy).
DROP POLICY IF EXISTS "admin_resolve_disputes" ON public.contracts;
CREATE POLICY "admin_resolve_disputes" ON public.contracts FOR UPDATE
  TO authenticated USING (
    status = 'disputed'
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_platform_admin = true)
  ) WITH CHECK (true);

-- Only a platform admin (or the system, via SECURITY DEFINER triggers)
-- should ever see credit-score-affecting refund side effects fire correctly.
-- No new table needed here — reusing contract_events/notifications as before.
