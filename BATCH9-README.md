# VeloGrow batch 9 — security lockdown + real payouts

Adds to batch 8: everything requested after the honest security review —
contract-status forgery closed, withdrawals that actually pay out via
Paystack, and a WhatsApp path that doesn't depend on the 24-hour window.

## Do these, in order

1. **Supabase → SQL Editor** → run `20260903000700_0009_contract_lockdown_and_real_payouts.sql`.
   Safe to re-run. Nothing in the app's normal flow changes — this only
   blocks direct API calls that skip the app's own buttons.

2. **Redeploy edge functions:**
   `supabase functions deploy paystack-demo-fund paystack-banks paystack-payout whatsapp-send`

3. **(Optional but recommended) Make WhatsApp admin-alerts permanent:**
   In Meta's WhatsApp Manager → Message Templates → create a new template:
   - Category: **Utility**
   - Name: `velogrow_admin_alert` (or anything — just match it below)
   - Body: `New message from {{1}} (ticket {{2}}): {{3}}`
   Submit it — approval is usually minutes to a few hours. Once approved,
   set this Supabase secret: `WHATSAPP_ADMIN_TEMPLATE_NAME=velogrow_admin_alert`.
   Until you do this, WhatsApp alerts still work exactly as before (plain
   text, dependent on the 24-hour window) — email already covers you either way.

4. **Withdrawals now need business verification on Paystack to actually
   pay out.** Nothing to do right now if you're staying in test mode — the
   "Pay via Paystack" button on the new admin Payouts page will just report
   Paystack's real error (e.g. "transfers not available") instead of
   silently pretending to succeed. When you do get verified, it'll work
   immediately with no further changes.

## What changed and why

- **Contract status can no longer be forged.** Previously, a buyer or
  seller could call the Supabase API directly (bypassing your app's
  buttons entirely) and set their own contract straight to `funded` or
  `cleared` without ever paying or delivering. Every transition is now
  checked server-side: who's allowed to make it, from which status, and
  payment fields (amount, payment reference, funded/refunded timestamps)
  can no longer be hand-edited by an authenticated client at all.
- **Demo-mode funding** now happens through a new server function
  (`paystack-demo-fund`) instead of the client setting `funded` directly —
  closes the hole above without breaking the no-Paystack-key demo flow.
- **Withdrawals can now actually pay out.** New admin page at
  `/dashboard/admin/payouts` (visible to your admin account, linked in the
  sidebar) lists every approved withdrawal and pays it with one click via
  Paystack's real Transfer API. Previously nothing — not even you as
  admin — had any way to mark a withdrawal "paid."
- **The withdrawal form** now shows a real dropdown of Nigerian banks
  (fetched live from Paystack) instead of a free-text bank name, because a
  real transfer needs a real bank code, not a typed string.
