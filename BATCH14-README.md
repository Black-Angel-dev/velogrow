# VeloGrow batch 14 — hero in motion (emerald silk + farmland footage)

## Scope: 3 files only
- `src/components/landing/MotionBackdrop.tsx` — NEW. The emerald motion background.
- `src/components/landing/Hero.tsx` — rewritten (same copy, links and layout; new motion + colours).
- `src/index.css` — removed the Ken Burns block I added in batch 13 (now unused). Nothing else touched.
Nothing in the dashboard, contracts, payments or auth was touched. No migration, no redeploy.

## What you get
1. **Emerald silk background** — a GPU shader (flowing luminous ribbons on deep forest-green). Not a video file,
   so it costs ~0 bytes to download, never buffers, and the cursor gently steers the flow.
   It pauses when scrolled away / tab hidden, runs at reduced resolution on weak phones, and shows one still
   frame under "reduce motion" or Data Saver.
2. **Farmland drone footage underneath it (desktop only)** — real Pexels footage (free licence, Andi Farruku),
   colour-graded into emerald, fading in once it can play. Phones and slow/Data-Saver connections skip it.
   It tries a 1080p file first and falls back to the 2560p one. FOR PRODUCTION: download the clip, compress it to
   a ~4MB 1080p mp4, put it in /public and point VIDEO_SOURCES at it — hotlinking someone else's host is fine
   for testing but not something to depend on.
3. **Depth-based motion (not fades)**: headline lines resolve out of tilt+blur; the contract card enters from the
   side in 3D, tilts toward your cursor and catches a moving highlight, then a light sweep crosses the glass;
   copy drifts the opposite way to the card; light pools drift further; on scroll the background zooms while
   the copy and card leave at different speeds.
4. **Colour**: emerald stays the lead. Changed: amber/gold accents -> mint + lime, teal depth, near-black forest
   base; the contract card is now dark glass (it was a white card). To revert the headline gradient, change
   `to-lime-200` back to `to-amber-300` in Hero.tsx.

## How I checked it (not just "it compiles")
I rendered the real React hero in headless Chrome at desktop and phone size, with pointer movement and scrolling,
and checked for runtime errors (none). Things I fixed from what I saw: an orphaned "time." in the headline, the
status pill wrapping on phones, and the background being too dark on mobile.

## What I could NOT do
- The recording's voice explanation: I can't transcribe audio here, so I worked from the visuals and motionsites.ai.
  If you said something specific, type it and I'll adjust.
- motionsites.ai's own videos are paid/proprietary and I can't use them. This is my own motion, same idea.
- The footage can't show inside the published preview (its sandbox blocks outside media) — it appears in your app.
