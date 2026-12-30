import { nextAt, stepOf } from '../../../shared/row-step.js'
import { isForScreen } from '../../lib/screen-keys.js'
import { useEffect } from 'react'
import { writeIn } from '../../lib/thread-box.js'
import { type Listed } from '../../lib/filters.js'

/** Esc marks the channel read, Enter writes in the open thread, and the row keys walk the stream. */
export function useBoardKeys({ stream, thread, channel, direct, markRead, open }: { readonly stream: readonly Listed[]; readonly thread: string | undefined; readonly channel: string | undefined; readonly direct: string | undefined; readonly markRead: () => void; readonly open: (id: string, isWalking: boolean) => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (!isForScreen(event)) return
      const index = stream.findIndex((each) => each.message.id === thread)
      const step = stepOf(event)
      if (event.key === 'Escape' && !event.shiftKey && thread === undefined && channel !== undefined) {
        event.preventDefault()
        markRead()
        return
      }
      if (event.key === 'Enter' && thread !== undefined && target.closest('button, a, [role=button]') === null) return event.preventDefault(), writeIn(thread)
      if (step === 0 || direct !== undefined) return
      const found = stream[nextAt(stream.length, index === -1 && step === -1 ? stream.length : index, step)]
      if (found === undefined) return
      event.preventDefault()
      open(found.message.id, true)
      document.querySelector(`[data-thread="${CSS.escape(found.message.id)}"]`)?.scrollIntoView({ block: 'nearest' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
}
