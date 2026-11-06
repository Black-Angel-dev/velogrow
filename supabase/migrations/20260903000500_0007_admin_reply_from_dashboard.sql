-- Lets a platform admin reply to a ticket directly from AdminSupportPage,
-- as a fallback when WhatsApp delivery isn't available. The webhook already
-- writes these via the service role (which bypasses RLS); this policy is
-- what allows the SAME insert to work from an admin's own logged-in session.
DROP POLICY IF EXISTS "admins_insert_admin_messages" ON public.support_ticket_messages;
CREATE POLICY "admins_insert_admin_messages" ON public.support_ticket_messages
  FOR INSERT WITH CHECK (
    sender_type = 'admin'
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_platform_admin = true)
  );
