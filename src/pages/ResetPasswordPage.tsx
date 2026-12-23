import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Notice } from '../components/Page';
import { ErrorNote, Loading } from '../components/Status';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { authMessage } from '../lib/auth';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';

/** The emailed link signs the person in, then lands here. */
export function ResetPasswordPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session === undefined) return <Loading />;
  if (!session) {
    return (
      <Notice title="This link has expired">
        <p>Reset links work once, and only for a while.</p>
        <Button asChild><Link to="/forgot-password">Send a new reset link</Link></Button>
      </Notice>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) return navigate('/', { replace: true });
    setError(authMessage(error));
    setBusy(false);
  };

  return (
    <Notice title="Choose a new password">
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <Input id="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="hint"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <p id="hint" className="text-base text-ink-soft">At least 8 characters.</p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</Button>
    </form>
    </Notice>
  );
}
