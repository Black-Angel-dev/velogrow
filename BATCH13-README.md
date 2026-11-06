# VeloGrow batch 13 — real photography in motion on the hero

## Scope of this batch — exactly 4 files, nothing else
`src/components/landing/Hero.tsx`, `src/components/landing/SiteNav.tsx` (new,
from batch 12), `src/pages/LandingPage.tsx`, `src/index.css` (one block
appended at the end — nothing existing was removed or edited). Nothing in
dashboard, contracts, payments, or auth code was touched in this batch or
batch 12. If you hit an error anywhere else in the app, it did not come from
these two batches — check against batch 11 to compare.

## What changed
Replaced the flat gradient background with **three real photographs on a
slow, continuous Ken Burns crossfade** — each one slowly zooms in while it's
visible, then dissolves into the next, on an 18-second loop. Never a hard
cut, never fully static.

Sourced from Unsplash directly (free license, no attribution required):
- "A farmer tends to his crops in a green field" — Richard Nyoni
- A hand holding a bunch of grain — Ali Mkumbwa
- A woman planting — Annie Spratt

The brand-color gradient and grain texture still sit on top, so it reads as
VeloGrow's own hero rather than a stock photo library, and the headline
stays fully legible against any of the three frames. Motion respects
`prefers-reduced-motion` — if that's on, it shows the first photo statically
with no animation, which is a baseline accessibility expectation, not
something you need to configure.

## About the zip you couldn't find
Every batch does generate a real file — I can see batch 12's zip sitting in
the output folder right now. So the file was produced; it just didn't
reach you visibly. The file should appear as a card attached to my message,
underneath the reply text, with a name like "velogrow-batchNN-full" and a
tap/click to download. If it's not showing: try reloading the conversation,
or check if you're on a narrow/mobile view where the card can render lower
than expected. I'm re-sending this batch's zip below — if this one doesn't
show either, tell me exactly what you see (or don't see) on your screen so
I can figure out what's actually failing, rather than guessing.
