import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { HERO_VIDEO } from '@/lib/media';
import { usePerf } from '@/lib/perf';

/**
 * Everything that moves in the hero background, as one fallback ladder (top = best):
 *   1. looping video   — stardust forming wheat, a ₦ coin and a growth curve (hardware-decoded, light)
 *   2. photo-drift     — light rays, floating dust, a slow golden-hour glow (CSS transform/opacity only)
 *   3. still photo     — reduced motion only
 * The farm photo itself sits underneath in Hero.tsx and always drifts slowly.
 */

function HeroVideo({ onFail }: { onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const fails = useRef(0);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const play = () => { if (!document.hidden) v.play().catch(() => { /* autoplay blocked: photo style stays */ }); };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : v.pause()), { threshold: 0.05 });
    io.observe(v);
    const onVis = () => (document.hidden ? v.pause() : play());
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  if (!HERO_VIDEO) return null;
  const sourceFailed = () => { fails.current += 1; if (fails.current >= 2) onFail(); };

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      onCanPlay={() => setReady(true)}
      className={`absolute inset-0 h-full w-full object-cover mix-blend-screen transition-opacity duration-[2000ms] ease-out ${ready ? 'opacity-90' : 'opacity-0'} [mask-image:linear-gradient(90deg,rgba(0,0,0,0.16)_0%,rgba(0,0,0,0.3)_36%,#000_64%)]`}
    >
      <source src={HERO_VIDEO.mp4} type="video/mp4" onError={sourceFailed} />
      <source src={HERO_VIDEO.webm} type="video/webm" onError={sourceFailed} />
    </video>
  );
}

const MOTES = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 71 + 9) % 97}%`,
  size: 2 + ((i * 5) % 4),
  d: `${12 + ((i * 3) % 9)}s`,
  s: `-${(i * 2.3) % 14}s`,
  dx: `${((i % 2 ? 1 : -1) * (14 + ((i * 11) % 36)))}px`,
  o: 0.45 + ((i * 7) % 5) / 10,
}));

function PhotoStyleExtras({ withDust }: { withDust: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="hero-grade" />
      <div className="hero-ray" style={{ left: '8%', ['--r' as string]: '16deg', ['--d' as string]: '19s', ['--a' as string]: 0.3 }} />
      <div className="hero-ray" style={{ left: '34%', width: '16%', ['--r' as string]: '20deg', ['--d' as string]: '23s', ['--a' as string]: 0.22 }} />
      <div className="hero-ray" style={{ left: '66%', width: '26%', ['--r' as string]: '14deg', ['--d' as string]: '27s', ['--a' as string]: 0.26 }} />
      {withDust && MOTES.map((m, i) => (
        <span
          key={i}
          className="hero-mote"
          style={{ left: m.left, width: m.size, height: m.size, ['--d' as string]: m.d, ['--s' as string]: m.s, ['--dx' as string]: m.dx, ['--o' as string]: m.o }}
        />
      ))}
    </div>
  );
}

export function HeroMotionLayers() {
  const reduce = !!useReducedMotion();
  const { tier } = usePerf();
  const [videoFailed, setVideoFailed] = useState(false);
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false));

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  if (reduce) return null; // still photo only

  // Video: capable machine, big screen, video not failing. (Phones skip it to save data and battery.)
  const showVideo = !!HERO_VIDEO && !narrow && !videoFailed;

  return (
    <>
      {showVideo && <HeroVideo onFail={() => setVideoFailed(true)} />}
      {/* photo-drift style: the look you liked, now with light rays, dust and a golden-hour pulse.
          It is the fallback when the video can't run — and it stays (quietly) under the video on strong machines. */}
      <PhotoStyleExtras withDust={tier !== 'low' && !showVideo} />
    </>
  );
}
