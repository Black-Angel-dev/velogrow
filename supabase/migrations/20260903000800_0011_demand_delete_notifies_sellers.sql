/*
  0011 — when a buyer deletes a demand ticket, any seller with a still-pending
  quote on it gets notified before their quote is cascade-deleted along with
  it (demand_quotes.demand_ticket_id is ON DELETE CASCADE). Without this,
  a dropped demand just silently erases the seller's quote with no trace.
*/

CREATE OR REPLACE FUNCTION public.notify_sellers_on_demand_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seller record;
BEGIN
  FOR v_seller IN
    SELECT DISTINCT seller_id FROM public.demand_quotes
    WHERE demand_ticket_id = OLD.id AND status = 'pending'
  LOOP
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
      v_seller.seller_id, 'demand_removed',
      'A demand you quoted on was removed',
      'The buyer deleted their "' || OLD.commodity_type || '" demand ticket. Your quote on it has been withdrawn automatically.',
      '/dashboard/nexus-hub'
    );
  END LOOP;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_sellers_on_demand_delete ON public.demand_tickets;
CREATE TRIGGER trg_notify_sellers_on_demand_delete
  BEFORE DELETE ON public.demand_tickets
  FOR EACH ROW EXECUTE FUNCTION public.notify_sellers_on_demand_delete();
