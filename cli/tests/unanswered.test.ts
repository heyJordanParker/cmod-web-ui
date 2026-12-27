import { afterEach, beforeEach, expect, jest, test } from 'bun:test'
import { QueryObserver } from '@tanstack/react-query'
import { api, read, Refused, Unanswered } from '../src/app/lib/api.js'
import { queryClient } from '../src/app/lib/query.js'

const before = globalThis.fetch
let answer = () => new Response()
beforeEach(() => {
  globalThis.fetch = (() => Promise.resolve(answer())) as unknown as typeof fetch
})
afterEach(() => {
  globalThis.fetch = before
  jest.useRealTimers()
  queryClient.clear()
})

const failed = () => read(api.picks.$get()).catch((error: unknown) => error)

test("the tailnet's own answer, while the server is away, is no answer of the server", async () => {
  answer = () => new Response('', { status: 502 })
  expect(await failed()).toBeInstanceOf(Unanswered)
})

test('a refusal of the server keeps its reason', async () => {
  answer = () => Response.json({ error: 'cmod/Board.threads passed its 30 s deadline' }, { status: 502 })
  const error = await failed()
  expect(error).not.toBeInstanceOf(Unanswered)
  expect(error).toEqual(new Refused('cmod/Board.threads passed its 30 s deadline'))
})

test('a list read while the server is away for a minute draws no error, and draws the list once the server is back', async () => {
  jest.useFakeTimers()
  answer = () => new Response('', { status: 502 })
  const list = new QueryObserver(queryClient, { queryKey: ['a list'], queryFn: () => read(api.picks.$get()) })
  const stop = list.subscribe(() => undefined)
  const pass = async (seconds: number) => {
    for (let each = 0; each < seconds * 2; each += 1) {
      for (let turn = 0; turn < 20; turn += 1) await Promise.resolve()
      jest.advanceTimersByTime(500)
    }
  }
  await pass(60)
  expect(list.getCurrentResult().isError).toBe(false)
  answer = () => Response.json({ kept: 'list' })
  await pass(3)
  expect(list.getCurrentResult().data as unknown).toEqual({ kept: 'list' })
  stop()
})

test('a page another app serves at our address is no answer of the server', async () => {
  answer = () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
  expect(await failed()).toBeInstanceOf(Unanswered)
})
