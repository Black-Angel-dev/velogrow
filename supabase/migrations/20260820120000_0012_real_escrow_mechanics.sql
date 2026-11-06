/*
# Real Escrow Mechanics: inventory, auto-release, delivery contact, reviews

## Purpose
Turns four previously "just UI" pieces into things that actually work:

1. Ordering from a listing now really decrements stock. Fully claimed
   listings flip to `claimed` and stay visible (but non-orderable) so
   other buyers can see the item sold out, instead of vanishing silently.
2. The 72-hour inspection window now actually enforces itself via
   `pg_cron` — if the buyer never responds, the contract auto-clears on
   schedule, no client needed to be open for it to happen.
3. Dispatch can now carry a driver name + phone, visible to the buyer.
4. A reviews table lets buyers rate a seller after a contract clears —
   feeds a public rating shown on the seller's profile.

All side-effects of a contract reaching `cleared` (credit score bump,
seller-tier recalculation, event log) are consolidated into ONE trigger
so they fire identically whether a human clicked "Approve" or the
72-hour cron auto-released it. The old client-side credit-score call in
ContractsPage.tsx is removed in the same pass as this migration to avoid
double-crediting — see the follow-up frontend change.

## Note for deployment
`pg_cron` needs to be enabled on your Supabase project. This migration
tries to enable it directly; if your plan/role doesn't allow that, enable
it manually first via Dashboard → Database → Extensions → pg_cron, then
re-run this migration.
*/

-- ============================================================
-- 1. CONTRACTS — new columns
-- ============================================================
ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS listing_package_id uuid REFERENCES public.listing_packages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS driver_name text,
  ADD COLUMN IF NOT EXISTS driver_phone text,
  ADD COLUMN IF NOT EXISTS cleared_by text CHECK (cleared_by IN ('buyer_approved','auto_release','dispute_resolution')),
  ADD COLUMN IF NOT EXISTS inventory_deducted boolean NOT NULL DEFAULT false;

-- ============================================================
-- 2. LISTINGS — 'claimed' status, visible to everyone (sold-out state)
-- ============================================================
ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_status_check;
ALTER TABLE public.listings ADD CONSTRAINT listings_status_check
  CHECK (status IN ('active','claimed','closed','draft'));

DROP POLICY IF EXISTS "select_listings" ON public.listings;
CREATE POLICY "select_listings" ON public.listings FOR SELECT
  TO authenticated USING (seller_id = auth.uid() OR status IN ('active','claimed'));

-- ============================================================
-- 3. Real inventory deduction — fires when a contract is FUNDED
--    (i.e. the buyer has actually put money into escrow, not just chatting)
-- ============================================================
CREATE OR REPLACE FUNCTION public.deduct_listing_inventory()
RETURNS trigger AS $$
DECLARE
  v_remaining numeric(18,2);
BEGIN
  UPDATE public.listings
  SET quantity = GREATEST(quantity - NEW.quantity, 0), updated_at = now()
  WHERE id = NEW.listing_id
  RETURNING quantity INTO v_remaining;

  IF v_remaining IS NOT NULL AND v_remaining <= 0 THEN
    UPDATE public.listings SET status = 'claimed', updated_at = now() WHERE id = NEW.listing_id;
  END IF;

  NEW.inventory_deducted := true;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_deduct_listing_inventory ON public.contracts;
CREATE TRIGGER trg_deduct_listing_inventory
  BEFORE UPDATE ON public.contracts
  FOR EACH ROW
  WHEN (
    NEW.status = 'funded'
    AND OLD.status IS DISTINCT FROM 'funded'
    AND NEW.listing_id IS NOT NULL
    AND COALESCE(OLD.inventory_deducted, false) = false
  )
  EXECUTE FUNCTION public.deduct_listing_inventory();

-- ============================================================
-- 4. Consolidated "contract cleared" side-effects — ONE source of truth
--    for credit score + seller tier, regardless of who/what cleared it.
-- ============================================================
CREATE OR REPLACE FUNCTION public.on_contract_cleared()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.credit_score_events (user_id, contract_id, event_type, delta, note)
  VALUES (NEW.seller_id, NEW.id, 'completed_contract', 2, 'Contract completed');
  UPDATE public.profiles SET credit_score = LEAST(100, GREATEST(0, credit_score + 2)) WHERE id = NEW.seller_id;

  -- Only credit "on-time" if a human (the buyer) actively confirmed —
  -- an auto-release means the buyer never responded, so it doesn't count.
  IF NEW.cleared_by IS DISTINCT FROM 'auto_release' THEN
    INSERT INTO public.credit_score_events (user_id, contract_id, event_type, delta, note)
    VALUES (NEW.seller_id, NEW.id, 'on_time_delivery', 1, 'Buyer confirmed receipt');
    UPDATE public.profiles SET credit_score = LEAST(100, GREATEST(0, credit_score + 1)) WHERE id = NEW.seller_id;
  END IF;

  IF NEW.dispute_status = 'resolved_seller' THEN
    INSERT INTO public.credit_score_events (user_id, contract_id, event_type, delta, note)
    VALUES (NEW.seller_id, NEW.id, 'dispute_win', 2, 'Dispute won');
    UPDATE public.profiles SET credit_score = LEAST(100, GREATEST(0, credit_score + 2)) WHERE id = NEW.seller_id;
  END IF;

  PERFORM public.recalculate_seller_tier(NEW.seller_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_on_contract_cleared ON public.contracts;
CREATE TRIGGER trg_on_contract_cleared
  AFTER UPDATE ON public.contracts
  FOR EACH ROW
  WHEN (NEW.status = 'cleared' AND OLD.status IS DISTINCT FROM 'cleared')
  EXECUTE FUNCTION public.on_contract_cleared();

-- ============================================================
-- 5. REAL 72-hour auto-release via pg_cron — runs every hour, no client needed
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE OR REPLACE FUNCTION public.auto_release_expired_inspections()
RETURNS void AS $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT id, buyer_id, seller_id
    FROM public.contracts
    WHERE status = 'inspection'
      AND inspection_deadline IS NOT NULL
      AND inspection_deadline < now()
      AND dispute_status IS NULL
  LOOP
    UPDATE public.contracts
    SET status = 'cleared', cleared_at = now(), cleared_by = 'auto_release', updated_at = now()
    WHERE id = r.id;

    INSERT INTO public.contract_events (contract_id, actor_id, event_type, from_status, to_status, note)
    VALUES (r.id, r.buyer_id, 'auto_release', 'inspection', 'cleared', 'Auto-released — 72-hour inspection window expired with no buyer response or dispute');

    INSERT INTO public.notifications (user_id, type, title, body, link) VALUES
      (r.seller_id, 'contract', 'Funds released', 'The 72-hour inspection window expired with no dispute — funds have been released to you.', '/dashboard/contracts'),
      (r.buyer_id, 'contract', 'Contract auto-cleared', 'You did not respond within the 72-hour window, so the delivery was automatically marked received and funds released.', '/dashboard/contracts');
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'auto-release-inspections') THEN
    PERFORM cron.unschedule('auto-release-inspections');
  END IF;
  PERFORM cron.schedule('auto-release-inspections', '0 * * * *', $cron$SELECT public.auto_release_expired_inspections();$cron$);
END $$;

-- ============================================================
-- 6. REVIEWS — one review per contract, buyer rates seller after clearance
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL UNIQUE REFERENCES public.contracts(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_reviews" ON public.reviews;
CREATE POLICY "select_reviews" ON public.reviews FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_review" ON public.reviews;
CREATE POLICY "insert_review" ON public.reviews FOR INSERT
  TO authenticated WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_id AND c.buyer_id = auth.uid() AND c.seller_id = reviewee_id AND c.status = 'cleared'
    )
  );

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS review_avg numeric(3,2) NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.update_seller_review_stats()
RETURNS trigger AS $$
BEGIN
  UPDATE public.profiles p
  SET review_count = sub.cnt, review_avg = sub.avg_rating
  FROM (
    SELECT reviewee_id, COUNT(*) AS cnt, ROUND(AVG(rating)::numeric, 2) AS avg_rating
    FROM public.reviews WHERE reviewee_id = NEW.reviewee_id GROUP BY reviewee_id
  ) sub
  WHERE p.id = sub.reviewee_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_update_review_stats ON public.reviews;
CREATE TRIGGER trg_update_review_stats
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_seller_review_stats();

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews(reviewee_id);
