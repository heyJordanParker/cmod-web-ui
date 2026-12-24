import { Ellipsis, Quote } from 'lucide-react'
import { useSelected } from '../lib/selected.js'
import { SelectionBar } from './selection-bar.js'

/** What a person does with the text they selected in a post, beside the selection. */
export function QuoteBar({ post, onQuote, onMore }: { readonly post: string; readonly onQuote: (text: string) => void; readonly onMore: (() => void) | undefined }) {
  const selected = useSelected((state) => (state.selected?.post === post ? state.selected : null))
  if (selected === null) return null
  const then = (does: () => void) => () => {
    window.getSelection()?.removeAllRanges()
    useSelected.setState({ selected: null })
    does()
  }
  return (
    <SelectionBar at={selected} label="Selected text">
      <button type="button" className="quote-bar__button" onClick={then(() => onQuote(selected.text))}>
        <Quote /> Quote
      </button>
      {selected.isTouch && onMore !== undefined && (
        <button type="button" className="quote-bar__button" aria-label="Message actions" onClick={then(onMore)}>
          <Ellipsis />
        </button>
      )}
    </SelectionBar>
  )
}
