import { describe, expect, test } from 'bun:test'
import { ahead, arrived, bothAnswers, closed, draftsIn, edited, keptInTab, openText, taken, withDraft } from '../src/shared/drafts.js'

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

  test('an edit stands open on every device, also with no text left, until it is saved or canceled', () => {
    const begun = edited(undefined, 'half an edit', 10)
    const emptied = edited(begun, '', 20)
    expect([undefined, begun, emptied, closed(30)].map(openText)).toEqual([null, 'half an edit', '', null])
    expect(openText(taken({}, { 'edit th_a': begun })['edit th_a'])).toBe('half an edit')
    expect(openText(taken({ 'edit th_a': begun }, { 'edit th_a': closed(30) })['edit th_a'])).toBeNull()
  })

  test('an edit of instructions keeps the text it was begun from', () => {
    expect(edited(edited(undefined, 'one', 10, 'the file then'), 'two', 20, 'the file now').base).toBe('the file then')
  })

  test('takes over what an older version kept in the tab, once', () => {
    const tab = new Map([['cmod-web-ui kept edit th_a', '"half an edit"'], ['cmod-web-ui:scroll:th_a', '40']])
    const storage = { getItem: (key: string) => tab.get(key) ?? null, removeItem: (key: string) => void tab.delete(key) }
    expect(keptInTab(storage, [...tab.keys()], 10)).toEqual({ 'edit th_a': { text: 'half an edit', at: 10, isOpen: true } })
    expect([...tab.keys()]).toEqual(['cmod-web-ui:scroll:th_a'])
  })

  test('a page that missed another device gets its answers back with its own', () => {
    const page = (mac: string, phone: string) => JSON.stringify({ mac, phone })
    const sent = { text: page('typed', ''), at: 30, before: page('', '') }
    expect(arrived({ text: page('', 'written there'), at: 20 }, sent)).toEqual({ text: page('typed', 'written there'), at: 31 })
    expect(bothAnswers({ text: page('typed', ''), at: 30 }, { text: page('', 'written there'), at: 40 }, page('', ''))).toEqual({ text: page('typed', 'written there'), at: 41 })
  })

  test('a page closed before it told the server keeps its answers and the ones of another device', () => {
    const [mac, phone] = [{ text: '{"a":"mine","b":"old"}', at: 30 }, { text: '{"b":"new","c":"theirs"}', at: 40 }]
    const both = bothAnswers(mac, phone, undefined)
    expect(JSON.parse(both.text)).toEqual({ a: 'mine', b: 'new', c: 'theirs' })
    expect(both.at).toBeGreaterThan(phone.at)
    expect(bothAnswers(phone, phone, undefined)).toBe(phone)
  })

  test('a draft of a box arrives whole, with its marks', () => {
    expect(arrived({ text: 'half written', at: 20 }, { text: '', at: 30, done: [7] })).toEqual({ text: '', at: 30, done: [7] })
  })
})
