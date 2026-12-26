import { afterEach, expect, test } from 'bun:test'
import { outboxIn, type Outgoing } from '../src/shared/outbox.js'

const stored = new Map<string, string>()
const browserStorage = { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value), removeItem: (key: string) => void stored.delete(key) }
const { fetch } = globalThis
const page = new EventTarget()
Object.assign(globalThis, { window: page, localStorage: browserStorage })

afterEach(() => {
  stored.clear()
  Object.assign(globalThis, { fetch })
})

const { followTabs } = await import('../src/app/lib/send.js')
const { drawn } = await import('../src/app/lib/pending.js')
const { draftText } = await import('../src/app/lib/drafts.js')
followTabs()

const thread = { message: { id: 'th_a' }, replies: [], unread: [], statuses: [] }
const shown = () => drawn(['board', 'thread', 'th_a'], thread).replies.map(({ text }: { readonly text: string }) => text)

/** What this tab hears once another one put a message on its way. */
function sentElsewhere(outgoing: Outgoing): void {
  outboxIn(() => browserStorage).put(outgoing)
  const [key, newValue] = [...stored].find(([each]) => each.includes(outgoing.key))!
  page.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }))
}

const reply: Outgoing = { key: 'one', at: '2026-12-26T21:43:00Z', channel: 'dent', thread: 'th_a', to: null, text: 'My long answer', from: { box: 'thread:th_a', draft: 'My long answer' } }

test('a message another tab sends stands in its thread here too, and goes back in the box here when it is refused', async () => {
  const refusal = Promise.withResolvers<Response>()
  Object.assign(globalThis, { fetch: () => refusal.promise })
  sentElsewhere(reply)
  expect(shown()).toEqual(['My long answer'])
  refusal.resolve(Response.json({ error: 'The thread is gone.' }, { status: 400 }))
  await Bun.sleep(0)
  while (shown().length > 0) await Bun.sleep(1)
  expect(draftText('thread:th_a')).toBe('My long answer')
})
