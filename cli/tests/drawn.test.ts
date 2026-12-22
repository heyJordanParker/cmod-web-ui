import { describe, expect, test } from 'bun:test'
import { drawnNext, firstDrawn, isWhole, type Drawn } from '../src/shared/drawn.js'

describe('the replies of a long thread', () => {
  test('open on the newest ones', () => {
    expect(firstDrawn(554, undefined)).toEqual({ from: 542, to: 554 })
  })

  test('open around the reply a person goes to', () => {
    expect(firstDrawn(554, 100)).toEqual({ from: 97, to: 109 })
    expect(firstDrawn(554, 1)).toEqual({ from: 0, to: 12 })
  })

  test('a short thread is whole at once', () => {
    expect(isWhole(firstDrawn(8, undefined), 8)).toBe(true)
  })

  test('the rest follow, below first, until every reply is there', () => {
    let drawn: Drawn = firstDrawn(40, 20)
    const seen = [drawn]
    while (!isWhole(drawn, 40)) seen.push((drawn = drawnNext(drawn, 40)))
    expect(seen).toEqual([
      { from: 17, to: 29 },
      { from: 17, to: 40 },
      { from: 5, to: 40 },
      { from: 0, to: 40 },
    ])
  })

  test('a reply that arrives is drawn next', () => {
    expect(drawnNext({ from: 0, to: 8 }, 9)).toEqual({ from: 0, to: 9 })
  })
})
