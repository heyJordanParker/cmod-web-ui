import { type RefObject } from 'react'
import { useMemo, useLayoutEffect, useRef } from 'react'
import { type Line } from '../../../shared/tree.js'
import { type BoardThread } from '../../../shared/board.js'
import { isUnanswered } from '../../../shared/activity.js'
import { useActivity } from '../../data/activity.js'

/** The question the thread holds for the person, and the way to the answer they pressed. */
export function useHeldQuestion({ id, thread, lines, scroller }: { readonly id: string; readonly thread: BoardThread | undefined; readonly lines: readonly Line[]; readonly scroller: RefObject<HTMLDivElement | null> }) {
  const needing = useActivity().data?.find((row) => row.thread === id && isUnanswered(row))
  const asked = needing?.post.id
  const asking = useMemo(() => (thread === undefined || asked === undefined ? undefined : [thread.message, ...thread.replies].find((each) => each.id === asked)), [thread, asked])
  const answeredPost = useRef<string>(undefined)
  useLayoutEffect(() => {
    const sent = answeredPost.current === undefined ? undefined : thread?.replies.findLast((each) => each.by.actor === 'person' && each.replyTo === answeredPost.current)
    if (sent === undefined) return
    answeredPost.current = undefined
    scroller.current?.querySelector(`[data-message-id="${CSS.escape(sent.id)}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [lines])
  const answered = (post: string) => (answeredPost.current = post)
  return { needing, asking, answered }
}
