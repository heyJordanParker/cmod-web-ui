import { Paperclip } from 'lucide-react'
import { useDrop } from '../../lib/drop.js'

const dropWords = { attach: 'Drop files to attach', message: 'Drop to start a new message', session: 'Drop to start a new session' } as const

/** T3 Code's overlay over the part of the page whose box takes a dragged file. */
export function DropOverlay() {
  const over = useDrop((state) => state.over)
  if (over === null) return null
  const { left, top, width, height } = over.area.getBoundingClientRect()
  return (
    <div data-drop-overlay style={{ left, top, width, height }} className="pointer-events-none fixed z-[100] p-2">
      <div className="flex size-full items-center justify-center rounded-2xl border-2 border-dashed border-primary/60 bg-primary/[0.035]">
        <div role="status" className="flex items-center gap-2 rounded-full border border-primary/25 bg-background/95 px-4 py-2.5 text-sm font-medium text-foreground shadow-lg">
          <Paperclip className="size-4 text-primary" aria-hidden="true" />
          {dropWords[over.words]}
        </div>
      </div>
    </div>
  )
}
