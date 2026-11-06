-- Add seller tier column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS seller_tier text NOT NULL DEFAULT 'standard'
  CHECK (seller_tier IN ('standard','tier1','tier2','pro'));

-- Add completed_contracts_count for easy tier calculation
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS completed_contracts_count integer NOT NULL DEFAULT 0;

-- Function to recalculate seller tier based on completed contracts
CREATE OR REPLACE FUNCTION public.recalculate_seller_tier(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_completed_count integer;
  v_current_tier text;
  v_new_tier text;
BEGIN
  -- Count cleared contracts where this user is the seller
  SELECT COUNT(*) INTO v_completed_count
  FROM public.contracts
  WHERE seller_id = p_user_id AND status = 'cleared';

  -- Update the completed_contracts_count
  UPDATE public.profiles
  SET completed_contracts_count = v_completed_count
  WHERE id = p_user_id;

  -- Determine tier: 4 = tier1, 8 = tier2, 18 = pro
  IF v_completed_count >= 18 THEN
    v_new_tier := 'pro';
  ELSIF v_completed_count >= 8 THEN
    v_new_tier := 'tier2';
  ELSIF v_completed_count >= 4 THEN
    v_new_tier := 'tier1';
  ELSE
    v_new_tier := 'standard';
  END IF;

  -- Update tier if changed
  SELECT seller_tier INTO v_current_tier FROM public.profiles WHERE id = p_user_id;
  IF v_current_tier IS DISTINCT FROM v_new_tier THEN
    UPDATE public.profiles
    SET seller_tier = v_new_tier
    WHERE id = p_user_id;
  END IF;
END;
$$;
