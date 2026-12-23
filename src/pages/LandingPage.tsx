import { Link } from 'react-router-dom';
import { FREE_CREDITS } from '../../supabase/functions/_shared/packs';
import { KmPicker } from '../components/KmPicker';
import { PackList } from '../components/PackList';
import { RoadDemo } from '../components/RoadDemo';
import { Button } from '../components/ui/button';
import { MAPILLARY_TOKEN, OPERATOR, SUPPORT_EMAIL } from '../lib/config';

const inner = 'mx-auto w-full max-w-6xl px-4 sm:px-8';

export function LandingPage() {
  return (
    <>
      <RoadDemo />
      <section className={`${inner} flex flex-wrap items-center justify-between gap-x-12 gap-y-6 pb-16 pt-7 sm:pb-24`}>
        <p className="max-w-[36em] flex-1 basis-80 text-xl leading-snug sm:text-2xl">
          Now do it with your own route. Upload the GPX file and I'll put you on the road, facing the way you'll be heading.
          Your first {FREE_CREDITS} kilometres are free, enough for a marathon.
        </p>
        <Button asChild size="lg" className="w-full sm:w-auto"><Link to="/sign-up">Try it free</Link></Button>
      </section>

      <section className="bg-line py-16 sm:py-24">
        <div className={inner}>
          <h2 className="max-w-[14em] text-display">Pay for the kilometres you look at</h2>
          <p className="mb-8 mt-5 max-w-[34em] text-xl sm:mb-10">
            One credit opens one kilometre, and it stays open. Worried about a climb? Open that and leave the rest. Try it here:
          </p>
          <KmPicker />
        </div>
      </section>

      <section className={`${inner} grid gap-x-20 gap-y-14 py-16 sm:py-24 lg:grid-cols-[5fr_4fr]`}>
        <div>
          <h2 className="text-title">From your watch to the start line</h2>
          <ol className="mt-6 space-y-6">
            <li><h3 className="text-heading">Bring the file</h3><p>Export a GPX from Strava, Garmin Connect or Komoot, or take the one on the race website.</p></li>
            <li><h3 className="text-heading">Travel it</h3><p>Step, press play, or jump straight to the place that worries you. The map marks where you are.</p></li>
            <li><h3 className="text-heading">Know it on the day</h3><p>Look around the junctions, the road surface and the last bend before the finish. Pictures can be some years old, so follow the organiser and what you see.</p></li>
          </ol>
        </div>
        <div className="space-y-12">
          <div>
            <h2 className="text-title">No picture, no charge</h2>
            <p className="mt-4">
              I look for a picture before asking you for a credit. {MAPILLARY_TOKEN ? 'Google Street View comes first, then public photos from Mapillary. ' : 'They come from Google Street View. '}
              Some trails and back roads have none. Then the page says so, and you carry on for free.
            </p>
          </div>
          <div>
            <h2 className="text-title">Who runs this</h2>
            <p className="mt-4">
              I'm {OPERATOR}, and I run this from Norway. You pay for the kilometres you look at. If something's wrong, write to me
              at <a className="link break-words" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-chalk py-16 sm:py-24">
        <div className={`${inner} grid gap-x-20 gap-y-8 lg:grid-cols-[4fr_5fr]`}>
          <div>
            <h2 className="text-display">Top up when you run out</h2>
            <p className="mb-6 mt-5 max-w-[28em]">Start with the free {FREE_CREDITS}. If you never need more, you never pay.</p>
            <Button asChild variant="tar" size="lg" className="w-full sm:w-auto"><Link to="/sign-up">Create an account</Link></Button>
          </div>
          <PackList />
        </div>
      </section>
    </>
  );
}
