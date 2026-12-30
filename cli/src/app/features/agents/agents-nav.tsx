import { useParams } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import type { Agent, Shelf } from '../../../shared/agents.js'
import { Loading } from '../../components/loading.js'
import { useAgents, useProjectSections } from '../../data/sessions.js'
import { stored, type Kept } from '../../lib/storage.js'
import { ProjectList, type Filter } from './project-list.js'
import { Shelves } from './shelves.js'

function useStored<Value>(kept: Kept<Value>, initial: Value): readonly [Value, (value: Value) => void] {
  const [value, setValue] = useState<Value>(() => kept.read() ?? initial)
  useEffect(() => kept.write(value), [kept, value])
  return [value, setValue]
}

export function AgentsNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const listing = useAgents()
  const params = useParams({ strict: false }) as { readonly id?: string }
  const [filter, setFilter] = useStored<Filter>(stored.agentsFilter, { project: null, checkout: null })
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
  const arranged = useProjectSections()
  return (
    <>
      {listing.isPending && <Loading rows={6} className="px-2.5 py-2" />}
      {listing.isError && <p className="px-2.5 py-2 text-xs text-destructive">{listing.error.message}</p>}
      {data !== undefined && (
        <>
          <ProjectList projects={projects} tops={model.tops} arranged={arranged} filter={filter} setFilter={setFilter} onNavigate={onNavigate} />
          <div className="my-2 h-px bg-border" />
          <Shelves shelved={model.shelved} names={model.names} childrenOf={model.childrenOf} projects={projects} selected={params.id} onNavigate={onNavigate} />
          {model.tops.length === 0 && <p className="px-2.5 py-2 text-xs text-muted-foreground/70">No session runs on any machine.</p>}
        </>
      )}
    </>
  )
}
