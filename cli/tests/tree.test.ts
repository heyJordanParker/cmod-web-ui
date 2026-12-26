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

const press = (thread: Parameters<typeof linesOf>[0], under: string, isOpen: boolean, folds: Readonly<Record<string, boolean>> = {}) => {
  const row = linesOf(thread, { folds }).find((line) => line.kind === 'replies' && line.under === under)
  if (row?.kind !== 'replies') throw new Error(`${under} has no row`)
  return { ...folds, [row.fold]: isOpen }
}

test('the person folds the replies under any post, also those that were open first', () => {
  const thread = answered()
  expect(drawn(thread, { folds: press(thread, 'mine', false) })).toEqual(['mine', 'folded 2'])
})

test('what the person folded opens again when somebody answers them there, and stays folded when agents talk on', () => {
  const thread = answered()
  const folds = press(thread, 'mine', false)
  const talked = { ...thread, replies: [...thread.replies, post('more', 'bo', 'talk')] }
  expect(drawn(talked, { folds })).toEqual(['mine', 'folded 3'])
  const told = { ...talked, replies: [...talked.replies, post('again', 'bo', 'mine')] }
  expect(drawn(told, { folds })).toEqual(['mine', 'open 4', '  answer', '  folded 2', '  again'])
})

test('each level opens and folds on its own', () => {
  const thread = threadOf(post('a', 'ada'), post('a1', 'bo', 'a'), post('a2', 'ada', 'a1'))
  const one = press(thread, 'a', true)
  expect(drawn(thread, { folds: one })).toEqual(['a', 'open 2', '  a1', '  folded 1'])
  expect(drawn(thread, { folds: press(thread, 'a1', true, one) })).toEqual(['a', 'open 2', '  a1', '  open 1', '    a2'])
})

const deep = (...more: BoardMessage[]) => threadOf(post('a', 'ada'), post('b', 'bo', 'a'), post('c', 'ada', 'b'), post('d', 'bo', 'c'), post('e', 'ada', 'd'), post('f', 'bo', 'e'), ...more)

test('below the third level a reply stands at the same indent and names the post it answers', () => {
  const thread = deep()
  const folds = ['a', 'b', 'c', 'd'].reduce((before, each) => press(thread, each, true, before), {})
  expect(drawn(thread, { folds }).slice(6)).toEqual(['      d', '      open 2', '      e to d', '      folded 1'])
})

test('a reply to the person far down opens the way to it, and no discussion beside it', () => {
  const thread = deep(post('g', 'ada', 'e'), post('h', 'bo', 'f'), post('told', 'bo', 'e', ['person']))
  expect(drawn(thread).slice(8)).toEqual(['      e to d', '      open 4', '      f to e', '      folded 1', '      g to e', '      told to e'])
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
