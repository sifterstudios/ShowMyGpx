import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Page } from '../components/Page';
import { ErrorNote, Loading } from '../components/Status';
import { Uploader } from '../components/Uploader';
import { Button } from '../components/ui/button';
import { formatDistance } from '../lib/geo';
import { stretchCount } from '../lib/gpx';
import { countCredits } from '../lib/money';
import { deleteRoute, getCredits, listRoutes, messageOf, type RouteSummary } from '../lib/supabase';

export function RoutesPage() {
  const [routes, setRoutes] = useState<RouteSummary[] | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listRoutes(), getCredits()]).then(
      ([r, c]) => { setRoutes(r); setCredits(c); },
      (e) => setError(messageOf(e)),
    );
  }, []);

  const remove = async (route: RouteSummary) => {
    const warning = route.opened > 0
      ? `Delete "${route.name}"? You have opened ${route.opened} km of it. Opening them again later costs new credits.`
      : `Delete "${route.name}"?`;
    if (!window.confirm(warning)) return;
    setError(null);
    try {
      await deleteRoute(route.id);
      setRoutes((all) => all?.filter((r) => r.id !== route.id) ?? null);
    } catch (e) {
      setError(messageOf(e));
    }
  };

  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h1 className="text-display">Your routes</h1>
        {credits !== null && (
          <p className="text-xl">
            <span className="font-extrabold tabular-nums">{countCredits(credits)} left.</span>{' '}
            <Link to="/pricing" className="link">Top up</Link>
          </p>
        )}
      </div>
      <Uploader />
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      {!routes && !error && <Loading />}
      {routes?.length === 0 && (
        <div className="mt-10 max-w-[38em]">
          <h2 className="text-title">No routes yet</h2>
          <p className="mt-3">
            The race website often has a GPX file to download. Strava, Garmin Connect and Komoot can export one too. Choose it above and you're standing at the start.
          </p>
          <p className="mt-3">Adding a route costs nothing. You choose which kilometres to open, and your free credits are enough for a marathon.</p>
        </div>
      )}
      {routes && routes.length > 0 && (
        <ul className="mt-10 border-b-2 border-ink">
          {routes.map((route) => (
            <li key={route.id} className="flex items-center gap-2 border-t-2 border-ink">
              <Link to={`/routes/${route.id}`} className="group grid min-w-0 flex-1 items-center gap-x-8 gap-y-1 py-4 sm:grid-cols-[1fr_auto]">
                <span className="line-clamp-2 break-words text-xl font-extrabold leading-snug decoration-line decoration-4 underline-offset-4 group-hover:underline">{route.name}</span>
                <span className="tabular-nums text-ink-soft">
                  {formatDistance(route.distance_m)}, {route.opened} of {stretchCount(route.distance_m)} km opened
                </span>
              </Link>
              <Button variant="danger" size="icon" aria-label={`Delete ${route.name}`} onClick={() => remove(route)}><Trash2 className="h-5 w-5" /></Button>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
