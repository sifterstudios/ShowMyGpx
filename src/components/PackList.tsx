import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PACKS } from '../../supabase/functions/_shared/packs';
import { formatMoney } from '../lib/money';
import { useSession } from '../lib/session';
import { messageOf, startCheckout } from '../lib/supabase';
import { ErrorNote } from './Status';
import { Button } from './ui/button';

export function PackList() {
  const session = useSession();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const buy = async (pack: string) => {
    if (!session) return navigate('/sign-up?next=/pricing');
    setBusy(pack);
    setError(null);
    try {
      window.location.assign((await startCheckout(pack)).url);
    } catch (e) {
      setError(`${messageOf(e)} You haven't been charged.`);
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      <ul className="divide-y rounded-lg border">
        {PACKS.map((pack) => (
          <li key={pack.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 p-5 sm:grid-cols-[1fr_auto_8rem]">
            <div>
              <h3 className="font-semibold">{pack.name}</h3>
              <p className="text-sm text-muted-foreground">{pack.blurb}</p>
            </div>
            <div className="text-right">
              <div className="text-xl font-semibold tabular-nums">{formatMoney(pack.amount)}</div>
              {pack.credits > 1 && (
                <div className="text-sm text-muted-foreground tabular-nums">{formatMoney(pack.amount / pack.credits)} each</div>
              )}
            </div>
            <Button className="col-span-2 sm:col-span-1" disabled={busy !== null} onClick={() => buy(pack.id)} aria-label={`Buy ${pack.name.toLowerCase()}`}>
              {busy === pack.id ? 'Opening…' : 'Buy'}
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        One-time payment through Stripe. Credits don't expire, and unused packs can be refunded within 14 days.
      </p>
    </div>
  );
}
