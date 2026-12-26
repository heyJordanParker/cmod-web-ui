import { expect, test } from 'bun:test'
import type { BoardMessage } from '../src/shared/board.js'
import { linesOf, newIn } from '../src/shared/tree.js'

let minute = 0

const post = (id: string, by: string, replyTo: string | null = null, tags: string[] = []): BoardMessage => ({
  id,
  channel: 'work',
  text: id,
  re: id === 'root' ? null : 'root',
  replyTo,
  thread: 'root',
  labels: {},
  reactions: {},
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, (minute += 1))).toISOString(),
  editedAt: null,
  deleted: false,
  attachments: [],
  author: { kind: by === 'person' ? 'person' : 'agent', handle: by, name: by },
  by: { actor: by },
  references: tags.map((tag) => ({ kind: tag === 'person' ? 'person' : 'agent', id: tag, start: 0, end: 1 })),
})

const threadOf = (...replies: BoardMessage[]) => ({ message: post('root', 'ada'), replies })

const drawn = (...given: Parameters<typeof linesOf>) =>
  linesOf(...given).map((line) => {
    const indent = '  '.repeat(line.depth)
    if (line.kind === 'post') return `${indent}${line.post.id}${line.to === undefined ? '' : ` to ${line.to.id}`}`
    if (line.kind === 'replies') return `${indent}${line.isOpen ? 'open' : 'folded'} ${line.posts.length}`
    return `${indent}box ${line.under.id}`
  })

test('main replies stand in order, and a discussion between agents is folded under the post it answers', () => {
  const thread = threadOf(post('a', 'ada'), post('b', 'bo'), post('a1', 'bo', 'a'), post('a2', 'ada', 'a1'), post('c', 'ada', 'root'))
  expect(drawn(thread)).toEqual(['a', 'folded 2', 'b', 'c'])
})

test('a reply that answers a post the thread does not hold is a main reply', () => {
  expect(drawn(threadOf(post('a', 'ada', 'gone')))).toEqual(['a'])
})

const answered = () => threadOf(post('mine', 'person'), post('answer', 'bo', 'mine'), post('talk', 'ada', 'answer'))

test('what is said to the person is open, and the discussion under it is folded', () => {
  expect(drawn(answered())).toEqual(['mine', 'open 2', '  answer', '  folded 1'])
})

test('the person folds the replies under any post, also those that were open first', () => {
  expect(drawn(answered(), { folds: { mine: false } })).toEqual(['mine', 'folded 2'])
})

test('a pressed discussion opens whole, and each part of it still folds', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('a2', 'ada', 'a1'))
  expect(drawn(thread, { folds: { a: true } })).toEqual(['a', 'open 2', '  a1', '  open 1', '    a2'])
  expect(drawn(thread, { folds: { a: true, a1: false } })).toEqual(['a', 'open 2', '  a1', '  folded 1'])
})

const deep = () => threadOf(post('a', 'ada'), post('b', 'bo', 'a'), post('c', 'ada', 'b'), post('d', 'bo', 'c'), post('e', 'ada', 'd'), post('f', 'bo', 'e'))

test('below the third level the replies are one list, each naming the post it answers', () => {
  expect(drawn(deep(), { folds: { a: true } }).slice(6)).toEqual(['      d', '      open 2', '      e to d', '      f to e'])
  expect(drawn(deep(), { folds: { a: true, d: false } }).slice(6)).toEqual(['      d', '      folded 2'])
})

test('a link opens the way down to a folded reply, on every level', () => {
  expect(drawn(deep(), { linked: 'f' }).at(-1)).toBe('      f to e')
})

test('the message box stands under the post it answers and its replies', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('b', 'bo'))
  expect(drawn(thread, { answering: 'a' })).toEqual(['a', 'folded 1', 'box a', 'b'])
})

test('new counts only what is open: a new reply in a folded discussion is not in it, and one for the person is', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('b', 'bo'), post('mine', 'person', 'b'))
  expect(newIn({ ...thread, unread: ['a1'] })).toEqual([])
  expect(newIn({ ...thread, unread: ['a1', 'mine', 'root'] })).toEqual(['root', 'mine'])
})
