import { useMutation } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { comesBackAt, customReminder, dayOf, reminderTimes, reminderUnits, timeOf, type CustomReminder } from '../../shared/reminders.js'
import { api, read } from '../lib/api.js'
import { queryClient } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { Button } from './ui/button.js'
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'

let asked: string | null = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener))

export const askCustomReminder = (thread: string | null) => {
  asked = thread
  for (const listener of listeners) listener()
}

export function useRemind(thread: string) {
  return useMutation({ mutationFn: (until: string) => read(api.board.inbox[':id'].snooze.$post({ param: { id: thread }, json: { until } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['board', 'inbox'] }) })
}

export const remindChoices = (remind: (until: string) => void, thread: string) => [
  ...reminderTimes(new Date()).map((each) => ({ label: `${each.label}  ·  ${each.detail}`, onSelect: () => remind(each.until) })),
  { label: 'Custom…', onSelect: () => askCustomReminder(thread) },
]

function CustomReminderDialog({ thread }: { readonly thread: string }) {
  const remind = useRemind(thread)
  const now = new Date()
  const later = new Date(now.getTime() + 3_600_000)
  const [form, setForm] = useState<CustomReminder>({ mode: 'date', day: dayOf(later), time: timeOf(later), amount: '30', unit: 'minutes' })
  const [error, setError] = useState<string | null>(null)
  const until = customReminder(form, new Date())
  const change = (to: Partial<CustomReminder>) => (setForm((before) => ({ ...before, ...to })), setError(null))
  const choice = (isOn: boolean) => cn('rounded-md border px-2.5 py-1 text-[13px]', isOn ? 'border-primary/60 bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:text-foreground')
  return (
    <Dialog open onOpenChange={(open) => !open && askCustomReminder(null)}>
      <DialogPopup className="max-w-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (until === null) return setError(form.mode === 'date' ? 'Pick a day and time in the future.' : 'Enter an amount above zero.')
            remind.mutate(until)
            askCustomReminder(null)
          }}
        >
          <DialogHeader>
            <DialogTitle>Remind me about this</DialogTitle>
            <DialogDescription>{until === null ? 'Choose when this thread comes back to your Activity.' : `It comes back ${comesBackAt(until, now)}.`}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 px-6 pb-6">
            <div role="tablist" className="flex gap-1.5">
              <button type="button" role="tab" aria-selected={form.mode === 'date'} className={choice(form.mode === 'date')} onClick={() => change({ mode: 'date' })}>
                Date and time
              </button>
              <button type="button" role="tab" aria-selected={form.mode === 'duration'} className={choice(form.mode === 'duration')} onClick={() => change({ mode: 'duration' })}>
                Duration
              </button>
            </div>
            {form.mode === 'date' ? (
              <div className="flex gap-2">
                <label className="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
                  Date
                  <Input type="date" aria-label="Date" autoFocus value={form.day} min={dayOf(now)} onChange={(event) => change({ day: event.target.value })} />
                </label>
                <label className="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
                  Time
                  <Input type="time" aria-label="Time" value={form.time} onChange={(event) => change({ time: event.target.value })} />
                </label>
              </div>
            ) : (
              <div className="flex items-end gap-2">
                <label className="flex w-24 flex-col gap-1 text-xs text-muted-foreground">
                  Remind me in
                  <Input type="number" min={1} aria-label="Amount" autoFocus value={form.amount} onChange={(event) => change({ amount: event.target.value })} />
                </label>
                <div className="flex gap-1.5 pb-0.5">
                  {reminderUnits.map((unit) => (
                    <button key={unit.id} type="button" className={choice(form.unit === unit.id)} onClick={() => change({ unit: unit.id })}>
                      {unit.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {error !== null && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => askCustomReminder(null)}>
              Cancel
            </Button>
            <Button type="submit">Remind me</Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}

export function CustomReminderHost() {
  const thread = useSyncExternalStore(subscribe, () => asked)
  return thread === null ? null : <CustomReminderDialog key={thread} thread={thread} />
}
