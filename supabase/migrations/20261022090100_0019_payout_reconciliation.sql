/*
  0019 — Withdrawals that cannot double-pay and cannot silently hang.

  Problems this fixes in the old flow:
    1. Two clicks (or two admins) could send the same withdrawal to Paystack twice.
    2. A transfer Paystack had only ACCEPTED ('pending') was marked 'paid' straight away, and nothing ever listened for
       Paystack's later "success / failed / reversed" — so a failed transfer stayed 'paid' with no money sent.

  New flow:   approved  --claim-->  processing  --webhook / re-check-->  paid | failed
    - claim_payout_for_transfer(): atomic; only ONE caller can move approved -> processing, and it fixes a stable
      reference (vg_po_<id>) so even a repeated call to Paystack is rejected by Paystack as a duplicate.
    - 'processing' counts as money already spoken for (the seller cannot withdraw it twice).
    - settle_payout_transfer(): called by the webhook / "Check status" button; idempotent; pays out only on confirmed
      success; on failed/reversed the status becomes 'failed' and the money returns to the seller's available balance.
    - the seller and the admin both get a notification either way.
*/

ALTER TABLE public.payout_requests
  ADD COLUMN IF NOT EXISTS processing_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS transfer_code text,
  ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;

ALTER TABLE public.payout_requests DROP CONSTRAINT IF EXISTS payout_requests_status_check;
ALTER TABLE public.payout_requests ADD CONSTRAINT payout_requests_status_check
  CHECK (status IN ('pending','approved','processing','rejected','cancelled','paid','failed'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_payout_transfer_reference
  ON public.payout_requests (transfer_reference) WHERE transfer_reference IS NOT NULL;

-- 'processing' is money already committed: include it in the "already paid out / reserved" total (was: approved, paid)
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
  IF NEW.seller_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Cannot request a payout for another account';
  END IF;

  SELECT entity_type INTO v_entity_type FROM public.profiles WHERE id = NEW.seller_id;

  SELECT COALESCE(SUM(total_amount * (1 - facilitation_fee_rate)), 0)
    INTO v_net_earned
    FROM public.contracts
    WHERE seller_id = NEW.seller_id AND status = 'cleared';

  SELECT COALESCE(SUM(amount), 0) INTO v_paid_out
    FROM public.payout_requests
    WHERE seller_id = NEW.seller_id AND status IN ('approved', 'processing', 'paid');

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

  NEW.requires_dual_approval := (v_entity_type = 'cooperative' AND NEW.amount > 500000);
  NEW.status := CASE WHEN NEW.requires_dual_approval THEN 'pending' ELSE 'approved' END;
  NEW.manager_approved_by := NULL;
  NEW.manager_approved_at := NULL;
  NEW.auditor_approved_by := NULL;
  NEW.auditor_approved_at := NULL;
  RETURN NEW;
END;
$$;

-- ---- 1) atomic claim: exactly one caller wins -------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_payout_for_transfer(p_id uuid)
RETURNS public.payout_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.payout_requests;
BEGIN
  UPDATE public.payout_requests
     SET status = 'processing',
         processing_started_at = now(),
         transfer_reference = COALESCE(transfer_reference, 'vg_po_' || replace(id::text, '-', '')),
         transfer_failure_reason = NULL
   WHERE id = p_id AND status = 'approved'
  RETURNING * INTO v_row;
  RETURN v_row;                       -- NULL (all fields null) if somebody else already claimed it / it isn't approved
END;
$$;

-- ---- 2) settle on a confirmed outcome (idempotent) --------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.settle_payout_transfer(p_reference text, p_outcome text, p_reason text DEFAULT NULL, p_transfer_code text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.payout_requests;
BEGIN
  SELECT * INTO v_row FROM public.payout_requests WHERE transfer_reference = p_reference FOR UPDATE;
  IF NOT FOUND THEN RETURN 'unknown_reference'; END IF;

  IF p_outcome = 'success' THEN
    IF v_row.status = 'paid' THEN RETURN 'already_paid'; END IF;
    UPDATE public.payout_requests
       SET status = 'paid', paid_at = now(), transfer_failure_reason = NULL,
           transfer_code = COALESCE(p_transfer_code, transfer_code), last_checked_at = now()
     WHERE id = v_row.id;
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (v_row.seller_id, 'payout', 'Withdrawal paid',
      '₦' || to_char(v_row.amount, 'FM999,999,999,990') || ' has reached your ' || COALESCE(v_row.bank_name, 'bank') || ' account.',
      '/dashboard/wallet');
    RETURN 'paid';

  ELSIF p_outcome IN ('failed', 'reversed') THEN
    IF v_row.status = 'failed' THEN RETURN 'already_failed'; END IF;
    UPDATE public.payout_requests
       SET status = 'failed',
           transfer_failure_reason = COALESCE(p_reason, 'Paystack reported the transfer ' || p_outcome),
           last_checked_at = now()
     WHERE id = v_row.id;                -- 'failed' is not counted as spent, so the money is back in the seller's balance
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (v_row.seller_id, 'payout', 'Withdrawal did not go through',
      '₦' || to_char(v_row.amount, 'FM999,999,999,990') || ' could not be sent to your bank. The money is back in your available balance — please check your account details and try again.',
      '/dashboard/wallet');
    RETURN 'failed';
  END IF;

  UPDATE public.payout_requests SET last_checked_at = now() WHERE id = v_row.id;   -- still in flight
  RETURN 'still_processing';
END;
$$;

REVOKE ALL ON FUNCTION public.claim_payout_for_transfer(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.settle_payout_transfer(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_payout_for_transfer(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.settle_payout_transfer(text, text, text, text) TO service_role;

-- ---- 3) release a claim that never reached Paystack (e.g. Paystack rejected it before creating a transfer) -----
CREATE OR REPLACE FUNCTION public.release_payout_claim(p_id uuid, p_reason text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.payout_requests
     SET status = 'approved', transfer_failure_reason = p_reason, processing_started_at = NULL, transfer_reference = NULL
   WHERE id = p_id AND status = 'processing' AND transfer_code IS NULL;
$$;
REVOKE ALL ON FUNCTION public.release_payout_claim(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_payout_claim(uuid, text) TO service_role;
