import { expect, test } from 'bun:test'
import { back, inPlace, onTop, over, without, type PaneStack } from '../src/shared/pane-stack.js'

const thread = { name: 'thread' }
const search = { name: 'search' }
const read = { name: 'thread', address: '/board?thread=th_read' }

test('a pane opens over the one that is open', () => {
  expect(onTop([thread], 'search')).toEqual([thread, search])
})

test('a pane under another comes on top when it is asked for again', () => {
  expect(onTop([thread, search], 'thread')).toEqual([search, thread])
})

test('closing the top pane shows the one under it', () => {
  expect(without([thread, search], 'search')).toEqual([thread])
})

test('a post opened from the search keeps the thread that was read under it, and closing the post brings that thread back', () => {
  const opened = over([thread, search], 'thread', read.address)
  expect(opened).toEqual([read, search, thread])
  expect(back(opened, 'thread')).toEqual({ stack: [thread, search], address: read.address })
  expect(back([search, thread], 'thread')).toBeUndefined()
})

test('a refresh brings back the same panes in the same order, in whichever order they load', () => {
  const before: PaneStack = [read, search, thread]
  expect(inPlace(inPlace([], before, 'thread'), before, 'search')).toEqual(before)
  expect(inPlace(inPlace([], [thread, search], 'search'), [thread, search], 'thread')).toEqual([thread, search])
})
