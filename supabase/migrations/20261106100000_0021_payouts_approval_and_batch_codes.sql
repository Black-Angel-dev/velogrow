-- 0021 - Withdrawals need approval, VeloGrow generates batch codes.

-- 1) Every individual withdrawal now starts as PENDING and waits for a platform admin
--    (cooperative requests over 500k still need the manager + auditor, as before).
--    Previously the database auto-approved them, so sellers saw "approved" with nobody checking.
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
  NEW.status := 'pending';
  NEW.manager_approved_by := NULL;
  NEW.manager_approved_at := NULL;
  NEW.auditor_approved_by := NULL;
  NEW.auditor_approved_at := NULL;
  RETURN NEW;
END;
$$;

-- 2) VeloGrow generates the batch code for every new listing (the seller no longer types it).
--    Format: VG-<3 letters of the commodity>-<YYMM>-<5 characters>   e.g.  VG-MAI-2611-7F3A2
CREATE OR REPLACE FUNCTION public.make_batch_code(p_commodity text)
RETURNS text
LANGUAGE sql
VOLATILE
AS $$
  SELECT 'VG-'
    || upper(left(regexp_replace(COALESCE(p_commodity, '') , '[^A-Za-z]', '', 'g') || 'GEN', 3))
    || '-' || to_char(now(), 'YYMM')
    || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 5));
$$;

CREATE OR REPLACE FUNCTION public.set_listing_batch_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.batch_code IS NULL OR btrim(NEW.batch_code) = '' THEN
    NEW.batch_code := public.make_batch_code(NEW.commodity_type);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_listing_batch_code ON public.listings;
CREATE TRIGGER trg_set_listing_batch_code
  BEFORE INSERT ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.set_listing_batch_code();

-- Existing listings that have no code get one now.
UPDATE public.listings
   SET batch_code = public.make_batch_code(commodity_type)
 WHERE batch_code IS NULL OR btrim(batch_code) = '';
