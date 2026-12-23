import { PackList } from '../components/PackList';

export function PricingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">Pay per route</h1>
      <p className="text-muted-foreground">
        One credit unlocks one route of any length, for as long as you keep it. The first 500 m of every route is free to preview, so you can check the coverage first.
      </p>
      <PackList />
    </div>
  );
}
