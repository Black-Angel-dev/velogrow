# VeloGrow batch 15 — motion for auth, dashboard and the landing sections

No migration, no redeploy, no new dependencies. Pure frontend.

## The idea: each area gets its OWN motion, not the hero's
- Hero (batch 14): flowing emerald silk + depth.
- Sign-in / sign-up: **drifting pollen** — points of light that float up, twinkle and lean away from your cursor,
  over slow-moving aurora; the card lands in 3D and a light travels around its edge; Log In / Sign Up has a
  sliding pill; fields glow when focused. (Also applies to the OTP and finish-setup screens.)
- Dashboard: **calm and fast** — the sidebar highlight slides from item to item with a glowing marker; every page
  enters fresh and its sections rise in one after another; stat numbers count up when data arrives; a thin
  emerald line shows how far you've scrolled; the banner photo drifts slowly; two soft light pools sit behind
  the content; any card lights up under your cursor.
- Landing sections below the hero: **scroll reveals with depth** — cards rise and settle from slightly smaller
  on a long ease-out, triggered a little later so you actually see them; in the demo section the copy and the
  dashboard mockup scroll at different speeds so they slide past each other; cards get the cursor spotlight.

## Files
NEW: src/components/motion/{CountUp,ParticleField,useSpotlight} · src/components/auth/AuthBackdrop.tsx
EDITED: AuthPage.tsx, DashboardLayout.tsx, DashboardOverview.tsx, LandingPage.tsx, DemoShowcase.tsx,
the other 8 landing section files (reveal props only), and index.css (appended block at the end only).
Nothing in contracts, payments, wallet logic, Nexus Hub logic or backend was touched.

## Two real bugs I found by rendering the dashboard on a phone-sized screen (both existed before this batch)
1. The whole dashboard was ~26px wider than a 390px phone, so content was clipped and the page scrolled sideways.
   Cause: the content column had no `min-w-0`. Fixed (one class in DashboardLayout).
2. On Overview, the Recent Contracts / Credit Score / Tier cards were wider than the screen for the same family of
   reason. Fixed (`grid-cols-1` on that grid).
I measured all five main dashboard pages at phone width afterwards: none overflow now.

## One visible side-effect to know about
The dashboard already contained a faint dotted-grid backdrop (and the auth/hero glows) that were being painted
BEHIND the page background by a layering mistake, so they never showed. The new layering makes them visible:
you'll see a very faint dot grid fading from the top of dashboard pages. To remove it, delete the
`grid-overlay` div in DashboardLayout.tsx.

## Accessibility / performance
Everything honours "reduce motion" (still frames, no parallax/tilt). Particles and shaders pause offscreen.
Cursor effects are off on touch screens. No new libraries.

## How I checked
Rendered the real pages in headless Chrome (auth, dashboard with demo data, a route change, phone size, landing
sections) with no runtime errors, and published the same code as a clickable preview with a demo dashboard.
