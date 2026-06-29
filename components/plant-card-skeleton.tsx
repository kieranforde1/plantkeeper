import { Skeleton } from '@/components/ui/skeleton';

export function PlantCardSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden shadow-sm" style={{ background: 'var(--color-surface)' }}>
      <Skeleton className="w-full h-40" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}
