import { afterEach, describe, expect, test } from 'bun:test'
import { QueryObserver } from '@tanstack/react-query'
import { change, drawn, pendingCount } from '../src/app/lib/pending.js'
import { checkLists, takeChange, takeNumber, wholeList } from '../src/app/lib/lists.js'
import { numbered } from '../src/app/lib/number.js'
import { queryClient } from '../src/app/lib/query.js'

type Row = { readonly thread: string; readonly saved?: boolean }

const key = ['board', 'inbox', 'activity']

const rowsNow = (queryKey: readonly unknown[] = key) => drawn(queryKey, queryClient.getQueryData<readonly Row[]>(queryKey) ?? []).map((row) => row.thread)

const gone = (thread: string) => ({ key, draw: (rows: readonly Row[]) => (rows.some((row) => row.thread === thread) ? rows.filter((row) => row.thread !== thread) : rows) })

const rows = (...threads: string[]): Row[] => threads.map((thread) => ({ thread }))

/** This list's own count of changes. Each test starts higher, as each start of the server does. */
let at = 0

const hold = async (...threads: string[]) => {
  at += 100
  queryClient.setQueryData(key, await wholeList('activity', async () => ({ at, number: 5, list: rows(...threads) }))())
}

/** A write the test answers when it wants. */
function write() {
  let accept: (number: number) => void = () => undefined
  let refuse: (error: Error) => void = () => undefined
  let isSent = false
  const answer = new Promise<object>((done, failed) => ((accept = (number) => done(numbered({ ok: true }, number))), (refuse = failed)))
  return { accept, refuse, isSent: () => isSent, send: () => ((isSent = true), answer) }
}

const settled = () => new Promise((done) => setTimeout(done, 5))

const done = (thread: string, sent: ReturnType<typeof write>) => void change({ lane: thread, draws: [gone(thread)], send: sent.send }).catch(() => undefined)

afterEach(() => queryClient.clear())

describe('a change on its way', () => {
  test('is drawn at once, and stays until its list reaches its number', async () => {
    await hold('a', 'b')
    const sent = write()
    done('a', sent)
    expect(rowsNow()).toEqual(['b'])
    sent.accept(6)
    await settled()
    expect([rowsNow(), pendingCount()]).toEqual([['b'], 1])
    takeChange({ type: 'rows', list: 'activity', at: at + 1, number: 5, rows: rows('c'), gone: [] })
    expect(rowsNow()).toEqual(['b', 'c'])
    takeChange({ type: 'rows', list: 'activity', at: at + 2, number: 6, rows: [], gone: ['a'] })
    expect([rowsNow(), pendingCount()]).toEqual([['b', 'c'], 0])
  })

  test('goes back when the server refuses it, and leaves the others', async () => {
    await hold('a', 'b')
    const [first, second] = [write(), write()]
    done('a', first)
    done('b', second)
    first.refuse(new Error('no'))
    await settled()
    expect(rowsNow()).toEqual(['a'])
    second.accept(6)
    takeNumber({ type: 'number', number: 6, at: { activity: at } })
    await settled()
    expect(pendingCount()).toBe(0)
  })

  test('comes off when the list reaches its number before the answer does', async () => {
    await hold('a', 'b')
    const sent = write()
    done('a', sent)
    takeChange({ type: 'rows', list: 'activity', at: at + 1, number: 6, rows: [], gone: ['a'] })
    sent.accept(6)
    await settled()
    expect([rowsNow(), pendingCount()]).toEqual([['b'], 0])
  })

  test('comes off by a number alone, so a row the server kept comes back', async () => {
    await hold('a', 'b')
    const sent = write()
    done('a', sent)
    sent.accept(6)
    await settled()
    takeNumber({ type: 'number', number: 6, at: { activity: at } })
    expect([rowsNow(), pendingCount()]).toEqual([['a', 'b'], 0])
  })

  test('comes off after a stream that was lost', async () => {
    await hold('a', 'b')
    const sent = write()
    done('a', sent)
    sent.accept(6)
    await settled()
    checkLists({ activity: { at, number: 7 } })
    expect(pendingCount()).toBe(0)
  })

  test('waits for the one before it on the same thread, and not for another thread', async () => {
    await hold('a', 'b')
    const [first, second, other] = [write(), write(), write()]
    done('a', first)
    done('a', second)
    done('b', other)
    await settled()
    expect([first.isSent(), second.isSent(), other.isSent()]).toEqual([true, false, true])
    first.refuse(new Error('no'))
    await settled()
    expect([second.isSent(), rowsNow()]).toEqual([true, []])
    second.accept(6)
    other.accept(7)
    await settled()
    takeNumber({ type: 'number', number: 7, at: { activity: at } })
    expect(pendingCount()).toBe(0)
  })
})

describe('an answer no stream keeps current', () => {
  const saved = ['board', 'inbox', 'activity', 'saved']

  test('an open one is asked again, and an old answer that arrives late does not bring the old state back', async () => {
    let number = 5
    let list = rows('a', 'b')
    const observer = new QueryObserver(queryClient, { queryKey: saved, queryFn: async () => numbered([...list], number), retry: false })
    const stop = observer.subscribe(() => undefined)
    await settled()
    const sent = write()
    done('a', sent)
    sent.accept(6)
    await settled()
    expect([rowsNow(saved), pendingCount()]).toEqual([['b'], 1])
    number = 6
    list = rows('b')
    await queryClient.refetchQueries({ queryKey: saved })
    expect([rowsNow(saved), pendingCount()]).toEqual([['b'], 0])
    stop()
  })

  test('one that nobody looks at takes the change, and is read again when it opens', async () => {
    queryClient.setQueryData(saved, rows('a', 'b'))
    const sent = write()
    done('a', sent)
    sent.accept(6)
    await settled()
    expect(pendingCount()).toBe(0)
    expect(queryClient.getQueryData<Row[]>(saved)).toEqual(rows('b'))
    expect(queryClient.getQueryState(saved)?.isInvalidated).toBe(true)
  })

  test('one whose drawing is the whole change takes it, and is not asked again', async () => {
    let asked = 0
    const observer = new QueryObserver(queryClient, { queryKey: saved, queryFn: async () => ((asked += 1), numbered(rows('a', 'b'), 5)), retry: false })
    const stop = observer.subscribe(() => undefined)
    await settled()
    const sent = write()
    void change({ lane: 'a', draws: [{ ...gone('a'), key: saved, isWhole: true }], send: sent.send })
    expect(rowsNow(saved)).toEqual(['b'])
    sent.accept(6)
    await settled()
    expect([rowsNow(saved), queryClient.getQueryData<Row[]>(saved)?.length, pendingCount(), asked]).toEqual([['b'], 1, 0, 1])
    stop()
  })
})
