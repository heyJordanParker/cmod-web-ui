import { expect, test } from 'bun:test'
import type { BoardMessage } from '../src/shared/board.js'
import { labeled } from '../src/shared/early.js'
import { priorityOf } from '../src/shared/priorities.js'

const task = (labels: Record<string, string>) => ({ id: 'th_a', labels }) as BoardMessage

test('a task has the level its label names, and none by a word that is no level', () => {
  expect(priorityOf(task({ stage: 'triage', priority: 'high' }))).toBe('high')
  expect(priorityOf(task({ priority: 'asap' }))).toBeNull()
  expect(priorityOf(task({}))).toBeNull()
})

test('picking another level shows it at once, and leaves the stage', () => {
  const picked = labeled({ priority: 'urgent' }, [])(task({ stage: 'triage', priority: 'low' }))
  expect([priorityOf(picked), picked.labels['stage']]).toEqual(['urgent', 'triage'])
})
