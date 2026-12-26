import { barParts, paceOf, type Pace } from '../../shared/pool-bar.js'
import { cn } from '../lib/utils.js'

const at = (share: number) => `${share * 100}%`

const colors: Readonly<Record<Pace, { readonly text: string; readonly bar: string }>> = {
  under: { text: 'text-working', bar: 'bg-working' },
  even: { text: 'text-muted-foreground', bar: 'bg-muted-foreground' },
  over: { text: 'text-warning', bar: 'bg-warning' },
  'far over': { text: 'text-destructive', bar: 'bg-destructive' },
}

export const paceColor = (ahead: number) => colors[paceOf(ahead)].text

/** A week's usage: blue up to an even pace, and the part beyond it in the color of `pace`, how fast it is spent now. Without one, that part is yellow. */
export function PoolBar({ used, even, pace, className }: { readonly used: number; readonly even: number | undefined; readonly pace?: number | undefined; readonly className?: string }) {
  const { fill, over, track, isNearlyEmpty } = barParts(used, even)
  return (
    <div className={cn('relative h-2 w-full overflow-hidden rounded-full bg-border', className)} title={even === undefined ? undefined : `Even pace: ${Math.round(even * 100)}%`}>
      <div className="absolute inset-y-0 left-0 bg-foreground/12" style={{ width: at(track) }} />
      <div className={cn('absolute inset-y-0 left-0', isNearlyEmpty ? 'bg-destructive' : 'bg-primary')} style={{ width: at(fill) }} />
      <div className={cn('absolute inset-y-0', isNearlyEmpty ? 'bg-destructive/60' : pace === undefined ? 'bg-warning' : colors[paceOf(pace)].bar)} style={{ left: at(fill), width: at(over) }} />
    </div>
  )
}
