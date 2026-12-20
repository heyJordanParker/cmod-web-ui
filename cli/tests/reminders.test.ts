import { describe, expect, test } from 'bun:test'
import { comesBackAt, customReminder, pauseTimes, reminderTimes } from '../src/shared/reminders.js'

const at = (text: string) => new Date(text)

describe('Remind me about a thread, as Herdr snoozes a session', () => {
  test('on a Saturday at 10:00 the presets are 1 and 3 hours, this evening, tomorrow and Monday', () => {
    expect(reminderTimes(at('2026-12-19T10:00:00')).map((each) => `${each.label} ${each.detail}`)).toEqual(['In 1 hour 11:00', 'In 3 hours 13:00', 'This evening 18:00', 'Tomorrow 9:00', 'Next week Mon 9:00'])
  })

  test('a preset already past today is left out, and one landing on the same minute shows once', () => {
    expect(reminderTimes(at('2026-12-20T18:30:00')).map((each) => each.label)).toEqual(['In 1 hour', 'In 3 hours', 'Tomorrow'])
  })

  test('each preset carries the moment it comes back', () => {
    expect(reminderTimes(at('2026-12-19T10:00:00'))[0]?.until).toBe(at('2026-12-19T11:00:00').toISOString())
  })

  test('a custom duration counts from now', () => {
    expect(customReminder({ mode: 'duration', amount: '90', unit: 'minutes', day: '', time: '' }, at('2026-12-19T10:00:00'))).toBe(at('2026-12-19T11:30:00').toISOString())
    expect(customReminder({ mode: 'duration', amount: '2', unit: 'days', day: '', time: '' }, at('2026-12-19T10:00:00'))).toBe(at('2026-12-21T10:00:00').toISOString())
  })

  test('a custom day and time must be a real moment in the future', () => {
    expect(customReminder({ mode: 'date', day: '2026-12-24', time: '9:30', amount: '', unit: 'hours' }, at('2026-12-19T10:00:00'))).toBe(at('2026-12-24T09:30:00').toISOString())
    expect(customReminder({ mode: 'date', day: '2026-12-18', time: '09:30', amount: '', unit: 'hours' }, at('2026-12-19T10:00:00'))).toBeNull()
    expect(customReminder({ mode: 'date', day: '2026-02-30', time: '09:30', amount: '', unit: 'hours' }, at('2026-12-19T10:00:00'))).toBeNull()
    expect(customReminder({ mode: 'duration', amount: '0', unit: 'hours', day: '', time: '' }, at('2026-12-19T10:00:00'))).toBeNull()
  })

  test('the confirmation names the day and time it comes back', () => {
    const now = at('2026-12-19T10:00:00')
    expect(comesBackAt(at('2026-12-19T18:00:00').toISOString(), now)).toBe('today at 18:00')
    expect(comesBackAt(at('2026-12-20T09:00:00').toISOString(), now)).toBe('tomorrow at 9:00')
    expect(comesBackAt(at('2026-12-21T09:00:00').toISOString(), now)).toBe('Mon at 9:00')
  })
})

describe('Pause notifications, as Slack pauses them', () => {
  test('on a Saturday at 10:00 the choices are 30 minutes, 1 hour, 2 hours, tomorrow and next week', () => {
    const now = at('2026-12-19T10:00:00')
    expect(pauseTimes(now).map((each) => [each.label, each.until])).toEqual([
      ['For 30 minutes', at('2026-12-19T10:30:00').toISOString()],
      ['For 1 hour', at('2026-12-19T11:00:00').toISOString()],
      ['For 2 hours', at('2026-12-19T12:00:00').toISOString()],
      ['Until tomorrow, 9:00', at('2026-12-20T09:00:00').toISOString()],
      ['Until next week, Mon 9:00', at('2026-12-21T09:00:00').toISOString()],
    ])
  })
})
