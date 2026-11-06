# VeloGrow batch 19 — fixes from the batch 18 review

This zip contains ONLY the files that changed. Unzip it over your project folder
and let it replace the files with the same names. Nothing else needs touching.

## Do this in order
1. Unzip over your project (overwrite when asked).
2. Supabase → SQL Editor → paste and Run:
     supabase/migrations/20261106090000_0020_support_realtime.sql
3. Redeploy the payment and chat functions (this is what fixes the Pro plan error):
     supabase functions deploy paystack-init
     supabase functions deploy paystack-verify
     supabase functions deploy paystack-demo-fund
     supabase secrets list            # PAYSTACK_SECRET_KEY must appear
4. Check the build:  npm install  then  npm run build
5. Restart the dev server (npm run dev).

## What changed and why
- src/lib/fnError.ts (new): reads the real error message from failed function calls.
  Before, every payment failure showed "Edge Function returned a non-2xx status code".
- SettingsPage.tsx: Pro plan start and verify now show the real reason. The
  "Payout Account" card (bank/SWIFT/IBAN) is removed because its Save button never
  saved anything. Withdrawals still work from Wallet → Request Withdrawal.
- ContractsPage.tsx: escrow funding and verify show real errors. Contract chat now
  shows a "typing…" indicator, and scrolls to the newest message automatically
  unless you've scrolled up to read older ones.
- NexusHubPage.tsx: promotion and verify show real errors (as an alert). Message Seller
  now reports if the first chat message fails to save.
- src/lib/useTyping.ts (new): the typing indicator (Realtime broadcast, nothing saved to the DB).
  Shown in contract chat (buyer and seller) AND in the support chat (user and admin dashboard).
  WhatsApp replies from the admin's phone can't show typing; only dashboard typing does.
- AISupportPage.tsx: admin replies stay visible after leaving and returning. Fixed
  the cause (the profile object changing wiped the chat). Live thread also refreshes
  every 4 seconds as a fallback.
- AdminSupportPage.tsx: the live thread loads and listens without clicking "View",
  and the ticket list updates by itself.
- migration 0020: support tickets now publish realtime events (so "marked resolved"
  reaches the user).

## Test list
1. Pro plan: click "Pay & Upgrade". If it fails, the message now says why.
2. Support chat: send from admin dashboard → user chat shows it without reload.
   Leave the page, come back → thread still there.
3. Contract chat: type in one account → "typing…" appears in the other account.
   Receive a message while scrolled to the bottom → it scrolls into view.
4. Message Seller on a listing you don't own → lands in the contract chat.

## Not in this batch (decided later)
- Perishable vs long-lasting listing split (needs your decision on expiry days first).
- Listing expiry: check `SELECT listing_term, expires_at FROM listings;`. Listings
  created before migration 0018 are long-term by design.
