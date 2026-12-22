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
    if ('posts' in line) return `${indent}${line.kind} ${line.posts.map((each) => each.id).join(' ')}`
    return `${indent}${line.kind} ${line.under.id}`
  })

test('main replies stand in order, and a discussion between agents is one line under the post it answers', () => {
  const thread = threadOf(post('a', 'ada'), post('b', 'bo'), post('a1', 'bo', 'a'), post('a2', 'ada', 'a1'), post('c', 'ada', 'root'))
  expect(drawn(thread)).toEqual(['a', 'folded a1 a2', 'b', 'c'])
})

test('a reply that answers a post the thread does not hold is a main reply', () => {
  expect(drawn(threadOf(post('a', 'ada', 'gone')))).toEqual(['a'])
})

test('what is said to the person is open, with every post on the way down to it', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('a2', 'ada', 'a1', ['person']), post('a3', 'bo', 'a'), post('mine', 'person'), post('answer', 'bo', 'mine'), post('talk', 'ada', 'answer'))
  expect(drawn(thread)).toEqual(['a', '  a1', '    a2', 'folded a3', 'mine', '  answer', '  folded talk'])
})

test('a pressed discussion opens one level, and hides again', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('a2', 'ada', 'a1'))
  expect(drawn(thread, { opened: new Set(['a']) })).toEqual(['a', '  a1', '  folded a2', 'hide a'])
})

const deep = () => threadOf(post('a', 'ada'), post('b', 'bo', 'a'), post('c', 'ada', 'b'), post('d', 'bo', 'c'), post('e', 'ada', 'd'), post('f', 'person', 'e'), post('g', 'ada', 'f'), post('h', 'bo', 'g'))

test('below the third level, what is said to the person stays in view and names the post it answers', () => {
  expect(drawn(deep())).toEqual(['a', '  b', '    c', '      d', '      e to d', '      f to e', '      g to f', '      more h'])
})

test('continuing a thread puts one post on top with what is under it', () => {
  expect(drawn(deep(), { top: 'd' })).toEqual(['d', '  e', '    f', '      g', '      more h'])
  expect(drawn(deep(), { top: 'gone' })[0]).toBe('a')
})

test('a link opens the way down to a folded reply, on every level', () => {
  const thread = threadOf(post('a', 'ada'), post('b', 'bo', 'a'), post('c', 'ada', 'b'), post('d', 'bo', 'c'), post('e', 'ada', 'd'), post('f', 'bo', 'e'))
  expect(drawn(thread, { linked: 'f' })).toEqual(['a', '  b', '    c', '      d', '      e to d', '      f to e'])
})

test('the message box stands under the post it answers and its replies', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('b', 'bo'))
  expect(drawn(thread, { answering: 'a' })).toEqual(['a', 'folded a1', 'reply a', 'b'])
  expect(drawn(deep(), { answering: 'g' }).slice(-3)).toEqual(['      g to f', '      reply g', '      more h'])
})

test('new counts only what is open: a new reply in a folded discussion is not in it, and one for the person is', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('mine', 'person', 'a1'), post('a2', 'ada', 'a'))
  expect(newIn({ ...thread, unread: ['a2'] })).toEqual([])
  expect(newIn({ ...thread, unread: ['a2', 'a1', 'root'] })).toEqual(['root', 'a1'])
  expect(newIn({ ...deep(), unread: ['g', 'h'] })).toEqual(['g'])
})
