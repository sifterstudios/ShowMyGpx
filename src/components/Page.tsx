import type { ReactNode } from 'react';

const WIDTHS = { narrow: 'max-w-md', text: 'max-w-3xl', wide: 'max-w-5xl' };

/** Ordinary page padding. The landing page and the viewer run edge to edge instead. */
export function Page({ width = 'wide', children }: { width?: keyof typeof WIDTHS; children: ReactNode }) {
  return <div className={`mx-auto w-full px-4 py-10 sm:px-8 sm:py-14 ${WIDTHS[width]}`}>{children}</div>;
}

/** A short message beside a road, for dead ends and thank-yous. */
export function Notice({ title, scene, children }: { title: string; scene?: ReactNode; children: ReactNode }) {
  return (
    <div className={`grid flex-1 ${scene ? 'lg:grid-cols-[minmax(26rem,2fr)_3fr]' : ''}`}>
      <div className="mx-auto w-full max-w-md self-center px-4 py-12 sm:px-8">
        <h1 className="text-title">{title}</h1>
        <div className="mt-4 space-y-5">{children}</div>
      </div>
      {scene}
    </div>
  );
}
