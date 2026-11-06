# VeloGrow batch 10 — OTP auth + redesigned auth emails

## Do this one thing
Open **Supabase → Authentication → Email Templates** and paste in the 6
templates from `docs/supabase-auth-email-templates.md` (one per tab). No
migration to run, no edge function to redeploy — the app-side OTP code was
already shipped in this batch.

## What changed

**Signup and password reset now use a 6-digit code, not a confirmation
link.**
- Sign up → a 6-box code screen appears → paste or type the code from your
  email → you're in. No more "click the link, then come back and log in."
- Forgot password → enter email → enter the code → set a new password, all
  on one screen, no separate link/tab needed.
- Both have a working resend button with a 30-second cooldown.

**The other 4 Supabase auth emails** (Magic Link, Change Email, Invite User,
Reauthentication) are redesigned to match, but nothing in VeloGrow's UI
currently triggers them — they're not wired to a button anywhere yet. Say
the word if you want any of those turned into real features (e.g. "sign in
with a code, no password" or an email-change flow in Settings).

**Referral invites are untouched** — still a shareable link, since you
forward that to someone else rather than typing a code yourself.

**New component:** `src/components/auth/OtpInput.tsx` — a reusable 6-box
code input (auto-advance, paste/autofill support, shake-on-error) used by
both the signup and reset screens.

## My honest take, and what I didn't touch yet

You asked for a full visual/motion overhaul too — smaller, less "vibecoded"
sizing everywhere, and Gemini-style depth/perspective motion referencing
videos you mentioned. I did tighten the two screens I rebuilt here (smaller
card, tighter padding, restrained spring-based motion on the icon and code
boxes — nothing bounces or spins, it just settles into place).

I didn't touch the rest of the app's sizing or motion, for one honest
reason: you referenced specific motion videos/examples, and none actually
came through in our conversation — I only have your written description. I
can build toward "Gemini-style, physically moving, depth-aware" motion from
words alone, but I'd be guessing at the exact feel you want rather than
matching a reference, and that's a bigger, more expensive swing to take
blind. Upload the videos/links and I'll build the next batch straight off
them — landing page first, then the dashboard sections you'd point to.
