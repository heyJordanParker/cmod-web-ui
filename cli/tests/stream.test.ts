import { afterEach, beforeEach, expect, jest, test } from 'bun:test'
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
  addEventListener() {}
  close() {
    this.readyState = BrowserSource.CLOSED
  }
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
beforeEach(() => {
  jest.useFakeTimers()
  BrowserSource.opened = 0
  globalThis.EventSource = BrowserSource as unknown as typeof EventSource
})
afterEach(() => {
  jest.useRealTimers()
  globalThis.EventSource = before
})

/** Lets a number of seconds pass, with the answers that come in them. */
async function pass(seconds: number): Promise<void> {
  for (let each = 0; each < seconds; each += 1) {
    await Promise.resolve()
    jest.advanceTimersByTime(1000)
    await Promise.resolve()
  }
}


const followed = () => {
  const states: string[] = []
  followStream('/api/events', { onOpen: () => states.push('live'), onLost: () => states.push('lost'), onMessage: () => undefined })
  return states
}

test('a page whose server answers with an error follows it again until it is back', async () => {
  BrowserSource.answers.push('error', 'error', 'open')
  const states = followed()
  await pass(5)
  expect(states).toEqual(['lost', 'lost', 'live'])
  expect(BrowserSource.opened).toBe(3)
})

test('a page whose line went silent says it is lost and opens it again', async () => {
  BrowserSource.answers.push('open', 'open')
  const states = followed()
  await pass(30)
  expect(states).toEqual(['live'])
  await pass(10)
  expect(states).toEqual(['live', 'lost', 'live'])
})

test('a list still opens while a computer is not reached', () => {
  expect(threadsSchema.parse({ threads: [], older: null, unreached: [{ device: 'devbox', asOf: null }] }).unreached).toEqual(['devbox'])
})
