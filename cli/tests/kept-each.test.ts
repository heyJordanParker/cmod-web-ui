import { expect, test } from 'bun:test'
import { openKept, unkept, type KeptAnswer } from '../src/app/lib/kept.js'

const answer = (queryHash: string, dataUpdatedAt: number, isInvalidated = false) => ({ queryHash, queryKey: [queryHash], state: { data: queryHash, dataUpdatedAt, isInvalidated, status: 'success' } }) as unknown as KeptAnswer['answer']

test('only the answers that changed since they were stored are stored again', () => {
  const stored = new Map([['thread a', '100 false'], ['thread b', '100 false'], ['thread c', '100 false']])
  const now = [answer('thread a', 100), answer('thread b', 250), answer('thread c', 100, true), answer('thread d', 300)]
  expect(unkept(now, stored).map(({ queryHash }) => queryHash)).toEqual(['thread b', 'thread c', 'thread d'])
})

test('a page opens with the answers of its own version, and drops the ones that are too old', () => {
  const kept = (version: string, at: number): KeptAnswer => ({ version, answer: answer('thread', at) })
  const { answers, old } = openKept([['fresh', kept('1', 500)], ['past its day', kept('1', 99)], ['of another version', kept('0', 500)]], '1', 100)
  expect(answers.map(({ state }) => state.dataUpdatedAt)).toEqual([500])
  expect(old).toEqual(['past its day', 'of another version'])
})
