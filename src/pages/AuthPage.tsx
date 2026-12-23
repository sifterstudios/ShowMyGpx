import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { isAuthApiError } from '@supabase/supabase-js';
import { FREE_CREDITS } from '../../supabase/functions/_shared/packs';
import { Notice } from '../components/Page';
import { RoadScene } from '../components/Painted';
import { ErrorNote } from '../components/Status';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';
import { authMessage, safeNext } from '../lib/auth';

const COPY = {
  'sign-in': { title: 'Sign in', button: 'Sign in' },
  'sign-up': { title: 'Create your account', button: 'Create account' },
  forgot: { title: 'Reset your password', button: 'Send reset link' },
};

const SCENES = {
  'sign-in': { frame: 7, lines: ['Welcome back'] },
  'sign-up': { frame: 0, lines: [`${FREE_CREDITS} km free`] },
  forgot: { frame: 13, lines: ['Keep going'] },
};

export function AuthPage({ mode }: { mode: keyof typeof COPY }) {
  const session = useSession();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);

  if (session) return <Navigate to={next} replace />;

  const emailRedirectTo = window.location.origin + next;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setUnconfirmed(false);
    const { error } =
      mode === 'sign-in' ? await supabase.auth.signInWithPassword({ email, password })
      : mode === 'sign-up' ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo } })
      : await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) {
      setError(authMessage(error));
      setUnconfirmed(isAuthApiError(error) && error.code === 'email_not_confirmed');
    } else if (mode === 'sign-up') {
      setSent(`If you're new here, a confirmation link is on its way to ${email}. Open it to start with your free credits. If you already have an account, sign in instead.`);
    } else if (mode === 'forgot') {
      setSent(`If ${email} has an account, a reset link is on its way.`);
    }
  };

  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo } });
    if (error) return setError(authMessage(error));
    setError(null);
    setUnconfirmed(false);
    setSent(`I sent a new link to ${email}.`);
  };

  const { title, button } = COPY[mode];
  const query = params.size > 0 ? `?${params}` : '';

  const side = 'hidden lg:flex';

  if (sent) {
    return (
      <div className="flex flex-1 flex-col" role="status">
        <Notice title="Check your email" scene={<RoadScene frame={2} lines={['Almost there']} className={side} />}>
          <p className="break-words">{sent}</p>
          <p>Nothing after a few minutes? Look in your spam folder.</p>
          <p><Link to={`/sign-in${query}`} onClick={() => setSent(null)} className="link">Go to sign in</Link></p>
        </Notice>
      </div>
    );
  }

  return (
    <Notice title={title} scene={<RoadScene frame={SCENES[mode].frame} lines={SCENES[mode].lines} className={mode === 'sign-up' ? 'order-first flex h-48 lg:order-none lg:h-auto' : side} />}>
      {mode === 'sign-up' && <p>You start with {FREE_CREDITS} free kilometres. No card needed.</p>}
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {mode !== 'forgot' && (
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={mode === 'sign-up' ? 8 : undefined}
              autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
              aria-describedby={mode === 'sign-up' ? 'password-hint' : undefined}
              value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === 'sign-up' && <p id="password-hint" className="text-base text-ink-soft">At least 8 characters.</p>}
          </div>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        {unconfirmed && <Button type="button" variant="tar" className="w-full" onClick={resend}>Send a new link</Button>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? 'One moment…' : button}</Button>
        {mode === 'sign-up' && (
          <p className="text-base">
            By creating an account you accept the <Link to="/terms" className="link">terms</Link>. See how your data is handled in the <Link to="/privacy" className="link">privacy policy</Link>.
          </p>
        )}
      </form>
      <div className="flex flex-col items-start">
        {mode === 'sign-in' && <Link to="/forgot-password" className="link flex min-h-11 items-center">Forgot your password?</Link>}
        {mode === 'sign-in'
          ? <Link to={`/sign-up${query}`} className="link flex min-h-11 items-center">New here? Create an account</Link>
          : <Link to={`/sign-in${query}`} className="link flex min-h-11 items-center">Have an account? Sign in</Link>}
      </div>
    </Notice>
  );
}
