import { FREE_CREDITS } from '../../supabase/functions/_shared/packs';
import { Page } from '../components/Page';
import { PackList } from '../components/PackList';

const ANSWERS = [
  ['Only want to see the climb?', 'Jump straight to it. Looking at km 10 and km 250 costs 2 credits, not 240.'],
  ['Want the whole course?', 'A half marathon is 21 credits and a marathon is 42. The leftover metres are free.'],
  ['No images there?', "Places without a photo don't cost anything. I check before asking for a credit."],
  ['Coming back later?', 'Look again as often as you like. A kilometre is only paid for once.'],
];

export function PricingPage() {
  return (
    <>
      <div className="bg-line">
        <Page>
          <h1 className="max-w-[14em] text-display">Pay for the kilometres you look at</h1>
          <p className="mt-5 max-w-[36em] text-xl">
            One credit opens one kilometre of a route, and it stays open for as long as you keep the route. Every account starts with {FREE_CREDITS} free credits, enough for a marathon.
          </p>
        </Page>
      </div>
      <Page>
        <h2 className="sr-only">Prices</h2>
        <PackList />
        <dl className="mt-14 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          {ANSWERS.map(([question, answer]) => (
            <div key={question}>
              <dt className="text-heading">{question}</dt>
              <dd className="mt-1">{answer}</dd>
            </div>
          ))}
        </dl>
      </Page>
    </>
  );
}
