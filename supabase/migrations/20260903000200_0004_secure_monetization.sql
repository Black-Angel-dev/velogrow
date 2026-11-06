/*
  SECURITY FIX — subscription_tier and is_promoted must come from a real payment

  Same class of bug as the payout_requests fix: without this, any signed-in
  user could open devtools and call
    supabase.from('profiles').update({ subscription_tier: 'pro' })
  or
    supabase.from('listings').update({ is_promoted: true })
  directly, for free, bypassing Paystack entirely.

  Fix: two SECURITY DEFINER RPCs are the only path that may set these fields
  to their "paid" value. A trigger blocks that transition on any other path
  (including a raw client update) by checking a transaction-local flag that
  only these RPCs set. Downgrading to 'free' or un-promoting is still a
  normal, free, self-service update — no payment needed for that direction.
*/

CREATE OR REPLACE FUNCTION public.enforce_subscription_tier_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     AND NEW.subscription_tier = 'pro'
     AND coalesce(current_setting('app.payment_verified', true), '') <> 'true' THEN
    RAISE EXCEPTION 'subscription_tier can only move to pro through a verified Paystack payment';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_subscription_tier_change ON public.profiles;
CREATE TRIGGER trg_enforce_subscription_tier_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_subscription_tier_change();

CREATE OR REPLACE FUNCTION public.enforce_listing_promotion_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_promoted IS DISTINCT FROM OLD.is_promoted
     AND NEW.is_promoted = true
     AND coalesce(current_setting('app.payment_verified', true), '') <> 'true' THEN
    RAISE EXCEPTION 'Listings can only be promoted through a verified Paystack payment';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_listing_promotion_change ON public.listings;
CREATE TRIGGER trg_enforce_listing_promotion_change
  BEFORE UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_listing_promotion_change();

-- The only two doors through which subscription_tier='pro' or is_promoted=true
-- may pass. Only the service role (paystack-verify) may call these.
CREATE OR REPLACE FUNCTION public.grant_pro_subscription(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('app.payment_verified', 'true', true); -- true = local to this transaction only
  UPDATE public.profiles SET subscription_tier = 'pro' WHERE id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.grant_pro_subscription(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grant_pro_subscription(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.promote_listing(p_listing_id uuid, p_days int DEFAULT 7)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('app.payment_verified', 'true', true);
  UPDATE public.listings
    SET is_promoted = true, promoted_until = now() + (p_days || ' days')::interval
    WHERE id = p_listing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.promote_listing(uuid, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.promote_listing(uuid, int) TO service_role;
