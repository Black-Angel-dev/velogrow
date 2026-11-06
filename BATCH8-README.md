# VeloGrow batch 8 — full project (batch 7 + everything below)

## Do these 4 things, in this order
1. Supabase → SQL Editor → paste the whole file
   `supabase/migrations/20260903000600_0008_admin_provenance_samples_pools_prices.sql` → Run.
   (It also makes oluwakoredeadeyinka05@gmail.com a platform admin. The account must already exist —
   sign up with that email first if you haven't. Re-running is safe.)
   If you never ran 0006 and 0007 from batch 7, run those first.
2. Redeploy two edge functions: `whatsapp-send` and `vela-chat`
   (supabase functions deploy whatsapp-send vela-chat)
3. For emails to actually arrive, the `send-email` function needs these Supabase secrets:
   GMAIL_USER and GMAIL_APP_PASSWORD (a Google "App password", not your normal password).
   Without them the system still saves an in-app notification but no email leaves.
4. Copy this project over yours, `npm install` if needed, `npm run dev`.

## What's new
- Admin email alert on EVERY live-support message (even if WhatsApp fails). Reply from Support Inbox.
- Delivery proof: sellers upload 2+ real photos and write a note; enforced in the database too.
- Group buying (seller sets minimum order + group price; buyers pool; each gets own escrow contract).
- Sample orders (mark a package as sample; one per buyer per listing; "Order in bulk" after it clears).
- Traceability (farm, origin, harvest date, batch code) on listings.
- Prices tab in Nexus Hub (asking + deal price trends, aggregate only) + market guide when posting.
- Vela answers commodity price questions from your own listing data.
- Fixed: listing card said "starting price / kg" but showed the cheapest package price.
