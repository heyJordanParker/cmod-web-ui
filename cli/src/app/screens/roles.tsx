import { Part, PlainLines } from '../components/part.js'
import { plainAnswer } from '../../shared/plain.js'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { projectOf, sessionsOf, type Role } from '../../shared/roles.js'
import type { Session } from '../../shared/schemas.js'
import { NamedTile } from '../components/agent-look.js'
import { Loading } from '../components/loading.js'
import { Markdown } from '../components/markdown.js'
import { colorNamed, colors } from '../lib/looks.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { plainOf } from '../lib/text.js'
import { projectName } from './instructions.js'
import { SettingsPage } from './settings.js'

type Running = Pick<Session, 'id' | 'title' | 'agentType' | 'repository'>

export function RolesScreen() {
  const roles = useQuery(queries.roles())
  const sessions = useShown(queries.sessions()).data
  const projects = [...new Set(roles.data?.map((role) => role.project))]
  return (
    <SettingsPage title="Roles" description="Every role, and the agents that hold it. Open a role to read its instructions. A running session gets a change to them when it restarts.">
      {roles.isPending && <Loading rows={4} />}
      {roles.isError && <p className="text-[13px] text-destructive">{roles.error.message}</p>}
      {projects.map((project) => (
        <section key={project} className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-muted-foreground">{projectName(project)}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {roles.data!.filter((role) => role.project === project).map((role) => <Part key={role.name} name="a role" of={role} plain={() => <PlainLines lines={plainAnswer(role)} />}><RoleRow role={role} sessions={sessions} /></Part>)}
          </ul>
        </section>
      ))}
    </SettingsPage>
  )
}

const chip = 'flex max-w-72 items-center gap-1.5 rounded-md border border-border bg-background px-2 py-0.5 text-xs hover:bg-accent'

function RoleRow({ role, sessions }: { readonly role: Role; readonly sessions: readonly Running[] | undefined }) {
  const color = colorNamed(role.color)
  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-accent [&::-webkit-details-marker]:hidden">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color === undefined ? 'var(--muted-foreground)' : colors[color] }} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">{role.name}</span>
            <span className="text-[13px] text-muted-foreground">{role.description}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/70 transition-transform group-open:rotate-90" />
        </summary>
        <div className="border-t border-border px-4 py-3 text-[13px]">
          <Markdown text={role.instructions} />
        </div>
      </details>
      {role.agents.length > 0 && (
        <ul className="flex flex-col gap-2.5 px-4 pb-3 pl-[38px]">
          {role.agents.map((agent) => (
            <AgentLine key={`${agent.project ?? ''}/${agent.name}`} agent={agent} running={sessions === undefined ? undefined : sessionsOf(agent, sessions)} />
          ))}
        </ul>
      )}
    </li>
  )
}

function AgentLine({ agent, running }: { readonly agent: Role['agents'][number]; readonly running: readonly Running[] | undefined }) {
  return (
    <li className="flex flex-wrap items-center gap-1.5">
      <Link to="/settings/agents/$name" params={{ name: agent.name }} search={agent.project === null ? {} : { project: agent.project }} className="mr-1 flex items-center gap-1.5 text-[13px] hover:underline">
        <NamedTile name={agent.name} project={agent.project} />
        {agent.name}
      </Link>
      {running?.length === 0 && <span className="text-xs text-muted-foreground/70">Not running</span>}
      {running
        ?.toSorted((a, b) => projectOf(a.repository ?? '').localeCompare(projectOf(b.repository ?? '')) || a.title.localeCompare(b.title))
        .map((session) => (
          <Link key={session.id} to="/sessions/$id" params={{ id: session.id }} className={chip}>
            <span className="truncate">{plainOf(session.title, []) || session.id.slice(0, 8)}</span>
            {agent.project === null && session.repository !== undefined && <span className="shrink-0 text-muted-foreground/70">{projectName(projectOf(session.repository))}</span>}
          </Link>
        ))}
    </li>
  )
}
