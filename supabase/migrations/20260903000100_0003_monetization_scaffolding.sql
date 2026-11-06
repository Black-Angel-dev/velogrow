/*
  MONETIZATION SCAFFOLDING — promoted listings + seller subscription tier

  Data model for two revenue features. Both are now wired to real Paystack
  charges via the generalized paystack-init / paystack-verify functions
  (see the 0004 migration's note and those functions' source for the
  purpose-based branching). If PAYSTACK_SECRET_KEY isn't set on the
  Supabase project, both fall back to an instant free toggle so demos
  aren't blocked — remove that fallback before accepting real users.
*/

-- ============================================================
-- 1. Promoted listings
-- ============================================================
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS is_promoted boolean NOT NULL DEFAULT false;

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS promoted_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_listings_promoted ON public.listings(is_promoted, promoted_until);

-- ============================================================
-- 2. Seller subscription tier
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_tier text NOT NULL DEFAULT 'free'
  CHECK (subscription_tier IN ('free', 'pro'));
