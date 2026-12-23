import { Fragment, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { Layout } from './components/Layout';
import { Loading } from './components/Status';
import { SessionContext, useSession } from './lib/session';
import { supabase } from './lib/supabase';
import { AccountPage } from './pages/AccountPage';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { NotFoundPage } from './pages/NotFoundPage';
import { PricingPage } from './pages/PricingPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RoutesPage } from './pages/RoutesPage';
import { SuccessPage } from './pages/SuccessPage';

const RoutePage = lazy(() => import('./pages/RoutePage'));

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    // Fires once with the stored session, then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <SessionContext.Provider value={session}>
      <Layout>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/sign-in" element={<AuthPage key="in" mode="sign-in" />} />
            <Route path="/sign-up" element={<AuthPage key="up" mode="sign-up" />} />
            <Route path="/forgot-password" element={<AuthPage key="forgot" mode="forgot" />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/routes/:id" element={<SignedIn><RoutePage /></SignedIn>} />
            <Route path="/success" element={<SignedIn><SuccessPage /></SignedIn>} />
            <Route path="/account" element={<SignedIn><AccountPage /></SignedIn>} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </Layout>
    </SessionContext.Provider>
  );
}

function Home() {
  const session = useSession();
  if (session === undefined) return <Loading />;
  return session ? <RoutesPage key={session.user.id} /> : <LandingPage />;
}

function SignedIn({ children }: { children: ReactNode }) {
  const session = useSession();
  const { pathname, search } = useLocation();
  if (session === undefined) return <Loading />;
  if (!session) return <Navigate to={`/sign-in?next=${encodeURIComponent(pathname + search)}`} replace />;
  return <Fragment key={session.user.id}>{children}</Fragment>;
}
