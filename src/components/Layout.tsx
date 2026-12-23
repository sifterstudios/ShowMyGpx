import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SITE_NAME, SUPPORT_EMAIL } from '../lib/config';
import { useSession } from '../lib/session';
import { Logo } from './Logo';

export function Layout({ children }: { children: ReactNode }) {
  const session = useSession();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const nav = 'flex h-11 items-center rounded whitespace-nowrap px-2.5 pt-0.5 hover:bg-chalk max-[359px]:px-1.5 aria-[current=page]:underline aria-[current=page]:decoration-line aria-[current=page]:decoration-4 aria-[current=page]:underline-offset-8 sm:px-4';
  const here = (path: string) => (pathname === path ? 'page' : undefined);

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-line focus:px-4 focus:py-3 focus:font-extrabold">
        Skip to content
      </a>
      <header className="flex h-16 items-center justify-between gap-2 px-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap text-xl font-black tracking-tight max-[359px]:gap-2 max-[359px]:text-base">
          <Logo className="h-8 w-8 shrink-0" />
          <span className="pt-0.5">{SITE_NAME}</span>
        </Link>
        <nav className="-mr-2.5 flex max-[359px]:-mr-1.5 items-center text-base font-bold sm:-mr-4 sm:text-lg" aria-label="Main">
          <Link to="/pricing" className={nav} aria-current={here('/pricing')}>Pricing</Link>
          {session && <Link to="/account" className={nav} aria-current={here('/account')}>Account</Link>}
          {session === null && <Link to="/sign-in" className={nav} aria-current={here('/sign-in')}>Sign in</Link>}
        </nav>
      </header>
      <main id="content" tabIndex={-1} className="flex w-full flex-1 flex-col">{children}</main>
      <footer className="on-tar flex flex-wrap items-center gap-x-8 gap-y-1 border-t-2 border-tar-light bg-tar px-4 py-6 text-base text-white sm:px-8">
        <Link to="/terms" className="flex h-11 items-center underline-offset-4 hover:underline">Terms</Link>
        <Link to="/privacy" className="flex h-11 items-center underline-offset-4 hover:underline">Privacy</Link>
        <a href={`mailto:${SUPPORT_EMAIL}`} className="flex min-h-11 items-center break-words underline-offset-4 hover:underline">{SUPPORT_EMAIL}</a>
      </footer>
    </div>
  );
}
