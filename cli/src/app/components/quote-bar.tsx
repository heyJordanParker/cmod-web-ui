import { Ellipsis, Quote } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useSelected } from '../lib/selected.js'

const edge = 8

/** What a person does with the text they selected in a post, beside the selection. On a phone it stands under it, clear of the system's own menu. */
export function QuoteBar({ post, onQuote, onMore }: { readonly post: string; readonly onQuote: (text: string) => void; readonly onMore: (() => void) | undefined }) {
  const selected = useSelected((state) => (state.selected?.post === post ? state.selected : null))
  const bar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = bar.current
    if (element === null || selected === null) return
    const { offsetWidth: width, offsetHeight: height } = element
    const above = selected.top - height - 6
    const under = selected.bottom + (selected.isTouch ? 26 : 6)
    const seen = window.visualViewport
    const most = (seen === null ? innerHeight : seen.offsetTop + seen.height) - height - edge
    const top = selected.isTouch ? Math.min(under, most) : above >= edge ? above : Math.min(under, most)
    element.style.translate = `${Math.round(Math.max(edge, Math.min(selected.left - width / 2, innerWidth - width - edge)))}px ${Math.round(top)}px`
  }, [selected])
  if (selected === null) return null
  const then = (does: () => void) => () => {
    window.getSelection()?.removeAllRanges()
    useSelected.setState({ selected: null })
    does()
  }
  return createPortal(
    <div ref={bar} data-quote-bar role="toolbar" aria-label="Selected text" className="quote-bar" onPointerDown={(event) => event.preventDefault()}>
      <button type="button" className="quote-bar__button" onClick={then(() => onQuote(selected.text))}>
        <Quote /> Quote
      </button>
      {selected.isTouch && onMore !== undefined && (
        <button type="button" className="quote-bar__button" aria-label="Message actions" onClick={then(onMore)}>
          <Ellipsis />
        </button>
      )}
    </div>,
    document.body,
  )
}
