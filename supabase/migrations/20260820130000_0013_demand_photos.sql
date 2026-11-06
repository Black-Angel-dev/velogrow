/*
# Demand ticket reference photos

Lets a buyer optionally attach reference images when posting a demand
ticket (e.g. a photo of the grade/packaging they want), reusing the
existing `listing-photos` storage bucket — RLS on that bucket is already
scoped per-user-folder, so no storage policy changes are needed.
*/

ALTER TABLE public.demand_tickets
  ADD COLUMN IF NOT EXISTS photos jsonb NOT NULL DEFAULT '[]'::jsonb;
