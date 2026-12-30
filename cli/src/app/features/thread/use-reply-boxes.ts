import { type RefObject, type Dispatch, type SetStateAction } from 'react'
import { useCallback } from 'react'
import { useDrafts } from '../../lib/drafts.js'
import { flushSync } from 'react-dom'
import { withQuote } from '../../../shared/quotes.js'
import { replyIn } from '../../lib/thread-box.js'

/** The boxes of a thread: the one under a post, and the one at its end. */
export function useReplyBoxes({ id, answering, setAnswering, scroller, stay }: { readonly id: string; readonly answering: string | undefined; readonly setAnswering: Dispatch<SetStateAction<string | undefined>>; readonly scroller: RefObject<HTMLDivElement | null>; readonly stay: () => void }) {
  const answer = useCallback((post: string | undefined) => (stay(), setAnswering(post)), [stay])
  /** The box under a post, once it is open. */
  const boxUnder = (post: string) => scroller.current?.querySelector<HTMLElement>(`[data-draft="${CSS.escape(`reply:${post}`)}"]`)
  /** Opens the box under a post, and shows it with the cursor in it, also when it was open already. */
  const replyUnder = useCallback(
    (post: string) => {
      flushSync(() => answer(post))
      const box = boxUnder(post)
      box?.scrollIntoView({ block: 'nearest' })
      box?.querySelector<HTMLElement>('[contenteditable]')?.focus({ preventScroll: true })
    },
    [answer],
  )
  /** Opens the box of a refused reply again, unless another reply is being written. */
  const reopen = (post: string) => {
    flushSync(() => (stay(), setAnswering((open) => open ?? post)))
    boxUnder(post)?.scrollIntoView({ block: 'nearest' })
  }
  /** A reply to the first post is written in the box at the end. */
  const writeAtEnd = useCallback(() => (flushSync(() => answer(undefined)), replyIn(id)), [answer, id])
  /** Writes in the box being written in, or in a new one under the post. The box at the end answers the thread's first post. */
  const writeUnder = useCallback(
    (post: string, change: (draft: string) => string) => {
      const { drafts, write } = useDrafts.getState()
      const open = answering ?? (post === id || (drafts[`thread:${id}`]?.text ?? '').trim() !== '' ? undefined : post)
      const key = open === undefined ? `thread:${id}` : `reply:${open}`
      const box = () => document.querySelector<HTMLElement>(`[data-draft="${CSS.escape(key)}"] [contenteditable]`)
      const next = change(drafts[key]?.text ?? '')
      stay()
      flushSync(() => {
        write(key, next)
        if (open !== answering) answer(open)
      })
      box()?.focus({ preventScroll: true })
      requestAnimationFrame(() => {
        const last = box()?.lastElementChild
        if (last == null) return
        window.getSelection()?.collapse(last, last.childNodes.length)
        last.scrollIntoView({ block: 'nearest' })
      })
    },
    [answering, id, answer, stay],
  )
  const quote = useCallback((post: string, text: string) => writeUnder(post, (draft) => withQuote(draft, text)), [writeUnder])
  return { answer, replyUnder, reopen, writeAtEnd, quote }
}
