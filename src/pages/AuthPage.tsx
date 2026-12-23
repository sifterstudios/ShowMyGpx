import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { isAuthApiError } from '@supabase/supabase-js';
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
      setSent(`We sent a link to ${email}. Open it to confirm your address and start with your free route. If you already have an account, sign in instead.`);
    } else if (mode === 'forgot') {
      setSent(`If ${email} has an account, a reset link is on its way.`);
    }
  };

  const resend = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo } });
    if (error) return setError(authMessage(error));
    setError(null);
    setUnconfirmed(false);
    setSent(`We sent a new link to ${email}.`);
  };

  const { title, button } = COPY[mode];
  const query = params.size > 0 ? `?${params}` : '';

  if (sent) {
    return (
      <div className="mx-auto max-w-sm space-y-4 py-8" role="status">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p className="break-words text-muted-foreground">{sent}</p>
        <p className="text-sm text-muted-foreground">Nothing after a few minutes? Look in your spam folder.</p>
        <Link to={`/sign-in${query}`} onClick={() => setSent(null)} className="text-primary underline underline-offset-4">Go to sign in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm space-y-6 py-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <form onSubmit={submit} className="space-y-4">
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
            {mode === 'sign-up' && <p id="password-hint" className="text-sm text-muted-foreground">At least 8 characters.</p>}
          </div>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
        {unconfirmed && <Button type="button" variant="outline" className="w-full" onClick={resend}>Send a new link</Button>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'One moment…' : button}</Button>
        {mode === 'sign-up' && (
          <p className="text-sm text-muted-foreground">
            By creating an account you accept the <Link to="/terms" className="underline">terms</Link>. See how we handle data in the <Link to="/privacy" className="underline">privacy policy</Link>.
          </p>
        )}
      </form>
      <div className="flex flex-col gap-2 text-sm">
        {mode === 'sign-in' && <Link to="/forgot-password" className="text-primary hover:underline">Forgot your password?</Link>}
        {mode === 'sign-in'
          ? <Link to={`/sign-up${query}`} className="text-primary hover:underline">New here? Create an account</Link>
          : <Link to={`/sign-in${query}`} className="text-primary hover:underline">Have an account? Sign in</Link>}
      </div>
    </div>
  );
}
