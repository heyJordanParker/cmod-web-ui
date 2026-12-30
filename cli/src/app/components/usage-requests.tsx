import { useState } from 'react'
import { cn } from '../lib/utils.js'
import { useRequests } from '../data/usage.js'
import { outcomeNames } from './usage-accounts.js'
import { Section } from './usage-parts.js'

/** Every account's requests by the hour, for the last 7 days. */
export function Requests() {
  const history = useRequests()
  const [over, setOver] = useState<number>()
  if (history == null) return null
  const hourMs = 60 * 60 * 1000
  const start = Math.floor(Date.parse(history.now) / hourMs) * hourMs - 167 * hourMs
  const slots = Array.from({ length: 168 }, (_, at) => ({ at: start + at * hourMs, requests: 0, outcomes: {} as Record<string, number> }))
  for (const { hours } of history.accounts)
    for (const hour of hours) {
      const slot = slots[Math.round((Date.parse(hour.at) - start) / hourMs)]
      if (slot === undefined) continue
      slot.requests += hour.requests
      for (const [outcome, count] of Object.entries(hour.outcomes)) slot.outcomes[outcome] = (slot.outcomes[outcome] ?? 0) + count
    }
  const peak = Math.max(1, ...slots.map(({ requests }) => requests))
  const sum = (outcome: string) => slots.reduce((all, { outcomes }) => all + (outcomes[outcome] ?? 0), 0)
  const shown = over === undefined ? undefined : slots[over]
  const said = (count: (outcome: string) => number) => Object.entries(outcomeNames).filter(([outcome]) => count(outcome) > 0).map(([outcome, name]) => `${count(outcome).toLocaleString('en')} ${name}`)
  return (
    <Section title="Requests, last 7 days">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px]">
          <span className="font-medium tabular-nums">{(shown?.requests ?? slots.reduce((all, { requests }) => all + requests, 0)).toLocaleString('en')} requests</span>
          {said((outcome) => (shown === undefined ? sum(outcome) : (shown.outcomes[outcome] ?? 0))).map((each) => <span key={each} className="text-warning">{each}</span>)}
          <span className="ml-auto text-xs text-muted-foreground">{shown === undefined ? 'per hour' : new Date(shown.at).toLocaleString('en', { weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}</span>
        </div>
        <div className="flex h-24 items-end border-b border-input" onPointerLeave={() => setOver(undefined)}>
          {slots.map(({ at, requests, outcomes }, index) => {
            const ok = outcomes['ok'] ?? 0
            return (
              <div key={at} onPointerEnter={() => setOver(index)} className={cn('flex h-full flex-1 flex-col justify-end px-[0.5px]', over === index && 'bg-accent')}>
                {requests - ok > requests / 100 && <span className="block bg-warning" style={{ height: `${Math.max(2, ((requests - ok) / peak) * 100)}%` }} />}
                <span className="block bg-primary" style={{ height: `${(ok / peak) * 100}%` }} />
              </div>
            )
          })}
        </div>
        <div className="relative h-4 text-2xs text-muted-foreground">
          {slots.map(({ at }, index) => (new Date(at).getHours() === 0 ? <span key={at} className="absolute whitespace-nowrap" style={{ left: `${(index / 168) * 100}%` }}>{new Date(at).toLocaleDateString('en', { weekday: 'short', day: 'numeric' })}</span> : null))}
        </div>
      </div>
    </Section>
  )
}
