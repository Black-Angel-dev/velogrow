import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { motion, AnimatePresence, useScroll } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LayoutDashboard, Store, FileText, Users, Settings, Bot, LogOut, Menu, X, ShoppingBag, Tractor, BarChart3, Wallet, LifeBuoy, Banknote } from 'lucide-react';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import { useSpotlight } from '@/components/motion/useSpotlight';

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/nexus-hub', label: 'Nexus Hub', icon: Store },
  { to: '/dashboard/contracts', label: 'Contracts', icon: FileText },
  { to: '/dashboard/wallet', label: 'Wallet', icon: Wallet },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/dashboard/team', label: 'Team', icon: Users, cooperativeOnly: true },
  { to: '/dashboard/ai-support', label: 'AI Support', icon: Bot },
  { to: '/dashboard/admin/support', label: 'Support Inbox', icon: LifeBuoy, adminOnly: true },
  { to: '/dashboard/admin/payouts', label: 'Payouts', icon: Banknote, adminOnly: true },
];

export function DashboardLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  useSpotlight();

  const isCooperative = profile?.entity_type === 'cooperative';
  const visibleNav = navItems.filter((item) => (!item.cooperativeOnly || isCooperative) && (!item.adminOnly || profile?.is_platform_admin));

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const displayName = isCooperative
    ? profile?.organization_name || profile?.username
    : [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || profile?.username;

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Sidebar — desktop */}
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 flex-col border-r border-border bg-surface/85 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center px-5 border-b border-border/60">
          <Logo size={32} />
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-300 ${
                  isActive
                    ? 'text-primary-700 dark:text-primary-400'
                    : 'text-text-muted hover:bg-surface-2 hover:text-text'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-primary-500/15 to-transparent"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    >
                      <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                    </motion.span>
                  )}
                  <item.icon size={18} className="relative transition-transform duration-300 group-hover:scale-110" />
                  <span className="relative">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border/60 p-3">
          <NavLink
            to="/dashboard/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                isActive ? 'bg-primary-500/10' : 'hover:bg-surface-2'
              }`
            }
          >
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={displayName || 'Avatar'} className="h-9 w-9 shrink-0 rounded-full object-cover" />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-sm font-bold text-primary-600 dark:text-primary-400">
                {displayName?.[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-sm font-semibold">{displayName}</p>
              <p className="truncate text-xs text-text-subtle">@{profile?.username}</p>
            </div>
            <Settings size={16} className="shrink-0 text-text-subtle" />
          </NavLink>
          <button
            onClick={handleSignOut}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-text-muted transition-colors hover:bg-error-500/10 hover:text-error-600"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed left-0 top-0 z-50 h-screen w-64 border-r border-border bg-surface/95 backdrop-blur-xl lg:hidden"
            >
              <div className="flex h-16 items-center justify-between px-5">
                <Logo size={32} />
                <button onClick={() => setSidebarOpen(false)} className="text-text-muted"><X size={20} /></button>
              </div>
              <nav className="space-y-1 px-3 py-4" onClick={() => setSidebarOpen(false)}>
                {visibleNav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive ? 'bg-primary-500/10 text-primary-700 dark:text-primary-400' : 'text-text-muted hover:bg-surface-2'
                      }`
                    }
                  >
                    <item.icon size={18} />
                    {item.label}
                  </NavLink>
                ))}
              </nav>
              <div className="border-t border-border p-3">
                <NavLink
                  to="/dashboard/settings"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                      isActive ? 'bg-primary-500/10' : 'hover:bg-surface-2'
                    }`
                  }
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={displayName || 'Avatar'} className="h-9 w-9 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-sm font-bold text-primary-600 dark:text-primary-400">
                      {displayName?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-sm font-semibold">{displayName}</p>
                    <p className="truncate text-xs text-text-subtle">@{profile?.username}</p>
                  </div>
                  <Settings size={16} className="shrink-0 text-text-subtle" />
                </NavLink>
                <button onClick={handleSignOut} className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-text-muted hover:bg-error-500/10 hover:text-error-600">
                  <LogOut size={18} /> Sign Out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="min-w-0 flex-1 lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/70 bg-surface/70 px-4 backdrop-blur-xl sm:px-6 shadow-[0_1px_0_0] shadow-border/60">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="text-text-muted lg:hidden">
              <Menu size={22} />
            </button>
            <ModeSwitcher />
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <ThemeToggle />
          </div>
          {/* Page scroll progress */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-emerald-400 via-emerald-300 to-lime-200"
            style={{ scaleX: scrollYProgress }}
          />
        </header>

        {/* Page content */}
        <main className="relative isolate min-h-[calc(100vh-4rem)]">
          <div className="grid-overlay pointer-events-none absolute inset-0 -z-10 opacity-[0.5] [mask-image:radial-gradient(80%_60%_at_50%_0%,black,transparent)]" />
          <AmbientGlow />
          {/* Keyed on the route so every page enters fresh; its top-level
              sections then rise in one by one (see .page-stagger in index.css) */}
          <motion.div
            key={location.pathname}
            className="page-stagger"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}

// Two slow light pools behind the page content — the dashboard's quiet
// equivalent of the hero's moving backdrop.
function AmbientGlow() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden" aria-hidden="true">
      <motion.div
        className="absolute -left-20 -top-32 h-[460px] w-[460px] rounded-full bg-emerald-500/10 blur-[120px]"
        animate={{ x: [0, 90, 20, 0], y: [0, 30, 10, 0], scale: [1, 1.12, 0.96, 1] }}
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -right-24 -top-24 h-[400px] w-[400px] rounded-full bg-teal-400/10 blur-[110px]"
        animate={{ x: [0, -70, -10, 0], y: [0, 40, 0, 0], scale: [1, 0.94, 1.1, 1] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

function ModeSwitcher() {
  const { profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const currentRole = profile?.role || 'seller';

  const switchMode = async (newRole: 'seller' | 'buyer') => {
    if (newRole === currentRole || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', profile!.id);
      if (error) throw error;
      await refreshProfile();
    } catch (err) {
      console.error('Failed to switch mode:', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-1 rounded-xl bg-surface-2 p-1">
      <button
        onClick={() => switchMode('seller')}
        disabled={busy}
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
          currentRole === 'seller' ? 'bg-surface text-text shadow-soft' : 'text-text-muted hover:text-text'
        }`}
      >
        <Tractor size={14} /> Seller
      </button>
      <button
        onClick={() => switchMode('buyer')}
        disabled={busy}
        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
          currentRole === 'buyer' ? 'bg-surface text-text shadow-soft' : 'text-text-muted hover:text-text'
        }`}
      >
        <ShoppingBag size={14} /> Buyer
      </button>
    </div>
  );
}
