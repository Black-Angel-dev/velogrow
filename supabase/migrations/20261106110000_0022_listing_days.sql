-- 0022 - Sellers choose how long a perishable listing stays up: 7, 14, 21 or 30 days.
-- Long-lasting listings ignore this value (they do not expire).

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS listing_days integer NOT NULL DEFAULT 21;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'listings_listing_days_check') THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_listing_days_check CHECK (listing_days IN (7, 14, 21, 30));
  END IF;
END $$;

-- Same rules as migration 0018, but the number of days comes from the listing instead of being fixed at 21.
CREATE OR REPLACE FUNCTION public.set_listing_expiry()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.expires_at := CASE WHEN NEW.listing_term = 'long' THEN NULL
                           ELSE now() + make_interval(days => NEW.listing_days) END;
    NEW.expiry_warned_at := NULL;
  ELSE
    IF NEW.listing_term IS DISTINCT FROM OLD.listing_term THEN
      NEW.expires_at := CASE WHEN NEW.listing_term = 'long' THEN NULL
                             ELSE now() + make_interval(days => NEW.listing_days) END;
      NEW.expiry_warned_at := NULL;
    ELSIF current_setting('app.renewing', true) = '1' AND NEW.listing_term = 'short' THEN
      NEW.expires_at := now() + make_interval(days => NEW.listing_days);
      NEW.expiry_warned_at := NULL;
    ELSE
      NEW.expires_at := OLD.expires_at;               -- clients cannot move the clock directly
      NEW.expiry_warned_at := OLD.expiry_warned_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
