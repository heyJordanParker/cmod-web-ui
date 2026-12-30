import { useNavigate } from '@tanstack/react-router'
import { Ellipsis, Folder, FolderInput, GitBranch, Layers, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { countsOf, noProject, type Agent, type Agents } from '../../../shared/agents.js'
import { baseProjectSection, dropped, projectSections, type Drop } from '../../../shared/project-sections.js'
import { Asking } from '../../components/asked.js'
import { Fold } from '../../components/fold.js'
import { SectionName } from '../../components/sections.js'
import { ContextMenu, MenuActions, type Action } from '../../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/menu.js'
import type { useProjectSections } from '../../data/sessions.js'
import { dropLine } from '../../lib/drop-line.js'
import { useFolds } from '../../lib/folds.js'
import { browserStore, foldKeys } from '../../lib/storage.js'
import { cn } from '../../lib/utils.js'
import { branchOf, Mark } from './project-mark.js'
import { CountsLine } from './states.js'

export type Filter = { readonly project: string | null; readonly checkout: string | null }

const projectDrag = 'text/x-cmod-project'

type Props = {
  readonly projects: Agents['projects']
  readonly tops: readonly Agent[]
  readonly arranged: ReturnType<typeof useProjectSections>
  readonly filter: Filter
  readonly setFilter: (filter: Filter) => void
  readonly onNavigate: () => void
}

/** All projects, then the person's sections of them, which a project is dragged between. */
export function ProjectList({ projects, tops, arranged, filter, setFilter, onNavigate }: Props) {
  const navigate = useNavigate()
  const pick = (next: Filter) => {
    setFilter(next)
    const [owner, name] = (next.project ?? '').split('/')
    if (owner !== undefined && name !== undefined && next.project !== noProject) void navigate({ to: '/projects/$owner/$name', params: { owner, name } })
    onNavigate()
  }
  const row = 'flex h-8 w-full items-center gap-2 rounded-control px-2 text-left transition-colors hover:bg-accent'
  const saved = arranged.saved
  const sections = projectSections(saved, projects.map((project) => project.key))
  const save = arranged.save
  const drop = (project: string, on: Drop) => {
    if (project === '') return
    const { sections: next, move } = dropped(saved, projects.map((each) => each.key), project, on)
    save(next)
    if (move !== null) arranged.order(move)
  }
  const folds = useFolds(foldKeys.projectSections, { store: browserStore })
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
      <button type="button" onClick={() => (setFilter({ project: null, checkout: null }), onNavigate())} className={cn(row, filter.project === null && 'bg-accent')}>
        <Layers className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-medium">All projects</span>
        <CountsLine counts={countsOf(tops)} />
      </button>
      {sections.map((section) => {
        const isOpen = folds.isOpen(section.id)
        const isBase = section.id === baseProjectSection
        const items = sectionItems(section.id, section.name, isBase)
        return (
          <section key={section.id} className="group/section" onDragOver={(event) => event.dataTransfer.types.includes(projectDrag) && event.preventDefault()} onDrop={(event) => !event.defaultPrevented && drop(event.dataTransfer.getData(projectDrag), { section: section.id })}>
            <ContextMenu items={items}>
              <h2 className="flex items-center gap-1 px-2 pt-2 pb-1 text-xs text-muted-foreground/70">
                <Fold isOpen={isOpen} onClick={() => folds.turn(section.id, !isOpen)} className="flex min-w-0 flex-1 items-center gap-1 hover:text-muted-foreground">
                  <span className="truncate">{section.name}</span>
                </Fold>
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
            {isOpen &&
              section.projects.map((key) => {
                const project = projects.find((each) => each.key === key)
                if (project === undefined) return null
                const inProject = tops.filter((agent) => agent.project === project.key)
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
                      className={cn('rounded-control', over === project.key && dropLine)}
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
            {isOpen && section.projects.length === 0 && <p className="px-2.5 py-1 text-xs text-muted-foreground/70">Drag a project here</p>}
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
    </>
  )
}
