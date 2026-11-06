ALTER TABLE public.demand_tickets
  ADD COLUMN IF NOT EXISTS is_urgent boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_demand_tickets_urgent ON public.demand_tickets(is_urgent, created_at);
