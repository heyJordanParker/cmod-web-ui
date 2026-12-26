import { barParts, paceOf, paceText, type Pace } from '../../shared/pool-bar.js'
import { cn } from '../lib/utils.js'

const at = (share: number) => `${share * 100}%`

const colors: Readonly<Record<Pace, { readonly text: string; readonly bar: string }>> = {
  under: { text: 'text-working', bar: 'bg-primary' },
  even: { text: 'text-muted-foreground', bar: 'bg-primary' },
  over: { text: 'text-warning', bar: 'bg-warning' },
  'far over': { text: 'text-destructive', bar: 'bg-destructive' },
}

export const paceColor = (ahead: number) => colors[paceOf(ahead)].text

/** A week's usage: blue up to an even pace, and the part beyond it in the color of the words that say how far ahead of it the week is. */
export function PoolBar({ used, even, className }: { readonly used: number; readonly even: number | undefined; readonly className?: string }) {
  const { fill, over, track, isNearlyEmpty } = barParts(used, even)
  return (
    <div className={cn('relative h-2 w-full overflow-hidden rounded-full bg-border', className)} title={even === undefined ? undefined : `Even pace: ${Math.round(even * 100)}%`}>
      <div className="absolute inset-y-0 left-0 bg-foreground/12" style={{ width: at(track) }} />
      <div className={cn('absolute inset-y-0 left-0', isNearlyEmpty ? 'bg-destructive' : 'bg-primary')} style={{ width: at(fill) }} />
      <div className={cn('absolute inset-y-0', isNearlyEmpty ? 'bg-destructive/60' : even !== undefined && colors[paceOf(used - even)].bar)} style={{ left: at(fill), width: at(over) }} />
    </div>
  )
}

/** The pool's two paces: how far the week is ahead of an even spend, as its bar shows, and how fast the agents spend now. */
export function PoolPace({ pool: { used, even, pace } }: { readonly pool: { readonly used: number; readonly even?: number | undefined; readonly pace?: number | undefined } }) {
  const week = even === undefined ? undefined : used - even
  return (
    <>
      {week !== undefined && <span className={paceColor(week)}>{paceText(week)} this week</span>}
      {week !== undefined && pace !== undefined && ' · '}
      {pace !== undefined && <span className={paceColor(pace)}>{paceText(pace)} now</span>}
    </>
  )
}
