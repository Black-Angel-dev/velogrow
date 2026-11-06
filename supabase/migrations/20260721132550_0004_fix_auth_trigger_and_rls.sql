-- 1. Fix handle_new_user trigger: set email_verified correctly
-- Google OAuth = verified by Google; email signup = false (pending confirmation)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username, entity_type, role, email_verified)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'entity_type', 'individual'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'seller'),
    CASE WHEN NEW.raw_app_meta_data->>'provider' = 'google' THEN true ELSE false END
  );
  INSERT INTO public.credit_score_events (user_id, event_type, delta, note)
  VALUES (NEW.id, 'base_score', 50, 'Starting score');
  RETURN NEW;
END;
$$;

-- 2. Relax team_members insert: allow users to join via referral (user_id = auth.uid())
DROP POLICY IF EXISTS "insert_team_members" ON public.team_members;
CREATE POLICY "insert_team_members" ON public.team_members FOR INSERT
  TO authenticated WITH CHECK (
    organization_id = auth.uid()
    OR user_id = auth.uid()
  );

-- 3. Relax notifications insert: allow cross-user notifications (contract events, team joins, etc.)
DROP POLICY IF EXISTS "insert_own_notifications" ON public.notifications;
CREATE POLICY "insert_notifications" ON public.notifications FOR INSERT
  TO authenticated WITH CHECK (true);
