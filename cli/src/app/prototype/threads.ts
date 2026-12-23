/** A made-up thread for the prototype. Nothing here reaches the Board. */
import type { BoardMessage } from '../../shared/board.js'
import { queryClient } from '../lib/query.js'

export const tryThread = 'th_try_quote'

const post = (id: string, minutes: number, text: string, replyTo: string | null = null, isPerson = false): BoardMessage => ({
  id, channel: 'dent', text, re: id === tryThread ? null : tryThread, replyTo, thread: tryThread, labels: {}, reactions: {}, createdAt: new Date(Date.now() - minutes * 60_000).toISOString(), editedAt: null, deleted: false, attachments: [],
  author: isPerson ? { kind: 'person', handle: 'jordan', name: 'jordan' } : { kind: 'agent', handle: 'ag_try_dent', name: 'dent' }, by: { actor: isPerson ? 'person' : 'person+ag_try_dent' }, references: [],
})

const first = post(tryThread, 42, `# A patient cancels a visit from the reminder

Patients call the desk to cancel, because the reminder has no way to do it. The desk took 31 of those calls last week.

## What the patient gets

The reminder will have one button, **Cancel this visit**. It opens a page with the visit on it and asks once.

- A visit more than 24 hours away is canceled at once.
- A visit within 24 hours shows the late fee first, and the patient confirms it.
- A visit already canceled says so, and offers a new time.

## What the desk gets

The visit turns grey in the calendar with the reason the patient picked. The time opens for others right away.

> [!NOTE] The late fee stays what each practice set. Nothing about it changes here.

| Practice | Late fee | Calls last week |
| --- | --- | --- |
| Harbor | $40 | 12 |
| Mill Road | $25 | 19 |`)

const replies = () => [
  post(`${tryThread}-1`, 20, `The page works for the three cases. Two things I decided on the way:

1. The reminder text says "Cancel this visit" and not "Manage", because managing also means moving it, and that is not built.
2. A patient with two visits that day sees both, and cancels one at a time.

The desk gets no sound for a cancellation. It shows in the calendar, and the day's list counts it.`),
]

let sent: BoardMessage[] = []

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })

export function startOver(): void {
  sent = []
  void queryClient.invalidateQueries({ queryKey: ['board', 'thread', tryThread] })
}

const real = window.fetch.bind(window)
window.fetch = Object.assign(async (input: RequestInfo | URL, init?: RequestInit) => {
  const { pathname } = new URL(input instanceof Request ? input.url : String(input), location.href)
  const method = init?.method ?? 'GET'
  if (method === 'PUT' && pathname.endsWith('/drafts')) return json({ ok: true })
  if (!pathname.includes(tryThread)) return method === 'GET' ? real(input, init) : new Response(JSON.stringify({ error: 'This is the prototype. It sends nothing.' }), { status: 400, headers: { 'content-type': 'application/json' } })
  if (method === 'POST' && pathname.endsWith('/replies')) {
    const { text } = JSON.parse(String(init?.body)) as { text: string }
    const to = /threads\/([^/]+)\/replies/.exec(pathname)?.[1]
    await new Promise((done) => setTimeout(done, 150))
    const reply = post(`${tryThread}-${sent.length + 10}`, 0, text, to === undefined || to === tryThread ? null : to, true)
    sent = [...sent, reply]
    setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['board', 'thread', tryThread] }), 50)
    return json(reply)
  }
  if (method !== 'GET') return json({ ok: true })
  return json({ thread: { message: first, replies: [...replies(), ...sent], statuses: [], unread: [] }, linked: {}, sizes: {} })
}, { preconnect: () => undefined })
