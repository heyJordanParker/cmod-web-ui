import { expect, test } from 'bun:test'
import { answeringIn, givenBack, mergeFromTab, outboxIn, refusedBack, type Outgoing } from '../src/shared/outbox.js'
import { Refused, Unanswered } from '../src/app/lib/api.js'
import { untilTaken } from '../src/app/lib/api.js'

const reply = (key: string, at: string): Outgoing => ({ key, at, channel: 'dent', thread: 'th_a', to: null, text: 'Ship it', from: { box: 'thread:th_a', draft: 'Ship it' } })

const browser = () => {
  const stored = new Map<string, string>()
  const storage = { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value), removeItem: (key: string) => void stored.delete(key) }
  return { stored, tab: () => outboxIn(() => storage) }
}

test('a page that opens again finds each message on its way, the oldest first', () => {
  const { stored, tab } = browser()
  tab().put(reply('second', '2026-12-25T12:01:00Z'))
  tab().put(reply('first', '2026-12-25T12:00:00Z'))
  expect(tab().read(['cmod-web-ui:draft:thread:th_a', ...stored.keys()])).toEqual([reply('first', '2026-12-25T12:00:00Z'), reply('second', '2026-12-25T12:01:00Z')])
})

test('a reply a page sends again after a refresh still names the question it answers', () => {
  const { stored, tab } = browser()
  tab().put({ ...reply('one', '2026-12-25T12:00:00Z'), answers: ['th_a-2'] })
  expect(tab().read([...stored.keys()]).map((each) => each.answers)).toEqual([['th_a-2']])
})

test('a message refused in two tabs goes back in its box once', () => {
  const { tab } = browser()
  tab().put(reply('one', '2026-12-25T12:00:00Z'))
  expect([tab().take('one'), tab().take('one')]).toEqual([true, false])
})

test('a refused message stands above what was written since', () => {
  expect(givenBack('', 'Ship it')).toBe('Ship it')
  expect(givenBack('And the docs', 'Ship it')).toBe('Ship it\n\nAnd the docs')
})

test('a message the server does not answer is sent until it does, and waits at most 16 seconds between tries', async () => {
  const waits: number[] = []
  let tries = 0
  const ask = () => ((tries += 1), tries < 8 ? Promise.reject(new Unanswered('The server did not answer.')) : Promise.resolve('th_a-1'))
  expect(await untilTaken(ask, { wait: async (ms) => void waits.push(ms) })).toBe('th_a-1')
  expect(waits).toEqual([1000, 2000, 4000, 8000, 16000, 16000, 16000])
})

test('a message the server refuses is sent once', async () => {
  let tries = 0
  const ask = () => ((tries += 1), Promise.reject(new Refused('The thread is gone.')))
  await expect(untilTaken(ask, { wait: async () => undefined })).rejects.toThrow('The thread is gone.')
  expect(tries).toBe(1)
})

test('an answer from an artifact is found again after a refresh, with all it held', () => {
  const stored = new Map<string, string>()
  const storage = { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value), removeItem: (key: string) => void stored.delete(key) }
  const sent = { key: 'one', at: '2026-12-26T05:00:00Z', artifact: 'ar_a', version: 1, on: { post: 'th_a-2' }, text: 'Picked: The flow', items: { 'pick 0 0': '1' }, draft: 'page:ar_a@1' }
  answeringIn(() => storage).put(sent)
  expect(answeringIn(() => storage).read([...stored.keys()])).toEqual([sent])
  expect(outboxIn(() => storage).read([...stored.keys()])).toEqual([])
})

test('a tab sends what another tab left on its way, and nothing it sends already', () => {
  const found = [reply('mine', '2026-12-25T12:00:00Z'), reply('theirs', '2026-12-25T12:01:00Z')]
  expect(mergeFromTab(found, new Set(['mine'])).map(({ key }) => key)).toEqual(['theirs'])
})

test('a refused message goes back in its box only in the tab that was refused first', () => {
  const draft = { text: 'and this', at: 1 }
  expect([refusedBack(draft, true, 'Ship it', 2), refusedBack(draft, false, 'Ship it', 2)]).toEqual([{ text: 'Ship it\n\nand this', at: 2 }, draft])
})
