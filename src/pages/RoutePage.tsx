import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { RouteMap } from '../components/RouteMap';
import { ErrorNote, Loading } from '../components/Status';
import { StopImage } from '../components/StopImage';
import { Button } from '../components/ui/button';
import { Slider } from '../components/ui/slider';
import { useImagery, type GoogleImagery } from '../hooks/useImagery';
import { formatDistance } from '../lib/geo';
import { BASE_SPACING, pickStops, stretchAt, stretchCount } from '../lib/gpx';
import { countCredits } from '../lib/money';
import { getCredits, getRoute, messageOf, openStretch, type SavedRoute } from '../lib/supabase';
import { NotFoundPage } from './NotFoundPage';

const SPACINGS = [25, 50, 100, 200, 500];
const PLAY_MS = 2500;
/** Playing hurries past places without images. */
const PLAY_EMPTY_MS = 600;

interface Position {
  index: number;
  autoOpen: 'step' | 'play' | null;
}

export default function RoutePage() {
  const { id = '' } = useParams();
  return <RouteVisit key={id} id={id} />;
}

function RouteVisit({ id }: { id: string }) {
  const [loaded, setLoaded] = useState<{ route: SavedRoute | null; credits: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    Promise.all([getRoute(id), getCredits()]).then(
      ([route, credits]) => !stale && setLoaded({ route, credits }),
      (e) => !stale && setError(messageOf(e)),
    );
    return () => { stale = true; };
  }, [id]);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!loaded) return <Loading label="Loading your route" />;
  if (!loaded.route) return <NotFoundPage />;
  return <Viewer route={loaded.route} startCredits={loaded.credits} />;
}

function Viewer({ route, startCredits }: { route: SavedRoute; startCredits: number }) {
  const { stops } = route;
  const total = stops[stops.length - 1][3];
  const count = stretchCount(route.distance_m);
  const finest = Math.max(BASE_SPACING, Math.round(stops[1][3] - stops[0][3]));
  const spacings = useMemo(() => SPACINGS.filter((s) => s >= finest).concat(finest > 500 ? [finest] : []), [finest]);
  const [spacing, setSpacing] = useState(() => (spacings.includes(50) ? 50 : spacings[0]));
  const picked = useMemo(() => pickStops(stops, spacing), [stops, spacing]);

  const [position, setPosition] = useState<Position>({ index: 0, autoOpen: null });
  const currentPosition = useRef(position);
  const move = useCallback((next: Position) => {
    currentPosition.current = next;
    setPosition(next);
  }, []);
  const { index } = position;
  const [playing, setPlaying] = useState(false);
  const playingNow = useRef(false);
  const setPlayback = useCallback((value: boolean) => {
    playingNow.current = value;
    setPlaying(value);
    const current = currentPosition.current;
    if (!value && current.autoOpen === 'play') move({ ...current, autoOpen: null });
  }, [move]);
  const stop = stops[index];
  const { imagery, retry } = useImagery(stop);
  const [shown, setShown] = useState<GoogleImagery | null>(null);

  const [credits, setCredits] = useState(startCredits);
  const [opened, setOpened] = useState(() => new Set(route.opened));
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The person agreed to spend a credit at each new kilometre they step or play into. */
  const [keepOpening, setKeepOpening] = useState(false);
  const consent = useRef(false);
  const setConsent = useCallback((value: boolean) => {
    consent.current = value;
    setKeepOpening(value);
    const current = currentPosition.current;
    if (!value && current.autoOpen) move({ ...current, autoOpen: null });
  }, [move]);

  const stretch = stretchAt(stop[3], count);
  const isOpen = opened.has(stretch);
  const hasImage = imagery.kind === 'google' || imagery.kind === 'photo';
  const needsCredit = hasImage && !isOpen;

  const busy = useRef(false);
  const open = useCallback(async (which: number, requested: Position) => {
    if (busy.current || currentPosition.current !== requested) return;
    busy.current = true;
    setOpening(true);
    setError(null);
    try {
      setCredits(await openStretch(route.id, which));
      setOpened((all) => new Set(all).add(which));
    } catch (e) {
      setError(messageOf(e));
      // Never keep trying to spend on its own after a failure.
      setConsent(false);
      // Keep this request in flight until the balance refresh finishes.
      await getCredits().then(setCredits, () => {});
    } finally {
      busy.current = false;
      setOpening(false);
    }
  }, [route.id, setConsent]);

  useEffect(() => {
    if (needsCredit && position.autoOpen && consent.current && !document.hidden && credits > 0 && !opening) {
      void open(stretch, position);
    }
  }, [needsCredit, position, credits, opening, open, stretch]);

  const jumpTo = useCallback((next: number) => {
    setPlayback(false);
    move({ index: next, autoOpen: null });
  }, [move, setPlayback]);

  const retryImage = () => {
    const current = currentPosition.current;
    if (current.autoOpen) move({ ...current, autoOpen: null });
    retry();
  };

  const step = useCallback((direction: 1 | -1, source: 'step' | 'play' = 'step') => {
    const from = currentPosition.current.index;
    const next = direction === 1 ? picked.find((i) => i > from) : picked.findLast((i) => i < from);
    if (next === undefined) return setPlayback(false);
    move({ index: next, autoOpen: consent.current && !document.hidden ? source : null });
  }, [move, picked, setPlayback]);

  // Playing waits for the image, for a kilometre to be opened, and for a retry.
  const ready = imagery.kind === 'none' || (isOpen && (imagery.kind === 'photo' || imagery === shown));
  useEffect(() => {
    if (!playing || !ready) return;
    const timer = setTimeout(() => {
      if (playingNow.current && !document.hidden && currentPosition.current === position) step(1, 'play');
    }, hasImage ? PLAY_MS : PLAY_EMPTY_MS);
    return () => clearTimeout(timer);
  }, [playing, ready, hasImage, position, step]);

  useEffect(() => {
    const onHide = () => {
      if (!document.hidden) return;
      setPlayback(false);
      const current = currentPosition.current;
      if (current.autoOpen) move({ ...current, autoOpen: null });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [move, setPlayback]);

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

  const openLines = useMemo(() => {
    const first = new Map<number, number>();
    const last = new Map<number, number>();
    stops.forEach((s, i) => {
      const n = stretchAt(s[3], count);
      if (!first.has(n)) first.set(n, i);
      // Runs on to the next stretch's first stop, so the line has no gaps.
      last.set(n, Math.min(i + 1, stops.length - 1));
    });
    return [...opened].filter((n) => first.has(n)).map((n): [number, number] => [first.get(n)!, last.get(n)!]);
  }, [stops, count, opened]);

  const end = stretch === count - 1 ? total : (stretch + 1) * 1000;
  const gate = isOpen ? null : (
    <section aria-label="Open this kilometre" className="max-w-sm space-y-3">
      <div>
        <h2 className="font-semibold">Look around from {formatDistance(stretch * 1000)} to {formatDistance(end)}</h2>
        <p className="text-sm text-muted-foreground">
          {credits > 0 ? `You have ${countCredits(credits)}. This part then stays open for you.` : 'You have no credits left. What you opened stays open.'}
        </p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {credits > 0 ? (
        <>
          <Button disabled={opening} onClick={() => void open(stretch, position)}>{opening ? 'Opening…' : 'Open for 1 credit'}</Button>
          <label className="flex items-start justify-center gap-2 text-left text-sm">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]"
              checked={keepOpening} onChange={(e) => setConsent(e.target.checked)} />
            Use 1 credit for each new km as I step or play
          </label>
        </>
      ) : <Button asChild><Link to="/pricing">Top up credits</Link></Button>}
    </section>
  );

  return (
    <div className="space-y-5">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">All routes</Link>
        <h1 className="mt-1 break-words text-2xl font-semibold">{route.name}</h1>
        <p className="text-muted-foreground">{opened.size} of {count} km opened. {countCredits(credits)} left.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="h-[45vh] min-h-72 overflow-hidden rounded-lg border lg:h-[55vh]">
          <StopImage imagery={imagery} heading={stop[2]} gate={gate} shown={shown} onShown={setShown} onRetry={retryImage} />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <Slider aria-label="Position on the route" aria-valuetext={`${formatDistance(stop[3])} of ${formatDistance(total)}`}
            value={[index]} max={stops.length - 1} step={1} onValueChange={([i]) => jumpTo(i)} />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="icon" aria-label="Previous stop" disabled={index === 0} onClick={() => step(-1)}><ChevronLeft /></Button>
            <Button size="icon" aria-label={playing ? 'Pause' : 'Play'} disabled={index === stops.length - 1} onClick={() => setPlayback(!playingNow.current)}>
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
          {keepOpening && (
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
              Using 1 credit for each new km as you step or play.
              <button type="button" className="min-h-10 text-primary underline underline-offset-4" onClick={() => setConsent(false)}>Ask me each time</button>
            </p>
          )}
        </div>
        <div className="h-56 overflow-hidden rounded-lg border lg:col-start-2 lg:row-start-1 lg:h-[55vh] lg:min-h-72">
          <RouteMap stops={stops} currentIndex={index} opened={openLines} onPick={jumpTo} />
        </div>
      </div>
    </div>
  );
}
