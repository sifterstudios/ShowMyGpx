import { useState } from 'react';
import { DEMO_OUTLINE, DEMO_STOPS } from '../lib/demo';
import { DemoCredit, Painted } from './Painted';
import { Button } from './ui/button';

const frame = (n: number, width: number) => `/demo/${String(n).padStart(2, '0')}-${width}.webp`;

/** The product at work: a real road, one step per kilometre, with your place marked. */
export function RoadDemo() {
  const [at, setAt] = useState(0);
  /** Photos are fetched as they are needed, one ahead. */
  const [loaded, setLoaded] = useState(1);
  const go = (next: number) => {
    setAt(next);
    setLoaded((n) => Math.max(n, next + 1));
  };
  const last = at === DEMO_STOPS.length - 1;
  const [x, y] = DEMO_STOPS[at].at;

  return (
    <section aria-label="Try the road">
      <div className="paint-box relative h-[36svh] min-h-56 overflow-hidden bg-tar min-[376px]:h-[41svh] min-[376px]:min-h-72 sm:h-[min(62svh,calc(100svh-17rem))]">
        {DEMO_STOPS.map((_, n) => n <= loaded && (
          <img key={n} src={frame(n, 1800)} srcSet={`${frame(n, 900)} 900w, ${frame(n, 1800)} 1800w`} sizes="100vw" alt="" fetchPriority={n === 0 ? 'high' : 'low'}
            className={`absolute inset-0 h-full w-full object-cover object-[50%_90%] xl:object-[50%_80%] transition-opacity duration-300 ${n === at ? 'opacity-100' : 'opacity-0'}`} />
        ))}
        {/* The headline stays the page's heading after the first step, out of sight. */}
        {at === 0 ? <Painted as="h1" lines={DEMO_STOPS[0].words} /> : (
          <>
            <h1 className="sr-only">{DEMO_STOPS[0].words.join(' ')}</h1>
            <Painted lines={DEMO_STOPS[at].words} fresh />
          </>
        )}
        <svg viewBox="0 0 300 150" className="absolute left-4 top-4 w-28 rounded bg-white p-1 sm:left-8 sm:top-6 sm:w-56 sm:p-2" role="img" aria-label="Your place on the route">
          <path d={DEMO_OUTLINE} fill="none" stroke="#33363a" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x} cy={y} r="11" fill="#ffc81e" stroke="#33363a" strokeWidth="5" />
        </svg>
      </div>
      <div className="on-tar bg-tar px-4 pb-2.5 pt-3 text-white sm:px-8">
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 lg:grid-cols-[auto_1fr_auto] lg:gap-x-8">
          <p className="font-extrabold tabular-nums lg:min-w-44" aria-live="polite">Kilometre {at + 1} of {DEMO_STOPS.length}<span className="sr-only">. {at > 0 && DEMO_STOPS[at].words.join(' ')}</span></p>
          <div className="order-3 col-span-2 grid grid-cols-7 min-[376px]:grid-cols-[repeat(14,minmax(0,1fr))] lg:order-none lg:col-span-1">
            {DEMO_STOPS.map((_, n) => (
              <button key={n} type="button" aria-label={`Go to kilometre ${n + 1}`} aria-current={n === at ? 'step' : undefined} onClick={() => go(n)} className="group flex h-10 items-center px-0.5 sm:h-11 sm:px-1">
                <span className={`w-full rounded-sm transition-[height] ${n === at ? 'h-6 bg-line' : n < at ? 'h-3 bg-line' : 'h-3 ring-2 ring-inset ring-white/60 group-hover:bg-white/40'}`} />
              </button>
            ))}
          </div>
          <Button className="bg-white px-4 hover:bg-chalk min-[376px]:min-w-44" onClick={() => go(last ? 0 : at + 1)}>{last ? 'Back to km 1' : 'Next kilometre'}</Button>
        </div>
        <p className="mt-0.5 text-sm leading-snug text-white/90"><DemoCredit>Furka to Grimsel. </DemoCredit> Your route uses Google Street View.</p>
      </div>
    </section>
  );
}
