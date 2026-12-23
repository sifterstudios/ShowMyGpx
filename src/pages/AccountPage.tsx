import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Page } from '../components/Page';
import { ErrorNote, Loading } from '../components/Status';
import { Button } from '../components/ui/button';
import { SUPPORT_EMAIL } from '../lib/config';
import { countCredits, formatMoney } from '../lib/money';
import { useSession } from '../lib/session';
import { deleteAccount, getCredits, listOrders, messageOf, signOut, type Order } from '../lib/supabase';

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

  const remove = async () => {
    const lost = credits ? ` You will lose ${countCredits(credits)} you haven't used.` : '';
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
    <Page width="text">
      <h1 className="text-display">Account</h1>
      <p className="mt-2 break-words text-xl">{session?.user.email}</p>
      {error && <div className="mt-6"><ErrorNote>{error}</ErrorNote></div>}
      {!orders && !error && <Loading />}
      {orders && (
        <>
          <section className="on-tar mt-8 flex flex-wrap items-center justify-between gap-4 rounded bg-tar p-5 text-white sm:px-7">
            <p className="text-2xl font-black tracking-tight tabular-nums">{countCredits(credits ?? 0)} left</p>
            <Button asChild><Link to="/pricing">Top up</Link></Button>
          </section>
          <section className="mt-12">
            <h2 className="text-title">Purchases</h2>
            {orders.length === 0 ? <p className="mt-3">No purchases yet.</p> : (
              <ul className="mt-4 border-b-2 border-ink">
                {orders.map((order) => (
                  <li key={order.id} className="flex justify-between gap-4 border-t-2 border-ink py-3">
                    <span className="font-extrabold">{countCredits(order.credits)}
                      <span className="block font-normal text-ink-soft">{new Date(order.created_at).toLocaleDateString()}</span>
                    </span>
                    <span className="text-right font-extrabold tabular-nums">{formatMoney(order.amount_total, order.currency)}
                      {order.status === 'refunded' && <span className="block font-normal text-ink-soft">Refunded</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4">
              Need a refund or a receipt? Write to me at <a className="link break-words" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            </p>
          </section>
        </>
      )}
      <section className="mt-14 flex flex-wrap gap-3">
        <Button variant="tar" onClick={signOut}>Sign out</Button>
        <Button variant="danger" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete account'}</Button>
      </section>
    </Page>
  );
}
