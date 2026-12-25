import { afterEach, describe, expect, test } from 'bun:test'
import { answer, changed, changeHeld, heldAt, readAfter, sendChanges } from '../src/server/held.js'
import { raiseNumber } from '../src/server/number.js'
import { listedAfter } from '../src/shared/listed.js'
import { changeOf, withChange } from '../src/shared/changes.js'
import type { BoardMessage, BoardThreads } from '../src/shared/board.js'

const agent = (id: string, title = id) => ({ id, title })

const agents = (...rows: object[]) => ({ agents: rows, here: 'mac' })

describe('what changed in a list', () => {
  const before = agents(agent('a'), agent('b'), agent('c'))
  const looks: readonly (readonly [string, object])[] = [
    ['a changed row', agents(agent('a'), agent('b', 'new'), agent('c'))],
    ['a new row', agents(agent('a'), agent('b'), agent('c'), agent('d'))],
    ['a gone row', agents(agent('a'), agent('c'))],
    ['a new order', agents(agent('c'), agent('a'), agent('b'))],
    ['a new row on top and one gone', agents(agent('d'), agent('b'), agent('c'))],
    ['what is beside the rows', { ...agents(agent('a'), agent('b'), agent('c')), here: 'studio' }],
  ]
  for (const [name, after] of looks)
    test(`${name} reaches the page's list`, () => {
      expect(withChange('agents', before, changeOf('agents', before, after)!)).toEqual(after as typeof before)
    })

  test('nothing is sent when nothing changed, and only the changed row when one did', () => {
    expect(changeOf('agents', before, structuredClone(before))).toBeUndefined()
    expect(changeOf('agents', before, looks[0]![1])).toEqual({ rows: [agent('b', 'new')], gone: [], order: undefined, rest: undefined })
  })

  test('a row that did not change stays the same object, so it is not drawn again', () => {
    expect(withChange('agents', before, { rows: [agent('b', 'new')], gone: [] }).agents[0]).toBe(before.agents[0])
  })
})

describe('a thread that is open', () => {
  const post = (id: string) => ({ id, text: id })
  const thread = (replies: readonly object[], linked: object = {}) => ({ message: post('t1'), replies, unread: [], statuses: [], sizes: {}, linked })

  test('one new reply is sent as that reply alone, with the posts it links and no other', () => {
    const change = changeOf('thread t1', thread([post('r1')], { x: 1 }), thread([post('r1'), post('r2')], { x: 1, y: 2 }))
    expect(change).toEqual({ rows: [post('r2')], gone: [], order: undefined, rest: undefined, linked: { y: 2 } })
  })

  test('a reply already there stays the same object, so it is not drawn again', () => {
    const { linked: _, ...open } = thread([post('r1')])
    const after = withChange('thread t1', open, { rows: [post('r2')], gone: [] })
    expect(after).toEqual({ ...open, replies: [post('r1'), post('r2')] })
    expect(after.replies[0]).toBe(open.replies[0]!)
  })
})

const message = (id: string, version: number, more: Partial<BoardMessage> = {}) => ({ id, thread: id, channel: 'cmod', text: id, re: null, version, deleted: false, ...more }) as BoardMessage

const reply = (id: string, thread: string, version: number, more: Partial<BoardMessage> = {}) => message(id, version, { re: thread, thread, ...more })

describe('a message in a list of threads', () => {
  const list: BoardThreads = { threads: [{ message: message('t1', 1), replies: 2, last: reply('r2', 't1', 5), statuses: [] }], older: null }
  const row = (after: BoardThreads) => after.threads[0]

  test('a reply raises its count once, however often its event comes', () => {
    const once = listedAfter(list, [], 'message.posted', reply('r3', 't1', 6))
    expect([row(once)?.replies, row(once)?.last?.id]).toEqual([3, 'r3'])
    expect(listedAfter(once, [], 'message.posted', reply('r3', 't1', 6))).toBe(once)
  })

  test('an edit, a label, and a finished task change the thread, and an older version changes nothing', () => {
    expect(row(listedAfter(list, [], 'labels.changed', message('t1', 7, { labels: { stage: 'build' } })))?.message.labels).toEqual({ stage: 'build' })
    expect(listedAfter(list, [], 'message.edited', message('t1', 1, { text: 'old' }))).toBe(list)
  })

  test('a new thread joins the list of its own channel and of every channel, and no other', () => {
    const added = message('t2', 8, { channel: 'dent' })
    expect(listedAfter(list, ['dent'], 'message.posted', added).threads).toHaveLength(2)
    expect(listedAfter(list, [], 'message.posted', added).threads).toHaveLength(2)
    expect(listedAfter(list, ['cmod'], 'message.posted', added)).toBe(list)
  })

  test('a deleted thread leaves', () => {
    expect(listedAfter(list, [], 'message.deleted', message('t1', 9, { deleted: true })).threads).toEqual([])
  })
})

describe('a list the server holds', () => {
  afterEach(() => sendChanges(() => undefined, () => false))

  test('two changes during one read cause one more read, and the page gets what changed, numbered', async () => {
    const got: { at: number | null; rows: readonly unknown[] }[] = []
    let reads = 0
    let now = [agent('s1')]
    let open: () => void = () => undefined
    const read = async () => {
      reads += 1
      if (reads === 2) await new Promise<void>((done) => (open = done))
      return now
    }
    sendChanges((event) => event.type === 'rows' && got.push(event), () => true)
    const first = await answer('sessions', read)
    now = [agent('s1', 'working')]
    for (const _ of [1, 2, 3]) changed((list) => list === 'sessions')
    open()
    expect(await new Promise((done) => setTimeout(() => done(reads), 5))).toBe(3)
    expect(got.map((each) => [each.at, each.rows])).toEqual([[first.at + 1, [agent('s1', 'working')]]])
    changeHeld('sessions', () => [])
    expect((await answer('sessions', read)).list).toEqual([])
  })

  test('after a write, a list it can change is read again with its number, and the others hold it as they are', async () => {
    const got: object[] = []
    let rows = [{ thread: 'a' }, { thread: 'b' }]
    sendChanges((event) => got.push(event), () => true)
    const before = await answer('activity', async () => rows)
    const marks = await answer('marks', async () => [])
    rows = [{ thread: 'b' }]
    const number = raiseNumber()
    expect(before.number).toBeLessThan(number)
    readAfter(number, (list) => list === 'activity')
    await new Promise((done) => setTimeout(done, 5))
    expect(got).toContainEqual({ type: 'number', number, at: expect.objectContaining({ marks: marks.at }) })
    expect(got).toContainEqual({ type: 'rows', list: 'activity', at: before.at + 1, number, rows: [], gone: ['a'], order: undefined, rest: undefined })
    expect(heldAt()['activity']).toEqual({ at: before.at + 1, number })
  })

  test('a write accepted during a read makes one more read, whose number holds it', async () => {
    let open: () => void = () => undefined
    let reads = 0
    sendChanges(() => undefined, () => true)
    await answer('threads slow', async () => {
      reads += 1
      if (reads === 2) await new Promise<void>((done) => (open = done))
      return { threads: [] }
    })
    changed((list) => list === 'threads slow')
    const number = raiseNumber()
    readAfter(number, () => false)
    expect(heldAt()['threads slow']?.number).toBeLessThan(number)
    open()
    await new Promise((done) => setTimeout(done, 5))
    expect([reads, heldAt()['threads slow']?.number]).toEqual([3, number])
  })

  test('a change in place claims no write', async () => {
    const before = await answer('threads here', async () => ({ threads: [] as object[] }))
    sendChanges(() => undefined, () => true)
    raiseNumber()
    changeHeld('threads here', () => ({ threads: [{ message: { id: 'x' } }] }))
    expect((await answer('threads here', async () => ({ threads: [] }))).number).toBe(before.number)
  })
})
