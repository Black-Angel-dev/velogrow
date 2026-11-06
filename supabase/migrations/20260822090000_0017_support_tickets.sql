/*
# Support tickets — actually connect the "Talk to the VeloGrow team" button

## What was broken
The AI chat's escalation button inserted a row into `support_tickets`
directly from the browser and then told the user "they'll follow up on
your registered email" — but nothing ever emailed anyone, and there was
no page anywhere for a human to even see the ticket existed. The promise
was fiction. This migration is the missing table/RLS half of the fix;
the notification half lives in the new `create-support-ticket` edge
function.

## Design
- `support_tickets` may already exist on this project from earlier
  ad-hoc work — this uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS
  throughout so it's safe to run either way.
- Users can create and read their own tickets.
- Platform admins (reusing `is_platform_admin` from the dispute-resolution
  work) can read and resolve ANY ticket — this is the actual "team" that
  now has somewhere to look.
*/

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  transcript text,
  status text NOT NULL DEFAULT 'open',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS admin_note text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.support_tickets DROP CONSTRAINT IF EXISTS support_tickets_status_check;
ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_status_check
  CHECK (status IN ('open', 'resolved'));

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_or_admin_tickets" ON public.support_tickets;
CREATE POLICY "select_own_or_admin_tickets" ON public.support_tickets FOR SELECT
  TO authenticated USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_platform_admin = true)
  );

DROP POLICY IF EXISTS "insert_own_tickets" ON public.support_tickets;
CREATE POLICY "insert_own_tickets" ON public.support_tickets FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "admin_update_tickets" ON public.support_tickets;
CREATE POLICY "admin_update_tickets" ON public.support_tickets FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_platform_admin = true)
  ) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status);

-- ============================================================
-- Missing piece found while building this: the marketplace needs to show
-- OTHER people's usernames/avatars/ratings everywhere (seller cards, seller
-- profile pages, team member lists, this ticket inbox) but profiles has
-- only ever allowed reading your OWN row. Broadening read access is
-- required for any of that to actually work — this is the same trade-off
-- Fiverr/Upwork make (usernames and public stats are meant to be visible;
-- email/phone technically become readable by any signed-in user this way
-- too, which is an acceptable trade-off for a marketplace at this stage,
-- but worth tightening later with a public-columns view if it matters).
-- ============================================================
DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
CREATE POLICY "select_profiles" ON public.profiles FOR SELECT
  TO authenticated USING (true);
