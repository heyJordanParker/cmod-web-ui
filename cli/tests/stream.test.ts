import { afterAll, expect, test } from 'bun:test'
import { followStream } from '../src/app/lib/stream.js'
import { threadsSchema } from '../src/shared/board.js'

/** What a browser does: it closes the source for good when the answer is an error. */
class BrowserSource {
  static readonly CLOSED = 2
  static readonly answers: ('error' | 'open')[] = []
  static opened = 0
  readyState = 0
  onopen: (() => void) | null = null
  onerror: (() => void) | null = null
  onmessage: ((message: { data: string }) => void) | null = null
  constructor() {
    BrowserSource.opened += 1
    const answer = BrowserSource.answers.shift()
    queueMicrotask(() => {
      if (answer === 'open') return this.onopen?.()
      this.readyState = BrowserSource.CLOSED
      this.onerror?.()
    })
  }
}

const before = globalThis.EventSource
globalThis.EventSource = BrowserSource as unknown as typeof EventSource
afterAll(() => void (globalThis.EventSource = before))

test('a page whose server answers with an error follows it again until it is back', async () => {
  BrowserSource.answers.push('error', 'error', 'open')
  const states: string[] = []
  await new Promise<void>((back) => followStream('/api/events', { onOpen: () => (states.push('live'), back()), onLost: () => states.push('lost'), onMessage: () => undefined }, 0))
  expect(states).toEqual(['lost', 'lost', 'live'])
  expect(BrowserSource.opened).toBe(3)
})

test('a list still opens while a computer is not reached', () => {
  expect(threadsSchema.parse({ threads: [], older: null, unreached: [{ device: 'devbox', asOf: null }] }).unreached).toEqual(['devbox'])
})
