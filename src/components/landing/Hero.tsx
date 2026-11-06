import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, TrendingUp } from 'lucide-react';
import { MorphShapes } from '@/components/landing/MorphShapes';
import { HeroMotionLayers } from '@/components/landing/HeroMotion';
import { LivingPhoto } from '@/components/landing/LivingPhoto';
import { HERO_PHOTO_URL, HERO_PHOTO_SAMPLE_URL, HERO_REVEAL_SAMPLE_URL } from '@/lib/media';
import { usePerf } from '@/lib/perf';

const EASE = [0.16, 1, 0.3, 1] as const;

// Each headline line resolves out of depth instead of just fading in.
function Line({ children, delay, still }: { children: React.ReactNode; delay: number; still: boolean }) {
  return (
    <motion.span
      className="block"
      style={{ transformPerspective: 900, transformOrigin: '50% 100%' }}
      initial={still ? false : { opacity: 0, y: 40, rotateX: -44, filter: 'blur(12px)' }}
      animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
      transition={{ duration: 1.1, delay, ease: EASE }}
    >
      {children}
    </motion.span>
  );
}

function Rise({ children, delay, still, className = '' }: { children: React.ReactNode; delay: number; still: boolean; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={still ? false : { opacity: 0, y: 20, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.85, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = !!useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const { tier } = usePerf();
  const [narrow] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false));
  // Cursor-reveal + particle photo: capable screens only. Otherwise (or if it can't run) the plain drifting photo shows.
  const [effectFailed, setEffectFailed] = useState(false);
  const effectOn = !reduce && !narrow && tier !== 'low' && !effectFailed;
  const [assembled, setAssembled] = useState(false);
  const photoShown = !effectOn || assembled;
  useEffect(() => {
    if (!effectOn) return;
    const t = window.setTimeout(() => setAssembled(true), 5200); // never leave the hero without its photo
    return () => clearTimeout(t);
  }, [effectOn]);

  // Scroll: layers travel at different rates.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.2]);
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -130]);

  // Pointer: card tilts to the cursor and catches light; copy drifts the other way.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 16, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 60, damping: 16, mass: 0.6 });
  const rotY = useTransform(sx, [-0.5, 0.5], [-8, 8]);
  const rotX = useTransform(sy, [-0.5, 0.5], [6, -6]);
  const copyDriftX = useTransform(sx, (v) => v * -10);
  const copyDriftY = useTransform(sy, (v) => v * -7);
  const lightX = useTransform(sx, [-0.5, 0.5], ['15%', '85%']);
  const lightY = useTransform(sy, [-0.5, 0.5], ['10%', '90%']);
  const specular = useMotionTemplate`radial-gradient(360px circle at ${lightX} ${lightY}, rgba(16,185,129,0.14), transparent 62%)`;

  const onPointerMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType === 'touch') return;
    px.set(e.clientX / window.innerWidth - 0.5);
    py.set(e.clientY / window.innerHeight - 0.5);
  };
  const onPointerLeave = () => { px.set(0); py.set(0); };

  return (
    <section
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative overflow-hidden pt-28 pb-24 sm:pt-32 sm:pb-32 min-h-[92vh] flex items-center"
    >
      {/* Backdrop, bottom to top — each layer is the fallback for the one above it:
          1. emerald gradient (always there)
          2. the farm photograph, slowly drifting (hidden only if it can't load)
          3. the original vignette
          4. MOTION (HeroMotion.tsx): looping stardust video -> photo-drift extras (rays, dust, glow) -> nothing */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-slate-950 to-teal-950" />

        <motion.div className="absolute inset-0" style={reduce ? undefined : { scale: bgScale, y: bgY }}>
          {/* the slow drift moves the photo AND its particle layer together, so they never separate */}
          <motion.div
            className="absolute inset-0"
            animate={reduce ? undefined : { scale: [1.03, 1.1, 1.03], x: ['0%', '-1.5%', '0%'] }}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
          >
            {!imgFailed && (
              <img
                src={HERO_PHOTO_URL}
                alt="Agricultural background"
                onError={() => setImgFailed(true)}
                className={`h-full w-full object-cover object-center transition-opacity duration-[1100ms] ${photoShown ? 'opacity-75' : 'opacity-0'}`}
              />
            )}
            {effectOn && !imgFailed && (
              <LivingPhoto
                src={HERO_PHOTO_SAMPLE_URL}
                revealSrc={HERO_REVEAL_SAMPLE_URL}
                maxCells={tier === 'high' ? 45000 : 22000}
                intro={tier === 'high'}
                gusts
                onAssembled={() => setAssembled(true)}
                onFail={(why) => { console.info(`[VeloGrow] hero particle effect off — ${why}. The plain photo is shown.`); setEffectFailed(true); }}
                className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
              />
            )}
          </motion.div>
        </motion.div>

        {/* Balanced Vignette: light enough to see the field, dark enough for white text */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/40 to-slate-950/90" />

        <HeroMotionLayers />
      </div>

      {/* Ambient brand glow, kept subtle over the photo */}
      <div className="absolute inset-0 -z-10">
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-1/4 top-0 h-[500px] w-[500px] rounded-full bg-primary-500/15 blur-[130px]"
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute right-1/4 top-40 h-[380px] w-[380px] rounded-full bg-gold-500/10 blur-[110px]"
        />
      </div>

      {/* Small, quiet morphing shapes — scattered, not loud */}
      {tier !== 'low' && <MorphShapes className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-primary-300" />}

      {/* Soft fade into the next section so the photo doesn't hard-cut */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-bg" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Left: copy — always light-on-photo, independent of light/dark theme */}
          <motion.div style={reduce ? undefined : { y: copyY, opacity: copyOpacity }}>
            <motion.div style={reduce ? undefined : { x: copyDriftX, y: copyDriftY }}>
              <Rise delay={0.1} still={reduce}>
                <div className="inline-flex items-center gap-2 rounded-full border border-primary-400/30 bg-primary-500/15 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-primary-300">
                  <ShieldCheck size={14} />
                  Escrow-Protected Milestone Contracts
                </div>
              </Rise>
              <h1
                className="mt-6 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-5xl [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]"
                style={{ perspective: 900 }}
              >
                <Line delay={0.2} still={reduce}>Trade crops with confidence.</Line>
                <Line delay={0.36} still={reduce}>
                  <span className="bg-gradient-to-r from-emerald-300 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                    Get paid, every time.
                  </span>
                </Line>
              </h1>
              <Rise delay={0.55} still={reduce}>
                <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/80">
                  VeloGrow connects agricultural producers and cooperatives with commercial buyers through
                  escrow-protected contracts. Funds are held securely before the seller starts — released only
                  when delivery is confirmed.
                </p>
              </Rise>
              <Rise delay={0.7} still={reduce}>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    to="/auth?mode=signup"
                    className="group inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 py-3.5 text-base font-semibold text-white shadow-glow transition-all hover:bg-primary-400"
                  >
                    Start Trading Free
                    <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                  <a
                    href="#how"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 backdrop-blur-md px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    See How It Works
                  </a>
                </div>
              </Rise>
              <Rise delay={0.85} still={reduce}>
                <div className="mt-8 flex items-center gap-6 text-sm text-white/70">
                  <span className="flex items-center gap-1.5"><TrendingUp size={16} className="text-primary-300" /> No listing fees</span>
                  <span className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-primary-300" /> 5% fee on cleared contracts only</span>
                </div>
              </Rise>
            </motion.div>
          </motion.div>

          {/* Right: floating contract preview, over the photo like an instrument panel */}
          <motion.div className="relative" style={{ perspective: 1400, ...(reduce ? {} : { y: cardY }) }}>
            <motion.div
              initial={reduce ? false : { opacity: 0, x: 80, rotateY: -22, scale: 0.9, filter: 'blur(8px)' }}
              animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1.25, delay: 0.35, ease: EASE }}
              className="relative"
            >
              <div className="absolute -inset-8 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary-500/25 via-transparent to-gold-500/15 blur-3xl" />
              <motion.div style={reduce ? undefined : { rotateX: rotX, rotateY: rotY, transformStyle: 'preserve-3d' }}>
                <div className="animate-float relative">
                  <ContractPreview />
                  {/* light that follows the cursor + one sweep across the card once it lands */}
                  {!reduce && (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                      <motion.div className="absolute inset-0" style={{ background: specular }} />
                      <motion.div
                        className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent"
                        initial={{ left: '-40%' }}
                        animate={{ left: '140%' }}
                        transition={{ duration: 1.7, delay: 1.4, ease: 'easeInOut' }}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function ContractPreview() {
  const steps = [
    { label: 'Escrow Funded', status: 'done', amount: '₦450,000' },
    { label: 'Goods Dispatched', status: 'done', amount: '' },
    { label: 'Delivery Proof Uploaded', status: 'active', amount: '' },
    { label: 'Inspection Window (72h)', status: 'pending', amount: '' },
    { label: 'Funds Released', status: 'pending', amount: '₦427,500' },
  ];

  return (
    <div className="panel-premium relative rounded-2xl bg-surface/95 backdrop-blur-xl p-6 shadow-elevated transition-all duration-300 hover:shadow-glow">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <p className="text-xs font-medium text-text-subtle">CONTRACT #VG-2847</p>
          <p className="mt-1 font-display text-lg font-bold">Premium Grade-A Maize — 500kg</p>
        </div>
        <span className="rounded-full bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-600 dark:text-primary-400">
          In Progress
        </span>
      </div>

      {/* Progress bar */}
      <div className="mt-5">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>Escrow</span>
          <span>Delivery</span>
          <span>Inspection</span>
          <span>Cleared</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500"
            initial={{ width: '0%' }}
            animate={{ width: '60%' }}
            transition={{ duration: 1.5, delay: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="mt-6 space-y-3">
        {steps.map((step, i) => (
          <motion.div
            key={step.label}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 + i * 0.15 }}
            className="flex items-center gap-3"
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.status === 'done'
                  ? 'bg-primary-500 text-white'
                  : step.status === 'active'
                  ? 'border-2 border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-400'
                  : 'bg-surface-3 text-text-subtle'
              }`}
            >
              {step.status === 'done' ? '✓' : i + 1}
            </div>
            <div className="flex flex-1 items-center justify-between">
              <span className={`text-sm font-medium ${step.status === 'pending' ? 'text-text-subtle' : 'text-text'}`}>
                {step.label}
              </span>
              {step.amount && (
                <span className="text-sm font-semibold text-text">{step.amount}</span>
              )}
            </div>
            {step.status === 'active' && (
              <motion.div
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="h-2 w-2 rounded-full bg-primary-500"
              />
            )}
          </motion.div>
        ))}
      </div>

      {/* Fee breakdown */}
      <div className="mt-5 flex items-center justify-between rounded-xl bg-surface-2 p-3 text-sm">
        <span className="text-text-muted">Facilitation fee (5%)</span>
        <span className="font-semibold text-text">₦22,500</span>
      </div>
    </div>
  );
}
