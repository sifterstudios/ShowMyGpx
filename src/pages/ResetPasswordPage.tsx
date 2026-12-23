import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
      <div className="mx-auto max-w-sm space-y-4 py-8">
        <h1 className="text-2xl font-semibold">This link has expired</h1>
        <Link to="/forgot-password" className="text-primary underline underline-offset-4">Send a new reset link</Link>
      </div>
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
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <Input id="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="hint"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <p id="hint" className="text-sm text-muted-foreground">At least 8 characters.</p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</Button>
    </form>
  );
}
