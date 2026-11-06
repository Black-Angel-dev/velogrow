import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { PerfProvider } from '@/lib/perf';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { ConfirmPage } from '@/pages/ConfirmPage';
import { LegalPage } from '@/pages/LegalPage';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { DashboardOverview } from '@/pages/dashboard/DashboardOverview';
import { NexusHubPage } from '@/pages/dashboard/NexusHubPage';
import { SellerProfilePage } from '@/pages/dashboard/SellerProfilePage';
import { WalletPage } from '@/pages/dashboard/WalletPage';
import { AdminSupportPage } from '@/pages/dashboard/AdminSupportPage';
import { AdminPayoutsPage } from '@/pages/dashboard/AdminPayoutsPage';
import { ContractsPage } from '@/pages/dashboard/ContractsPage';
import { TeamPage } from '@/pages/dashboard/TeamPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { AISupportPage } from '@/pages/dashboard/AISupportPage';
import type { JSX } from 'react';

const AnalyticsPage = lazy(() => import('@/pages/dashboard/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));

function PageLoader() {
  return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { loading, session, needsSetup } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-bg"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" /></div>;
  if (!session) return <Navigate to="/auth" replace />;
  
  // If user signed in with Google but hasn't completed setup, route them back to finish setup
  if (needsSetup) return <Navigate to="/auth" replace />;
  
  return children;
}

function AppRoutes() {
  const { loading, session, needsSetup } = useAuth();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-bg"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" /></div>;
  }

  // Allow users who need setup to stay on /auth screen to complete profile configuration
  const shouldRedirectToDashboard = session && !needsSetup;

  return (
    <Routes>
      <Route path="/" element={shouldRedirectToDashboard ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
      <Route path="/auth" element={shouldRedirectToDashboard ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
      <Route path="/auth/confirm" element={<ConfirmPage />} />
      <Route path="/privacy" element={<LegalPage slug="privacy" />} />
      <Route path="/terms" element={<LegalPage slug="terms" />} />
      <Route path="/escrow-agreement" element={<LegalPage slug="escrow-agreement" />} />
      <Route path="/dispute-policy" element={<LegalPage slug="dispute-policy" />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<DashboardOverview />} />
        <Route path="nexus-hub" element={<NexusHubPage />} />
        <Route path="sellers/:username" element={<SellerProfilePage />} />
        <Route path="contracts" element={<ContractsPage />} />
        <Route path="wallet" element={<WalletPage />} />
        <Route path="admin/support" element={<AdminSupportPage />} />
        <Route path="admin/payouts" element={<AdminPayoutsPage />} />
        <Route path="analytics" element={<Suspense fallback={<PageLoader />}><AnalyticsPage /></Suspense>} />
        <Route path="team" element={<TeamPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="ai-support" element={<AISupportPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <PerfProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
      </PerfProvider>
    </ThemeProvider>
  );
}

export default App;