# VeloGrow batch 18 — final polish

RUN:  unzip → open the folder in a terminal → npm install → npm run dev
(Judge speed on the real build:  npm run build  then  npm run preview — dev mode is much slower.)

## DO THIS IN ORDER (the app works without steps 1–3, but the new features need them)
1. Supabase → SQL Editor → paste and Run, in this order:
     supabase/migrations/20261022090000_0018_listing_terms_and_auto_expiry.sql
     supabase/migrations/20261022090100_0019_payout_reconciliation.sql
2. Deploy the two functions (Supabase CLI):
     supabase functions deploy paystack-payout
     supabase functions deploy paystack-webhook --no-verify-jwt
   Secrets needed (already set if payouts worked before): PAYSTACK_SECRET_KEY
3. Paystack dashboard → Settings → API Keys & Webhooks → Webhook URL (test AND live):
     https://<your-project-ref>.supabase.co/functions/v1/paystack-webhook
4. Deploy the app (Netlify). public/media now contains the hero video.

## What is new
- App size 67% by default on computers (Settings → Display: Compact 67 / Standard 80 / Comfortable 100)
- Hero photo = particles: assembles from dust, cursor melts it (second image shows through), it heals. Click = burst.
- Speed-adaptive: every tier keeps the same look. Settings → Display → Motion: Auto / Full / Light.
  Force a tier for testing with  ?perf=low | mid | high  (?perf=auto to forget).
- Nexus Hub: Fiverr-sized cards; Long-term / Short-term option; Edit your own listing; Renew; wrong banner fixed;
  photo-less listings get a clean placeholder instead of a broken-image icon.
- Short-term listings are removed automatically after 21 days if nobody claimed them (warning at 3 days).
  Long-term stays until claimed. Listings that existed before migration 0018 become long-term (nothing disappears).
- Withdrawals: approved → processing → paid | failed. No double-pay; "paid" only when Paystack confirms.
- Contact: velogrowescrow@gmail.com and WhatsApp +234 905 903 3855 (footer + AI Support).
- Stardust brighter in light and dark mode.

## Test the withdrawal flow in Paystack TEST mode before any real money
1. Seller with a cleared contract requests a withdrawal (≤ ₦500k individual).
2. Admin Payouts → Pay out. Expect "Paystack accepted the transfer" and a row under "Sending to bank".
3. Paystack dashboard → Webhooks → send a test event, or wait: the row should flip to Paid (or Failed) by itself.
4. Press Pay twice quickly: the second must say it is already processing (never a second transfer).
5. "Check status" asks Paystack directly if the webhook was missed.
Real money needs: a verified Paystack business with Transfers enabled and enough settled balance (Paystack takes a small fee per transfer).

## Test short-term expiry
  ALTER TABLE public.listings DISABLE TRIGGER trg_set_listing_expiry;
  UPDATE public.listings SET expires_at = now() - interval '1 day' WHERE id = '<a short-term listing id>';
  ALTER TABLE public.listings ENABLE TRIGGER trg_set_listing_expiry;
  SELECT public.purge_expired_listings();      -- returns how many were removed
