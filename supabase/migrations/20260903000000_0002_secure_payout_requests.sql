/*
  SECURITY FIX — payout_requests

  Problem: the original RLS policy only checked `seller_id = auth.uid()`
  on INSERT and `WITH CHECK (true)` on UPDATE. That means the client's
  `maxAmount` check in WalletPage.tsx was cosmetic only — anyone with
  their own valid session could call the Supabase client directly
  (e.g. from the browser console) and:
    1. Insert a payout_requests row for ANY amount, with status
       already set to 'approved', regardless of actual earnings.
    2. Update their own pending request afterwards to bump the amount
       or flip status to 'approved'/'paid', bypassing the dual-approval
       rule entirely.

  Fix: two BEFORE triggers that recompute everything server-side from
  the `contracts` table (the source of truth) and silently overwrite
  any client-supplied amount/status/approval fields that don't match
  reality. No changes needed in WalletPage.tsx — the same .insert()
  call now just can't lie.
*/

-- ============================================================
-- 1. INSERT: recompute available balance server-side, reject
--    anything over it, and force status/approval flags ourselves.
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_payout_request_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_net_earned numeric(18,2);
  v_paid_out numeric(18,2);
  v_pending numeric(18,2);
  v_available numeric(18,2);
  v_entity_type text;
BEGIN
  -- Ownership: you can only ever request a payout for yourself.
  IF NEW.seller_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Cannot request a payout for another account';
  END IF;

  SELECT entity_type INTO v_entity_type
  FROM public.profiles WHERE id = NEW.seller_id;

  -- Same "net earned" math as the UI, computed from contracts directly.
  SELECT COALESCE(SUM(total_amount * (1 - facilitation_fee_rate)), 0)
    INTO v_net_earned
    FROM public.contracts
    WHERE seller_id = NEW.seller_id AND status = 'cleared';

  SELECT COALESCE(SUM(amount), 0) INTO v_paid_out
    FROM public.payout_requests
    WHERE seller_id = NEW.seller_id AND status IN ('approved', 'paid');

  SELECT COALESCE(SUM(amount), 0) INTO v_pending
    FROM public.payout_requests
    WHERE seller_id = NEW.seller_id AND status = 'pending';

  v_available := GREATEST(0, v_net_earned - v_paid_out - v_pending);

  IF NEW.amount IS NULL OR NEW.amount <= 0 THEN
    RAISE EXCEPTION 'Withdrawal amount must be greater than zero';
  END IF;

  IF NEW.amount > v_available THEN
    RAISE EXCEPTION 'Withdrawal amount (%) exceeds available balance (%)', NEW.amount, v_available;
  END IF;

  -- The server decides approval requirement + status.
  -- Whatever the client sent for these gets overwritten here.
  NEW.requires_dual_approval := (v_entity_type = 'cooperative' AND NEW.amount > 500000);
  NEW.status := CASE WHEN NEW.requires_dual_approval THEN 'pending' ELSE 'approved' END;
  NEW.manager_approved_by := NULL;
  NEW.manager_approved_at := NULL;
  NEW.auditor_approved_by := NULL;
  NEW.auditor_approved_at := NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_payout_request_insert ON public.payout_requests;
CREATE TRIGGER trg_enforce_payout_request_insert
  BEFORE INSERT ON public.payout_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_payout_request_insert();

-- ============================================================
-- 2. UPDATE: lock down what each actor is allowed to change.
--    - The seller who owns the request can only cancel it while
--      it's still pending. They cannot touch amount, bank details,
--      or status directly.
--    - A manager/auditor teammate can only record their own
--      approval signature; once both are present the row flips to
--      'approved'. They cannot edit amount/bank details either.
-- ============================================================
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
  v_is_owner := (OLD.seller_id = auth.uid());

  SELECT tm.role INTO v_role
  FROM public.team_members tm
  WHERE tm.user_id = auth.uid()
    AND tm.organization_id = OLD.seller_id
    AND tm.role IN ('manager', 'financial_auditor')
    AND tm.status = 'active';

  -- Money fields and identity are never editable after creation, by anyone.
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
    -- Owner may only cancel their own still-pending request.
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

DROP TRIGGER IF EXISTS trg_enforce_payout_request_update ON public.payout_requests;
CREATE TRIGGER trg_enforce_payout_request_update
  BEFORE UPDATE ON public.payout_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_payout_request_update();
