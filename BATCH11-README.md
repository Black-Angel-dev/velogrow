# VeloGrow batch 11 — invite bug fix, change email, delete/withdraw, keyboard UX

## Do this one thing
Supabase → SQL Editor → run `20260903000800_0011_demand_delete_notifies_sellers.sql`.
Everything else in this batch is pure app code — no other migration, no
redeploy needed.

## The invite bug — found and fixed
The real cause: the lookup matched email with a case-sensitive exact match
(`email.eq.X`). Supabase stores emails lowercase, so if you typed it with
different capitalization than the account used, it silently found nothing —
and separately, the lookup's own error was never even checked, so any real
database error would have looked identical to "this person doesn't exist."
Both are fixed: the match is now case-insensitive, and a real error is now
surfaced instead of swallowed.

**Invites are now actually emailed**, not just shown as a link to copy and
forward yourself — both for someone who already has an account and for
someone who needs to sign up first.

## Other silent failures — the honest audit you asked for
I searched the app for the same pattern that caused the invite bug: a
database read whose `error` is thrown away, used to decide what the user
sees. Found 28 places that discard an error; most are just list views
(a failed fetch there means an empty section, not a false claim like "this
doesn't exist"). Three carry the same real risk as the invite bug — a wrong
"not found" on a genuine error:

- `SellerProfilePage.tsx` — loading a seller's public profile by username
- `TeamPage.tsx` — loading a team member's profile details
- `ContractsPage.tsx` — loading a buyer's credit score before a trade

I didn't change these yet since none were reported as actually broken — say
the word and I'll harden all three (and the rest) the same way.

## Change Email — now in Settings
Settings → Security → **Change Email**, above Change Password. Enter the
new address, get a 6-digit code, confirm. Uses the `email_change` template
from batch 10 — already in your Supabase dashboard if you pasted those in.

## Delete listings, delete demands, withdraw quotes
- Your own listing cards now have a small trash icon next to Promote —
  tap once to arm it, tap again to confirm.
- Your own demand ticket cards have a "Delete demand" button the same way.
- If a buyer deletes a demand a seller already quoted on, that seller now
  gets notified (their quote is cascade-removed with the ticket — this was
  already true at the database level, they just weren't told).
- Sellers can now withdraw any of their own **pending** quotes from the
  "My Quotes" tab — the status and the button were already half-built in
  the schema, just never wired to anything.

## Keyboard & autofill — everywhere it matters
- **Enter now submits** on login, signup, password reset, and the invite
  form — every one of those was a click-only button before.
- **Password managers now work properly** — every password field has the
  right `autoComplete` hint (`current-password` / `new-password`), so
  Chrome/Safari/1Password etc. offer to save and fill correctly.
- **Email domain autocomplete** — a new shared `EmailField` component
  shows a live dropdown (gmail.com, yahoo.com, outlook.com, icloud.com,
  etc.) the moment you type `@`, fully keyboard-navigable (↑↓ to move,
  Enter/Tab to pick, Esc to dismiss). Wired into signup, password reset,
  change email, and the team-invite email field.

## On "all six auth" and referral
Signup and password reset (the two actually wired into the UI) are fully
OTP-based as of batch 10. Referral invites stay link-based on purpose — and
now that the email-delivery bug above is fixed, that link should actually
reach people reliably instead of depending on you forwarding it by hand.

## Still outstanding — the GUI pass
You asked about this too. I've now seen both the moodboard video and the
pixel-exact "Apogee" spec — that spec is a clone of one specific card from
that gallery (different brand, different copy, different video), not
something to drop into VeloGrow as-is. What I'm taking from it is the
*discipline*: exact padding, tight glass pills, no guessed spacing. I
haven't started the visual pass yet in this batch — bugs came first. Say
go and I'll start with the landing page hero + nav at that same level of
precision, in VeloGrow's own voice.
