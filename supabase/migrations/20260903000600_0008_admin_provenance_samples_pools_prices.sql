/*
  0008 — one migration for everything added in this batch. Safe to re-run.

  1. Admin by email  (oluwakoredeadeyinka05@gmail.com becomes platform admin now,
                      and automatically if that account is ever re-created)
  2. Delivery-proof hardening  (real uploads + a note, enforced in the database)
  3. Traceability / batch provenance on listings
  4. Sample-before-bulk-order  (sample packages, one sample per buyer per listing)
  5. Group buying  (pools that fill up to the seller's minimum order quantity)
  6. Market prices  (aggregate-only functions — never expose who traded with whom)
*/

-- ============================================================
-- 1. ADMIN BY EMAIL
-- ============================================================
UPDATE public.profiles
SET is_platform_admin = true
WHERE lower(email) = 'oluwakoredeadeyinka05@gmail.com';

CREATE OR REPLACE FUNCTION public.auto_admin_by_email()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF lower(NEW.email) = 'oluwakoredeadeyinka05@gmail.com' THEN
    NEW.is_platform_admin := true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_admin_by_email ON public.profiles;
CREATE TRIGGER trg_auto_admin_by_email
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.auto_admin_by_email();

-- ============================================================
-- 2. DELIVERY PROOF HARDENING
-- ============================================================
ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS delivery_note text;

CREATE OR REPLACE FUNCTION public.enforce_delivery_proof()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_url text;
BEGIN
  IF NEW.status = 'inspection' AND OLD.status IS DISTINCT FROM 'inspection' THEN
    IF jsonb_array_length(COALESCE(NEW.delivery_proof_photos, '[]'::jsonb)) < 2 THEN
      RAISE EXCEPTION 'Upload at least 2 delivery photos before starting inspection';
    END IF;
    IF length(trim(COALESCE(NEW.delivery_note, ''))) < 10 THEN
      RAISE EXCEPTION 'Add a short delivery note (at least 10 characters) before starting inspection';
    END IF;
    -- Photos must be files uploaded through the app, not pasted links to random images.
    FOR v_url IN SELECT jsonb_array_elements_text(NEW.delivery_proof_photos) LOOP
      IF v_url NOT LIKE '%/storage/v1/object/public/listing-photos/%' THEN
        RAISE EXCEPTION 'Delivery photos must be uploaded through VeloGrow';
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_delivery_proof ON public.contracts;
CREATE TRIGGER trg_enforce_delivery_proof
  BEFORE UPDATE ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_delivery_proof();

-- ============================================================
-- 3. TRACEABILITY / BATCH PROVENANCE
-- ============================================================
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS farm_name text,
  ADD COLUMN IF NOT EXISTS harvest_date date,
  ADD COLUMN IF NOT EXISTS origin_location text,
  ADD COLUMN IF NOT EXISTS batch_code text;

-- ============================================================
-- 4. SAMPLE-BEFORE-BULK
-- ============================================================
ALTER TABLE public.listing_packages
  ADD COLUMN IF NOT EXISTS is_sample boolean NOT NULL DEFAULT false;

ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS is_sample boolean NOT NULL DEFAULT false;

-- One live sample order per buyer per listing (stops sample abuse).
DROP INDEX IF EXISTS uniq_active_sample_per_buyer;
CREATE UNIQUE INDEX uniq_active_sample_per_buyer
  ON public.contracts (buyer_id, listing_id)
  WHERE is_sample = true AND status NOT IN ('cancelled', 'refunded');

-- ============================================================
-- 5. GROUP BUYING
-- ============================================================
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS min_order_qty numeric(18,2),
  ADD COLUMN IF NOT EXISTS group_unit_price numeric(18,2);

ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS is_group boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS group_pool_id uuid;

CREATE TABLE IF NOT EXISTS public.group_pools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  target_qty numeric(18,2) NOT NULL,
  unit text NOT NULL,
  unit_price numeric(18,2) NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'filled', 'expired', 'cancelled')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  filled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.group_pool_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id uuid NOT NULL REFERENCES public.group_pools(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quantity numeric(18,2) NOT NULL CHECK (quantity > 0),
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pool_id, buyer_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uniq_open_pool_per_listing
  ON public.group_pools (listing_id) WHERE status = 'open';

ALTER TABLE public.group_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_pool_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_group_pools" ON public.group_pools;
CREATE POLICY "select_group_pools" ON public.group_pools FOR SELECT TO authenticated USING (true);

-- Members see their own row; the listing's seller sees who is in the pool.
DROP POLICY IF EXISTS "select_group_pool_members" ON public.group_pool_members;
CREATE POLICY "select_group_pool_members" ON public.group_pool_members FOR SELECT TO authenticated
  USING (
    buyer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.group_pools gp
      JOIN public.listings l ON l.id = gp.listing_id
      WHERE gp.id = group_pool_members.pool_id AND l.seller_id = auth.uid()
    )
  );
-- No insert/update/delete policies: all writes go through the functions below.

-- Public summary of the open pool for a listing (no buyer identities).
CREATE OR REPLACE FUNCTION public.get_group_pool(p_listing_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pool public.group_pools%ROWTYPE;
  v_total numeric;
  v_buyers int;
  v_mine numeric;
BEGIN
  UPDATE public.group_pools SET status = 'expired' WHERE status = 'open' AND expires_at <= now();

  SELECT * INTO v_pool FROM public.group_pools WHERE listing_id = p_listing_id AND status = 'open';
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(SUM(quantity), 0), COUNT(*) INTO v_total, v_buyers
  FROM public.group_pool_members WHERE pool_id = v_pool.id;

  SELECT quantity INTO v_mine FROM public.group_pool_members WHERE pool_id = v_pool.id AND buyer_id = auth.uid();

  RETURN jsonb_build_object(
    'pool_id', v_pool.id,
    'target_qty', v_pool.target_qty,
    'unit', v_pool.unit,
    'unit_price', v_pool.unit_price,
    'total_qty', v_total,
    'buyers', v_buyers,
    'expires_at', v_pool.expires_at,
    'my_quantity', v_mine
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.join_group_pool(p_listing_id uuid, p_quantity numeric)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_listing public.listings%ROWTYPE;
  v_pool public.group_pools%ROWTYPE;
  v_total numeric;
  v_member record;
  v_contract_id uuid;
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Sign in to join a group buy';
  END IF;

  SELECT * INTO v_listing FROM public.listings WHERE id = p_listing_id FOR UPDATE;
  IF NOT FOUND OR v_listing.status <> 'active' THEN
    RAISE EXCEPTION 'This listing is not available';
  END IF;
  IF v_listing.min_order_qty IS NULL OR v_listing.group_unit_price IS NULL THEN
    RAISE EXCEPTION 'Group buying is not enabled on this listing';
  END IF;
  IF v_listing.seller_id = v_me THEN
    RAISE EXCEPTION 'You cannot join a group buy on your own listing';
  END IF;
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Enter a quantity greater than zero';
  END IF;
  IF p_quantity > v_listing.quantity THEN
    RAISE EXCEPTION 'Only % % available', v_listing.quantity, v_listing.unit;
  END IF;

  UPDATE public.group_pools SET status = 'expired' WHERE status = 'open' AND expires_at <= now();

  SELECT * INTO v_pool FROM public.group_pools WHERE listing_id = p_listing_id AND status = 'open' FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.group_pools (listing_id, target_qty, unit, unit_price)
    VALUES (p_listing_id, v_listing.min_order_qty, v_listing.unit, v_listing.group_unit_price)
    RETURNING * INTO v_pool;
  END IF;

  INSERT INTO public.group_pool_members (pool_id, buyer_id, quantity)
  VALUES (v_pool.id, v_me, p_quantity)
  ON CONFLICT (pool_id, buyer_id) DO UPDATE SET quantity = EXCLUDED.quantity;

  SELECT COALESCE(SUM(quantity), 0) INTO v_total FROM public.group_pool_members WHERE pool_id = v_pool.id;

  IF v_total >= v_pool.target_qty THEN
    IF v_total > v_listing.quantity THEN
      RAISE EXCEPTION 'The pool would exceed the stock available. Reduce your quantity.';
    END IF;

    -- Pool is full: every member gets their own contract (own escrow, own delivery, own inspection).
    FOR v_member IN SELECT * FROM public.group_pool_members WHERE pool_id = v_pool.id LOOP
      INSERT INTO public.contracts (
        buyer_id, seller_id, listing_id, title, commodity_type, grade,
        quantity, unit, unit_price, total_amount, status, is_group, group_pool_id
      ) VALUES (
        v_member.buyer_id, v_listing.seller_id, v_listing.id,
        'Group buy — ' || v_listing.title,
        v_listing.commodity_type, v_listing.grade,
        v_member.quantity, v_pool.unit, v_pool.unit_price,
        v_member.quantity * v_pool.unit_price, 'negotiating', true, v_pool.id
      ) RETURNING id INTO v_contract_id;

      UPDATE public.group_pool_members SET contract_id = v_contract_id WHERE id = v_member.id;

      INSERT INTO public.contract_events (contract_id, actor_id, event_type, to_status, note)
      VALUES (v_contract_id, v_member.buyer_id, 'contract_created', 'negotiating', 'Created automatically when the group buy reached the minimum order');

      INSERT INTO public.notifications (user_id, type, title, body, link)
      VALUES (v_member.buyer_id, 'group_buy', 'Group buy filled',
              'The group buy for "' || v_listing.title || '" reached its target. Fund your share to lock it in.',
              '/dashboard/contracts?open=' || v_contract_id);
    END LOOP;

    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (v_listing.seller_id, 'group_buy', 'Group buy filled',
            'Buyers pooled ' || v_total || ' ' || v_pool.unit || ' on "' || v_listing.title || '". Each buyer will fund their own escrow.',
            '/dashboard/contracts');

    UPDATE public.group_pools SET status = 'filled', filled_at = now() WHERE id = v_pool.id;

    RETURN jsonb_build_object('status', 'filled', 'total_qty', v_total, 'target_qty', v_pool.target_qty);
  END IF;

  RETURN jsonb_build_object('status', 'open', 'total_qty', v_total, 'target_qty', v_pool.target_qty);
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_group_pool(p_listing_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.group_pool_members m
  USING public.group_pools p
  WHERE m.pool_id = p.id AND p.listing_id = p_listing_id AND p.status = 'open' AND m.buyer_id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_group_pool(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_group_pool(uuid, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_group_pool(uuid) TO authenticated;

-- ============================================================
-- 6. MARKET PRICES (aggregates only)
--    Asking prices come from public listing packages (price / quantity).
--    Deal prices come from real contracts, and a week is only shown when
--    at least 2 deals fall in it, so no single private trade is exposed.
-- ============================================================
CREATE OR REPLACE FUNCTION public.market_price_trends(
  p_commodity text DEFAULT NULL,
  p_region text DEFAULT NULL,
  p_days int DEFAULT 180
)
RETURNS TABLE (
  commodity_type text,
  unit text,
  week_start date,
  kind text,
  avg_price numeric,
  min_price numeric,
  max_price numeric,
  n bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH asks AS (
    SELECT l.commodity_type, p.unit,
           date_trunc('week', p.created_at)::date AS week_start,
           'asking'::text AS kind,
           (p.price / p.quantity) AS price
    FROM public.listing_packages p
    JOIN public.listings l ON l.id = p.listing_id
    WHERE p.quantity IS NOT NULL AND p.quantity > 0 AND p.is_sample = false
      AND p.created_at >= now() - make_interval(days => p_days)
      AND (p_commodity IS NULL OR l.commodity_type ILIKE '%' || trim(p_commodity) || '%')
      AND (p_region IS NULL OR l.region ILIKE '%' || trim(p_region) || '%')
  ),
  deals AS (
    SELECT c.commodity_type, c.unit,
           date_trunc('week', c.created_at)::date AS week_start,
           'deal'::text AS kind,
           c.unit_price AS price
    FROM public.contracts c
    LEFT JOIN public.listings l ON l.id = c.listing_id
    LEFT JOIN public.demand_tickets d ON d.id = c.demand_ticket_id
    WHERE c.status IN ('funded', 'dispatched', 'delivered', 'inspection', 'cleared')
      AND c.is_sample = false AND c.unit_price > 0
      AND c.created_at >= now() - make_interval(days => p_days)
      AND (p_commodity IS NULL OR c.commodity_type ILIKE '%' || trim(p_commodity) || '%')
      AND (p_region IS NULL OR COALESCE(l.region, d.region) ILIKE '%' || trim(p_region) || '%')
  ),
  allrows AS (SELECT * FROM asks UNION ALL SELECT * FROM deals)
  SELECT a.commodity_type, a.unit, a.week_start, a.kind,
         round(avg(a.price), 2), round(min(a.price), 2), round(max(a.price), 2), count(*)
  FROM allrows a
  GROUP BY a.commodity_type, a.unit, a.week_start, a.kind
  HAVING a.kind = 'asking' OR count(*) >= 2
  ORDER BY a.commodity_type, a.unit, a.week_start;
$$;

-- Latest snapshot per commodity / unit / region — powers the "fair price" hint and Vela.
CREATE OR REPLACE FUNCTION public.market_price_summary(
  p_commodity text DEFAULT NULL,
  p_days int DEFAULT 90
)
RETURNS TABLE (
  commodity_type text,
  unit text,
  region text,
  avg_ask numeric,
  min_ask numeric,
  max_ask numeric,
  n_ask bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.commodity_type, p.unit, COALESCE(NULLIF(trim(l.region), ''), 'Unspecified') AS region,
         round(avg(p.price / p.quantity), 2), round(min(p.price / p.quantity), 2),
         round(max(p.price / p.quantity), 2), count(*)
  FROM public.listing_packages p
  JOIN public.listings l ON l.id = p.listing_id
  WHERE p.quantity IS NOT NULL AND p.quantity > 0 AND p.is_sample = false
    AND l.status IN ('active', 'claimed')
    AND p.created_at >= now() - make_interval(days => p_days)
    AND (p_commodity IS NULL OR l.commodity_type ILIKE '%' || trim(p_commodity) || '%')
  GROUP BY l.commodity_type, p.unit, COALESCE(NULLIF(trim(l.region), ''), 'Unspecified')
  ORDER BY count(*) DESC
  LIMIT 60;
$$;

GRANT EXECUTE ON FUNCTION public.market_price_trends(text, text, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.market_price_summary(text, int) TO authenticated, service_role;
