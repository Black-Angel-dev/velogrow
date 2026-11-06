-- ============================================================
-- RFQ / Bulk Quotes: sellers respond to open demand_tickets
-- with a priced offer; buyer compares and accepts one, which
-- atomically creates a Milestone Contract and closes the ticket.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.demand_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  demand_ticket_id uuid NOT NULL REFERENCES public.demand_tickets(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  quantity_offered numeric(18,2) NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  price_per_unit numeric(18,2) NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','withdrawn')),
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (demand_ticket_id, seller_id)
);

ALTER TABLE public.demand_quotes ENABLE ROW LEVEL SECURITY;

-- The quoting seller and the ticket's buyer can both see a quote.
DROP POLICY IF EXISTS "select_demand_quotes" ON public.demand_quotes;
CREATE POLICY "select_demand_quotes" ON public.demand_quotes FOR SELECT
  TO authenticated USING (
    seller_id = auth.uid()
    OR demand_ticket_id IN (SELECT id FROM public.demand_tickets WHERE buyer_id = auth.uid())
  );

-- Only sellers may quote, and only against tickets that are still open.
DROP POLICY IF EXISTS "insert_own_demand_quotes" ON public.demand_quotes;
CREATE POLICY "insert_own_demand_quotes" ON public.demand_quotes FOR INSERT
  TO authenticated WITH CHECK (
    seller_id = auth.uid()
    AND demand_ticket_id IN (SELECT id FROM public.demand_tickets WHERE status = 'open')
  );

-- A seller can withdraw/edit their own pending quote.
DROP POLICY IF EXISTS "update_own_demand_quotes" ON public.demand_quotes;
CREATE POLICY "update_own_demand_quotes" ON public.demand_quotes FOR UPDATE
  TO authenticated USING (seller_id = auth.uid()) WITH CHECK (seller_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_demand_quotes" ON public.demand_quotes;
CREATE POLICY "delete_own_demand_quotes" ON public.demand_quotes FOR DELETE
  TO authenticated USING (seller_id = auth.uid() AND status = 'pending');

CREATE INDEX IF NOT EXISTS idx_demand_quotes_ticket ON public.demand_quotes(demand_ticket_id);
CREATE INDEX IF NOT EXISTS idx_demand_quotes_seller ON public.demand_quotes(seller_id);
CREATE INDEX IF NOT EXISTS idx_demand_quotes_status ON public.demand_quotes(status);

DROP TRIGGER IF EXISTS demand_quotes_updated_at ON public.demand_quotes;
CREATE TRIGGER demand_quotes_updated_at BEFORE UPDATE ON public.demand_quotes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------
-- accept_demand_quote(quote_id)
-- Runs as the buyer. Atomically:
--   1. verifies caller owns the parent demand ticket
--   2. creates the Milestone Contract from the quote terms
--   3. marks the accepted quote 'accepted' and links the contract
--   4. marks every other pending quote on that ticket 'rejected'
--   5. closes the demand ticket as 'fulfilled'
-- Returns the new contract id.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_demand_quote(quote_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote public.demand_quotes%ROWTYPE;
  v_ticket public.demand_tickets%ROWTYPE;
  v_contract_id uuid;
BEGIN
  SELECT * INTO v_quote FROM public.demand_quotes WHERE id = quote_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quote not found';
  END IF;

  SELECT * INTO v_ticket FROM public.demand_tickets WHERE id = v_quote.demand_ticket_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Demand ticket not found';
  END IF;

  IF v_ticket.buyer_id <> auth.uid() THEN
    RAISE EXCEPTION 'Only the buyer who posted this demand ticket can accept a quote';
  END IF;

  IF v_quote.status <> 'pending' THEN
    RAISE EXCEPTION 'This quote is no longer pending';
  END IF;

  IF v_ticket.status <> 'open' THEN
    RAISE EXCEPTION 'This demand ticket is no longer open';
  END IF;

  INSERT INTO public.contracts (
    buyer_id, seller_id, demand_ticket_id, title, commodity_type, grade,
    quantity, unit, unit_price, total_amount, status
  ) VALUES (
    v_ticket.buyer_id,
    v_quote.seller_id,
    v_ticket.id,
    v_ticket.commodity_type || ' — ' || v_quote.quantity_offered || ' ' || v_quote.unit,
    v_ticket.commodity_type,
    v_ticket.grade,
    v_quote.quantity_offered,
    v_quote.unit,
    v_quote.price_per_unit,
    v_quote.quantity_offered * v_quote.price_per_unit,
    'negotiating'
  ) RETURNING id INTO v_contract_id;

  INSERT INTO public.contract_events (contract_id, actor_id, event_type, to_status, note)
  VALUES (v_contract_id, auth.uid(), 'contract_created', 'negotiating', 'Created from an accepted RFQ quote');

  UPDATE public.demand_quotes SET status = 'accepted', contract_id = v_contract_id WHERE id = v_quote.id;
  UPDATE public.demand_quotes SET status = 'rejected' WHERE demand_ticket_id = v_ticket.id AND id <> v_quote.id AND status = 'pending';
  UPDATE public.demand_tickets SET status = 'fulfilled' WHERE id = v_ticket.id;

  RETURN v_contract_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_demand_quote(uuid) TO authenticated;

-- ------------------------------------------------------------
-- Sellers need to keep seeing ticket details for tickets they've
-- quoted on even after the ticket closes (fulfilled/closed) —
-- otherwise their own quote history loses its context. Must come
-- after demand_quotes exists, since the policy references it.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "select_demand_tickets" ON public.demand_tickets;
CREATE POLICY "select_demand_tickets" ON public.demand_tickets FOR SELECT
  TO authenticated USING (
    buyer_id = auth.uid()
    OR status = 'open'
    OR id IN (SELECT demand_ticket_id FROM public.demand_quotes WHERE seller_id = auth.uid())
  );
