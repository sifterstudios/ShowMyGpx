// The only place prices live. The pricing page and the checkout both read it.
export interface Pack {
  id: string;
  name: string;
  credits: number;
  /** In cents. */
  amount: number;
  blurb: string;
}

export const CURRENCY = 'usd';

export const PACKS: readonly Pack[] = [
  { id: 'single', name: 'One route', credits: 1, amount: 499, blurb: 'For the race you have coming up.' },
  { id: 'five', name: 'Five routes', credits: 5, amount: 1499, blurb: 'For a season of races or tours.' },
  { id: 'fifteen', name: 'Fifteen routes', credits: 15, amount: 3499, blurb: 'For clubs, coaches and frequent travellers.' },
];

export function findPack(id: unknown): Pack | undefined {
  return PACKS.find((pack) => pack.id === id);
}
