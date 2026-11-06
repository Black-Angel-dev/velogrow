# VeloGrow batch 12 — landing hero + nav, precision pass

## No migration, no redeploy
Pure frontend — `npm run dev` / your next deploy picks it up automatically.

## What changed
- **New `SiteNav` component** (`src/components/landing/SiteNav.tsx`) replaces
  the old inline nav in `LandingPage.tsx`. Glass pill nav links, a separate
  glass pill for Login/Get Started, exact padding (24px pill padding, 3px
  outer-pill gap, 52px pill height, 11px/13px radii — the same discipline as
  the Apogee reference you sent), and a redesigned mobile menu with the
  cross-fading hamburger icon and staggered link entrance.
  - **It's scroll-aware.** The reference nav you sent only ever sits over one
    dark hero — VeloGrow's nav is fixed across the whole page, so it switches
    from white-on-dark-glass (over the hero) to the site's normal theme-aware
    glass once you scroll past it. A nav that stayed permanently white would
    have gone unreadable the moment it crossed into a light section — worth
    knowing that's why it's not a literal 1:1 copy of the spec.
- **Hero background replaced** — was a hot-linked Unsplash stock photo (generic,
  and dependent on a third-party host). Now a designed layered-gradient + grain
  backdrop, no external image dependency.
  - Found and fixed a real bug in the process: the image's `onError` handler
    was wired to set the failure flag to `false` instead of `true`, so the
    "fall back to a gradient" path could never actually fire. Moot now since
    there's no image to fail.
- **Headline, badge, and both CTA buttons tightened to exact pixel values**
  (h-51px/px-27 buttons, 64px headline at desktop, 30px-tall badge) instead
  of Tailwind's default spacing scale — same fix as the "text touching the
  button edge" defect named in your reference doc.
- **Contract preview card** tightened the same way (20px/24px radius,
  11px label, 17px title, 26px-tall status pill).

## See it live
I published a standalone preview so you can actually look at it without
running the project locally — same colors, same copy, same exact spacing,
built in plain HTML/CSS so it's instant: the link is in my reply. It's a
preview of the *design*, not the live app — the real, working version is
the React code in this zip.

## Still outstanding
This batch covers the hero + nav only — the part most worth getting exactly
right first, since it's the first thing anyone sees. The sections below it
(Why VeloGrow, How It Works, Feature Grid, Testimonials, Footer) and the
dashboard pages haven't had this pass yet. Tell me which to do next.
