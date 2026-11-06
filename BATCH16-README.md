# VeloGrow batch 16 — original header/hero restored + motion on top, and a motion identity per page

No migration, no redeploy, no new dependencies. Pure frontend.

## 1. The header and hero are your ORIGINAL design again
In batches 12-14 I restyled them (pill nav, dark card, bigger buttons, lime colour). You said the header/hero was
perfect and only the motion was missing, so I put your original back exactly:
- the original full-width glass header bar, links, Log In and green Get Started
- the original hero: farm photo, vignette, headline, buttons, white contract card
Then added motion ON TOP without changing the look (details in section 2).
SiteNav.tsx (the pill nav) is deleted.

## 2. Why the motion wasn't showing for you, and what I changed
Likely causes, all fixed:
- My background used two GLSL `smoothstep` calls with reversed edges. That is undefined behaviour: my test
  renderer tolerated it, some real GPUs/drivers don't. Fixed, plus a NaN guard on the colour output.
- Batch 14 also layered a hazy drone video (desktop only) over everything. It existed only in the real app
  (the preview sandbox blocks outside media), which is why preview and reality looked different. Removed.
- The preview can only show what it can load; it cannot load your farm photo. So the preview shows gradient + motion;
  your real site shows photo + motion. That difference is expected.

Fallback chain you asked for (each layer is the fallback for the one above):
  emerald gradient  ->  farm photo (slow drift)  ->  vignette  ->  MOTION (flowing emerald light)
- motion can't run (no WebGL)  => a CSS emerald aurora takes over, still moving, over the photo
- photo can't load             => the gradient shows, motion still on top (also fixed the old onError bug that
                                  made the "fallback" never trigger)
If the GPU background fails on someone's machine, the browser console now says why: "[VeloGrow] animated hero
background unavailable: ...". If you still don't see motion, send me that line.
Header motion (design unchanged): link underlines that draw in and follow the section you're reading, a light
sweep on Get Started, and a thin emerald scroll-progress line along the bar's bottom edge.

## 3. Each page now has its own motion identity (different from the hero's)
- Nexus Hub - KINETIC TYPOGRAPHY + SCROLL-TRIGGERED: the title's letters rise out of a mask and ripple under the
  cursor; the subtitle's words un-blur in sequence; tabs have a sliding pill; cards reveal as you scroll, lift on
  hover and their photos slowly zoom; the + icon turns; price-trend numbers count up.
- Contracts - SVG LINE-DRAWING: every contract row has a line that draws itself to its current stage (nodes pop,
  ticks draw, current stage pulses, disputed/refunded draw red); the detail view has the labelled version; the
  title has a hand-drawn underline; rows slide in and nudge on hover.
- Wallet - ACCENT & EMPATHY: slow, soft, reassuring. Balance counts up inside a gently breathing glow with a
  "Ready to withdraw" pulse; earnings trace themselves as a sparkline; the empty state is a swaying seedling
  with a kinder message; pending withdrawals carry a soft pulse; submitting a request ends with a drawn tick and
  "Your request is in". (Escrow shield on the buyer side pulses calmly.)
- Settings - MICRO-INTERACTIONS: the tab highlight glides, content slides in from the direction you moved; toggles
  are springy and stretch when pressed; Save buttons change shape (label -> spinner -> a tick that draws);
  fields and their icons light up together on focus.
All respect "reduce motion".

## Files
NEW: src/components/motion/{Kinetic,DrawnUnderline,CheckDraw,LifecycleLine,SaveButton}.tsx
EDITED: Hero.tsx, MotionBackdrop.tsx, LandingPage.tsx, NexusHubPage.tsx, ContractsPage.tsx, WalletPage.tsx,
SettingsPage.tsx, PriceTrends.tsx. DELETED: SiteNav.tsx. Nothing in payments/contract LOGIC, backend or auth.

## Wallet copy change
One sentence changed: "No available balance yet — complete a contract to earn." is now "Nothing to withdraw yet —
your first cleared contract will grow here." Revert it in WalletPage.tsx if you prefer the old wording.

## How I checked
Rendered the real pages in headless Chrome (landing in three failure modes, Nexus Hub, Contracts + a detail view,
Wallet, Settings + a tab switch), found and fixed a real console error in the contract line while doing it, and
verified all seven tabs of the published preview in the exact file.
