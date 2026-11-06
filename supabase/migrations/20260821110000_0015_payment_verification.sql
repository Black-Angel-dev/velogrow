/*
# Payment verification tracking

Adds the columns paystack-verify needs to record a real, confirmed
payment against a contract: when it was funded, and the Paystack
reference that proves it (useful for support/dispute lookups later).
*/

ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS funded_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_reference text;
