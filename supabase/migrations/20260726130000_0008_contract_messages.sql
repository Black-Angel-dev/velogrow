-- ============================================================
-- Contract Messages: lightweight buyer/seller chat scoped to a
-- single contract, so negotiation and delivery coordination has
-- a paper trail alongside the audit-trail events.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(trim(body)) > 0 AND char_length(body) <= 4000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Only the two parties on a contract can read or write its messages.
DROP POLICY IF EXISTS "select_contract_messages" ON public.messages;
CREATE POLICY "select_contract_messages" ON public.messages FOR SELECT
  TO authenticated USING (
    contract_id IN (SELECT id FROM public.contracts WHERE buyer_id = auth.uid() OR seller_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_contract_messages" ON public.messages;
CREATE POLICY "insert_contract_messages" ON public.messages FOR INSERT
  TO authenticated WITH CHECK (
    sender_id = auth.uid()
    AND contract_id IN (SELECT id FROM public.contracts WHERE buyer_id = auth.uid() OR seller_id = auth.uid())
  );

-- A recipient can mark a message as read (only the read_at field effectively matters).
DROP POLICY IF EXISTS "update_contract_messages_read" ON public.messages;
CREATE POLICY "update_contract_messages_read" ON public.messages FOR UPDATE
  TO authenticated USING (
    contract_id IN (SELECT id FROM public.contracts WHERE buyer_id = auth.uid() OR seller_id = auth.uid())
  ) WITH CHECK (
    contract_id IN (SELECT id FROM public.contracts WHERE buyer_id = auth.uid() OR seller_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_messages_contract ON public.messages(contract_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);
