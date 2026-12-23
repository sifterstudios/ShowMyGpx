import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SITE_NAME, SUPPORT_EMAIL } from '../lib/config';
import { useSession } from '../lib/session';
import { Button } from './ui/button';

export function Layout({ children }: { children: ReactNode }) {
  const session = useSession();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:p-3">
        Skip to content
      </a>
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4">
          <Link to="/" className="flex items-center gap-2 whitespace-nowrap font-semibold">
            <img src="/icon.svg" alt="" className="h-7 w-7" />
            {SITE_NAME}
          </Link>
          <nav className="flex items-center gap-1" aria-label="Main">
            <Button asChild variant="ghost" size="sm"><Link to="/pricing">Pricing</Link></Button>
            {session && <Button asChild variant="ghost" size="sm"><Link to="/account">Account</Link></Button>}
            {session === null && <Button asChild variant="outline" size="sm"><Link to="/sign-in">Sign in</Link></Button>}
          </nav>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 gap-y-3 px-4 py-6 text-sm text-muted-foreground">
          <Link to="/terms" className="hover:text-foreground">Terms</Link>
          <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="break-all hover:text-foreground">Contact {SUPPORT_EMAIL}</a>
        </div>
      </footer>
    </div>
  );
}
