interface Props {
  count: number;
  /** Stop ranges for kilometres that contain sampled stops. */
  bounds: ReadonlyMap<number, [from: number, to: number]>;
  lastIndex: number;
  opened: Set<number>;
}

/** Above this many, single dashes would be too thin to tell apart. */
const MAX_DASHES = 60;

/** The centre line: one dash per kilometre. Solid yellow is open, an outline isn't yet. */
export function KmDashes({ count, bounds, lastIndex, opened }: Props) {
  const segments = [...bounds].filter(([n]) => count <= MAX_DASHES || opened.has(n));
  const position = (from: number, to: number) => ({
    left: `${from / lastIndex * 100}%`,
    width: `${(to - from) / lastIndex * 100}%`,
  });
  if (count > MAX_DASHES) {
    return (
      <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-sm ring-2 ring-inset ring-white/60" aria-hidden>
        {segments.map(([n, [from, to]]) => (
          <span key={n} className="absolute inset-y-0 bg-line" style={position(from, to)} />
        ))}
      </div>
    );
  }
  return (
    <div className="absolute inset-0" aria-hidden>
      {segments.map(([n, [from, to]]) => (
        <span key={n} className="absolute top-1/2 h-3 -translate-y-1/2 px-px" style={position(from, to)}>
          <span className={`block h-full rounded-sm ${opened.has(n) ? 'bg-line' : 'ring-1 ring-inset ring-white/60'}`} />
        </span>
      ))}
    </div>
  );
}
