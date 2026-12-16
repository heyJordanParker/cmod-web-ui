import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { History as HistoryIcon } from 'lucide-react'
import { queries } from '../lib/query.js'
import { ago } from '../lib/time.js'

const callNouns: Readonly<Record<string, readonly [string, string]>> = {
  Bash: ['command', 'commands'],
  Read: ['read', 'reads'],
  Edit: ['edit', 'edits'],
  Write: ['write', 'writes'],
  Grep: ['search', 'searches'],
  Glob: ['search', 'searches'],
}

function callsLine(calls: Readonly<Record<string, number>>): string {
  const counted = new Map<string, number>()
  for (const [name, count] of Object.entries(calls)) {
    const [one, many] = callNouns[name] ?? ['tool call', 'tool calls']
    counted.set(`${one}|${many}`, (counted.get(`${one}|${many}`) ?? 0) + count)
  }
  return [...counted.entries()].map(([nouns, count]) => `${count} ${nouns.split('|')[count === 1 ? 0 : 1]}`).join(' · ')
}

const duration = (seconds: number) => (seconds < 60 ? `${seconds}s` : seconds < 3600 ? `${Math.round(seconds / 60)}m` : `${(seconds / 3600).toFixed(1)}h`)

export function History({ session }: { readonly session: string }) {
  const history = useQuery(queries.history(session))
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col px-4 py-4">
        {history.isPending && <p className="text-muted">Reading the session's turns…</p>}
        {history.isError && <p className="text-danger">{history.error.message}</p>}
        {history.data?.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-16 text-muted">
            <HistoryIcon className="size-6 text-faint" />
            No prompt yet.
          </div>
        )}
        <ol className="flex flex-col">
          {history.data?.map((row) => (
            <li key={row.id}>
              <Link to="/sessions/$id" params={{ id: session }} search={{ at: row.id }} className="flex flex-col gap-0.5 rounded-lg px-3 py-2.5 hover:bg-hover">
                <div className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{row.prompt || 'An empty prompt'}</span>
                  <span className="shrink-0 text-xs text-faint tabular-nums">
                    {row.seconds !== null && `${duration(row.seconds)} · `}
                    {ago(row.at)}
                  </span>
                </div>
                {row.from !== null && <span className="text-xs text-faint">from {row.from}</span>}
                {row.hasDetails && (Object.keys(row.calls).length > 0 || row.reply !== '') && (
                  <div className="flex min-w-0 gap-2 text-[13px] text-muted">
                    {Object.keys(row.calls).length > 0 && <span className="shrink-0 text-faint">{callsLine(row.calls)}</span>}
                    {row.reply !== '' && <span className="min-w-0 truncate">{row.reply}</span>}
                  </div>
                )}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
