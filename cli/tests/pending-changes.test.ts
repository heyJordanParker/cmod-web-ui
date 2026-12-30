import { describe, expect, test } from 'bun:test'
import { acceptChange, addChange, applyChanges, refuseChange, settledChanges, type Change, type Draw } from '../src/shared/pending.js'

const key = ['board', 'inbox', 'activity']

const gone = (row: string): Draw => ({ key, draw: (rows: string[]) => (rows.includes(row) ? rows.filter((each) => each !== row) : rows) })

const change = (row: string): Change => ({ draws: [gone(row)], number: undefined })

const answer = (at: number, rows: string[]) => ({ key, data: rows, at })

const shown = (changes: readonly Change[], at: number) => applyChanges(changes, key, ['a', 'b', 'c'], at)

describe('a change on its way', () => {
  test('is drawn on every answer until the server numbers it, and then on the answers below that number', () => {
    const sent = change('a')
    const added = addChange([], sent)
    expect(shown(added, 99)).toEqual(['b', 'c'])
    const { changes } = acceptChange(added, sent, 6)
    expect([shown(changes, 5), shown(changes, 6)]).toEqual([['b', 'c'], ['a', 'b', 'c']])
  })

  test('is settled once every answer reached its number or already shows it', () => {
    const sent = change('a')
    const { changes, accepted } = acceptChange(addChange([], sent), sent, 6)
    expect(settledChanges(changes, [answer(5, ['a', 'b'])])).toEqual([])
    expect(settledChanges(changes, [answer(6, ['a', 'b']), answer(5, ['b'])])).toEqual([accepted])
  })

  test('is never settled before the server answers, whatever the answers show', () => {
    expect(settledChanges(addChange([], change('a')), [answer(9, ['b'])])).toEqual([])
  })

  test('accepted out of order keeps the earlier one drawn', () => {
    const [first, second] = [change('a'), change('b')]
    const { changes } = acceptChange(addChange(addChange([], first), second), second, 7)
    expect(shown(changes, 7)).toEqual(['b', 'c'])
    expect(settledChanges(changes, [answer(7, ['a', 'c'])]).map(({ number }) => number)).toEqual([7])
  })

  test('refused is taken off, and the others stay drawn', () => {
    const [first, second] = [change('a'), change('b')]
    expect(shown(refuseChange(addChange(addChange([], first), second), first), 0)).toEqual(['a', 'c'])
  })
})
