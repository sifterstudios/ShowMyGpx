import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Notice } from '../components/Page';
import { RoadScene } from '../components/Painted';
import { Loading } from '../components/Status';
import { Button } from '../components/ui/button';
import { SUPPORT_EMAIL } from '../lib/config';
import { countCredits, formatMoney } from '../lib/money';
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
      <div className="flex flex-1 flex-col" role="status">
        <Notice title="This payment was refunded">
          <Button asChild variant="tar"><Link to="/account">Check your account</Link></Button>
        </Notice>
      </div>
    );
  }
  if (order) {
    return (
      <div className="flex flex-1 flex-col" role="status">
        <Notice title="Thank you, your credits are ready" scene={<RoadScene frame={12} lines={[`${order.credits} km`, 'to go']} className="flex min-h-80" />}>
          <p>{countCredits(order.credits)} added to your account for {formatMoney(order.amount_total, order.currency)}.</p>
          <Button asChild><Link to="/">Go to your routes</Link></Button>
        </Notice>
      </div>
    );
  }
  if (!slow) return <Loading label="Confirming your payment" />;
  return (
    <div className="flex flex-1 flex-col" role="status">
      <Notice title="I haven't seen your payment yet">
      <p>
        Some payments take a few minutes. Your credits appear in your account as soon as it's confirmed, and you can close this page.
        If they're missing after an hour, write to me at <a className="link break-words" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <Button asChild variant="tar"><Link to="/account">Check your account</Link></Button>
      </Notice>
    </div>
  );
}
