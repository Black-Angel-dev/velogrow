/**
 * Hero background video. Two files, same loop, different codecs (the browser picks one).
 * To use your own AI-made clip: drop it in /public/media, change the two paths below.
 * Set to null to switch the video off entirely — the photo-drift style takes over.
 */
export const HERO_VIDEO: { mp4: string; webm: string } | null = {
  mp4: '/media/hero-loop.mp4',
  webm: '/media/hero-loop.webm',
};

/**
 * The hero photo, and the image hidden underneath it that the cursor reveals.
 * Both are free-licence Unsplash photos (no attribution needed). The reveal image was checked: a golden-hour
 * cornfield in Punjab, no people. Set HERO_REVEAL_URL to null and the reveal becomes an emerald/gold
 * "market view" of the same photo instead. You can point either one at your own file in /public/media.
 */
export const HERO_PHOTO_URL = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2000&q=80';
export const HERO_REVEAL_URL: string | null = 'https://images.unsplash.com/photo-1695453200514-d9ee3c003772?auto=format&fit=crop&w=2000&q=75';

/** The particle effect only needs colours, so it downloads small copies (~80KB each) instead of the 2000px originals. */
export const HERO_PHOTO_SAMPLE_URL = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1100&q=60';
export const HERO_REVEAL_SAMPLE_URL: string | null = HERO_REVEAL_URL ? HERO_REVEAL_URL.replace('w=2000&q=75', 'w=1100&q=60') : null;

/** Nexus Hub banner: the same verified golden-hour cornfield used for the hero reveal. */
export const NEXUS_BANNER_URL = 'https://images.unsplash.com/photo-1695453200514-d9ee3c003772?auto=format&fit=crop&w=1400&q=60';
