import { Link } from 'react-router-dom';
import { PackList } from '../components/PackList';
import { Button } from '../components/ui/button';

const STEPS = [
  ['Bring your route', 'Export a GPX file from Strava, Garmin Connect, Komoot or the race website.'],
  ['Travel it from your desk', 'Step or play along the course. Street View faces the way you will be heading, with your place marked on the map.'],
  ['Know the hard parts', 'Look around every junction, climb and road surface before you meet them on the day.'],
];

export function LandingPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-20 py-8 sm:py-16">
      <section className="max-w-2xl space-y-6">
        <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">See the whole course before race day</h1>
        <p className="text-lg text-muted-foreground">
          Upload a GPX file and travel your route in Street View, from start to finish. Your first route is free.
        </p>
        <Button asChild size="lg"><Link to="/sign-up">Try your first route</Link></Button>
      </section>
      <section aria-label="How it works">
        <ol className="grid gap-8 sm:grid-cols-3">
          {STEPS.map(([title, text]) => (
            <li key={title} className="space-y-2 border-t pt-4">
              <h2 className="font-semibold">{title}</h2>
              <p className="text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-muted-foreground">
          Street View covers most public roads in many countries. Trails and remote roads often have gaps, so every route has a free preview.
        </p>
      </section>
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Pay per route</h2>
        <PackList />
      </section>
    </div>
  );
}
