import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorNote, Loading } from '../components/Status';
import { Button } from '../components/ui/button';
import { SUPPORT_EMAIL } from '../lib/config';
import { formatMoney } from '../lib/money';
import { useSession } from '../lib/session';
import { deleteAccount, getCredits, listOrders, messageOf, supabase, type Order } from '../lib/supabase';

export function AccountPage() {
  const session = useSession();
  const [credits, setCredits] = useState<number | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getCredits(), listOrders()]).then(
      ([c, o]) => { setCredits(c); setOrders(o); },
      (e) => setError(messageOf(e)),
    );
  }, []);

  const signOut = async () => {
    // 'local' always clears this device, even offline.
    await supabase.auth.signOut({ scope: 'local' });
    // A full load drops everything held in memory about this account.
    window.location.assign('/');
  };

  const remove = async () => {
    const lost = credits ? ` You will lose ${credits} unused ${credits === 1 ? 'credit' : 'credits'}.` : '';
    if (!window.confirm(`Delete your account and all your routes? This can't be undone.${lost}`)) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      await signOut();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Account</h1>
        <p className="break-words text-muted-foreground">{session?.user.email}</p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!orders && !error && <Loading />}
      {orders && (
        <>
          <section className="flex flex-wrap items-center justify-between gap-4">
            <p>{credits} route {credits === 1 ? 'credit' : 'credits'} left</p>
            <Button asChild><Link to="/pricing">Buy credits</Link></Button>
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">Purchases</h2>
            {orders.length === 0 ? <p className="text-muted-foreground">No purchases yet.</p> : (
              <ul className="divide-y border-y">
                {orders.map((order) => (
                  <li key={order.id} className="flex justify-between gap-4 py-3">
                    <span>{order.credits} route {order.credits === 1 ? 'credit' : 'credits'}
                      <span className="block text-sm text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</span>
                    </span>
                    <span className="text-right tabular-nums">{formatMoney(order.amount_total, order.currency)}
                      {order.status === 'refunded' && <span className="block text-sm text-muted-foreground">Refunded</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-sm text-muted-foreground">
              Need a refund or a receipt? Write to <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            </p>
          </section>
        </>
      )}
      <section className="flex flex-wrap gap-3 border-t pt-6">
        <Button variant="outline" onClick={signOut}>Sign out</Button>
        <Button variant="ghost" className="text-destructive hover:text-destructive" disabled={busy} onClick={remove}>
          {busy ? 'Deleting…' : 'Delete account'}
        </Button>
      </section>
    </div>
  );
}
