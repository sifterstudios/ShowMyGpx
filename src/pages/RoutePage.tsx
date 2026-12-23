import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Lock, Pause, Play } from 'lucide-react';
import { RouteMap } from '../components/RouteMap';
import { ErrorNote, Loading } from '../components/Status';
import { StreetView } from '../components/StreetView';
import { Button } from '../components/ui/button';
import { Slider } from '../components/ui/slider';
import { formatDistance } from '../lib/geo';
import { BASE_SPACING, pickStops, PREVIEW_METRES } from '../lib/gpx';
import { getCredits, getRoute, messageOf, unlockRoute, type SavedRoute } from '../lib/supabase';
import { NotFoundPage } from './NotFoundPage';

const SPACINGS = [25, 50, 100, 200, 500];
const PLAY_MS = 2500;

export default function RoutePage() {
  const { id = '' } = useParams();
  return <RouteVisit key={id} id={id} />;
}

function RouteVisit({ id }: { id: string }) {
  const [route, setRoute] = useState<SavedRoute | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    getRoute(id).then((r) => !stale && setRoute(r), (e) => !stale && setError(messageOf(e)));
    return () => { stale = true; };
  }, [id]);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (route === undefined) return <Loading label="Loading your route" />;
  if (route === null) return <NotFoundPage />;
  return <Viewer key={route.id} route={route} onUnlocked={(unlocked_at) => setRoute({ ...route, unlocked_at })} />;
}

function Viewer({ route, onUnlocked }: { route: SavedRoute; onUnlocked: (at: string) => void }) {
  const { stops } = route;
  const locked = !route.unlocked_at;
  const finest = Math.max(BASE_SPACING, Math.round(stops[1][3] - stops[0][3]));
  const spacings = useMemo(() => SPACINGS.filter((s) => s >= finest).concat(finest > 500 ? [finest] : []), [finest]);
  const [spacing, setSpacing] = useState(() => (spacings.includes(50) ? 50 : spacings[0]));
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [atGate, setAtGate] = useState(false);

  const openUntil = useMemo(() => {
    if (!locked) return stops.length - 1;
    const beyond = stops.findIndex((s) => s[3] > PREVIEW_METRES);
    return beyond === -1 ? stops.length - 1 : Math.max(0, beyond - 1);
  }, [locked, stops]);
  const partly = openUntil < stops.length - 1;

  const picked = useMemo(() => pickStops(stops, spacing), [stops, spacing]);
  const total = stops[stops.length - 1][3];

  const goTo = useCallback((next: number) => {
    setAtGate(next > openUntil);
    setIndex(Math.max(0, Math.min(next, openUntil)));
  }, [openUntil]);

  const step = useCallback((direction: 1 | -1) => {
    const next = direction === 1 ? picked.find((i) => i > index) : picked.findLast((i) => i < index);
    if (next === undefined || next > openUntil) setPlaying(false);
    if (next !== undefined) goTo(next);
  }, [picked, index, openUntil, goTo]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => step(1), PLAY_MS);
    return () => clearTimeout(timer);
  }, [playing, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The slider, the spacing menu and Google's viewer have their own arrow keys.
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if ((e.target as Element).closest?.('select, input, [role=slider], [data-testid=panorama]')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const stop = stops[index];

  return (
    <div className="space-y-5">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">All routes</Link>
        <h1 className="mt-1 break-words text-2xl font-semibold">{route.name}</h1>
        <p className="text-muted-foreground">{formatDistance(route.distance_m)}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="h-[45vh] min-h-64 lg:h-[55vh] overflow-hidden rounded-lg border"><StreetView stop={stop} /></div>
        <div className="space-y-4 lg:col-span-2">
          <Slider aria-label="Position on the route" aria-valuetext={`${formatDistance(stop[3])} of ${formatDistance(total)}`}
            value={[index]} max={stops.length - 1} step={1}
            onValueChange={([i]) => { setPlaying(false); goTo(i); }} />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="icon" aria-label="Previous stop" disabled={index === 0} onClick={() => step(-1)}><ChevronLeft /></Button>
            <Button size="icon" aria-label={playing ? 'Pause' : 'Play'} disabled={index === stops.length - 1} onClick={() => setPlaying(!playing)}>
              {playing ? <Pause /> : <Play />}
            </Button>
            <Button variant="outline" size="icon" aria-label="Next stop" disabled={index === stops.length - 1} onClick={() => step(1)}><ChevronRight /></Button>
            <p className="tabular-nums">{formatDistance(stop[3])} <span className="text-muted-foreground">of {formatDistance(total)}</span></p>
            <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
              Step
              <select value={spacing} onChange={(e) => setSpacing(Number(e.target.value))}
                className="h-10 rounded-md border bg-background px-2 text-base text-foreground sm:text-sm">
                {spacings.map((s) => <option key={s} value={s}>{s} m</option>)}
              </select>
            </label>
          </div>
        </div>
        {locked && partly && <UnlockPanel routeId={route.id} total={total} highlighted={atGate} onUnlocked={onUnlocked} />}
        <div className="h-56 overflow-hidden rounded-lg border lg:col-start-2 lg:row-start-1 lg:h-[55vh] lg:min-h-64">
          <RouteMap stops={stops} currentIndex={index} openUntil={openUntil} onPick={(i) => { setPlaying(false); goTo(i); }} />
        </div>
      </div>
    </div>
  );
}

function UnlockPanel({ routeId, total, highlighted, onUnlocked }: {
  routeId: string; total: number; highlighted: boolean; onUnlocked: (at: string) => void;
}) {
  const [credits, setCredits] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshCredits = useCallback(async () => {
    try {
      setCredits(await getCredits());
      setError(null);
    } catch (e) {
      setError(messageOf(e));
    }
  }, []);
  useEffect(() => { void refreshCredits(); }, [refreshCredits]);

  const unlock = async () => {
    setBusy(true);
    setError(null);
    try {
      onUnlocked(await unlockRoute(routeId));
    } catch (e) {
      setError(messageOf(e));
      getCredits().then(setCredits, () => {});
      setBusy(false);
    }
  };

  return (
    <section aria-label="Unlock this route" className={`space-y-4 rounded-lg border p-5 lg:col-span-2 ${highlighted ? 'border-primary' : ''}`}>
      <div>
        <h2 className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4" aria-hidden />
          {highlighted ? "That's the end of the preview" : `You're previewing the first ${PREVIEW_METRES} m`}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Unlock all {formatDistance(total)} with one route credit and come back as often as you like.
          {credits !== null && credits > 0 && ` You have ${credits} ${credits === 1 ? 'credit' : 'credits'}.`}
        </p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {error && credits === null && <Button variant="outline" onClick={refreshCredits}>Retry loading credits</Button>}
      {credits === 0
        ? <Button asChild><Link to="/pricing">Buy route credits</Link></Button>
        : <Button disabled={busy || credits === null} onClick={unlock}>{busy ? 'Unlocking…' : 'Unlock for 1 credit'}</Button>}
    </section>
  );
}
