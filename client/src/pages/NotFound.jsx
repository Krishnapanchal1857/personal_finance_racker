import ButtonLink from '../components/ui/ButtonLink';
import { Compass } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="The page you opened doesn't exist or has moved."
      action={<ButtonLink to="/">Back to dashboard</ButtonLink>}
    />
  );
}
