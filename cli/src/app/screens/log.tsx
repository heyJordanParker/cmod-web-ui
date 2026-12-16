import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ChevronRight, ScrollText } from 'lucide-react'
import { useState } from 'react'
import type { LogEntry } from '../../shared/schemas.js'
import { Header } from '../components/shell.js'
import { cn } from '../lib/cn.js'
import { queries } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { logRoute } from '../router.js'

const levelColors: Readonly<Record<string, string>> = { error: 'bg-danger', critical: 'bg-danger', warning: 'bg-warning', warn: 'bg-warning' }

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
    <li className="border-b border-line last:border-0">
      <button type="button" onClick={() => setOpen(!isOpen)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-hover">
        <ChevronRight className={cn('mt-1 size-3.5 shrink-0 text-faint transition-transform', isOpen && 'rotate-90')} />
        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', levelColors[entry.level] ?? 'bg-faint')} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{entry.message}</span>
          <span className="text-xs text-faint">
            {entry.mod}
            {entry.count !== undefined && entry.count > 1 && ` · ${entry.count} times`}
          </span>
        </span>
        <span className="shrink-0 text-xs text-faint tabular-nums">{ago(entry.at)}</span>
      </button>
      {isOpen && (
        <div className="flex flex-col gap-2 px-11 pb-3">
          {details !== '' && <pre className="max-h-80 overflow-auto rounded-md border border-line bg-panel p-2.5 font-mono text-xs whitespace-pre-wrap text-muted">{details}</pre>}
          {versionsOf(entry) !== '' && <p className="text-xs text-faint">{versionsOf(entry)}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => void navigator.clipboard.writeText(report)} className="rounded-md border border-line px-2.5 py-1 text-xs hover:bg-hover">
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
    <div className="flex min-h-0 flex-1 flex-col">
      <Header
        actions={
          <select value={mod ?? ''} onChange={(event) => void navigate({ to: '/log', search: event.target.value === '' ? {} : { mod: event.target.value } })} className="rounded-md border border-line bg-panel px-2 py-1 text-[13px]">
            <option value="">Every mod</option>
            {mods.map((each) => (
              <option key={each} value={each}>
                {each}
              </option>
            ))}
          </select>
        }
      >
        <h1 className="font-semibold">Log</h1>
        <span className="text-faint">{entries.length}</span>
      </Header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl py-2">
          {log.isPending && <p className="px-4 py-6 text-muted">Reading the Log…</p>}
          {log.isError && <p className="px-4 py-6 text-danger">{log.error.message}</p>}
          {log.isSuccess && entries.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-muted">
              <ScrollText className="size-6 text-faint" />
              No failure or warning.
            </div>
          )}
          <ul>
            {entries.map((entry) => (
              <EntryRow key={`${entry.mod}/${entry.id}/${entry.at}`} entry={entry} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
