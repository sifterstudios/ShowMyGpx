import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { KmDashes } from '../components/KmDashes';
import { Page } from '../components/Page';
import { RouteMap } from '../components/RouteMap';
import { ErrorNote, Loading } from '../components/Status';
import { StopImage } from '../components/StopImage';
import { Button } from '../components/ui/button';
import { Slider } from '../components/ui/slider';
import { useImagery, type GoogleImagery } from '../hooks/useImagery';
import { formatDistance } from '../lib/geo';
import { BASE_SPACING, pickStops, stretchAt, stretchBounds, stretchCount } from '../lib/gpx';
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

  if (error) return <Page width="text"><ErrorNote>{error}</ErrorNote></Page>;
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
  const nextButton = useRef<HTMLButtonElement>(null);
  const sliderThumb = useRef<HTMLSpanElement>(null);
  /** For a pressed button that is about to disappear. On "Next stop" the arrow keys still step, so agreed spending carries on. */
  const keepFocus = () => (nextButton.current?.disabled ? sliderThumb : nextButton).current?.focus();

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
  const open = useCallback(async (which: number, requested: Position, onOpened?: () => void) => {
    if (busy.current || currentPosition.current !== requested) return;
    busy.current = true;
    setOpening(true);
    setError(null);
    try {
      const balance = await openStretch(route.id, which);
      onOpened?.();
      setCredits(balance);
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

  const bounds = useMemo(() => stretchBounds(stops, count), [stops, count]);
  const openLines = useMemo(
    () => [...bounds].filter(([n]) => opened.has(n)).map(([, range]) => range),
    [opened, bounds],
  );

  const end = stretch === count - 1 ? total : (stretch + 1) * 1000;
  const gate = isOpen ? null : (
    <section aria-label="Open this kilometre" className="max-w-md">
      <h2 className="text-title">Look around from {formatDistance(stretch * 1000)} to {formatDistance(end)}</h2>
      <p className="mb-5 mt-2">
        {credits > 0 ? `There are pictures here. You have ${countCredits(credits)}, and this part stays open once you open it.` : 'You have no credits left. What you opened stays open.'}
      </p>
      {error && <div className="mb-5"><ErrorNote>{error}</ErrorNote></div>}
      {credits > 0 ? (
        <>
          <Button size="lg" aria-disabled={opening} onClick={(e) => {
            const button = e.currentTarget;
            const keyboard = e.detail === 0;
            void open(stretch, position, () => {
              if (keyboard && currentPosition.current === position && document.activeElement === button) keepFocus();
            });
          }}>{opening ? 'Opening…' : 'Open for 1 credit'}</Button>
          <label className="mx-auto mt-3 flex min-h-11 w-fit cursor-pointer items-center gap-3 text-left text-base">
            <input type="checkbox" className="h-6 w-6 shrink-0" checked={keepOpening} onChange={(e) => setConsent(e.target.checked)} />
            Use 1 credit for each new km as I step or play
          </label>
        </>
      ) : <Button asChild size="lg"><Link to="/pricing">Top up credits</Link></Button>}
    </section>
  );

  return (
    <div className="flex flex-col lg:h-[calc(100svh-4rem)] lg:min-h-[32rem]">
      {/* On wide screens this sits in the site header's row, so the picture gets the height. */}
      <div className="flex items-center gap-x-3 px-4 pb-2.5 sm:px-8 lg:absolute lg:inset-x-64 lg:top-0 lg:h-16 lg:p-0">
        <Link to="/" className="-ml-2 flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded px-2 font-bold hover:bg-chalk">
          <ChevronLeft className="h-5 w-5" strokeWidth={3} aria-hidden /><span className="sr-only pt-0.5 sm:not-sr-only">All routes</span>
        </Link>
        <div className="min-w-0 flex-1 items-baseline gap-x-5 xl:flex">
          <h1 title={route.name} className="line-clamp-2 break-words lg:line-clamp-1 xl:line-clamp-2 xl:text-lg xl:leading-tight text-xl font-black leading-tight tracking-tight">{route.name}</h1>
          <p className="shrink-0 text-base text-ink-soft" aria-live="polite">{opened.size} of {count} km opened. {countCredits(credits)} left.</p>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,27%)] lg:grid-rows-[minmax(0,1fr)_auto]">
        <div className="h-[46svh] min-h-80 lg:h-auto lg:min-h-0">
          <StopImage imagery={imagery} heading={stop[2]} gate={gate} shown={shown} onShown={setShown} onRetry={(e) => {
            if (e.detail === 0) keepFocus();
            retryImage();
          }} />
        </div>
        <div className="on-tar bg-tar px-4 pb-4 pt-2 text-white sm:px-8 lg:col-span-2 lg:row-start-2 lg:pt-3">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:gap-x-8">
            <div className="order-1 col-span-2 lg:order-2 lg:col-span-1">
              <Slider thumbRef={sliderThumb} aria-label="Position on the route" aria-valuetext={`${formatDistance(stop[3])} of ${formatDistance(total)}`}
                value={[index]} max={stops.length - 1} step={1} onValueChange={([i]) => jumpTo(i)}>
                <KmDashes count={count} bounds={bounds} lastIndex={stops.length - 1} opened={opened} />
              </Slider>
            </div>
            <div className="order-2 flex gap-2 lg:order-1">
              <Button variant="onTar" size="icon" className="w-11 sm:w-12" aria-label="Previous stop" disabled={index === 0} onClick={() => step(-1)}><ChevronLeft strokeWidth={3} /></Button>
              <Button size="icon" className="w-14 sm:w-16" aria-label={playing ? 'Pause' : 'Play'} disabled={index === stops.length - 1} onClick={() => setPlayback(!playingNow.current)}>
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </Button>
              <Button ref={nextButton} variant="onTar" size="icon" className="w-11 sm:w-12" aria-label="Next stop" disabled={index === stops.length - 1} onClick={() => step(1)}><ChevronRight strokeWidth={3} /></Button>
            </div>
            <div className="order-3 flex min-w-0 flex-wrap items-center justify-end gap-2 lg:contents">
              <p className="order-3 break-words text-right font-extrabold leading-tight tabular-nums lg:min-w-24">
                {formatDistance(stop[3])} <span className="block text-base font-medium">of {formatDistance(total)}</span>
              </p>
              <label className="order-4 flex min-w-0 items-center gap-2 text-base">
                <span className="sr-only sm:not-sr-only">Step</span>
                <select value={spacing} onChange={(e) => setSpacing(Number(e.target.value))}
                  className="h-12 min-w-0 max-w-full cursor-pointer rounded bg-tar-light px-1 text-base font-bold text-white sm:px-2">
                  {spacings.map((s) => <option key={s} value={s}>{s} m</option>)}
                </select>
              </label>
            </div>
          </div>
          {keepOpening && (
            <p className="mt-2 flex flex-wrap items-center gap-x-4 text-base">
              Using 1 credit for each new km as you step or play.
              <button type="button" className="min-h-11 font-bold text-line underline underline-offset-4" onClick={(e) => {
                if (e.detail === 0) keepFocus();
                setConsent(false);
              }}>Ask me each time</button>
            </p>
          )}
        </div>
        <div role="region" aria-label="Route map" className="h-72 lg:col-start-2 lg:row-start-1 lg:h-auto">
          <RouteMap stops={stops} currentIndex={index} opened={openLines} onPick={jumpTo} />
        </div>
      </div>
    </div>
  );
}
