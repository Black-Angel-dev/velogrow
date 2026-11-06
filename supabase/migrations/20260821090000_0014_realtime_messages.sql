/*
# Realtime chat

Enables Postgres change streaming on `messages` so the contract chat
updates instantly for both parties instead of relying on 4-second polling.
REPLICA IDENTITY FULL ensures the full row (not just the primary key) is
sent on each change, which the client needs to render the new message.
*/

ALTER TABLE public.messages REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;
