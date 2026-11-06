-- 0020 - Live updates for support tickets.
-- support_tickets was never added to the realtime publication, so the user's
-- "marked resolved" notice never arrived. REPLICA IDENTITY FULL lets filtered
-- UPDATE events work.
ALTER TABLE public.support_tickets REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'support_tickets'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;
  END IF;
END $$;
