import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';

/** Road markings passing by. They stand still for people who prefer less motion. */
export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 font-bold">
      <span className="h-6 w-44 overflow-hidden rounded bg-tar" aria-hidden>
        <span className="flex h-full w-max animate-lane items-center gap-3 pl-3">
          {Array.from({ length: 6 }, (_, i) => <span key={i} className="h-1.5 w-8 rounded-sm bg-line" />)}
        </span>
      </span>
      {label}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded border-2 border-stop bg-white p-4 text-left font-bold text-stop">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
