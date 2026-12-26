import { ChevronRight } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '../lib/utils.js'

/** The arrow of everything that folds: to the right while it is folded, and down while it is open. */
export const FoldArrow = ({ isOpen, className }: { readonly isOpen: boolean; readonly className?: string }) => <ChevronRight aria-hidden className={cn('size-3.5 shrink-0 text-muted-foreground/70 transition-transform', isOpen && 'rotate-90', className)} />

/** The row that folds and opens what stands under it. */
export function Fold({ isOpen, arrow = 'start', arrowClass, children, ...button }: ComponentProps<'button'> & { readonly isOpen: boolean; readonly arrow?: 'start' | 'end' | 'none'; readonly arrowClass?: string }) {
  const drawn = <FoldArrow isOpen={isOpen} className={arrowClass} />
  return (
    <button type="button" aria-expanded={isOpen} {...button}>
      {arrow === 'start' && drawn}
      {children}
      {arrow === 'end' && drawn}
    </button>
  )
}
