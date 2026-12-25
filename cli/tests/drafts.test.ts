import { describe, expect, test } from 'bun:test'
import { arrived, taken, withDraft } from '../src/shared/drafts.js'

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

  test('a page that missed another device gets its answers back with its own', () => {
    const page = (mac: string, phone: string) => JSON.stringify({ mac, phone })
    const sent = { text: page('typed', ''), at: 30, before: page('', '') }
    const held = arrived({ text: page('', 'written there'), at: 20 }, sent)
    expect(taken({ 'page:a': sent }, { 'page:a': held }, null)['page:a']?.text).toBe(page('typed', 'written there'))
    expect(arrived({ text: 'half written', at: 20 }, { text: '', at: 30 })).toEqual({ text: '', at: 30 })
  })
})
