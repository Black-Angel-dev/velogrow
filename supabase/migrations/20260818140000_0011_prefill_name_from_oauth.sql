-- Prefill first_name/last_name from OAuth provider metadata (e.g. Google's
-- given_name/family_name, or full_name/name as a fallback) so users who
-- sign up with Google aren't asked to retype a name Google already gave us.
-- Email/password signups still pass first_name/last_name explicitly via the
-- signUp() call, which COALESCE below preserves.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta_first_name text;
  meta_last_name text;
  full_name_val text;
BEGIN
  full_name_val := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name');

  meta_first_name := COALESCE(
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'given_name',
    NULLIF(split_part(full_name_val, ' ', 1), '')
  );
  meta_last_name := COALESCE(
    NEW.raw_user_meta_data->>'last_name',
    NEW.raw_user_meta_data->>'family_name',
    NULLIF(trim(substring(full_name_val from position(' ' in full_name_val) + 1)), '')
  );

  -- Don't treat a single-word full_name as a last name too
  IF full_name_val IS NOT NULL AND position(' ' in full_name_val) = 0 THEN
    meta_last_name := COALESCE(NEW.raw_user_meta_data->>'last_name', NEW.raw_user_meta_data->>'family_name');
  END IF;

  INSERT INTO public.profiles (id, email, username, entity_type, role, email_verified, first_name, last_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'entity_type', 'individual'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'seller'),
    CASE WHEN NEW.raw_app_meta_data->>'provider' = 'google' THEN true ELSE false END,
    meta_first_name,
    meta_last_name
  );
  INSERT INTO public.credit_score_events (user_id, event_type, delta, note)
  VALUES (NEW.id, 'base_score', 50, 'Starting score');
  RETURN NEW;
END;
$$;
