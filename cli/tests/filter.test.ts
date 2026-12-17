import { expect, test } from 'bun:test'
import { conditionOf, isTaskWord } from '../src/shared/filter.js'

test('a filter word reads the way cmod board --label reads it', () => {
  const values = [undefined, 'jordan', 'cmod']
  const passing = (word: string) => values.filter((value) => conditionOf(word).test(value))
  expect(passing('task.blocked=jordan')).toEqual(['jordan'])
  expect(passing('task.blocked=jordan|cmod')).toEqual(['jordan', 'cmod'])
  expect(passing('task.blocked!=jordan')).toEqual([undefined, 'cmod'])
  expect(passing('!task.blocked')).toEqual([undefined])
  expect(passing('task.blocked')).toEqual(['jordan', 'cmod'])
})

test('only a word on a task. key reads the task', () => {
  expect(['task.blocked=jordan', '!task.for', 'stage=review', 'status=open'].map(isTaskWord)).toEqual([true, true, false, false])
})
