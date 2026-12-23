import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PACKS } from '../../supabase/functions/_shared/packs';
import { formatMoney, formatPerCredit } from '../lib/money';
import { useSession } from '../lib/session';
import { messageOf, startCheckout } from '../lib/supabase';
import { ErrorNote } from './Status';
import { Button } from './ui/button';

/** `secondary` where something else is the main action on the page. */
export function PackList({ secondary }: { secondary?: boolean }) {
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
    <div>
      {error && <div className="mb-5"><ErrorNote>{error}</ErrorNote></div>}
      <ul className="border-b-2 border-ink">
        {PACKS.map((pack) => (
          <li key={pack.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-t-2 border-ink py-4 sm:gap-x-8">
            <div>
              <h3 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">{pack.credits} km</h3>
              <p className="text-base text-ink-soft">{pack.credits} credits, {formatPerCredit(pack.amount, pack.credits)} each</p>
            </div>
            <div className="text-right text-xl font-extrabold tabular-nums sm:text-2xl">{formatMoney(pack.amount)}</div>
            <Button variant={secondary ? 'tar' : 'default'} className="min-w-20 sm:min-w-24" disabled={busy !== null} onClick={() => buy(pack.id)} aria-label={`Buy ${pack.credits} credits`}>
              {busy === pack.id ? 'Opening…' : 'Buy'}
            </Button>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-prose">
        You pay once, through Stripe. Nothing renews and credits don't expire. Changed your mind? Unused top-ups are refunded within 14 days.
      </p>
    </div>
  );
}
