import { useEffect, useState } from 'react'
import type { ActivityItem } from '../../shared/board.js'
import { directRows, startOver, useDms } from '../lib/dms.js'
import { change } from '../lib/pending.js'
import { queries } from '../lib/query.js'

let rows: readonly ActivityItem[] = []
let isDrawing = false

/** Says what the prototype does not do, and puts the messages kept in this browser in Activity. */
export function PrototypeControls() {
  const state = useDms()
  const [isOpen, setOpen] = useState(false)
  useEffect(() => {
    rows = directRows(state)
    if (isDrawing) return void import('../lib/pending.js').then(({ redraw }) => redraw())
    isDrawing = true
    void change({ lane: 'prototype', draws: [{ key: queries.activity().queryKey, draw: (held: readonly ActivityItem[]) => (rows.length === 0 ? held : [...held, ...rows]) }], send: () => new Promise(() => undefined) })
  }, [state])
  return (
    <div className="fixed right-3 bottom-40 z-40 flex flex-col items-end gap-2">
      {isOpen && (
        <div className="flex w-72 flex-col gap-3 rounded-xl border border-border bg-popover p-3 text-[13px] shadow-2xl">
          <p className="text-muted-foreground">Direct messages here stay in this browser. No agent gets them. A message that ends with a question mark gets an answer, and any other gets a thread and then a report. cmod-web-ui asks you something here. A message with the word tab or icon answers it, and any other leaves it open.</p>
          <button type="button" onClick={startOver} className="rounded-md border border-border px-2 py-1.5">Start over</button>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!isOpen)} className="rounded-full border border-border bg-popover px-3 py-1.5 text-xs font-medium shadow-lg">Prototype</button>
    </div>
  )
}
