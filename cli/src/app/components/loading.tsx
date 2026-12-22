import { cn } from '../lib/utils.js'
import { Skeleton } from './ui/skeleton.js'

const widths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-3/5']

/** The outline of what a read brings, in its place. It shows only when the read takes long enough to notice. */
export function Loading({ rows = 4, shape = 'lines', className }: { readonly rows?: number; readonly shape?: 'lines' | 'posts'; readonly className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('loading flex w-full flex-col', shape === 'posts' ? 'gap-6 px-4 py-4 md:px-5' : 'gap-3 py-1', className)}>
      {Array.from({ length: rows }, (_, row) =>
        shape === 'posts' ? (
          <div key={row} className="flex gap-3">
            <Skeleton shape="card" className="size-8 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className={cn('h-3.5', widths[row % widths.length])} />
              <Skeleton className="h-3 w-11/12" />
            </div>
          </div>
        ) : (
          <Skeleton key={row} className={cn('h-3.5', widths[row % widths.length])} />
        ),
      )}
    </div>
  )
}
