import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../lib/utils.js'

const edge = 8

export type SelectedAt = { readonly isTouch: boolean; readonly left: number; readonly top: number; readonly bottom: number }

/** The actions on selected text, over the selection. On a phone they stand under it, clear of the system's own menu. */
export function SelectionBar({ at, label, role = 'toolbar', align = 'center', className, onAway, children }: { readonly at: SelectedAt; readonly label: string; readonly role?: 'toolbar' | 'menu'; readonly align?: 'start' | 'center'; readonly className?: string; readonly onAway?: () => void; readonly children: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = bar.current
    if (element === null) return
    const { offsetWidth: width, offsetHeight: height } = element
    const above = at.top - height - 6
    const under = at.bottom + (at.isTouch ? 26 : 6)
    const seen = window.visualViewport
    const most = (seen === null ? innerHeight : seen.offsetTop + seen.height) - height - edge
    const top = at.isTouch ? Math.min(under, most) : above >= edge ? above : Math.min(under, most)
    element.style.translate = `${Math.round(Math.max(edge, Math.min(at.left - (align === 'center' ? width / 2 : 0), innerWidth - width - edge)))}px ${Math.round(top)}px`
  }, [at, align])
  const away = useRef(onAway)
  away.current = onAway
  useEffect(() => {
    const leave = (event: Event) => {
      if (away.current === undefined || (event instanceof KeyboardEvent && event.key !== 'Escape') || (event.target instanceof Element && event.type === 'pointerdown' && event.target.closest('[data-quote-bar], .format-row') !== null)) return
      if (event instanceof KeyboardEvent) (event.preventDefault(), event.stopPropagation())
      away.current()
    }
    document.addEventListener('pointerdown', leave, true)
    document.addEventListener('keydown', leave, true)
    return () => {
      document.removeEventListener('pointerdown', leave, true)
      document.removeEventListener('keydown', leave, true)
    }
  }, [])
  return createPortal(
    <div ref={bar} data-quote-bar role={role} aria-label={label} className={cn('quote-bar', className)} onPointerDown={(event) => event.target instanceof HTMLInputElement || event.preventDefault()}>
      {children}
    </div>,
    document.body,
  )
}
