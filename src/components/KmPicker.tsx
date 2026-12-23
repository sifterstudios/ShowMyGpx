import { useState } from 'react';
import { FREE_CREDITS } from '../../supabase/functions/_shared/packs';
import { countCredits } from '../lib/money';
import { Button } from './ui/button';

const HALF_MARATHON = 21;
const EXAMPLES: [string, number[]][] = [
  ['Just one climb', [8, 9]],
  ['Start and finish', [0, HALF_MARATHON - 1]],
  ['All of it', Array.from({ length: HALF_MARATHON }, (_, n) => n)],
];

/** Choose kilometres and see what they would cost. Nothing is spent here. */
export function KmPicker() {
  const [picked, setPicked] = useState(() => new Set(EXAMPLES[0][1]));
  const toggle = (n: number) => setPicked((all) => {
    const next = new Set(all);
    if (!next.delete(n)) next.add(n);
    return next;
  });
  return (
    <div className="on-tar rounded bg-tar p-4 text-white sm:p-7">
      <p className="font-bold">A half marathon, {HALF_MARATHON} km</p>
      <div className="my-2 grid grid-cols-7 md:grid-cols-[repeat(21,minmax(0,1fr))]">
        {Array.from({ length: HALF_MARATHON }, (_, n) => (
          <button key={n} type="button" aria-label={`Kilometre ${n + 1}`} aria-pressed={picked.has(n)} onClick={() => toggle(n)} className="group flex h-12 items-center px-1 md:h-16">
            <span className={`h-5 w-full rounded-sm ${picked.has(n) ? 'bg-line' : 'ring-2 ring-inset ring-white/60 group-hover:bg-white/40'}`} />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p className="text-2xl font-black tracking-tight sm:text-3xl" aria-live="polite">
          {countCredits(picked.size)}<span className="block text-lg font-medium tracking-normal">You start with {FREE_CREDITS}, free.</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map(([label, kilometres]) => <Button key={label} variant="onTar" className="px-4 text-base" onClick={() => setPicked(new Set(kilometres))}>{label}</Button>)}
        </div>
      </div>
    </div>
  );
}
