import type { BoardMessage } from '../../shared/board.js'
import { withQuote } from '../../shared/quotes.js'
import { useDrafts } from './drafts.js'
import { sourceOf } from './quoted.js'

/** Puts a whole message in a box on the screen, with the cursor under it. */
export function quoteIn(key: string, post: BoardMessage, author: string): void {
  const { drafts, write } = useDrafts.getState()
  write(key, withQuote(drafts[key]?.text ?? '', sourceOf(post, author)))
  const box = document.querySelector<HTMLElement>(`[data-draft="${CSS.escape(key)}"] [contenteditable]`)
  box?.focus({ preventScroll: true })
  requestAnimationFrame(() => {
    const last = box?.lastElementChild
    if (last == null) return
    window.getSelection()?.collapse(last, last.childNodes.length)
    last.scrollIntoView({ block: 'nearest' })
  })
}

