import { barParts } from '../../shared/pool-bar.js'
import { cn } from '../lib/utils.js'

const at = (share: number) => `${share * 100}%`

export function PoolBar({ used, even, className }: { readonly used: number; readonly even: number | undefined; readonly className?: string }) {
  const { fill, over, track, isNearlyEmpty } = barParts(used, even)
  return (
    <div className={cn('relative h-2 w-full overflow-hidden rounded-full bg-border', className)} title={even === undefined ? undefined : `Even pace: ${Math.round(even * 100)}%`}>
      <div className="absolute inset-y-0 left-0 bg-foreground/12" style={{ width: at(track) }} />
      <div className={cn('absolute inset-y-0 left-0', isNearlyEmpty ? 'bg-destructive' : 'bg-primary')} style={{ width: at(fill) }} />
      <div className={cn('absolute inset-y-0', isNearlyEmpty ? 'bg-destructive/60' : 'bg-warning')} style={{ left: at(fill), width: at(over) }} />
    </div>
  )
}
