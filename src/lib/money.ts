import { CURRENCY } from '../../supabase/functions/_shared/packs';

export const formatMoney = (cents: number, currency: string = CURRENCY) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).format(cents / 100);
