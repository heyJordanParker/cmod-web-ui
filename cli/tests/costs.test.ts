import { expect, test } from 'bun:test'
import { isDue } from '../src/server/costs.js'

const minute = 60_000

test('the costs of work that still goes on are read again after 10 minutes, and those of old work once', () => {
  const now = 1_000 * minute
  expect(isDue(undefined, now - 900 * minute, now)).toBe(true)
  expect(isDue(now - 5 * minute, now - 6 * minute, now)).toBe(false)
  expect(isDue(now - 11 * minute, now - 20 * minute, now)).toBe(true)
  expect(isDue(now - 11 * minute, now - 90 * minute, now)).toBe(false)
  expect(isDue(now - 300 * minute, now - 2 * minute, now)).toBe(true)
})
