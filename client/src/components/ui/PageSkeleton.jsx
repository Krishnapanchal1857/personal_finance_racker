import Skeleton from './Skeleton';

export default function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading page" role="status" className="space-y-5">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-72 w-full" />
      <div className="grid gap-5 xl:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
    </div>
  );
}
