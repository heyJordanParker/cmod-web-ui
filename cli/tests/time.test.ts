import { expect, test } from 'bun:test'
import { lengthSince } from '../src/app/lib/time.js'

test('how long an agent has worked is a length, so it never reads "ago"', () => {
  const now = new Date('2026-12-22T12:00:00Z')
  expect(lengthSince('2026-12-22T11:55:00Z', now)).toBe('5m')
  expect(lengthSince('2026-12-22T09:30:00Z', now)).toBe('2h')
  expect(lengthSince('2026-12-22T11:59:30Z', now)).toBe('now')
})
