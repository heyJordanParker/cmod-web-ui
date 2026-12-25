import { useEffect, useState } from 'react'
import type { ActivityItem } from '../../shared/board.js'
import { setSettings, startOver, unreadDirects, useDms, type Settings } from '../lib/dms.js'
import { change } from '../lib/pending.js'
import { queries } from '../lib/query.js'

const choices: { readonly [Key in keyof Settings]: { readonly name: string; readonly values: readonly Settings[Key][] } } = {
  answers: { name: 'A new answer shows as', values: ['the name turns white', 'the name turns white, and a row in Activity'] },
  place: { name: 'Direct messages stand', values: ['under Activity', 'under the channels'] },
}

let rows: readonly ActivityItem[] = []
let isDrawing = false

/** The prototype's open choices. */
export function PrototypeControls() {
  const state = useDms()
  const [isOpen, setOpen] = useState(false)
  const [isCopied, setCopied] = useState(false)
  useEffect(() => {
    rows = state.settings.answers === 'the name turns white' ? [] : unreadDirects(state).flatMap((direct) => {
      const post = state.posts.filter((each) => each.channel === direct.channel && each.by.actor !== 'person').at(-1)
      return post === undefined ? [] : [{ thread: post.thread, first: post, post, why: 'follow', label: null, since: null, isUnread: true, isAnswered: false, snoozed: null, saved: null, cleared: null, at: post.createdAt } as ActivityItem]
    })
    if (isDrawing) return void import('../lib/pending.js').then(({ redraw }) => redraw())
    isDrawing = true
    void change({ lane: 'prototype', draws: [{ key: queries.activity().queryKey, draw: (held: readonly ActivityItem[]) => (rows.length === 0 ? held : [...held, ...rows]) }], send: () => new Promise(() => undefined) })
  }, [state])
  return (
    <div className="fixed right-3 bottom-40 z-40 flex flex-col items-end gap-2">
      {isOpen && (
        <div className="flex w-72 flex-col gap-3 rounded-xl border border-border bg-popover p-3 text-[13px] shadow-2xl">
          <p className="text-muted-foreground">Direct messages here stay in this browser. No agent gets them.</p>
          {(Object.keys(choices) as (keyof Settings)[]).map((key) => (
            <label key={key} className="flex flex-col gap-1">
              {choices[key].name}
              <select value={state.settings[key]} onChange={(event) => setSettings({ ...state.settings, [key]: event.target.value })} className="rounded-md border border-border bg-card px-2 py-1.5">
                {choices[key].values.map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          ))}
          <div className="flex gap-2">
            <button type="button" onClick={() => void navigator.clipboard.writeText(JSON.stringify(state.settings, null, 2)).then(() => setCopied(true))} className="flex-1 rounded-md bg-primary px-2 py-1.5 font-medium text-primary-foreground">{isCopied ? 'Copied' : 'Copy settings'}</button>
            <button type="button" onClick={startOver} className="rounded-md border border-border px-2 py-1.5">Start over</button>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!isOpen)} className="rounded-full border border-border bg-popover px-3 py-1.5 text-xs font-medium shadow-lg">Prototype</button>
    </div>
  )
}
