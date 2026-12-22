import { describe, expect, test } from 'bun:test'
import type { BoardMessage } from '../src/shared/board.js'
import { columnsOf, doneSince, finishedAfter, stageOf } from '../src/shared/project-board.js'

const task = (id: string, stage: string | undefined, createdAt: string, more: Partial<NonNullable<BoardMessage['task']>> = {}): BoardMessage => ({
  id, channel: 'dent', text: id, re: null, replyTo: null, thread: id, labels: stage === undefined ? {} : { stage }, reactions: {}, createdAt, editedAt: null, deleted: false, attachments: [],
  by: { actor: 'person' }, author: { kind: 'person', handle: 'jordan', name: 'jordan', avatar: null }, task: { state: 'ready', blockedBy: [], ...more },
}) as unknown as BoardMessage

const claim = { actor: 'person+ag_builder', until: '2026-12-22T16:00:00Z' }

const event = (type: string, id: string, createdAt: string, by = 'person+ag_builder') => ({ type, createdAt, payload: { id, by: { actor: by } }, message: task(id, 'release', '2026-12-20T10:00:00Z', { state: 'completed' }) })

describe('a project as columns', () => {
  test('what waits on you comes first, then what an agent holds, then the newest', () => {
    const waiting = task('waits', 'build', '2026-12-20T10:00:00Z', { blockedBy: [{ kind: 'person', by: 'person+ag_builder', since: '2026-12-22T10:00:00Z' }] })
    const list = [task('old', 'build', '2026-12-20T11:00:00Z'), task('new', 'build', '2026-12-22T11:00:00Z'), task('held', 'build', '2026-12-19T11:00:00Z', { claim }), waiting, task('next', 'todo', '2026-12-22T11:00:00Z')]
    const columns = columnsOf(list)
    expect(columns.build.map(({ id }) => id)).toEqual(['waits', 'held', 'new', 'old'])
    expect(columns.todo.map(({ id }) => id)).toEqual(['next'])
    expect(columns.design).toEqual([])
  })

  test('every open task has a column, with no stage or at release too', () => {
    expect(stageOf(task('a', undefined, ''))).toBe('triage')
    expect(stageOf(task('b', 'release', ''))).toBe('verify')
    expect(stageOf(task('c', 'review', ''))).toBe('review')
  })
})

describe('what a project finished', () => {
  const now = Date.parse('2026-12-22T15:00:00Z')

  test('the past day, the newest first, each with who finished it', () => {
    const finished = finishedAfter(new Map(), [event('task.completed', 'early', '2026-12-21T14:00:00Z'), event('task.completed', 'a', '2026-12-22T09:00:00Z'), event('task.completed', 'b', '2026-12-22T14:00:00Z', 'person+ag_other')])
    expect(doneSince(finished.values(), now).map(({ message, by }) => [message.id, by])).toEqual([['b', 'person+ag_other'], ['a', 'person+ag_builder']])
  })

  test('a task opened again leaves, and comes back once it is finished again', () => {
    const once = finishedAfter(new Map(), [event('task.completed', 'a', '2026-12-22T09:00:00Z'), event('task.canceled', 'b', '2026-12-22T09:00:00Z')])
    expect([...once.keys()]).toEqual(['a'])
    const again = finishedAfter(once, [event('task.reopened', 'a', '2026-12-22T10:00:00Z')])
    expect(again.size).toBe(0)
    expect(finishedAfter(again, [event('task.completed', 'a', '2026-12-22T11:00:00Z')]).get('a')?.at).toBe('2026-12-22T11:00:00Z')
  })
})
