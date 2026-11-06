/*
  0009 — closes the two real security/functionality gaps found in review:

  1. Contract status could be forged by any authenticated buyer/seller calling
     the Supabase API directly (bypassing the app's own buttons entirely).
     Now every status transition is validated server-side: who is allowed to
     make it, from which prior status, and money/payment fields can no longer
     be hand-edited by an authenticated client at all.

  2. Withdrawals had no way to actually pay out, and no legitimate way for
     anyone — including an admin — to mark one 'paid'. Adds real columns for
     a Paystack transfer, and opens the door (in code, below) for the
     server (service-role) to complete that update.

  Nothing here changes normal in-app usage — every flow the buttons already
  perform continues to work exactly as before. It only blocks the paths that
  never should have been open: direct API calls that skip the app entirely.
*/

-- ============================================================
-- 1. CONTRACT STATUS LOCKDOWN
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_contract_transition()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Requests made with the service-role key (edge functions, pg_cron) have no
  -- auth.uid() at all — these are the trusted server paths (paystack-verify,
  -- paystack-demo-fund, paystack-refund, the hourly auto-release job) and are
  -- always allowed through untouched.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Money/payment fields are never hand-editable by an authenticated client,
  -- regardless of whether the status is also changing.
  IF NEW.funded_at IS DISTINCT FROM OLD.funded_at
     OR NEW.payment_reference IS DISTINCT FROM OLD.payment_reference
     OR NEW.refunded_at IS DISTINCT FROM OLD.refunded_at
     OR NEW.refund_reference IS DISTINCT FROM OLD.refund_reference
     OR NEW.total_amount IS DISTINCT FROM OLD.total_amount
     OR NEW.unit_price IS DISTINCT FROM OLD.unit_price
     OR NEW.quantity IS DISTINCT FROM OLD.quantity
     OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
     OR NEW.seller_id IS DISTINCT FROM OLD.seller_id THEN
    RAISE EXCEPTION 'These fields can only be set by VeloGrow''s own payment and contract-creation flows';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status = 'negotiating' AND NEW.status = 'cancelled' THEN
      IF auth.uid() NOT IN (OLD.buyer_id, OLD.seller_id) THEN
        RAISE EXCEPTION 'Only a party to this contract can cancel it';
      END IF;

    ELSIF OLD.status = 'funded' AND NEW.status = 'dispatched' THEN
      IF auth.uid() IS DISTINCT FROM OLD.seller_id THEN
        RAISE EXCEPTION 'Only the seller can mark a contract dispatched';
      END IF;

    ELSIF OLD.status = 'dispatched' AND NEW.status = 'inspection' THEN
      IF auth.uid() IS DISTINCT FROM OLD.seller_id THEN
        RAISE EXCEPTION 'Only the seller can upload delivery proof';
      END IF;
      -- Photo count / note length are still checked separately, below this one.

    ELSIF OLD.status = 'inspection' AND NEW.status = 'cleared' THEN
      IF auth.uid() IS DISTINCT FROM OLD.buyer_id THEN
        RAISE EXCEPTION 'Only the buyer can confirm receipt and release funds';
      END IF;
      IF NEW.cleared_by IS DISTINCT FROM 'buyer_approved' THEN
        RAISE EXCEPTION 'Unexpected clearance reason';
      END IF;

    ELSIF OLD.status = 'inspection' AND NEW.status = 'disputed' THEN
      IF auth.uid() IS DISTINCT FROM OLD.buyer_id THEN
        RAISE EXCEPTION 'Only the buyer can open a dispute';
      END IF;

    ELSE
      -- Every other transition (skipping straight to 'cleared'/'funded' from
      -- 'negotiating', a seller clearing their own contract, moving a
      -- 'disputed' or 'refunded' contract by hand, etc.) is blocked outright.
      RAISE EXCEPTION 'Contract cannot move from % to % this way', OLD.status, NEW.status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_contract_transition ON public.contracts;
CREATE TRIGGER trg_enforce_contract_transition
  BEFORE UPDATE ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_contract_transition();
-- Runs BEFORE the existing delivery-proof-photo trigger (alphabetically
-- "enforce_..." < "trg_enforce_delivery_proof" only by name, but Postgres
-- fires BEFORE triggers in name order — "trg_enforce_contract_transition"
-- < "trg_enforce_delivery_proof" alphabetically, so ownership is checked
-- first and proof content second either way).

-- ============================================================
-- 2. REAL PAYOUTS — columns + letting the server complete one
-- ============================================================
ALTER TABLE public.payout_requests
  ADD COLUMN IF NOT EXISTS bank_code text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS transfer_reference text,
  ADD COLUMN IF NOT EXISTS transfer_recipient_code text,
  ADD COLUMN IF NOT EXISTS transfer_failure_reason text;

ALTER TABLE public.payout_requests DROP CONSTRAINT IF EXISTS payout_requests_status_check;
ALTER TABLE public.payout_requests ADD CONSTRAINT payout_requests_status_check
  CHECK (status IN ('pending','approved','rejected','cancelled','paid','failed'));

-- The existing enforce_payout_request_update trigger (migration 0002) only
-- ever recognised the request owner or a manager/auditor teammate — a
-- service-role call (the new paystack-payout edge function, admin-gated in
-- its own code) had literally no path to ever mark a request 'paid'.
-- This lets a trusted server call (auth.uid() IS NULL) through unchanged;
-- everyone else keeps the exact restrictions already in place.
CREATE OR REPLACE FUNCTION public.enforce_payout_request_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_owner boolean;
  v_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  v_is_owner := (OLD.seller_id = auth.uid());

  SELECT tm.role INTO v_role
  FROM public.team_members tm
  WHERE tm.user_id = auth.uid()
    AND tm.organization_id = OLD.seller_id
    AND tm.role IN ('manager', 'financial_auditor')
    AND tm.status = 'active';

  IF NEW.amount IS DISTINCT FROM OLD.amount
     OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
     OR NEW.bank_name IS DISTINCT FROM OLD.bank_name
     OR NEW.account_number IS DISTINCT FROM OLD.account_number
     OR NEW.account_name IS DISTINCT FROM OLD.account_name
     OR NEW.contract_id IS DISTINCT FROM OLD.contract_id
     OR NEW.requires_dual_approval IS DISTINCT FROM OLD.requires_dual_approval THEN
    RAISE EXCEPTION 'Payout request details cannot be edited after submission';
  END IF;

  IF v_is_owner THEN
    IF OLD.status = 'pending' AND NEW.status = 'cancelled' THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'You can only cancel a payout request while it is still pending';

  ELSIF v_role = 'manager' THEN
    IF OLD.status = 'pending' AND NEW.manager_approved_by IS NULL AND NEW.manager_approved_at IS NOT NULL THEN
      RAISE EXCEPTION 'Approval must be signed by the approver''s own id';
    END IF;
    NEW.manager_approved_by := auth.uid();
    NEW.manager_approved_at := now();
    NEW.auditor_approved_by := OLD.auditor_approved_by;
    NEW.auditor_approved_at := OLD.auditor_approved_at;
    NEW.status := CASE WHEN OLD.auditor_approved_by IS NOT NULL THEN 'approved' ELSE 'pending' END;
    RETURN NEW;

  ELSIF v_role = 'financial_auditor' THEN
    NEW.auditor_approved_by := auth.uid();
    NEW.auditor_approved_at := now();
    NEW.manager_approved_by := OLD.manager_approved_by;
    NEW.manager_approved_at := OLD.manager_approved_at;
    NEW.status := CASE WHEN OLD.manager_approved_by IS NOT NULL THEN 'approved' ELSE 'pending' END;
    RETURN NEW;

  ELSE
    RAISE EXCEPTION 'Not authorized to update this payout request';
  END IF;
END;
$$;

-- Admin visibility: platform admins can list every approved payout to pay it.
DROP POLICY IF EXISTS "admin_select_payout_requests" ON public.payout_requests;
CREATE POLICY "admin_select_payout_requests" ON public.payout_requests FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_platform_admin = true)
  );
