import { useMutation } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { timeLabel } from '@cmodjs/core/references.js'
import { api, read } from '../lib/api.js'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.js'

export const dayMs = 24 * 60 * 60 * 1000

/** How many rows of a long list stand there before the person asks for all. */
export const shownRows = 10

export const percent = (fraction: number) => `${Math.round(fraction * 100)}%`

export const moment = (at: string, now: string) => timeLabel(at, { now: new Date(now), format: 'clock' })

export const smallButton = 'rounded-md border border-border px-2.5 py-1 text-[13px] whitespace-nowrap hover:bg-accent disabled:opacity-40'

function usePanel() {
  return useMutation({ mutationFn: (page: 'dashboard' | 'sign-in') => read(api.usage.panel.$post({ json: { page } })) })
}

export function PanelButton({ page, label }: { readonly page: 'dashboard' | 'sign-in'; readonly label: string }) {
  const panel = usePanel()
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={panel.isPending} onClick={() => panel.mutate(page)} className={smallButton}>
        {label}
      </button>
      {panel.isSuccess && <span className="text-xs text-muted-foreground/70">Opened in the browser on {panel.data.device}</span>}
      {panel.isError && <span className="text-xs text-destructive">{panel.error.message}</span>}
    </span>
  )
}

export function Choice<T extends string>({ label, choices, value, onChoose }: { readonly label: string; readonly choices: readonly (readonly [T, string])[]; readonly value: T; readonly onChoose: (value: T) => void }) {
  return (
    <ToggleGroup aria-label={label} value={[value]} onValueChange={([next]) => next !== undefined && onChoose(next as T)} className="max-w-full overflow-x-auto">
      {choices.map(([key, name]) => (
        <ToggleGroupItem key={key} value={key} className="whitespace-nowrap">
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export const Section = ({ title, action, children }: { readonly title: string; readonly action?: ReactNode; readonly children: ReactNode }) => (
  <section className="flex flex-col gap-3">
    <div className="flex min-h-7 items-center justify-between gap-3">
      <h2 className="text-sm font-semibold">{title}</h2>
      {action}
    </div>
    {children}
  </section>
)
