import type { CSSProperties } from 'react'
import { openShelves, type Agent, type Agents, type Shelf } from '../../../shared/agents.js'
import { Fold } from '../../components/fold.js'
import { Part, PlainLines } from '../../components/part.js'
import { useFolds } from '../../lib/folds.js'
import { browserStore, foldKeys } from '../../lib/storage.js'
import { cn } from '../../lib/utils.js'
import { AgentCard } from './session-card.js'

const shelfTitles: Readonly<Record<Shelf, string>> = { pinned: 'Pinned', active: 'Active', working: 'Working', snoozed: 'Snoozed', settled: 'Settled', deleted: 'Deleted' }

function ShelfHead({ shelf, count, isOpen, onToggle }: { readonly shelf: Shelf; readonly count: number; readonly isOpen: boolean | null; readonly onToggle: () => void }) {
  const title = (
    <>
      <span>{shelfTitles[shelf]}</span>
      {isOpen !== null && <span className="tabular-nums">{count}</span>}
      <span className="h-px flex-1 bg-border" />
    </>
  )
  const style = 'mt-2 flex w-full items-center gap-2 px-2 py-1 text-xs text-muted-foreground/70'
  return isOpen === null ? (
    <h3 className={style}>{title}</h3>
  ) : (
    <Fold isOpen={isOpen} arrow="end" onClick={onToggle} className={cn(style, 'hover:text-muted-foreground')}>
      {title}
    </Fold>
  )
}

type Props = {
  readonly shelved: (shelf: Shelf) => readonly Agent[]
  readonly names: ReadonlyMap<string, string>
  readonly childrenOf: ReadonlyMap<string, readonly Agent[]>
  readonly projects: Agents['projects']
  readonly selected: string | undefined
  readonly onNavigate: () => void
}

/** The sessions, shelf by shelf. */
export function Shelves({ shelved, names, childrenOf, projects, selected, onNavigate }: Props) {
  const shelves = useFolds(foldKeys.agentsShelves, { store: browserStore, isOpenFirst: false })
  const subagents = useFolds(foldKeys.agentsUnfolded, { store: browserStore, isOpenFirst: false })
  return (['pinned', 'active', 'working', 'snoozed', 'settled', 'deleted'] as const).map((shelf) => {
    const agents = shelved(shelf)
    if (agents.length === 0) return null
    const isOpen = openShelves.has(shelf) ? null : shelves.isOpen(shelf)
    return (
      <section key={shelf} style={{ contentVisibility: 'auto' } as CSSProperties}>
        <ShelfHead shelf={shelf} count={agents.length} isOpen={isOpen} onToggle={() => shelves.turn(shelf, !shelves.isOpen(shelf))} />
        {isOpen !== false &&
          agents.map((agent) => (
            <Part key={agent.id} name="a session in the sidebar" of={agent} plain={() => <PlainLines className="px-2.5 py-1" lines={[{ text: agent.title, to: `/sessions/${agent.id}` }]} />}>
            <AgentCard
              agent={agent}
              projectName={names.get(agent.project) ?? agent.project}
              hasCheckouts={(projects.find((project) => project.key === agent.project)?.checkouts.length ?? 0) > 1}
              children={childrenOf.get(agent.id) ?? []}
              isUnfolded={subagents.isOpen(agent.id)}
              onFold={() => subagents.turn(agent.id, !subagents.isOpen(agent.id))}
              isSelected={agent.id === selected}
              onNavigate={onNavigate}
            />
            </Part>
          ))}
      </section>
    )
  })
}
