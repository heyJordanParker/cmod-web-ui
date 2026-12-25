import { Part, PlainLines } from '../components/part.js'
import { plainAnswer } from '../../shared/plain.js'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ChevronRight, ScrollText } from 'lucide-react'
import { useState } from 'react'
import type { LogEntry } from '../../shared/schemas.js'
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select.js'
import { cn } from '../lib/utils.js'
import { queries } from '../lib/query.js'
import { Age } from '../components/time.js'
import { logRoute } from '../router.js'
import { SettingsPage } from './settings.js'
import { Loading } from '../components/loading.js'

const levelColors: Readonly<Record<string, string>> = { error: 'bg-destructive', critical: 'bg-destructive', warning: 'bg-warning', warn: 'bg-warning' }

function detailsOf(entry: LogEntry): string {
  if (entry.details === undefined || entry.details === null) return ''
  return typeof entry.details === 'string' ? entry.details : JSON.stringify(entry.details, null, 2)
}

function versionsOf(entry: LogEntry): string {
  if (typeof entry.versions !== 'object' || entry.versions === null) return ''
  return Object.entries(entry.versions as Record<string, unknown>)
    .map(([name, version]) => `${name} ${Array.isArray(version) ? version.join(', ') : String(version)}`)
    .join(' · ')
}

function EntryRow({ entry }: { readonly entry: LogEntry }) {
  const [isOpen, setOpen] = useState(false)
  const details = detailsOf(entry)
  const report = `${entry.mod}: ${entry.message}\n${details}\n${versionsOf(entry)}`.trim()
  return (
    <li className="border-b border-border last:border-0">
      <button type="button" onClick={() => setOpen(!isOpen)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-accent">
        <ChevronRight className={cn('mt-1 size-3.5 shrink-0 text-muted-foreground/70 transition-transform', isOpen && 'rotate-90')} />
        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', levelColors[entry.level] ?? 'bg-muted-foreground/70')} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{entry.message}</span>
          <span className="text-xs text-muted-foreground/70">
            {entry.mod}
            {entry.count !== undefined && entry.count > 1 && ` · ${entry.count} times`}
          </span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground/70 tabular-nums"><Age at={entry.at} /></span>
      </button>
      {isOpen && (
        <div className="flex flex-col gap-2 px-11 pb-3">
          {details !== '' && <pre className="max-h-80 overflow-auto rounded-control border border-border bg-background p-2.5 font-mono text-xs whitespace-pre-wrap text-muted-foreground">{details}</pre>}
          {versionsOf(entry) !== '' && <p className="text-xs text-muted-foreground/70">{versionsOf(entry)}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => void navigator.clipboard.writeText(report)} className="rounded-md border border-border px-2.5 py-1 text-xs hover:bg-accent">
              Copy
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

export function LogScreen() {
  const log = useQuery(queries.log())
  const { mod } = logRoute.useSearch()
  const navigate = useNavigate()
  const entries = (log.data ?? []).filter((entry) => mod === undefined || entry.mod === mod)
  const mods = [...new Set((log.data ?? []).map((entry) => entry.mod))].sort()
  return (
    <SettingsPage
      title="Log"
      description="Failures and warnings from our mods, newest first."
      actions={
        <NativeSelect aria-label="Mod" size="sm" value={mod ?? ''} onChange={(event) => void navigate({ to: '/settings/log', search: event.target.value === '' ? {} : { mod: event.target.value } })} className="text-[13px]">
          <NativeSelectOption value="">Every mod</NativeSelectOption>
          {mods.map((each) => (
            <NativeSelectOption key={each} value={each}>
              {each}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      }
    >
      {log.isPending && <Loading />}
      {log.isError && <p className="text-destructive">{log.error.message}</p>}
      {log.isSuccess && entries.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
          <ScrollText className="size-6 text-muted-foreground/70" />
          No failure or warning.
        </div>
      )}
      {entries.length > 0 && (
        <ul className="overflow-hidden rounded-xl border border-border bg-card">
          {entries.map((entry) => (
            <Part key={`${entry.mod}/${entry.id}/${entry.at}`} name="an entry of the Log" of={entry} plain={() => <PlainLines lines={plainAnswer(entry)} />}><EntryRow entry={entry} /></Part>
          ))}
        </ul>
      )}
    </SettingsPage>
  )
}
