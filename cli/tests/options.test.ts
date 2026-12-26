import { describe, expect, test } from 'bun:test'
import { answerIn, describedIn, isAnswered, optionsDraft, standing, versionShown, withItem, withPick, type Question } from '../src/shared/options.js'

const one: Question = { question: 'Which chart?', header: 'Chart', options: [{ label: 'The flow' }, { label: 'The machine' }] }

const many: Question = { ...one, multiSelect: true }

const draft = (text: string) => ({ text, at: 1 })

describe('a person picks from options', () => {
  test('one pick takes the place of the other, and a second press takes it back', () => {
    const flow = withPick({ 'comment 0 0': 'Zoomed out' }, one, 0, 0)
    expect(flow).toEqual({ 'comment 0 0': 'Zoomed out', 'pick 0 0': '1' })
    expect(withPick(flow, one, 0, 1)).toEqual({ 'comment 0 0': 'Zoomed out', 'pick 0 1': '1' })
    expect(withPick(withPick({}, one, 0, 1), one, 0, 1)).toEqual({})
  })

  test('several picks stay where a question takes several', () => {
    expect(withPick(withPick({}, many, 0, 0), many, 0, 1)).toEqual({ 'pick 0 0': '1', 'pick 0 1': '1' })
  })

  test('a question counts as answered by a pick or by words of its own, never by a comment alone', () => {
    expect(isAnswered({ 'comment 0 1': 'Too busy' }, one, 0)).toBe(false)
    expect(isAnswered({ 'other 0': 'Neither' }, one, 0)).toBe(true)
    expect(answerIn({ 'pick 0 1': '1', 'other 0': 'And a legend' }, one, 0)).toBe('The machine, And a legend')
  })

  test('words a person deletes leave nothing behind', () => {
    expect(withItem({ 'other 0': 'Neither' }, 'other 0', '')).toEqual({})
  })
})

describe('an agent publishes a new version of its options', () => {
  test('the new one shows, unless picks never sent stand in the one before', () => {
    expect(versionShown('ar_a', 2, {}, [])).toBe(2)
    expect(versionShown('ar_a', 2, { [optionsDraft('ar_a', 1)]: draft('{"pick 0 0":"1"}') }, [])).toBe(1)
    expect(versionShown('ar_a', 2, { [optionsDraft('ar_a', 1)]: draft('{}') }, [])).toBe(2)
    expect(versionShown('ar_a', 2, { [optionsDraft('ar_a', 1)]: draft('{"pick 0 0":"1"}'), [optionsDraft('ar_a', 2)]: draft('{"pick 0 1":"1"}') }, [])).toBe(2)
    expect(versionShown('ar_a', 2, { [optionsDraft('ar_ab', 1)]: draft('{"pick 0 0":"1"}') }, [])).toBe(2)
  })
})

describe('a sent answer', () => {
  const first = { version: 1, items: { 'pick 0 0': '1' } }
  const second = { version: 1, items: { 'pick 0 1': '1' } }

  test('stands as the person sent it last, on its own version', () => {
    expect(standing('', [first, second], 1)).toEqual({ items: second.items, sent: second })
    expect(standing('', [first, second], 2)).toEqual({ items: {}, sent: undefined })
  })

  test('gives way to the picks of a new answer, also when all of them are taken back', () => {
    expect(standing('{"pick 0 0":"1"}', [second], 1)).toEqual({ items: { 'pick 0 0': '1' }, sent: undefined })
    expect(standing('{}', [second], 1)).toEqual({ items: {}, sent: undefined })
  })
})

test('a question of a session says what each choice means, and a permission says nothing', () => {
  const input = { questions: [{ question: 'Which chart?', header: 'Chart', options: [{ label: 'The flow', description: 'Every state at once.' }, { label: 'The machine' }] }] }
  expect([...describedIn(input)]).toEqual([['The flow', 'Every state at once.']])
  expect([...describedIn({ command: 'ls' })]).toEqual([])
})
