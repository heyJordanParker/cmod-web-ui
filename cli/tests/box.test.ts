import { expect, test } from 'bun:test'
import { isBlank, withBoth } from '../src/app/editor/changes.js'
import { endedIn } from '../src/app/lib/reading.js'

test('a word a phone composes and a change from outside both stay', () => {
  expect(withBoth('Ship it', 'Ship it today', '> why\n\nShip it')).toBe('> why\n\nShip it today')
  expect(withBoth('Ship it', 'Ship it now', 'Ship all')).toBe('Ship all now')
  expect(withBoth('aa', 'aaa', 'aa')).toBe('aaa')
  expect(withBoth('', 'hel', '> q\n\n')).toBe('hel\n> q\n\n')
})

test('a text that ended a page is known to the next one, until a new version is out', () => {
  const shelf = new Map<string, string>()
  const storage = { getItem: (key: string) => shelf.get(key) ?? null, setItem: (key: string, value: string) => void shelf.set(key, value), removeItem: (key: string) => void shelf.delete(key) }
  shelf.set('cmod-web-ui:reading:1', JSON.stringify({ sign: 'the endless one', at: 1000 }))
  shelf.set('cmod-web-ui:reading:2', JSON.stringify({ sign: 'read by another tab right now', at: 99_000 }))
  expect([...endedIn(storage, [...shelf.keys()], 'one', 100_000)]).toEqual(['the endless one'])
  expect([...endedIn(storage, [...shelf.keys()], 'one', 100_500)]).toEqual(['the endless one'])
  expect([...endedIn(storage, [...shelf.keys()], 'two', 101_000)]).toEqual([])
})

test('a forwarded message with nothing written over it leaves the box blank', () => {
  expect(isBlank('')).toBe(true)
  expect(isBlank('\n\n> <cite>@th_a</cite>\n')).toBe(true)
  expect(isBlank('look\n> <cite>@th_a</cite>')).toBe(false)
})
