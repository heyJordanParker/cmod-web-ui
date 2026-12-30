import { expect, test } from 'bun:test'
import { closed, forgot, isOnTop, noOverlay, opened, openedOver, raised, steppedBack, takesEscape, type Overlay } from '../src/shared/overlay.js'

const thread = { name: 'thread' }
const search = { name: 'search' }
const read = { name: 'thread', address: '/board?thread=th_read' }
const nothing: Overlay<string> = noOverlay
const both = opened(opened(nothing, 'thread'), 'search')

test('a pane opens over the one that is open, and closing it shows that one again', () => {
  expect(both.stack).toEqual([thread, search])
  expect(closed(both, 'search').stack).toEqual([thread])
})

test('a pane under another comes on top when it is asked for again', () => {
  expect(raised(both, 'thread').stack).toEqual([search, thread])
})

test('a post opened from the search keeps the thread that was read under it, and closing the post brings that thread back', () => {
  const over = openedOver(both, 'thread', read.address)
  expect(over.stack).toEqual([read, search, thread])
  const back = steppedBack(over, 'thread')
  expect(back?.overlay.stack).toEqual([thread, search])
  expect(back?.address).toBe(read.address)
  expect(steppedBack(both, 'thread')).toBeUndefined()
})

test('a refresh brings back the same panes in the same order, in whichever order they load', () => {
  const kept = { ...nothing, before: [read, search, thread] }
  const loaded = opened(opened(kept, 'thread'), 'search')
  expect(loaded.stack).toEqual([read, search, thread])
  expect(loaded.before).toEqual([])
  expect(opened(opened({ ...nothing, before: [thread, search] }, 'search'), 'thread').stack).toEqual([thread, search])
})

test('a person who goes to a place with no thread leaves no thread waiting', () => {
  const left = forgot(openedOver(both, 'thread', read.address))
  expect(left.addresses).toEqual([read.address])
  expect(left.overlay.stack).toEqual([search, thread])
})

test('Esc closes the top pane only when nobody writes and nothing lies over it', () => {
  const free = { isTyping: false, isCovered: false }
  const esc = { key: 'Escape', shiftKey: false }
  expect(takesEscape(esc, free)).toBe(true)
  expect(takesEscape({ ...esc, shiftKey: true }, free)).toBe(false)
  expect(takesEscape(esc, { ...free, isTyping: true })).toBe(false)
  expect(takesEscape(esc, { ...free, isCovered: true })).toBe(false)
  expect([isOnTop(both.stack, 'search'), isOnTop(both.stack, 'thread')]).toEqual([true, false])
})
