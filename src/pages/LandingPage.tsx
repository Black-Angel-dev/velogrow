import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll } from 'framer-motion';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Hero } from '@/components/landing/Hero';
import { TrustStrip } from '@/components/landing/TrustStrip';
import { WhyVeloGrow } from '@/components/landing/WhyVeloGrow';
import { FeatureShowcase } from '@/components/landing/FeatureShowcase';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { FeatureGrid } from '@/components/landing/FeatureGrid';
import { PaymentPartners } from '@/components/landing/PaymentPartners';
import { DemoShowcase } from '@/components/landing/DemoShowcase';
import { Testimonials } from '@/components/landing/Testimonials';
import { CtaBand } from '@/components/landing/CtaBand';
import { Footer } from '@/components/landing/Footer';
import { useSpotlight } from '@/components/motion/useSpotlight';
import { Menu, X } from 'lucide-react';

const navLinks = [
  { label: 'Why VeloGrow', href: '#why' },
  { label: 'How It Works', href: '#how' },
  { label: 'Features', href: '#features' },
  { label: 'Partners', href: '#partners' },
];

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLink, setActiveLink] = useState<string | null>(null);
  const { scrollYProgress } = useScroll();
  useSpotlight();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-spy: the link for the section you're reading gets underlined.
  useEffect(() => {
    const targets = navLinks.map((l) => document.querySelector(l.href)).filter(Boolean) as Element[];
    if (!targets.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActiveLink(`#${e.target.id}`); });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      {/* Navigation */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className={`fixed top-0 z-50 w-full glass border-b transition-all duration-300 ${
          scrolled ? 'border-border shadow-soft' : 'border-white/10'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <Logo size={36} />
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`group relative text-sm font-medium transition-colors hover:text-text ${activeLink === link.href ? 'text-text' : 'text-text-muted'}`}
              >
                {link.label}
                <span
                  className={`absolute -bottom-1 left-0 h-[2px] w-full origin-left rounded-full bg-primary-500 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    activeLink === link.href ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <Link
              to="/auth"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface-2"
            >
              Log In
            </Link>
            <Link
              to="/auth?mode=signup"
              className="group relative overflow-hidden rounded-lg bg-primary-600 px-5 py-2 text-sm font-semibold text-white shadow-soft transition-all hover:bg-primary-700 hover:shadow-glow"
            >
              <span className="relative">Get Started</span>
              <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition-all duration-700 group-hover:left-[130%] group-hover:opacity-100" />
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 bg-surface/85 backdrop-blur-xl shadow-card transition-all duration-300 hover:shadow-elevated hover:border-primary-500/40 text-text"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-border bg-surface md:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-4">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-text-muted hover:bg-surface-2 hover:text-text"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
                  <Link to="/auth" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-text hover:bg-surface-2">Log In</Link>
                  <Link to="/auth?mode=signup" className="rounded-lg bg-primary-600 px-3 py-2.5 text-center text-sm font-semibold text-white">Get Started</Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-emerald-400 via-emerald-300 to-lime-200"
          style={{ scaleX: scrollYProgress }}
        />
      </motion.nav>

      {/* Page sections */}
      <main>
        <Hero />
        <TrustStrip />
        <WhyVeloGrow />
        <FeatureShowcase />
        <HowItWorks />
        <FeatureGrid />
        <PaymentPartners />
        <DemoShowcase />
        <Testimonials />
        <CtaBand />
      </main>

      <Footer />
    </div>
  );
}
