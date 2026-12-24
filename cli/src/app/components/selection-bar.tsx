import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const edge = 8

export type SelectedAt = { readonly isTouch: boolean; readonly left: number; readonly top: number; readonly bottom: number }

/** The actions on selected text, over the selection. On a phone they stand under it, clear of the system's own menu. */
export function SelectionBar({ at, label, children }: { readonly at: SelectedAt; readonly label: string; readonly children: ReactNode }) {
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
    element.style.translate = `${Math.round(Math.max(edge, Math.min(at.left - width / 2, innerWidth - width - edge)))}px ${Math.round(top)}px`
  }, [at])
  return createPortal(
    <div ref={bar} data-quote-bar role="toolbar" aria-label={label} className="quote-bar" onPointerDown={(event) => event.preventDefault()}>
      {children}
    </div>,
    document.body,
  )
}
