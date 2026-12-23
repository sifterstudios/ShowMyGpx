import type { CSSProperties, ReactNode } from 'react';

const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length), 6);

/** Words painted on the road in front of you. Only ever used on our own demo photos. */
export function Painted({ lines, as: Tag = 'p', fresh }: { lines: string[]; as?: 'p' | 'h1'; fresh?: boolean }) {
  return (
    <div className="paint" style={{ '--len': longest(lines) } as CSSProperties}>
      <Tag key={lines.join()} className={fresh ? 'animate-lay' : ''} aria-hidden={Tag === 'p' || undefined}>
        {lines.map((line, i) => <span key={line} className="block">{line}{i < lines.length - 1 && ' '}</span>)}
      </Tag>
    </div>
  );
}

/** Credit asked for by KartaView's terms, and the change the licence wants named. */
export const DemoCredit = ({ children }: { children?: ReactNode }) => (
  <>
    {children}Photos <a className="underline underline-offset-2" href="https://kartaview.org" target="_blank" rel="noopener noreferrer">© Grab and KartaView Contributors</a>,{' '}
    <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>, cropped, with words added.
  </>
);

/** A demo photo with a painted message, for pages that would otherwise be a lone form. */
export function RoadScene({ frame, lines, className = '' }: { frame: number; lines: string[]; className?: string }) {
  const name = String(frame).padStart(2, '0');
  return (
    <figure className={`flex-col ${className}`}>
      <div className="paint-box relative min-h-0 flex-1 overflow-hidden bg-tar" aria-hidden>
        <img src={`/demo/${name}-1800.webp`} srcSet={`/demo/${name}-900.webp 900w, /demo/${name}-1800.webp 1800w`} sizes="(min-width: 1024px) 60vw, 100vw" alt="" className="h-full w-full object-cover object-[50%_90%]" />
        <Painted lines={lines} />
      </div>
      <figcaption className="px-4 py-2 text-sm text-ink-soft"><DemoCredit /></figcaption>
    </figure>
  );
}
