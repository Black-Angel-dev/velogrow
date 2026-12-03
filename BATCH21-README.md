# VeloGrow batch 21 — user guide, perishable choice, reviewer names, clearer payout errors

This zip contains every file changed since the original batch 18 project. Unzip it over your project
folder, overwriting when asked. It already includes batches 19 and 20.

## Do this in order
1. Unzip over your project.
2. Supabase → SQL Editor → paste and Run, in this order if not already run:
     supabase/migrations/20261106090000_0020_support_realtime.sql
     supabase/migrations/20261106100000_0021_payouts_approval_and_batch_codes.sql
     supabase/migrations/20261106110000_0022_listing_days.sql
3. Deploy the payout function (its errors are now clear):
     supabase functions deploy paystack-payout
     supabase functions deploy paystack-resolve-account
4. npm install, then npm run build, then npm run dev.

## What changed
- **User Guide** in Settings → Legal & Disputes. Read any of 24 sections on the page, download
  one section, or download the whole guide as HTML (opens offline in any browser; print to PDF
  from there) or as Markdown. Only signed-in users can reach it, because Settings is inside the dashboard.
- **Perishable or long-lasting.** When creating a listing, the seller picks Perishable (it expires after
  7, 14, 21 or 30 days if nobody claims it) or Long-lasting (stays until sold). Migration 0022 stores the days.
- **Reviewer names** on the Nexus Hub listing screen, as on the seller page.
- **Payout errors.** Paystack refusals are now HTTP 400 with a plain sentence, e.g.
  "Paystack could not match this seller's account to a real bank account…". They used to be
  HTTP 502 with Paystack's raw text. 502 now only means Paystack could not be reached at all.
  The full Paystack reason is also written to the function logs (Supabase → Edge Functions → paystack-payout → Logs).

## Test list
1. Settings → Legal & Disputes → User Guide: open a section, download one, download the full HTML, open it offline.
2. Create a listing: choose Perishable, pick 7 days, publish. Its card should say "Perishable · 7d left".
3. Choose Long-lasting; its card should say "Long-lasting · stays until sold".
4. Open a listing with reviews: each review shows "by <username>".
5. Withdrawal to an invalid account: the error should explain the mismatch, not show 502.

## Notes
- The guide is written from the actual app behaviour. If a screen changes, update the matching
  Markdown section and regenerate (src/lib/guideContent.ts).
- Paystack test mode may only accept Paystack's test bank accounts. A real account can show
  "could not be matched" until live keys are in use.
