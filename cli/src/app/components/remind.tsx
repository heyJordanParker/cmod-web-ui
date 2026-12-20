import { useMutation } from '@tanstack/react-query'
import { useState, useSyncExternalStore } from 'react'
import { comesBackAt, customReminder, dayOf, reminderTimes, reminderUnits, timeOf, type CustomReminder } from '../../shared/reminders.js'
import { api, read } from '../lib/api.js'
import { queryClient } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { Button } from './ui/button.js'
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPopup, DialogTitle } from './ui/dialog.js'
import { Input } from './ui/input.js'

type Asked = { readonly thread: string } | { readonly pause: true } | null

let asked: Asked = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => (listeners.add(listener), () => void listeners.delete(listener))

const ask = (to: Asked) => {
  asked = to
  for (const listener of listeners) listener()
}

export const askCustomReminder = (thread: string) => ask({ thread })

export const askCustomPause = () => ask({ pause: true })

export function usePause() {
  return useMutation({ mutationFn: (until: string | null) => read(api.board.inbox.pause.$put({ json: { until } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['board', 'inbox'] }) })
}

export function useRemind(thread: string) {
  return useMutation({ mutationFn: (until: string) => read(api.board.inbox[':id'].snooze.$post({ param: { id: thread }, json: { until } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['board', 'inbox'] }) })
}

export const remindChoices = (remind: (until: string) => void, thread: string) => [
  ...reminderTimes(new Date()).map((each) => ({ label: `${each.label}  ·  ${each.detail}`, onSelect: () => remind(each.until) })),
  { label: 'Custom…', onSelect: () => askCustomReminder(thread) },
]

function CustomTimeDialog({ title, describe, action, onPick }: { readonly title: string; readonly describe: (until: string | null) => string; readonly action: string; readonly onPick: (until: string) => void }) {
  const now = new Date()
  const later = new Date(now.getTime() + 3_600_000)
  const [form, setForm] = useState<CustomReminder>({ mode: 'date', day: dayOf(later), time: timeOf(later), amount: '30', unit: 'minutes' })
  const [error, setError] = useState<string | null>(null)
  const until = customReminder(form, new Date())
  const change = (to: Partial<CustomReminder>) => (setForm((before) => ({ ...before, ...to })), setError(null))
  const choice = (isOn: boolean) => cn('rounded-md border px-2.5 py-1 text-[13px]', isOn ? 'border-primary/60 bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:text-foreground')
  return (
    <Dialog open onOpenChange={(open) => !open && ask(null)}>
      <DialogPopup className="max-w-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (until === null) return setError(form.mode === 'date' ? 'Pick a day and time in the future.' : 'Enter an amount above zero.')
            onPick(until)
            ask(null)
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{describe(until === null ? null : comesBackAt(until, now))}</DialogDescription>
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
                  For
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
            <Button type="button" variant="ghost" onClick={() => ask(null)}>
              Cancel
            </Button>
            <Button type="submit">{action}</Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  )
}

function CustomReminder({ thread }: { readonly thread: string }) {
  const remind = useRemind(thread)
  return <CustomTimeDialog title="Remind me about this" describe={(at) => (at === null ? 'Choose when this thread comes back to your Activity.' : `It comes back ${at}.`)} action="Remind me" onPick={remind.mutate} />
}

function CustomPause() {
  const pause = usePause()
  return <CustomTimeDialog title="Pause notifications" describe={(at) => (at === null ? 'Choose when notifications start again.' : `Notifications start again ${at}.`)} action="Pause" onPick={pause.mutate} />
}

export function CustomTimeHost() {
  const shown = useSyncExternalStore(subscribe, () => asked)
  if (shown === null) return null
  return 'thread' in shown ? <CustomReminder key={shown.thread} thread={shown.thread} /> : <CustomPause />
}
