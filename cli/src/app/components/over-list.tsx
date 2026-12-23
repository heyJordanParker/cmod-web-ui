import type { ReactNode } from 'react'
import { useScreenMotion } from '../lib/screen-motion.js'
import { cn } from '../lib/utils.js'

type Start = (next: string | undefined) => void

/** A list, and the page of one of its rows: over the list on a phone, as a thread is, and in its place on a wider screen. */
export function OverList({ open, list, page }: { readonly open: string | undefined; readonly list: (start: Start) => ReactNode; readonly page: (shown: string, start: Start) => ReactNode }) {
  const { shown, start, under, move } = useScreenMotion(open)
  return (
    <div className="relative h-full overflow-hidden">
      <div className={cn('h-full overflow-y-auto', shown !== undefined && 'lg:hidden', under)}>{list(start)}</div>
      {shown !== undefined && (
        <div onAnimationEnd={(event) => event.target === event.currentTarget && move.onEnd()} className={cn('h-full overflow-y-auto bg-background max-lg:absolute max-lg:inset-0 max-lg:z-10', move.to !== undefined && `screen-over-${move.to}`)}>
          {page(shown, start)}
        </div>
      )}
    </div>
  )
}
