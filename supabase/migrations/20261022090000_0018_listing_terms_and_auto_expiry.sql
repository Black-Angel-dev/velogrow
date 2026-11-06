/*
  0018 — Long-term vs short-term listings, with automatic clean-up.

  SHORT-TERM  (default for new listings): removed automatically 21 days after it was posted (or last renewed)
              if nobody has claimed it. Once a contract or group pool exists for it, it is never auto-removed.
  LONG-TERM   stays until the seller finishes with it (sold out / closed / deleted). Can be edited any time.

  Rules enforced here, in the database, so the app cannot be tricked:
    - expires_at is controlled ONLY by the server (clients cannot set or extend it directly)
    - the owner can renew a short-term listing for another 21 days (renew_listing)
    - a warning notification goes out 3 days before removal
    - the browse policy hides expired short-term listings immediately, even before the nightly clean-up runs
    - clean-up runs nightly through pg_cron (already used by migration 0012). If pg_cron is off, the app still hides
      expired listings; you can also run  SELECT public.purge_expired_listings();  by hand.
  Listings that existed BEFORE this migration become LONG-TERM, so nothing already live disappears.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'listings' AND column_name = 'listing_term'
  ) THEN
    ALTER TABLE public.listings
      ADD COLUMN listing_term text NOT NULL DEFAULT 'long' CHECK (listing_term IN ('short', 'long'));   -- existing rows -> long
    ALTER TABLE public.listings ALTER COLUMN listing_term SET DEFAULT 'short';                          -- new rows -> short
  END IF;
END $$;

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS expiry_warned_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_listings_expiry ON public.listings (expires_at) WHERE listing_term = 'short' AND status = 'active';

-- ---- the clock belongs to the server ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_listing_expiry()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.expires_at := CASE WHEN NEW.listing_term = 'long' THEN NULL ELSE now() + interval '21 days' END;
    NEW.expiry_warned_at := NULL;
  ELSE
    IF NEW.listing_term IS DISTINCT FROM OLD.listing_term THEN
      NEW.expires_at := CASE WHEN NEW.listing_term = 'long' THEN NULL ELSE now() + interval '21 days' END;
      NEW.expiry_warned_at := NULL;
    ELSIF current_setting('app.renewing', true) = '1' AND NEW.listing_term = 'short' THEN
      NEW.expires_at := now() + interval '21 days';
      NEW.expiry_warned_at := NULL;
    ELSE
      NEW.expires_at := OLD.expires_at;               -- ignore anything a client tried to write
      NEW.expiry_warned_at := OLD.expiry_warned_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_listing_expiry ON public.listings;
CREATE TRIGGER trg_set_listing_expiry
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.set_listing_expiry();

-- ---- owner: renew for another 21 days ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.renew_listing(p_listing_id uuid)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new timestamptz;
BEGIN
  PERFORM set_config('app.renewing', '1', true);        -- transaction-local; read by the trigger above
  UPDATE public.listings
     SET updated_at = now()
   WHERE id = p_listing_id
     AND seller_id = auth.uid()
     AND listing_term = 'short'
     AND status = 'active'
  RETURNING expires_at INTO v_new;
  IF v_new IS NULL THEN
    RAISE EXCEPTION 'Only the seller can renew an active short-term listing';
  END IF;
  RETURN v_new;
END;
$$;
REVOKE ALL ON FUNCTION public.renew_listing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.renew_listing(uuid) TO authenticated;

-- ---- browse policy: expired short-term listings disappear at once ------------------------------------------
DROP POLICY IF EXISTS "select_listings" ON public.listings;
CREATE POLICY "select_listings" ON public.listings FOR SELECT
  TO authenticated USING (
    seller_id = auth.uid()
    OR status = 'claimed'
    OR (status = 'active' AND (expires_at IS NULL OR expires_at > now()))
  );

-- ---- warning, 3 days before ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.warn_expiring_listings()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  n integer := 0;
BEGIN
  FOR r IN
    SELECT id, seller_id, commodity_type, expires_at FROM public.listings
    WHERE listing_term = 'short' AND status = 'active'
      AND expires_at IS NOT NULL AND expires_at > now() AND expires_at < now() + interval '3 days'
      AND expiry_warned_at IS NULL
  LOOP
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (r.seller_id, 'listing_expiring',
      'Your ' || r.commodity_type || ' listing expires soon',
      'It is a short-term listing and will be removed on ' || to_char(r.expires_at, 'DD Mon') ||
      ' if nobody claims it. Open it in Nexus Hub to renew for 3 more weeks, or switch it to long-term.',
      '/dashboard/nexus-hub');
    UPDATE public.listings SET expiry_warned_at = now() WHERE id = r.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;

-- ---- the clean-up --------------------------------------------------------------------------------------------
-- Removes ONLY: short-term, still 'active', past its date, with no contract and no group pool ever attached.
CREATE OR REPLACE FUNCTION public.purge_expired_listings()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  n integer := 0;
BEGIN
  FOR r IN
    SELECT l.id, l.seller_id, l.commodity_type FROM public.listings l
    WHERE l.listing_term = 'short' AND l.status = 'active'
      AND l.expires_at IS NOT NULL AND l.expires_at < now()
      AND NOT EXISTS (SELECT 1 FROM public.contracts c WHERE c.listing_id = l.id)
      AND NOT EXISTS (SELECT 1 FROM public.group_pools gp WHERE gp.listing_id = l.id)
  LOOP
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (r.seller_id, 'listing_removed',
      'Your ' || r.commodity_type || ' listing was removed',
      'It was a short-term listing and nobody claimed it within 3 weeks, so it was taken down. You can post it again any time (choose long-term to keep it up until it sells).',
      '/dashboard/nexus-hub');
    DELETE FROM public.listings WHERE id = r.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.warn_expiring_listings() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purge_expired_listings() FROM PUBLIC;

-- ---- nightly schedule (only if pg_cron is enabled) ---------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('velogrow-listing-expiry', '17 3 * * *',
      $cron$ SELECT public.warn_expiring_listings(); SELECT public.purge_expired_listings(); $cron$);
  ELSE
    RAISE NOTICE 'pg_cron is not enabled: expired listings are hidden by the browse policy, but run SELECT public.purge_expired_listings(); yourself (or enable pg_cron: Dashboard -> Database -> Extensions).';
  END IF;
END $$;
