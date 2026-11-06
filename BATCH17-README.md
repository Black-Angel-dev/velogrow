# VeloGrow batch 17 — lighter, adaptive motion + real video hero

RUN:  unzip → open folder in terminal → npm install → npm run dev

## What changed
- src/lib/perf.tsx  Speed-adaptive quality. Measures real frame rate after load and picks high / mid / low.
                    Test a tier:  add  ?perf=low | mid | high  to the URL  (?perf=auto to forget)
- Hero              Looping stardust VIDEO (public/media/hero-loop.mp4 + .webm, ~2.7MB / 1.9MB)
                    -> photo-drift style (light rays, floating dust, golden-hour pulse)
                    -> still photo.  Phones and low tier skip the video.
- index.css         Big blurred glow blobs now use a gradient mask (same look, ~10x cheaper).
                    Page-glow drift + grain overlay removed. Tier rules at the bottom of the file.
- StarShape         src/components/motion/StarShape.tsx — small stardust pictures that form once, then rest.
                    Used: Wallet balance (coin), empty states (wheat/coin/growth/globe), cleared contract (coin burst).
- Dashboard         Admin Payouts + Admin Support rows rise in; Analytics empty state.
- Text              Wallet sentence restored to your original wording.

## Use your own AI-made hero video
1. Put your clip in public/media (MP4 H.264 ≤ 3MB, 6–10s loop works best).
2. Edit src/lib/media.ts — change the two paths (or set HERO_VIDEO = null to switch the video off).
