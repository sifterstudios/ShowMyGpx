import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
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
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">Your routes</h1>
        {credits !== null && (
          <p className="text-muted-foreground">
            {countCredits(credits)} left.{' '}
            <Link to="/pricing" className="text-primary underline underline-offset-4">Top up</Link>
          </p>
        )}
      </div>
      <Uploader />
      {error && <ErrorNote>{error}</ErrorNote>}
      {!routes && !error && <Loading />}
      {routes?.length === 0 && (
        <p className="text-muted-foreground">
          No routes yet. Export a GPX file from Strava, Garmin Connect, Komoot or your race's website, then choose it above. Your free credits are enough for a marathon.
        </p>
      )}
      {routes && routes.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {routes.map((route) => (
            <li key={route.id} className="flex items-center gap-2 pr-2">
              <Link to={`/routes/${route.id}`} className="min-w-0 flex-1 rounded-lg p-4 hover:bg-accent">
                <span className="block truncate font-medium">{route.name}</span>
                <span className="text-sm text-muted-foreground">
                  {formatDistance(route.distance_m)}, {route.opened} of {stretchCount(route.distance_m)} km opened
                </span>
              </Link>
              <Button variant="ghost" size="icon" aria-label={`Delete ${route.name}`} onClick={() => remove(route)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
