/*
  LIVE SUPPORT THREAD — bridges the user's Vela chat and the admin's WhatsApp

  Flow:
  1. User escalates from Vela -> a support_tickets row exists (already built).
  2. Every message the user types AFTER escalating, while the ticket is
     'open', is inserted here as sender_type='user' AND relayed to the
     admin's WhatsApp via the whatsapp-send function.
  3. When the admin replies from WhatsApp, Meta calls our whatsapp-webhook,
     which inserts a sender_type='admin' row here using the service role.
  4. The user's Vela chat subscribes to this table in real time and renders
     both directions inline, without the user ever leaving the app.
  5. Once status flips to 'resolved' (or the user starts a fresh Vela
     session), the thread ends. A new chat is plain Vela again.
*/

CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('user', 'admin')),
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket ON public.support_ticket_messages(ticket_id, created_at);

ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

-- The ticket owner can read the whole thread (both directions).
DROP POLICY IF EXISTS "read_own_ticket_messages" ON public.support_ticket_messages;
CREATE POLICY "read_own_ticket_messages" ON public.support_ticket_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.user_id = auth.uid())
  );

-- Platform admins can read every thread, for the dashboard.
DROP POLICY IF EXISTS "admins_read_all_ticket_messages" ON public.support_ticket_messages;
CREATE POLICY "admins_read_all_ticket_messages" ON public.support_ticket_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_platform_admin = true)
  );

-- The ticket owner may only insert their OWN messages (sender_type='user') into their OWN open ticket.
-- 'admin' rows are only ever written by the whatsapp-webhook function using the service role, which bypasses RLS.
DROP POLICY IF EXISTS "insert_own_user_messages" ON public.support_ticket_messages;
CREATE POLICY "insert_own_user_messages" ON public.support_ticket_messages
  FOR INSERT WITH CHECK (
    sender_type = 'user'
    AND EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.user_id = auth.uid() AND t.status = 'open')
  );

-- Realtime for the live-thread subscription in AISupportPage.
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_ticket_messages;
