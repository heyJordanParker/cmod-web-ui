import { plainOf } from '../lib/text.js'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { queries } from '../lib/query.js'
import { SettingsPage } from './settings.js'
import { Loading } from '../components/loading.js'

export function RolesScreen() {
  const roles = useQuery(queries.roles())
  return (
    <SettingsPage title="Roles" description="Each project's roles, what each one holds an agent to, and the role each session is in. A session changes its role from its own screen.">
      {roles.isPending && <Loading />}
      {roles.isError && <p className="text-[13px] text-destructive">{roles.error.message}</p>}
      {roles.data !== undefined && roles.data.every((project) => project.roles.length === 0 && project.problem === null) && <p className="text-[13px] text-muted-foreground/70">No project with a session defines a role.</p>}
      {roles.data?.filter((project) => project.roles.length > 0 || project.problem !== null).map((project) => (
        <section key={project.project} className="flex flex-col gap-2">
          <h3 className="truncate font-mono text-xs text-muted-foreground/70">{project.project}</h3>
          {project.problem !== null && <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-[13px] whitespace-pre-wrap text-warning">{project.problem}</p>}
          {project.roles.length > 0 && (
          <ul className="flex flex-col overflow-hidden rounded-xl border border-border">
            {project.roles.map((role) => {
              const members = project.sessions.filter((each) => each.role === role.name)
              return (
                <li key={role.name} className="flex flex-col gap-2 border-b border-border px-4 py-3 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: role.color ?? 'var(--muted-foreground)' }} />
                    <span className="font-medium">{role.name}</span>
                    {role.isDefault && <span className="rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground/70">default</span>}
                    <span className="ml-auto text-xs text-muted-foreground/70">{members.length === 1 ? '1 session' : `${members.length} sessions`}</span>
                  </div>
                  {role.description !== '' && <p className="text-[13px] text-muted-foreground">{role.description}</p>}
                  {members.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {members.map((member) => (
                        <Link key={member.id} to="/sessions/$id" params={{ id: member.id }} className="max-w-56 truncate rounded-md border border-border bg-card px-2 py-0.5 text-xs text-foreground hover:bg-accent">
                          {plainOf(member.title, []) || member.id.slice(0, 8)}
                        </Link>
                      ))}
                    </div>
                  )}
                  {(role.facts.length > 0 || role.hooks.length > 0) && (
                    <details className="text-[13px]">
                      <summary className="cursor-pointer text-xs text-muted-foreground/70 hover:text-muted-foreground">
                        {[role.facts.length > 0 ? `${role.facts.length} ${role.facts.length === 1 ? 'fact' : 'facts'}` : '', role.hooks.length > 0 ? `${role.hooks.length} ${role.hooks.length === 1 ? 'hook' : 'hooks'}` : ''].filter((each) => each !== '').join(' · ')}
                      </summary>
                      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
                        {role.facts.map((fact) => (
                          <li key={fact}>{fact}</li>
                        ))}
                      </ul>
                      {role.hooks.length > 0 && (
                        <ul className="mt-2 flex flex-col gap-1">
                          {role.hooks.map((hook) => (
                            <li key={hook.name} className="flex items-center gap-2 text-xs">
                              <span className="font-mono text-foreground">{hook.name}</span>
                              <span className="text-muted-foreground/70">{hook.events.join(', ')}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  )}
                </li>
              )
            })}
          </ul>
          )}
        </section>
      ))}
    </SettingsPage>
  )
}
