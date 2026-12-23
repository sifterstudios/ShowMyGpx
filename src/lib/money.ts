import { CURRENCY } from '../../supabase/functions/_shared/packs';

export const formatMoney = (cents: number, currency: string = CURRENCY) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).format(cents / 100);

/** Price of one credit, with a third decimal where it matters: $0.091. */
export const formatPerCredit = (cents: number, credits: number) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 3 }).format(cents / credits / 100);

export const countCredits = (count: number) => `${count} ${count === 1 ? 'credit' : 'credits'}`;
