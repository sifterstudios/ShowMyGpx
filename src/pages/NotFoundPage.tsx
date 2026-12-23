import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Nothing here</h1>
      <p className="text-muted-foreground">The page or route doesn't exist, or belongs to another account.</p>
      <Button asChild><Link to="/">Go to your routes</Link></Button>
    </div>
  );
}
