# VeloGrow batch 20 — payouts, bank checks, batch codes, reviews, transactions

This zip contains the full set of changed files since the original batch 18 project. Unzip it over
your project folder and let it replace files with the same names. It already includes the batch 19
fixes, so you do not need the earlier zips after this.

## Do this in order
1. Unzip over your project (overwrite when asked).
2. Supabase → SQL Editor → paste and Run:
     supabase/migrations/20261106100000_0021_payouts_approval_and_batch_codes.sql
3. Deploy the two payout/bank functions:
     supabase functions deploy paystack-payout
     supabase functions deploy paystack-resolve-account
   (paystack-init, paystack-verify and paystack-demo-fund were deployed in batch 19.)
4. Check the build:  npm install  then  npm run build
5. Restart the dev server (npm run dev).

## What changed
- Withdrawals: a seller's request now starts as **Waiting for admin approval**. It was
  auto-approved before. (migration 0021)
- AdminPayouts: new "Awaiting your approval" list with Approve and Reject. Pay and Check status
  now show the real error message instead of "non-2xx status code".
- Bank account check: the withdrawal form has a **Verify account name** button. It asks Paystack
  to confirm the account and fills in the name. Submitting is blocked until it is verified.
  (new function paystack-resolve-account)
- Batch codes: created by the database for every new listing, so sellers no longer type them.
  Existing listings without a code get one when migration 0021 runs.
- Wallet: new **Transaction history** (escrow payments, releases, refunds, withdrawals).
- Seller Dashboard: the first card shows **Available to withdraw** (money you can take out).
  Escrow money is no longer counted as yours.
- Seller profile: each review shows who left it.
- Nexus Hub: search and filters reset when you switch tabs, so a filter on Listings no longer
  hides your Demands.
- docs/USER-GUIDE.md: a plain-language guide for buyers, sellers and admins.

## Test list
1. As a seller, request a withdrawal. It should say "Waiting for admin approval", not "approved".
2. As admin, open Payouts → Approve. Then Pay out. Errors should now say why they failed.
3. Withdrawal form: type a 10-digit account and bank → Verify account name. A wrong number should
   show an error. Submit stays blocked until a name is verified.
4. Post a new listing without a batch code. It should show a code like VG-MAI-2611-7F3A2.
5. Wallet → Transaction history shows the contract and withdrawal movements.
6. Open a seller profile → reviews show the reviewer's username.

## Notes
- Paystack's account check works with real bank accounts in live mode. In test mode it may only
  recognise Paystack's test accounts, so a real account can show "could not be verified" until live.
- The Paystack test bank list and account check depend on PAYSTACK_SECRET_KEY being set.
