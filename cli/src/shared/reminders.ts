type Preset = { readonly after: number } | { readonly day: 'today' | 'tomorrow' | 'monday'; readonly time: string }

const presets: readonly Preset[] = [{ after: 60 }, { after: 180 }, { day: 'today', time: '18:00' }, { day: 'tomorrow', time: '09:00' }, { day: 'monday', time: '09:00' }]

export const reminderUnits = [
  { id: 'minutes', label: 'Minutes', ms: 60_000 },
  { id: 'hours', label: 'Hours', ms: 3_600_000 },
  { id: 'days', label: 'Days', ms: 86_400_000 },
] as const

export type ReminderUnit = (typeof reminderUnits)[number]['id']

export type Reminder = { readonly id: string; readonly label: string; readonly detail: string; readonly until: string }

export type CustomReminder = { readonly mode: 'date' | 'duration'; readonly day: string; readonly time: string; readonly amount: string; readonly unit: ReminderUnit }

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const dayMs = 86_400_000
const clockOf = (date: Date) => `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
const pad = (value: number) => String(value).padStart(2, '0')
export const dayOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
export const timeOf = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`
const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`
const durationOf = (minutes: number) => (minutes % 1440 === 0 ? plural(minutes / 1440, 'day') : minutes % 60 === 0 ? plural(minutes / 60, 'hour') : plural(minutes, 'minute'))

const reminderOf = (preset: Preset, now: Date): Reminder | null => {
  if ('after' in preset) {
    const wake = new Date(now.getTime() + preset.after * 60_000)
    return { id: `after-${preset.after}`, label: `In ${durationOf(preset.after)}`, detail: wake.toDateString() === now.toDateString() ? clockOf(wake) : `${weekdays[wake.getDay()]} ${clockOf(wake)}`, until: wake.toISOString() }
  }
  const [hour = 0, minute = 0] = preset.time.split(':').map(Number)
  const ahead = preset.day === 'today' ? 0 : preset.day === 'tomorrow' ? 1 : (1 - now.getDay() + 7) % 7 || 7
  const wake = new Date(now.getTime())
  wake.setDate(wake.getDate() + ahead)
  wake.setHours(hour, minute, 0, 0)
  if (wake.getTime() <= now.getTime()) return null
  const label = ahead === 0 ? (hour < 12 ? 'This morning' : hour < 17 ? 'This afternoon' : 'This evening') : ahead === 1 ? 'Tomorrow' : 'Next week'
  return { id: `at-${preset.day}-${preset.time}`, label, detail: label === 'Next week' ? `${weekdays[wake.getDay()]} ${clockOf(wake)}` : clockOf(wake), until: wake.toISOString() }
}

export const reminderTimes = (now: Date): Reminder[] => {
  const minuteOf = (reminder: Reminder) => Math.floor(Date.parse(reminder.until) / 60_000)
  const seen = new Set<number>()
  return presets
    .map((preset) => reminderOf(preset, now))
    .filter((reminder) => reminder !== null)
    .toSorted((a, b) => minuteOf(a) - minuteOf(b))
    .filter((reminder) => !seen.has(minuteOf(reminder)) && seen.add(minuteOf(reminder)) !== undefined)
}

export const customReminder = ({ mode, day, time, amount, unit }: CustomReminder, now: Date): string | null => {
  if (mode === 'duration') {
    const count = Number(amount)
    const ms = reminderUnits.find((each) => each.id === unit)?.ms
    if (!Number.isFinite(count) || count <= 0 || ms === undefined) return null
    return new Date(now.getTime() + count * ms).toISOString()
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{1,2}:\d{2}$/.test(time)) return null
  const clock = time.padStart(5, '0')
  const wake = new Date(`${day}T${clock}:00`)
  if (dayOf(wake) !== day || timeOf(wake) !== clock) return null
  return wake.getTime() > now.getTime() ? wake.toISOString() : null
}

export const comesBackAt = (until: string, now: Date): string => {
  const wake = new Date(until)
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((midnight(wake) - midnight(now)) / dayMs)
  const day = days === 0 ? 'today' : days === 1 ? 'tomorrow' : days < 7 ? weekdays[wake.getDay()] : dayOf(wake)
  return `${day} at ${clockOf(wake)}`
}

export const pauseTimes = (now: Date): { readonly label: string; readonly until: string }[] => {
  const after = (minutes: number) => new Date(now.getTime() + minutes * 60_000).toISOString()
  const at = (days: number) => {
    const wake = new Date(now.getTime())
    wake.setDate(wake.getDate() + days)
    wake.setHours(9, 0, 0, 0)
    return wake
  }
  const monday = at((1 - now.getDay() + 7) % 7 || 7)
  return [
    { label: 'For 30 minutes', until: after(30) },
    { label: 'For 1 hour', until: after(60) },
    { label: 'For 2 hours', until: after(120) },
    { label: `Until tomorrow, ${clockOf(at(1))}`, until: at(1).toISOString() },
    { label: `Until next week, ${weekdays[monday.getDay()]} ${clockOf(monday)}`, until: monday.toISOString() },
  ]
}
