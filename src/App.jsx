import { Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LandingPage = lazy(() => import('./pages/LandingPage'));

function AppShell() {
  const { firebaseUser, demoMode, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
        Loading GrievanceIQ AI session...
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
          Loading view...
        </div>
      }
    >
      {firebaseUser || demoMode ? <DashboardPage /> : <LandingPage />}
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
