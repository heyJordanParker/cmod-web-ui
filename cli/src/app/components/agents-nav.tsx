import { Part, PlainLines } from './part.js'
import { RoleBadges } from './role-badges.js'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { AlarmClock, ChevronRight, Ellipsis, FolderInput, Pencil, Plus, SquareArrowOutUpRight, Trash2, Circle, CircleCheck, CircleDashed, CircleHelp, Folder, GitBranch, Layers, SquareStack, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { agentStates, countsOf, noProject, openShelves, type Agent, type AgentState, type Counts, type Shelf } from '../../shared/agents.js'
import { plainOf } from '../lib/text.js'
import { api, read } from '../lib/api.js'
import { withFields } from '../../shared/early.js'
import type { Agents } from '../../shared/agents.js'
import { reordered } from '../../shared/project-sections.js'
import { change, useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { baseProjectSection, dropped, projectSections, type Drop, type Move, type ProjectSection } from '../../shared/project-sections.js'
import { lengthSince } from '../lib/time.js'
import { AgentTile } from './agent-look.js'
import { cn } from '../lib/utils.js'
import { useMentionables } from './mention.js'
import { useSessionItems } from './session-items.js'
import { ContextMenu, MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'
import { Asking } from './asked.js'
import { SectionName, useFolded } from './sections.js'
import { Loading } from './loading.js'
import { Age } from './time.js'

const stateLooks: Readonly<Record<AgentState, { readonly name: string; readonly icon: LucideIcon; readonly color: string }>> = {
  blocked: { name: 'Needs you', icon: CircleHelp, color: '#fbbf24' },
  done: { name: 'Done', icon: CircleCheck, color: '#34d399' },
  working: { name: 'Working', icon: CircleDashed, color: '#38bdf8' },
  tasks: { name: 'Tasks running', icon: SquareStack, color: '#a78bfa' },
  idle: { name: 'Idle', icon: Circle, color: '#9b9b9b' },
}

const hues = ['#9ca3af', '#f87171', '#fb923c', '#fbbf24', '#facc15', '#a3e635', '#4ade80', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb7185']

const hueOf = (name: string): string => {
  let index = 0
  for (const glyph of name.normalize('NFKC').trim().toLowerCase() || 'project') index = (index * 31 + (glyph.codePointAt(0) ?? 0)) % hues.length
  return hues[index] ?? '#9ca3af'
}

const monogramOf = (name: string): string => {
  const words = name.normalize('NFKC').trim().match(/[\p{L}\p{N}]+/gu) ?? []
  const first = [...(words[0] ?? 'PR')]
  const second = first.slice(1).find((glyph) => /\p{N}/u.test(glyph)) ?? (words.length > 1 ? [...(words.at(-1) ?? '')][0] : first.at(-1)) ?? first[0] ?? ''
  return `${first[0] ?? ''}${second}`.toUpperCase().slice(0, 2)
}

function Mark({ name, isFolder = false }: { readonly name: string; readonly isFolder?: boolean }) {
  if (isFolder) return <Folder className="size-4 shrink-0 p-px text-muted-foreground/70" />
  const hue = hueOf(name)
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded-[4px] text-[8px] font-bold" style={{ color: hue, backgroundColor: `${hue}24` }}>
      {monogramOf(name)}
    </span>
  )
}

function CountsLine({ counts }: { readonly counts: Counts }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      {agentStates
        .filter((state) => counts[state] > 0)
        .map((state) => {
          const { icon: Icon, color, name } = stateLooks[state]
          return (
            <span key={state} title={name} className="flex items-center gap-1 text-xs font-medium tabular-nums" style={{ color }}>
              <Icon className="size-3" />
              {counts[state]}
            </span>
          )
        })}
    </span>
  )
}

function StateChip({ agent }: { readonly agent: Agent }) {
  if (agent.isOffline) return <span className="shrink-0 text-xs text-muted-foreground/70">Offline</span>
  if (agent.shelf === 'snoozed')
    return (
      <span className="flex shrink-0 items-center gap-1 text-xs" style={{ color: stateLooks.working.color }}>
        <AlarmClock className="size-3" />
        {new Date(agent.snoozedUntil).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
      </span>
    )
  if (agent.shelf === 'settled' || agent.shelf === 'deleted' || agent.state === 'idle') return <span className="shrink-0 text-xs text-muted-foreground/70 tabular-nums"><Age at={agent.at} /></span>
  const { icon: Icon, color, name } = stateLooks[agent.state]
  return (
    <span className="flex h-5 shrink-0 items-center gap-1 rounded-[4px] px-1 text-xs" style={{ color, backgroundColor: `${color}24` }}>
      <Icon className="size-3" />
      {agent.state === 'done' ? name : `${name} ${lengthSince(agent.since)}`}
    </span>
  )
}

const claudeGlyph = 'M20.998 10.949H24v3.102h-3v3.028h-1.487V20H18v-2.921h-1.487V20H15v-2.921H9V20H7.488v-2.921H6V20H4.487v-2.921H3V14.05H0V10.95h3V5h17.998v5.949zM6 10.949h1.488V8.102H6v2.847zm10.51 0H18V8.102h-1.49v2.847z'

function Harness({ harness }: { readonly harness: string }) {
  if (!harness.startsWith('claude')) return <span className="size-3.5 shrink-0 rounded-full border border-muted-foreground/50" title={harness} />
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" aria-label="Claude Code">
      <path fillRule="evenodd" clipRule="evenodd" d={claudeGlyph} fill="#D97757" />
    </svg>
  )
}

const branchOf = (folder: string) => folder.split('/').filter(Boolean).at(-1) ?? folder

type Filter = { readonly project: string | null; readonly checkout: string | null }

const filterKey = 'cmod-web-ui:agents-filter'

const openedKey = 'cmod-web-ui:agents-shelves'

const unfoldedKey = 'cmod-web-ui:agents-unfolded'

function useStored<Value>(key: string, initial: Value): readonly [Value, (value: Value) => void] {
  const [value, setValue] = useState<Value>(() => {
    const stored = localStorage.getItem(key)
    return stored === null ? initial : (JSON.parse(stored) as Value)
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, setValue]
}

function AgentCard({ agent, projectName, hasCheckouts, children, isUnfolded, onFold, isSelected, onNavigate }: { readonly agent: Agent; readonly projectName: string; readonly hasCheckouts: boolean; readonly children: readonly Agent[]; readonly isUnfolded: boolean; readonly onFold: () => void; readonly isSelected: boolean; readonly onNavigate: () => void }) {
  const sessions = useMentionables()
  const subagents = children.length
  const isFaded = agent.isOffline || agent.shelf === 'settled' || agent.shelf === 'snoozed' || agent.shelf === 'deleted'
  const meta = [projectName, agent.isRemote ? agent.machine : null].filter(Boolean).join(' · ')
  const navigate = useNavigate()
  const canMove = useShown(queries.meta()).data?.sections.includes('machines') === true
  const { items } = useSessionItems(agent.id, canMove)
  const open: Action = { label: 'Open', icon: <SquareArrowOutUpRight />, onSelect: () => (onNavigate(), void navigate({ to: '/sessions/$id', params: { id: agent.id } })) }
  return (
    <ContextMenu items={[open, ...items]}>
    <div className={cn('rounded-lg transition-colors', isSelected ? 'bg-accent' : 'hover:bg-accent/60')}>
      <Link to="/sessions/$id" params={{ id: agent.id }} onClick={onNavigate} data-session={agent.id} className={cn('flex flex-col px-2 py-1', isFaded && 'opacity-70')}>
        <span className="flex h-5 items-center gap-1">
          <Mark name={projectName} isFolder={agent.project === noProject} />
          <span className="min-w-0 truncate text-xs text-muted-foreground/70">{meta}</span>
          {hasCheckouts && (
            <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground/70">
              <GitBranch className="size-3 shrink-0" />
              <span className="truncate">{agent.branch || branchOf(agent.checkout)}</span>
            </span>
          )}
          <span className="flex-1" />
          <StateChip agent={agent} />
        </span>
        <span className="flex items-start gap-2 *:min-h-5">
          <span className="flex shrink-0 items-center gap-2">
            <Harness harness={agent.harness} />
            <AgentTile id={agent.id} size="chip" className="-ml-0.5 size-4" />
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
            <span className={cn('max-w-max grow basis-12 truncate', isFaded ? 'text-muted-foreground' : 'text-foreground', agent.isUnread ? 'font-semibold' : 'font-medium')}>{plainOf(agent.title, sessions)}</span>
            <RoleBadges id={agent.id} />
          </span>
          {children.length + agent.resting > 0 && (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault()
                onFold()
              }}
              className="flex shrink-0 items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {subagents === 1 ? 'Subagent 1' : subagents === 0 ? 'Subagents' : `Subagents ${subagents}`}
              <ChevronRight className={cn('size-3.5 transition-transform', isUnfolded && 'rotate-90')} />
            </button>
          )}
        </span>
        <span className="h-5 truncate text-xs text-muted-foreground/70">{agent.lastSaid === '' ? 'No reply yet' : plainOf(agent.lastSaid, sessions)}</span>
      </Link>
      {isUnfolded && children.length > 0 && (
        <div className="flex flex-col pb-1 pl-6">
          {children.map((child) => (
            <ChildRow key={child.id} child={child} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
    </ContextMenu>
  )
}

function ChildRow({ child, onNavigate }: { readonly child: Agent; readonly onNavigate: () => void }) {
  const sessions = useMentionables()
  const navigate = useNavigate()
  const canMove = useShown(queries.meta()).data?.sections.includes('machines') === true
  const { items } = useSessionItems(child.id, canMove)
  const open: Action = { label: 'Open', icon: <SquareArrowOutUpRight />, onSelect: () => (onNavigate(), void navigate({ to: '/sessions/$id', params: { id: child.id } })) }
  return (
    <ContextMenu items={[open, ...items]}>
            <Link to="/sessions/$id" params={{ id: child.id }} onClick={onNavigate} data-session={child.id} className="flex h-6 items-center gap-2 rounded-control px-2 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground">
              <span className="min-w-0 flex-1 truncate">{plainOf(child.title, sessions)}</span>
              <StateChip agent={child} />
            </Link>
    </ContextMenu>
  )
}

const shelfTitles: Readonly<Record<Shelf, string>> = { pinned: 'Pinned', active: 'Active', working: 'Working', snoozed: 'Snoozed', settled: 'Settled', deleted: 'Deleted' }

function ShelfHead({ shelf, count, isOpen, onToggle }: { readonly shelf: Shelf; readonly count: number; readonly isOpen: boolean | null; readonly onToggle: () => void }) {
  const title = (
    <>
      <span>{shelfTitles[shelf]}</span>
      {isOpen !== null && <span className="tabular-nums">{count}</span>}
      <span className="h-px flex-1 bg-border" />
      {isOpen !== null && <ChevronRight className={cn('size-3.5 transition-transform', isOpen && 'rotate-90')} />}
    </>
  )
  const style = 'mt-2 flex w-full items-center gap-2 px-2 py-1 text-xs text-muted-foreground/70'
  return isOpen === null ? (
    <h3 className={style}>{title}</h3>
  ) : (
    <button type="button" onClick={onToggle} className={cn(style, 'hover:text-muted-foreground')}>
      {title}
    </button>
  )
}

const projectDrag = 'text/x-cmod-project'

const ordered = (listed: Agents, move: Move): Agents => {
  const order = reordered(listed.projects.map((each) => each.key), move)
  return withFields(listed, { projects: listed.projects.toSorted((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) })
}

function useProjectSections() {
  const stored = useShown(queries.projectSections())
  const saving = useMutation({
    mutationFn: (sections: readonly ProjectSection[]) => change({ lane: 'projects', draws: [{ key: queries.projectSections().queryKey, isExact: true, draw: (held: { readonly sections: readonly ProjectSection[] }) => withFields(held, { sections }) }], refused: 'Sections not changed', send: () => read(api.agents.sections.$put({ json: { sections: [...sections] } })) }),
  })
  const ordering = useMutation({
    mutationFn: (move: Move) => change({ lane: 'projects', draws: [{ key: queries.agents().queryKey, isExact: true, draw: (listed: Agents) => ordered(listed, move) }], refused: 'Projects not moved', send: () => read(api.agents.order.$post({ json: { projects: [...move.projects], before: move.before } })) }),
  })
  return { saved: stored.data?.sections ?? [], save: (sections: readonly ProjectSection[]) => saving.mutate(sections), order: (move: Move) => ordering.mutate(move), error: stored.error }
}

export function AgentsNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const listing = useShown(queries.agents())
  const params = useParams({ strict: false }) as { readonly id?: string }
  const navigate = useNavigate()
  const [filter, setFilter] = useStored<Filter>(filterKey, { project: null, checkout: null })
  const [opened, setOpened] = useStored<readonly Shelf[]>(openedKey, [])
  const [unfolded, setUnfolded] = useStored<readonly string[]>(unfoldedKey, [])
  const data = listing.data
  const model = useMemo(() => {
    const agents = data?.agents ?? []
    const childrenOf = new Map<string, Agent[]>()
    for (const agent of agents) if (agent.parent !== '' && agent.shelf === null) childrenOf.set(agent.parent, [...(childrenOf.get(agent.parent) ?? []), agent])
    const tops = agents.filter((agent) => agent.parent === '' && agent.shelf !== null)
    const names = new Map((data?.projects ?? []).map((project) => [project.key, project.name]))
    const inFilter = tops.filter((agent) => (filter.project === null || agent.project === filter.project) && (filter.checkout === null || agent.checkout === filter.checkout))
    const pinRank = (agent: Agent) => {
      const at = (data?.pinOrder ?? []).indexOf(agent.id)
      return at === -1 ? Infinity : at
    }
    const shelved = (shelf: Shelf) => inFilter.filter((agent) => agent.shelf === shelf).toSorted(shelf === 'pinned' ? (a, b) => pinRank(a) - pinRank(b) || b.pinnedAt.localeCompare(a.pinnedAt) : (a, b) => b.at.localeCompare(a.at))
    return { tops, childrenOf, names, shelved }
  }, [data, filter])
  const projects = data?.projects ?? []
  const pick = (next: Filter) => {
    setFilter(next)
    const [owner, name] = (next.project ?? '').split('/')
    if (owner !== undefined && name !== undefined && next.project !== noProject) void navigate({ to: '/projects/$owner/$name', params: { owner, name } })
    onNavigate()
  }
  const row = 'flex h-8 w-full items-center gap-2 rounded-control px-2 text-left transition-colors hover:bg-accent'
  const arranged = useProjectSections()
  const saved = arranged.saved
  const sections = projectSections(saved, projects.map((project) => project.key))
  const save = arranged.save
  const drop = (project: string, on: Drop) => {
    if (project === '') return
    const { sections: next, move } = dropped(saved, projects.map((each) => each.key), project, on)
    save(next)
    if (move !== null) arranged.order(move)
  }
  const [folded, fold] = useFolded('cmod-web-ui:folded-project-sections')
  const [over, setOver] = useState<string | null>(null)
  const [naming, setNaming] = useState<{ readonly id: string | null; readonly name: string } | null>(null)
  const sectionItems = (id: string, name: string, isBase: boolean): Action[] => [
    { label: 'Create a section', icon: <Plus />, onSelect: () => setNaming({ id: null, name: '' }) },
    ...(isBase ? [] : [{ label: 'Rename section', icon: <Pencil />, onSelect: () => setNaming({ id, name }) }, null, { label: 'Delete section', icon: <Trash2 />, isDestructive: true, onSelect: () => save(saved.filter((each) => each.id !== id)) }]),
  ]
  const projectItems = (project: (typeof projects)[number]): Action[] => [
    { label: 'Show this project', icon: <Folder />, onSelect: () => pick({ project: project.key, checkout: null }) },
    ...(project.checkouts.length > 1 ? project.checkouts.map((checkout) => ({ label: checkout.branch || branchOf(checkout.folder), icon: <GitBranch />, onSelect: () => pick({ project: project.key, checkout: checkout.folder }) })) : []),
    { label: 'Move to', icon: <FolderInput />, items: sections.map((each) => ({ label: each.name, isDisabled: each.projects.includes(project.key), onSelect: () => drop(project.key, { section: each.id }) })) },
    null,
    { label: 'All projects', icon: <Layers />, onSelect: () => (setFilter({ project: null, checkout: null }), onNavigate()) },
  ]
  return (
    <>
      {listing.isPending && <Loading rows={6} className="px-2.5 py-2" />}
      {listing.isError && <p className="px-2.5 py-2 text-xs text-destructive">{listing.error.message}</p>}
      {data !== undefined && (
        <>
          <button type="button" onClick={() => (setFilter({ project: null, checkout: null }), onNavigate())} className={cn(row, filter.project === null && 'bg-accent')}>
            <Layers className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate font-medium">All projects</span>
            <CountsLine counts={countsOf(model.tops)} />
          </button>
          {sections.map((section) => {
            const isFolded = folded.has(section.id)
            const isBase = section.id === baseProjectSection
            const items = sectionItems(section.id, section.name, isBase)
            return (
              <section key={section.id} className="group/section" onDragOver={(event) => event.dataTransfer.types.includes(projectDrag) && event.preventDefault()} onDrop={(event) => !event.defaultPrevented && drop(event.dataTransfer.getData(projectDrag), { section: section.id })}>
                <ContextMenu items={items}>
                  <h2 className="flex items-center gap-1 px-2 pt-2 pb-1 text-xs text-muted-foreground/70">
                    <button type="button" onClick={() => fold(section.id)} className="flex min-w-0 flex-1 items-center gap-1 hover:text-muted-foreground">
                      <ChevronRight className={cn('size-3.5 shrink-0 transition-transform', !isFolded && 'rotate-90')} />
                      <span className="truncate">{section.name}</span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<button type="button" aria-label={`${section.name} options`} className="rounded p-0.5 opacity-0 group-hover/section:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
                        {isBase ? <Plus className="size-3.5" /> : <Ellipsis className="size-3.5" />}
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <MenuActions items={items} />
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </h2>
                </ContextMenu>
                {!isFolded &&
                  section.projects.map((key) => {
                    const project = projects.find((each) => each.key === key)
                    if (project === undefined) return null
                    const inProject = model.tops.filter((agent) => agent.project === project.key)
                    return (
                      <ContextMenu key={project.key} items={projectItems(project)}>
                        <div
                          draggable
                          onDragStart={(event) => event.dataTransfer.setData(projectDrag, project.key)}
                          onDragOver={(event) => {
                            if (!event.dataTransfer.types.includes(projectDrag)) return
                            event.preventDefault()
                            setOver(project.key)
                          }}
                          onDragLeave={() => setOver(null)}
                          onDrop={(event) => {
                            setOver(null)
                            const dragged = event.dataTransfer.getData(projectDrag)
                            if (dragged === '' || dragged === project.key) return
                            event.preventDefault()
                            drop(dragged, { before: project.key })
                          }}
                          className={cn('rounded-control', over === project.key && 'shadow-[inset_0_2px_0_var(--color-primary)]')}
                        >
                          <button type="button" onClick={() => pick({ project: project.key, checkout: null })} className={cn(row, filter.project === project.key && filter.checkout === null && 'bg-accent')}>
                            <Mark name={project.name} isFolder={project.key === noProject} />
                            <span className="min-w-0 flex-1 truncate font-medium">{project.name}</span>
                            <CountsLine counts={countsOf(inProject)} />
                          </button>
                          {project.checkouts.length > 1 &&
                            project.checkouts.map((checkout) => (
                              <button key={`${checkout.machine}\0${checkout.folder}`} type="button" title={checkout.folder} onClick={() => pick({ project: project.key, checkout: checkout.folder })} className={cn(row, 'h-7 pl-8 text-muted-foreground', filter.project === project.key && filter.checkout === checkout.folder && 'bg-accent text-foreground')}>
                                <GitBranch className="size-3 shrink-0" />
                                <span className="min-w-0 flex-1 truncate">{checkout.branch || branchOf(checkout.folder)}</span>
                                <CountsLine counts={countsOf(inProject.filter((agent) => agent.checkout === checkout.folder))} />
                              </button>
                            ))}
                        </div>
                      </ContextMenu>
                    )
                  })}
                {!isFolded && section.projects.length === 0 && <p className="px-2.5 py-1 text-xs text-muted-foreground/70">Drag a project here</p>}
              </section>
            )
          })}
          {(arranged.error ?? null) !== null && <p className="px-2.5 py-1 text-xs text-destructive">{arranged.error?.message}</p>}
          <Asking>{naming !== null && (
            <SectionName
              title={naming.id === null ? 'Create a section' : 'Rename section'}
              initial={naming.name}
              onDone={(name) => {
                setNaming(null)
                if (name !== null) save(naming.id === null ? [{ id: `section-${Date.now().toString(36)}`, name, projects: [] }, ...saved] : saved.map((each) => (each.id === naming.id ? { ...each, name } : each)))
              }}
            />
          )}</Asking>
          <div className="my-2 h-px bg-border" />
          {(['pinned', 'active', 'working', 'snoozed', 'settled', 'deleted'] as const).map((shelf) => {
            const agents = model.shelved(shelf)
            if (agents.length === 0) return null
            const isOpen = openShelves.has(shelf) ? null : opened.includes(shelf)
            return (
              <section key={shelf} style={{ contentVisibility: 'auto' } as CSSProperties}>
                <ShelfHead shelf={shelf} count={agents.length} isOpen={isOpen} onToggle={() => setOpened(opened.includes(shelf) ? opened.filter((each) => each !== shelf) : [...opened, shelf])} />
                {isOpen !== false &&
                  agents.map((agent) => (
                    <Part key={agent.id} name="a session in the sidebar" of={agent} plain={() => <PlainLines className="px-2.5 py-1" lines={[{ text: agent.title, to: `/sessions/${agent.id}` }]} />}>
                    <AgentCard
                      agent={agent}
                      projectName={model.names.get(agent.project) ?? agent.project}
                      hasCheckouts={(projects.find((project) => project.key === agent.project)?.checkouts.length ?? 0) > 1}
                      children={model.childrenOf.get(agent.id) ?? []}
                      isUnfolded={unfolded.includes(agent.id)}
                      onFold={() => setUnfolded(unfolded.includes(agent.id) ? unfolded.filter((each) => each !== agent.id) : [...unfolded, agent.id])}
                      isSelected={agent.id === params.id}
                      onNavigate={onNavigate}
                    />
                    </Part>
                  ))}
              </section>
            )
          })}
          {model.tops.length === 0 && <p className="px-2.5 py-2 text-xs text-muted-foreground/70">No session runs on any machine.</p>}
        </>
      )}
    </>
  )
}
