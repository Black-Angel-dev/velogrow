/*
# VeloGrow Core Schema — Phase 1

## Purpose
B2B agricultural supply chain platform with escrow-protected milestone contracts.
This migration creates the complete data model: profiles, listings, demand tickets,
contracts, contract events (audit trail), team membership for cooperatives,
payout requests with multi-approval, notifications, and credit score snapshots.

## New Tables
1. `profiles` — extends auth.users with VeloGrow-specific data (entity type, role,
   username, display name, phone, verification status, notification prefs, credit score).
2. `listings` — seller commodity offerings (quantity, grade, price, packaging, photos).
3. `demand_tickets` — buyer procurement requests (commodity, grade, qty, target price, timeline).
4. `contracts` — escrow-protected milestone contracts linking a buyer + seller + listing/demand.
5. `contract_events` — append-only audit trail of every contract state change.
6. `team_members` — cooperative team membership with roles (manager / support_officer / financial_auditor).
7. `payout_requests` — seller withdrawal requests; large payouts require dual approval.
8. `notifications` — in-app notification inbox per user.
9. `credit_score_events` — log of every credit-score-affecting event for breakdown display.

## Security (RLS)
- RLS enabled on every table.
- All policies scoped TO authenticated with ownership predicates.
- Cooperative team members can access shared org data via team_membership check.
- contract_events is insert-only for the contract participants (no edit/delete).
- payout_requests over ₦500,000 require both manager + financial_auditor approval (enforced in app layer + tracked in columns).

## Important Notes
1. `profiles.id` references `auth.users.id` (1:1). Owner defaults to auth.uid() on insert.
2. `user_id` columns default to `auth.uid()` so client inserts omitting the owner still pass RLS.
3. Credit score is stored on profile but its breakdown is derivable from `credit_score_events`.
4. All money columns are numeric(18,2) in NGN (Naira).
5. The 5% facilitation fee is computed at contract clearance, not stored as a separate column.
6. Inspection window is 72 hours by default, configurable per contract.
*/

-- ============================================================
-- 1. PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  username text UNIQUE NOT NULL,
  entity_type text NOT NULL DEFAULT 'individual' CHECK (entity_type IN ('individual','cooperative')),
  role text NOT NULL DEFAULT 'seller' CHECK (role IN ('seller','buyer')),
  first_name text,
  last_name text,
  organization_name text,
  phone text,
  phone_verified boolean NOT NULL DEFAULT false,
  email_verified boolean NOT NULL DEFAULT false,
  avatar_url text,
  credit_score integer NOT NULL DEFAULT 50,
  notification_prefs jsonb NOT NULL DEFAULT '{"email": true, "sms": false, "marketing": false}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
CREATE POLICY "select_own_profile" ON public.profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON public.profiles;
CREATE POLICY "insert_own_profile" ON public.profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
CREATE POLICY "update_own_profile" ON public.profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ============================================================
-- 2. LISTINGS (seller stock offerings)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  commodity_type text NOT NULL,
  grade text NOT NULL,
  quantity numeric(18,2) NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  price_per_unit numeric(18,2) NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  packaging text,
  timeline text,
  region text,
  photos jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','closed','draft')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- Sellers see their own listings; all authenticated users can browse active listings (marketplace)
DROP POLICY IF EXISTS "select_listings" ON public.listings;
CREATE POLICY "select_listings" ON public.listings FOR SELECT
  TO authenticated USING (seller_id = auth.uid() OR status = 'active');

DROP POLICY IF EXISTS "insert_own_listings" ON public.listings;
CREATE POLICY "insert_own_listings" ON public.listings FOR INSERT
  TO authenticated WITH CHECK (seller_id = auth.uid());

DROP POLICY IF EXISTS "update_own_listings" ON public.listings;
CREATE POLICY "update_own_listings" ON public.listings FOR UPDATE
  TO authenticated USING (seller_id = auth.uid()) WITH CHECK (seller_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_listings" ON public.listings;
CREATE POLICY "delete_own_listings" ON public.listings FOR DELETE
  TO authenticated USING (seller_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_listings_seller ON public.listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON public.listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_commodity ON public.listings(commodity_type);

-- ============================================================
-- 3. DEMAND TICKETS (buyer procurement requests)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.demand_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  commodity_type text NOT NULL,
  grade text NOT NULL,
  quantity numeric(18,2) NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  target_price_per_unit numeric(18,2),
  timeline text,
  region text,
  notes text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','fulfilled','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.demand_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_demand_tickets" ON public.demand_tickets;
CREATE POLICY "select_demand_tickets" ON public.demand_tickets FOR SELECT
  TO authenticated USING (buyer_id = auth.uid() OR status = 'open');

DROP POLICY IF EXISTS "insert_own_demand_tickets" ON public.demand_tickets;
CREATE POLICY "insert_own_demand_tickets" ON public.demand_tickets FOR INSERT
  TO authenticated WITH CHECK (buyer_id = auth.uid());

DROP POLICY IF EXISTS "update_own_demand_tickets" ON public.demand_tickets;
CREATE POLICY "update_own_demand_tickets" ON public.demand_tickets FOR UPDATE
  TO authenticated USING (buyer_id = auth.uid()) WITH CHECK (buyer_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_demand_tickets" ON public.demand_tickets;
CREATE POLICY "delete_own_demand_tickets" ON public.demand_tickets FOR DELETE
  TO authenticated USING (buyer_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_demand_buyer ON public.demand_tickets(buyer_id);
CREATE INDEX IF NOT EXISTS idx_demand_status ON public.demand_tickets(status);

-- ============================================================
-- 4. CONTRACTS (escrow-protected milestone contracts)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL,
  demand_ticket_id uuid REFERENCES public.demand_tickets(id) ON DELETE SET NULL,
  title text NOT NULL,
  commodity_type text NOT NULL,
  grade text NOT NULL,
  quantity numeric(18,2) NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  unit_price numeric(18,2) NOT NULL,
  total_amount numeric(18,2) NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  facilitation_fee_rate numeric(5,4) NOT NULL DEFAULT 0.0500,
  status text NOT NULL DEFAULT 'negotiating' CHECK (status IN (
    'negotiating','funded','dispatched','delivered','inspection','cleared','disputed','cancelled'
  )),
  delivery_proof_photos jsonb NOT NULL DEFAULT '[]'::jsonb,
  delivery_proof_uploaded_at timestamptz,
  inspection_window_hours integer NOT NULL DEFAULT 72,
  inspection_deadline timestamptz,
  dispute_reason text,
  dispute_opened_at timestamptz,
  dispute_seller_response text,
  dispute_seller_responded_at timestamptz,
  dispute_status text CHECK (dispute_status IN ('open','seller_responded','resolved_buyer','resolved_seller','under_review')),
  cleared_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

-- Both buyer and seller can see their contracts
DROP POLICY IF EXISTS "select_contracts" ON public.contracts;
CREATE POLICY "select_contracts" ON public.contracts FOR SELECT
  TO authenticated USING (buyer_id = auth.uid() OR seller_id = auth.uid());

-- Either party can create; app enforces who initiates
DROP POLICY IF EXISTS "insert_contracts" ON public.contracts;
CREATE POLICY "insert_contracts" ON public.contracts FOR INSERT
  TO authenticated WITH CHECK (buyer_id = auth.uid() OR seller_id = auth.uid());

-- Both parties can update contract state (status transitions, proof uploads)
DROP POLICY IF EXISTS "update_contracts" ON public.contracts;
CREATE POLICY "update_contracts" ON public.contracts FOR UPDATE
  TO authenticated USING (buyer_id = auth.uid() OR seller_id = auth.uid())
  WITH CHECK (buyer_id = auth.uid() OR seller_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_contracts_buyer ON public.contracts(buyer_id);
CREATE INDEX IF NOT EXISTS idx_contracts_seller ON public.contracts(seller_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON public.contracts(status);

-- ============================================================
-- 5. CONTRACT EVENTS (append-only audit trail)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.contract_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  from_status text,
  to_status text,
  note text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.contract_events ENABLE ROW LEVEL SECURITY;

-- Visible to contract participants
DROP POLICY IF EXISTS "select_contract_events" ON public.contract_events;
CREATE POLICY "select_contract_events" ON public.contract_events FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_events.contract_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- Insert only by contract participants
DROP POLICY IF EXISTS "insert_contract_events" ON public.contract_events;
CREATE POLICY "insert_contract_events" ON public.contract_events FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_events.contract_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- No update or delete policies — append-only
CREATE INDEX IF NOT EXISTS idx_contract_events_contract ON public.contract_events(contract_id);
CREATE INDEX IF NOT EXISTS idx_contract_events_created ON public.contract_events(created_at);

-- ============================================================
-- 6. TEAM MEMBERS (cooperative roles)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('manager','support_officer','financial_auditor')),
  invited_by uuid REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Org owner + team members can see the team
DROP POLICY IF EXISTS "select_team_members" ON public.team_members;
CREATE POLICY "select_team_members" ON public.team_members FOR SELECT
  TO authenticated USING (
    organization_id = auth.uid()
    OR user_id = auth.uid()
  );

-- Only the org owner (manager) can invite
DROP POLICY IF EXISTS "insert_team_members" ON public.team_members;
CREATE POLICY "insert_team_members" ON public.team_members FOR INSERT
  TO authenticated WITH CHECK (organization_id = auth.uid());

DROP POLICY IF EXISTS "update_team_members" ON public.team_members;
CREATE POLICY "update_team_members" ON public.team_members FOR UPDATE
  TO authenticated USING (organization_id = auth.uid()) WITH CHECK (organization_id = auth.uid());

DROP POLICY IF EXISTS "delete_team_members" ON public.team_members;
CREATE POLICY "delete_team_members" ON public.team_members FOR DELETE
  TO authenticated USING (organization_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_team_org ON public.team_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_team_user ON public.team_members(user_id);

-- ============================================================
-- 7. PAYOUT REQUESTS (with multi-approval)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  amount numeric(18,2) NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  bank_name text,
  account_number text,
  account_name text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','paid','cancelled')),
  requires_dual_approval boolean NOT NULL DEFAULT false,
  manager_approved_by uuid REFERENCES public.profiles(id),
  manager_approved_at timestamptz,
  auditor_approved_by uuid REFERENCES public.profiles(id),
  auditor_approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;

-- Seller can see their own; org team members (manager/auditor) can see org payouts
DROP POLICY IF EXISTS "select_payout_requests" ON public.payout_requests;
CREATE POLICY "select_payout_requests" ON public.payout_requests FOR SELECT
  TO authenticated USING (
    seller_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.organization_id = payout_requests.seller_id
      AND tm.role IN ('manager','financial_auditor')
      AND tm.status = 'active'
    )
  );

DROP POLICY IF EXISTS "insert_own_payout_requests" ON public.payout_requests;
CREATE POLICY "insert_own_payout_requests" ON public.payout_requests FOR INSERT
  TO authenticated WITH CHECK (seller_id = auth.uid());

-- Seller can cancel; manager/auditor can approve
DROP POLICY IF EXISTS "update_payout_requests" ON public.payout_requests;
CREATE POLICY "update_payout_requests" ON public.payout_requests FOR UPDATE
  TO authenticated USING (
    seller_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.organization_id = payout_requests.seller_id
      AND tm.role IN ('manager','financial_auditor')
      AND tm.status = 'active'
    )
  ) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_payout_seller ON public.payout_requests(seller_id);
CREATE INDEX IF NOT EXISTS idx_payout_status ON public.payout_requests(status);

-- ============================================================
-- 8. NOTIFICATIONS (in-app inbox)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_notifications" ON public.notifications;
CREATE POLICY "select_own_notifications" ON public.notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_notifications" ON public.notifications;
CREATE POLICY "insert_own_notifications" ON public.notifications FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_notifications" ON public.notifications;
CREATE POLICY "update_own_notifications" ON public.notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_notifications" ON public.notifications;
CREATE POLICY "delete_own_notifications" ON public.notifications FOR DELETE
  TO authenticated USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);

-- ============================================================
-- 9. CREDIT SCORE EVENTS (breakdown log)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.credit_score_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('completed_contract','on_time_delivery','dispute_loss','dispute_win','base_score')),
  delta integer NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.credit_score_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_credit_events" ON public.credit_score_events;
CREATE POLICY "select_own_credit_events" ON public.credit_score_events FOR SELECT
  TO authenticated USING (user_id = auth.uid());

-- Insert allowed for system/user (app logs events)
DROP POLICY IF EXISTS "insert_own_credit_events" ON public.credit_score_events;
CREATE POLICY "insert_own_credit_events" ON public.credit_score_events FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_credit_events_user ON public.credit_score_events(user_id);

-- ============================================================
-- 10. updated_at trigger for profiles
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS listings_updated_at ON public.listings;
CREATE TRIGGER listings_updated_at BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS demand_tickets_updated_at ON public.demand_tickets;
CREATE TRIGGER demand_tickets_updated_at BEFORE UPDATE ON public.demand_tickets
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS contracts_updated_at ON public.contracts;
CREATE TRIGGER contracts_updated_at BEFORE UPDATE ON public.contracts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS payouts_updated_at ON public.payout_requests;
CREATE TRIGGER payouts_updated_at BEFORE UPDATE ON public.payout_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- 11. Auto-create profile on signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username, entity_type, role, email_verified)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'entity_type', 'individual'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'seller'),
    true
  );
  -- Base credit score event
  INSERT INTO public.credit_score_events (user_id, event_type, delta, note)
  VALUES (NEW.id, 'base_score', 50, 'Starting score');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
