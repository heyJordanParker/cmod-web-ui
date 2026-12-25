import { describe, expect, test } from 'bun:test'
import { ahead, draftsIn, taken, withDraft } from '../src/shared/drafts.js'

describe('drafts', () => {
  test('keeps two keys apart', () => {
    const drafts = withDraft(withDraft({}, 'thread:a', { text: 'first', at: 1 }), 'channel:cmod', { text: 'second', at: 2 })
    expect(drafts).toEqual({ 'thread:a': { text: 'first', at: 1 }, 'channel:cmod': { text: 'second', at: 2 } })
  })

  test('takes a server copy only when it is newer', () => {
    const local = { 'thread:a': { text: 'typed here', at: 20 }, 'thread:b': { text: 'old', at: 5 } }
    const remote = { 'thread:a': { text: 'older elsewhere', at: 10 }, 'thread:b': { text: 'newer elsewhere', at: 30 }, 'thread:c': { text: 'only elsewhere', at: 7 } }
    expect(taken(local, remote)).toEqual({ 'thread:a': { text: 'typed here', at: 20 }, 'thread:b': { text: 'newer elsewhere', at: 30 }, 'thread:c': { text: 'only elsewhere', at: 7 } })
  })

  test('a sent draft, stored empty with its time, clears every other page that holds it', () => {
    expect(taken({ 'thread:a': { text: 'half written', at: 20 } }, { 'thread:a': { text: '', at: 25 } })).toEqual({ 'thread:a': { text: '', at: 25 } })
  })

  test('a page that closed before it told the server brings only what the others lack', () => {
    const remote = { 'session:a': { text: '/nope', at: 20, back: 7 }, 'session:b': { text: '/nope', at: 20, back: 8 }, 'thread:c': { text: 'same', at: 5 } }
    const local = { 'session:a': { text: '', at: 25, done: [7] }, 'session:b': { text: '/nope', at: 20, back: 8, done: [8] }, 'thread:c': { text: 'same', at: 5 }, 'thread:d': { text: 'new', at: 1 } }
    expect(Object.keys(ahead(local, remote))).toEqual(['session:a', 'session:b', 'thread:d'])
  })

  test('a second tab with an older text never writes over what the first one typed', () => {
    const stored = new Map<string, string>()
    const storage = { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value) }
    const [first, second] = [draftsIn(() => storage), draftsIn(() => storage)]
    first.keep('thread:a', { text: 'the whole reply', at: 20 })
    second.keep('thread:a', { text: 'the wh', at: 10 })
    second.keep('thread:b', { text: 'another one', at: 30 })
    expect(first.read([...stored.keys()])).toEqual({ 'thread:a': { text: 'the whole reply', at: 20 }, 'thread:b': { text: 'another one', at: 30 } })
  })
})
