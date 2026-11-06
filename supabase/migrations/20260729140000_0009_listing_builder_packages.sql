/*
# Listing Builder — descriptions, SEO tags, requirements, and package tiers

## Purpose
Upgrades `listings` from a single title/price row into a full Fiverr-style
listing: a description, searchable SEO tags, buyer requirements, and a
seller-defined number of pricing packages (tiers) per listing — e.g.
"500kg bag", "1 ton pallet", "Bulk 5 ton container", each with its own
price, delivery timeline, and description.

## Changes
1. `listings` gains: `description`, `seo_tags` (text[]), `requirements`.
2. New table `listing_packages` — one row per package/tier on a listing.
   `listings.price_per_unit` is kept in sync as the lowest package price,
   so existing marketplace sorting/filtering/display keeps working
   unchanged for anything not yet aware of packages.

## Security
- RLS enabled on `listing_packages`.
- Anyone can read packages for listings that are active (or their own, any status).
- Only the listing's seller can insert/update/delete its packages.
*/

-- ============================================================
-- 1. LISTINGS — new descriptive fields
-- ============================================================
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS seo_tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS requirements text;

CREATE INDEX IF NOT EXISTS idx_listings_seo_tags ON public.listings USING gin(seo_tags);

-- ============================================================
-- 2. LISTING PACKAGES (seller-defined pricing tiers)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.listing_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  price numeric(18,2) NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  quantity numeric(18,2),
  delivery_days integer,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.listing_packages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_listing_packages" ON public.listing_packages;
CREATE POLICY "select_listing_packages" ON public.listing_packages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND (l.status = 'active' OR l.seller_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "insert_own_listing_packages" ON public.listing_packages;
CREATE POLICY "insert_own_listing_packages" ON public.listing_packages FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.seller_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_listing_packages" ON public.listing_packages;
CREATE POLICY "update_own_listing_packages" ON public.listing_packages FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.seller_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.seller_id = auth.uid())
  );

DROP POLICY IF EXISTS "delete_own_listing_packages" ON public.listing_packages;
CREATE POLICY "delete_own_listing_packages" ON public.listing_packages FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id AND l.seller_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_listing_packages_listing ON public.listing_packages(listing_id);

-- ============================================================
-- 3. Keep listings.price_per_unit synced to the cheapest package
-- ============================================================
CREATE OR REPLACE FUNCTION public.sync_listing_min_price()
RETURNS trigger AS $$
DECLARE
  v_listing_id uuid;
  v_min_price numeric(18,2);
BEGIN
  v_listing_id := COALESCE(NEW.listing_id, OLD.listing_id);
  SELECT MIN(price) INTO v_min_price FROM public.listing_packages WHERE listing_id = v_listing_id;
  IF v_min_price IS NOT NULL THEN
    UPDATE public.listings SET price_per_unit = v_min_price, updated_at = now() WHERE id = v_listing_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_sync_listing_min_price ON public.listing_packages;
CREATE TRIGGER trg_sync_listing_min_price
  AFTER INSERT OR UPDATE OR DELETE ON public.listing_packages
  FOR EACH ROW EXECUTE FUNCTION public.sync_listing_min_price();
