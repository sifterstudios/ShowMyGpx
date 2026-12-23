import { FREE_CREDITS } from '../../supabase/functions/_shared/packs';
import { PackList } from '../components/PackList';

export function PricingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Pay for the kilometres you look at</h1>
        <p className="text-muted-foreground">
          One credit opens one kilometre of a route, and it stays open for as long as you keep the route. Every account starts with {FREE_CREDITS} free credits, enough for a marathon.
        </p>
      </div>
      <PackList />
      <dl className="grid gap-6 sm:grid-cols-2">
        {[
          ['Only want to see the climb?', 'Jump straight to it. Looking at km 10 and km 250 costs 2 credits, not 240.'],
          ['Want the whole course?', 'A half marathon is 21 credits and a marathon is 42. The leftover metres are free.'],
          ['No images there?', "Places nobody has photographed don't cost anything. We check before asking for a credit."],
          ['Coming back later?', 'Look again as often as you like. A kilometre is only paid for once.'],
        ].map(([question, answer]) => (
          <div key={question} className="space-y-1">
            <dt className="font-semibold">{question}</dt>
            <dd className="text-muted-foreground">{answer}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
