interface Props {
  /** Where each kilometre starts and ends, as shares of the whole route. */
  kilometres: [from: number, to: number][];
  opened: Set<number>;
}

/** Above this many, single dashes would be too thin to tell apart. */
const MAX_DASHES = 60;

/** The centre line: one dash per kilometre. Solid yellow is open, an outline isn't yet. */
export function KmDashes({ kilometres, opened }: Props) {
  if (kilometres.length > MAX_DASHES) {
    return (
      <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-sm ring-2 ring-inset ring-white/60" aria-hidden>
        {kilometres.map(([from, to], n) => opened.has(n) && (
          <span key={n} className="absolute inset-y-0 min-w-0.5 bg-line" style={{ left: `${from * 100}%`, width: `${(to - from) * 100}%` }} />
        ))}
      </div>
    );
  }
  return (
    <div className="absolute inset-0" aria-hidden>
      {kilometres.map(([from, to], n) => (
        <span key={n} className="absolute top-1/2 h-3 -translate-y-1/2 px-px sm:px-[3px]" style={{ left: `${from * 100}%`, width: `${(to - from) * 100}%` }}>
          <span className={`block h-full rounded-sm ${opened.has(n) ? 'bg-line' : 'ring-2 ring-inset ring-white/60'}`} />
        </span>
      ))}
    </div>
  );
}
