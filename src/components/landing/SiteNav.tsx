import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';

const navLinks = [
  { label: 'Why VeloGrow', href: '#why' },
  { label: 'How It Works', href: '#how' },
  { label: 'Features', href: '#features' },
  { label: 'Partners', href: '#partners' },
];

export function SiteNav() {
  const [isOpen, setIsOpen] = useState(false);
  // The nav rides over the dark hero at the top (white text, dark glass —
  // the look that matters most) but is `fixed` across the whole page, so
  // past the hero it switches to the site's normal theme-aware glass —
  // otherwise white-on-white is unreadable the moment you scroll down.
  const [overHero, setOverHero] = useState(true);

  useEffect(() => {
    const onScroll = () => setOverHero(window.scrollY < window.innerHeight * 0.75);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  return (
    <>
      <nav className="fixed top-0 z-50 w-full px-5 pt-5 transition-all duration-500 sm:px-8 sm:pt-[30px] md:px-[42px]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between">
          <Link to="/" className={`flex items-center gap-2.5 transition-colors duration-500 ${overHero ? 'text-white' : 'text-text'}`}>
            <Logo size={32} />
          </Link>

          {/* Center glass pill — desktop only */}
          <div
            className={`hidden h-[52px] items-center gap-[30px] rounded-[11px] px-6 backdrop-blur-[17px] transition-colors duration-500 lg:flex ${
              overHero ? 'bg-[rgba(10,7,7,0.35)]' : 'border border-border/70 bg-surface/90 shadow-card'
            }`}
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`text-[14px] font-medium leading-[14px] transition-colors ${overHero ? 'text-white/80 hover:text-white' : 'text-text-muted hover:text-text'}`}
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Right pill — desktop only */}
          <div className="hidden items-center gap-2 lg:flex">
            <ThemeToggle />
            <div className={`flex h-[52px] items-center gap-[5px] rounded-[13px] p-[3px] backdrop-blur-[17px] transition-colors duration-500 ${overHero ? 'bg-black/35' : 'border border-border/70 bg-surface/90 shadow-card'}`}>
              <Link
                to="/auth"
                className={`flex h-[46px] items-center rounded-[11px] px-6 text-[14px] font-medium leading-[14px] transition-colors ${overHero ? 'text-white hover:bg-white/5' : 'text-text hover:bg-surface-2'}`}
              >
                Log In
              </Link>
              <Link to="/auth?mode=signup" className="flex h-[46px] items-center rounded-[11px] bg-[#E9E9E9] px-6 text-[14px] font-semibold leading-[14px] text-[#0A0707] transition-colors hover:bg-white">
                Get Started
              </Link>
            </div>
          </div>

          {/* Mobile hamburger */}
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <button
              onClick={() => setIsOpen((v) => !v)}
              aria-label="Toggle menu"
              className={`flex h-11 w-11 items-center justify-center rounded-[11px] backdrop-blur-[17px] transition-colors duration-500 ${overHero ? 'bg-[rgba(10,7,7,0.35)] hover:bg-white/10' : 'border border-border/70 bg-surface/90 hover:bg-surface-2'}`}
            >
              <div className="relative h-5 w-5">
                <Menu className={`absolute inset-0 h-5 w-5 transition-all duration-300 ease-out ${overHero ? 'text-white' : 'text-text'} ${isOpen ? 'rotate-90 scale-75 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
                <X className={`absolute inset-0 h-5 w-5 transition-all duration-300 ease-out ${overHero ? 'text-white' : 'text-text'} ${isOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-75 opacity-0'}`} />
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile overlay — visibility-toggled so the close transition plays too */}
      <div className={`fixed inset-0 z-40 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden ${isOpen ? 'visible' : 'invisible'}`}>
        <div
          onClick={() => setIsOpen(false)}
          className={`absolute inset-0 bg-[#031912]/90 backdrop-blur-[24px] transition-opacity duration-500 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          className={`absolute left-4 right-4 top-[84px] rounded-[20px] border border-white/[0.08] bg-[rgba(10,20,16,0.7)] p-6 backdrop-blur-[30px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
            isOpen ? 'translate-y-0 scale-100 opacity-100' : '-translate-y-4 scale-[0.97] opacity-0'
          }`}
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((link, i) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                style={{ transitionDelay: isOpen ? `${100 + i * 50}ms` : '0ms' }}
                className={`flex items-center justify-between rounded-xl px-4 py-4 text-[17px] font-medium text-white/90 transition-all duration-300 hover:bg-white/[0.06] ${
                  isOpen ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0'
                }`}
              >
                {link.label}
                {i === 0 && <ChevronDown size={15} className="opacity-40" />}
              </a>
            ))}
          </div>
          <div className="my-5 h-px bg-white/10" />
          <div
            className="flex flex-col gap-3 transition-all duration-300"
            style={{ transitionDelay: isOpen ? '350ms' : '0ms' }}
          >
            <Link
              to="/auth?mode=signup"
              className={`flex h-[50px] items-center justify-center rounded-xl bg-[#E9E9E9] text-[15px] font-semibold text-[#0A0707] transition-all ${isOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
            >
              Get Started
            </Link>
            <Link
              to="/auth"
              className={`flex h-[50px] items-center justify-center rounded-xl border border-white/25 text-[15px] font-medium text-white transition-all ${isOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
            >
              Log In
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
