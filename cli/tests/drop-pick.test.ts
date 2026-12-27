import { expect, test } from 'bun:test'
import { pickBox, type DropCandidate } from '../src/shared/drop-pick.js'

const box = (id: string, is: Partial<DropCandidate> = {}): DropCandidate => ({ id, isUnder: false, isInArea: false, isFocused: false, focusedAt: 0, isInTopPane: false, isInMain: false, ...is })

test('a file over a box goes to that box', () => {
  expect(pickBox([box('thread', { isFocused: true }), box('channel', { isUnder: true })], false)).toEqual({ box: 'channel' })
})

test('a file over a pane goes to the box of that pane the person wrote in last', () => {
  const thread = [box('reply', { isInArea: true, focusedAt: 5 }), box('end', { isInArea: true, focusedAt: 9 }), box('channel', { isFocused: true })]
  expect(pickBox(thread, false)).toEqual({ box: 'end' })
})

test('a box with the cursor in it wins inside its pane', () => {
  expect(pickBox([box('reply', { isInArea: true, isFocused: true }), box('end', { isInArea: true, focusedAt: 9 })], false)).toEqual({ box: 'reply' })
})

test('a pane whose boxes were never written in gives its last box', () => {
  expect(pickBox([box('reply', { isInArea: true }), box('end', { isInArea: true })], false)).toEqual({ box: 'end' })
})

test('a file over a part with no box goes to the box with the cursor', () => {
  expect(pickBox([box('thread', { isInTopPane: true }), box('channel', { isInMain: true, isFocused: true })], false)).toEqual({ box: 'channel' })
})

test('with no cursor in a box, the top pane takes it before the main column', () => {
  expect(pickBox([box('channel', { isInMain: true, focusedAt: 9 }), box('thread', { isInTopPane: true })], false)).toEqual({ box: 'thread' })
  expect(pickBox([box('channel', { isInMain: true })], false)).toEqual({ box: 'channel' })
})

test('with no box in view, the file starts a new message', () => {
  expect(pickBox([], false)).toEqual({ new: true })
})

test('a window with no box takes nothing', () => {
  expect(pickBox([], true)).toEqual({ nothing: true })
})
