import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loading } from '../components/Status';
import { Button } from '../components/ui/button';
import { SUPPORT_EMAIL } from '../lib/config';
import { formatMoney } from '../lib/money';
import { findOrder, type Order } from '../lib/supabase';

const POLL_MS = 1500;
const GIVE_UP_MS = 30_000;

/** Stripe redirects here at about the same time as it tells our server, so wait for the order. */
export function SuccessPage() {
  const sessionId = useSearchParams()[0].get('session_id');
  return <CheckoutResult key={sessionId} sessionId={sessionId} />;
}

function CheckoutResult({ sessionId }: { sessionId: string | null }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [slow, setSlow] = useState(!sessionId);

  useEffect(() => {
    if (!sessionId) return;
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      const found = await findOrder(sessionId).catch(() => null);
      if (stopped) return;
      if (found) return setOrder(found);
      if (Date.now() - started > GIVE_UP_MS) setSlow(true);
      timer = setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [sessionId]);

  if (order?.status === 'refunded') {
    return (
      <div className="mx-auto max-w-md space-y-4 py-12" role="status">
        <h1 className="text-2xl font-semibold">This payment was refunded</h1>
        <Button asChild variant="outline"><Link to="/account">Check your account</Link></Button>
      </div>
    );
  }
  if (order) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-12" role="status">
        <h1 className="text-2xl font-semibold">Thank you, your credits are ready</h1>
        <p className="text-muted-foreground">
          {order.credits} route {order.credits === 1 ? 'credit was' : 'credits were'} added to your account for {formatMoney(order.amount_total, order.currency)}.
        </p>
        <Button asChild><Link to="/">Go to your routes</Link></Button>
      </div>
    );
  }
  if (!slow) return <Loading label="Confirming your payment" />;
  return (
    <div className="mx-auto max-w-md space-y-4 py-12" role="status">
      <h1 className="text-2xl font-semibold">We haven't seen your payment yet</h1>
      <p className="text-muted-foreground">
        Some payments take a few minutes. Your credits appear in your account as soon as it's confirmed, and you can close this page.
        If they're missing after an hour, write to <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <Button asChild variant="outline"><Link to="/account">Check your account</Link></Button>
    </div>
  );
}
