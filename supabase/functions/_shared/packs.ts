// The only place prices live. The pricing page and the checkout both read it.
export interface Pack {
  id: string;
  credits: number;
  /** In cents. */
  amount: number;
}

export const CURRENCY = 'usd';

/** One credit opens one kilometre. Bigger top-ups cost less per credit. */
export const PACKS: readonly Pack[] = [
  { id: 'small', credits: 50, amount: 500 },
  { id: 'medium', credits: 110, amount: 1000 },
  { id: 'large', credits: 250, amount: 2000 },
];

/** Given to every new account. The database grants them: see add_profile in the migration. */
export const FREE_CREDITS = 50;

export function findPack(id: unknown): Pack | undefined {
  return PACKS.find((pack) => pack.id === id);
}
