import { Link } from 'react-router-dom';
import { Notice } from '../components/Page';
import { RoadScene } from '../components/Painted';
import { Button } from '../components/ui/button';

export function NotFoundPage() {
  return (
    <Notice title="Nothing here" scene={<RoadScene frame={9} lines={['Wrong turn']} className="flex min-h-80" />}>
      <p>The page or route doesn't exist, or belongs to another account.</p>
      <Button asChild><Link to="/">Go to your routes</Link></Button>
    </Notice>
  );
}
