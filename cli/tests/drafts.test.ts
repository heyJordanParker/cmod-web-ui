import { describe, expect, test } from 'bun:test'
import { draftsIn, taken, withDraft } from '../src/shared/drafts.js'

describe('drafts', () => {
  test('keeps two keys apart', () => {
    const drafts = withDraft(withDraft({}, 'thread:a', { text: 'first', at: 1 }), 'channel:cmod', { text: 'second', at: 2 })
    expect(drafts).toEqual({ 'thread:a': { text: 'first', at: 1 }, 'channel:cmod': { text: 'second', at: 2 } })
  })

  test('takes a server copy only when it is newer', () => {
    const local = { 'thread:a': { text: 'typed here', at: 20 }, 'thread:b': { text: 'old', at: 5 } }
    const remote = { 'thread:a': { text: 'older elsewhere', at: 10 }, 'thread:b': { text: 'newer elsewhere', at: 30 }, 'thread:c': { text: 'only elsewhere', at: 7 } }
    expect(taken(local, remote, null)).toEqual({ 'thread:a': { text: 'typed here', at: 20 }, 'thread:b': { text: 'newer elsewhere', at: 30 }, 'thread:c': { text: 'only elsewhere', at: 7 } })
  })

  test('keeps the focused box when a newer copy arrives', () => {
    const local = { 'thread:a': { text: 'typing now', at: 20 } }
    expect(taken(local, { 'thread:a': { text: 'from the phone', at: 40 } }, 'thread:a')).toEqual(local)
  })

  test('a sent draft, stored empty with its time, clears the other device', () => {
    expect(taken({ 'thread:a': { text: 'half written', at: 20 } }, { 'thread:a': { text: '', at: 25 } }, null)).toEqual({ 'thread:a': { text: '', at: 25 } })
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
