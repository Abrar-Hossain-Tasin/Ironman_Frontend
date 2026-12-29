import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-line', className)} aria-hidden />
}

/** The grey bars say nothing to who cannot see them. */
function Loading() {
  return (
    <p className="sr-only" role="status">
      Loading…
    </p>
  )
}

function CardSkeleton() {
  return (
    <div className="card p-5">
      <Skeleton className="h-8 w-2/5" />
      <Skeleton className="mt-3 h-4 w-3/5" />
    </div>
  )
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="card lines relative px-5">
      <Loading />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** @param quiet beside another one that says it already */
export function PanelSkeleton({ rows = 3, className, quiet = false }: { rows?: number; className?: string; quiet?: boolean }) {
  return (
    <div className={cn('card relative space-y-4 p-5', className)}>
      {quiet ? null : <Loading />}
      <Skeleton className="h-6 w-1/3" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn('h-4', i % 2 === 0 ? 'w-full' : 'w-4/5')} />
      ))}
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <PanelSkeleton rows={6} />
      <PanelSkeleton rows={4} quiet />
    </div>
  )
}

/** While the page of somebody who is signed in is on its way. The menu stands on the left of a big screen. */
export function PageSkeleton() {
  return (
    <main className="min-h-dvh bg-page lg:pl-72">
      <div className="container-page pt-24">
        <DashboardSkeleton />
      </div>
    </main>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
      <TableSkeleton rows={6} />
    </div>
  )
}
