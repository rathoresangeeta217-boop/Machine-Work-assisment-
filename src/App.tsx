import { useCallback, useEffect, useState } from 'react';
import { AdminPanelPage } from './components/AdminPanelPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MachineryAssessmentPage } from './components/MachineryAssessmentPage';

function isAdminPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/admin' || normalized.startsWith('/admin/');
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAdminAuthenticated = useCallback((token: string, email: string) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const handleAdminSignedOut = useCallback(() => {
    setAdminToken(null);
    setAdminEmail(null);
  }, []);

  const adminRoute = isAdminPath(pathname);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#18181B]">
        <Header
          isAdminRoute={adminRoute}
          adminEmail={adminEmail}
          onNavigate={navigate}
          onAdminSignOut={handleAdminSignedOut}
        />

        <main className="flex-1">
          {adminRoute ? (
            <AdminPanelPage
              token={adminToken}
              adminEmail={adminEmail}
              onAdminAuthenticated={handleAdminAuthenticated}
              onAdminSignedOut={handleAdminSignedOut}
            />
          ) : (
            <MachineryAssessmentPage />
          )}
        </main>

        <Footer />
      </div>
    </ErrorBoundary>
  );
}
