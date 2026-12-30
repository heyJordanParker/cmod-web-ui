import { useNavigate, useRouterState } from '@tanstack/react-router'
import { Ellipsis, Plus, RotateCw } from 'lucide-react'
import { useState } from 'react'
import { unreadIn } from '../../../shared/activity.js'
import { baseSection, directSection, moved, sectionMoved, sectionsOf } from '../../../shared/board-sections.js'
import { agentIn } from '../../../shared/direct.js'
import { Asking } from '../../components/asked.js'
import { ChannelNameDialog, ConfirmDialog } from '../../components/channel-actions.js'
import { useChannelActions } from '../../data/board.js'
import { DirectMessages, MessageAnAgent } from '../../components/direct-messages.js'
import { Fold } from '../../components/fold.js'
import { Loading } from '../../components/loading.js'
import { Part, PlainLines } from '../../components/part.js'
import { SectionName } from '../../components/sections.js'
import { ContextMenu, MenuActions, type Action } from '../../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/menu.js'
import { useShownChannels, useThreadsAhead } from '../../data/channels.js'
import { useActivity, useReadMarks } from '../../data/inbox.js'
import { useSidebarSections } from '../../data/sessions.js'
import { dropLine } from '../../lib/drop-line.js'
import { useFolds } from '../../lib/folds.js'
import { browserStore, foldKeys } from '../../lib/storage.js'
import { cn } from '../../lib/utils.js'
import { ActivityLink } from './activity-link.js'
import { ChannelLink, dragType, ForYou } from './channel-link.js'

const blankRule = [{ channels: [], labels: [] }]

const sectionType = 'text/x-cmod-section'

const reload: Action = { label: 'Reload', icon: <RotateCw />, onSelect: () => location.reload() }

export function BoardNav({ onNavigate }: { readonly onNavigate: () => void }) {
  const channels = useShownChannels()
  useThreadsAhead()
  const [naming, setNaming] = useState<{ readonly id: string | null; readonly name: string } | null>(null)
  const [acting, setActing] = useState<{ readonly does: 'create' | 'rename' | 'delete'; readonly channel: string } | null>(null)
  const [isAdding, setAdding] = useState(false)
  /** The section a dragged one is over. */
  const [over, setOver] = useState<string | null>(null)
  const actions = useChannelActions()
  const navigate = useNavigate()
  const folds = useFolds(foldKeys.sections, { store: browserStore })
  const { saved, save, error } = useSidebarSections()
  const marks = useReadMarks()
  const forYou = unreadIn(useActivity().data ?? [])
  const unread = new Set((marks.data ?? []).filter((mark) => mark.unread > 0 && mark.snoozed === null).map((mark) => mark.channel))
  const named = (channels.data ?? []).filter((each) => !each.channel.includes(':') && !each.channel.startsWith('#') && agentIn(each.channel) === undefined).toSorted((a, b) => a.channel.localeCompare(b.channel))
  const dynamic = new Set(named.filter((each) => each.rules !== undefined).map((each) => each.channel))
  const sections = sectionsOf(saved, named.map((each) => each.channel))
  const move = (channel: string, to: string, before: string | null) => save(moved(sections, channel, to, before))
  const isActivity = useRouterState({ select: (state) => state.location.pathname === '/board' && (state.location.search as { readonly view?: string }).view === 'activity' })
  const openChannel = useRouterState({ select: (state) => (state.location.pathname === '/board' ? (state.location.search as { readonly channel?: string }).channel : undefined) })
  const creating: Action[] = [
    { label: 'Create a channel', onSelect: () => setActing({ does: 'create', channel: '' }) },
    { label: 'Create a dynamic channel', onSelect: () => (onNavigate(), void navigate({ to: '/board', search: { rules: blankRule } })) },
    { label: 'Create a section', onSelect: () => setNaming({ id: null, name: '' }) },
  ]
  const moving = (id: string): Action[] => {
    const at = sections.findIndex((each) => each.id === id)
    const over = (step: 1 | -1) => sections[at + step]
    const to = (step: 1 | -1) => save(sectionMoved(sections, id, over(step)?.id ?? id))
    return [
      { label: 'Move section up', isDisabled: at === 0, onSelect: () => to(-1) },
      { label: 'Move section down', isDisabled: over(1) === undefined, onSelect: () => to(1) },
    ]
  }
  const sectionActions = (id: string, name: string, isBase: boolean): Action[] => id === directSection ? [{ label: 'Message an agent', onSelect: () => setAdding(true) }, null, ...moving(id)] : [
    ...creating,
    null,
    ...moving(id),
    ...(isBase ? [] : [{ label: 'Rename section', onSelect: () => setNaming({ id, name }) }, null, { label: 'Delete section', isDestructive: true, onSelect: () => save(sections.filter((each) => each.id !== id)) }]),
  ]
  const row = (channel: string, section: string) => <Part key={channel} name="a channel in the sidebar" of={channel} plain={() => <PlainLines className="px-2.5 py-1" lines={[{ text: channel, to: `/board?channel=${encodeURIComponent(channel)}` }]} />}><ChannelLink channel={channel} section={section} sections={sections} isHere={openChannel === channel} isUnread={unread.has(channel) || forYou.has(channel)} forYou={forYou.get(channel) ?? 0} onNavigate={onNavigate} isDynamic={dynamic.has(channel)} onMove={(to) => move(channel, to, null)} onDropBefore={(dragged) => move(dragged, section, channel)} onAct={(does) => (does === 'archive' ? actions.archive.mutate(channel, { onSuccess: () => openChannel === channel && void navigate({ to: '/board', search: {} }) }) : setActing({ does, channel }))} /></Part>
  return (
    <ContextMenu items={[...creating, null, reload]}>
    <div className="flex-1">
      <ActivityLink isHere={isActivity} onNavigate={onNavigate} />
      {channels.isPending && <Loading rows={8} className="px-2.5 py-1" />}
      {(error ?? actions.error) !== null && <p className="px-2.5 py-1 text-xs text-destructive">{(error ?? actions.error)?.message}</p>}
      {sections.map((section) => {
        const isOpen = folds.isOpen(section.id)
        const isBase = section.id === baseSection
        const hidden = isOpen ? 0 : section.channels.reduce((sum, channel) => sum + (forYou.get(channel) ?? 0), 0)
        return (
          <section
            key={section.id}
            className={cn('group/section mb-3 rounded-control', over === section.id && dropLine)}
            onDragOver={(event) => {
              const isSection = event.dataTransfer.types.includes(sectionType)
              if (isSection) setOver(section.id)
              if (isSection || (section.id !== directSection && event.dataTransfer.types.includes(dragType))) event.preventDefault()
            }}
            onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOver(null)}
            onDrop={(event) => {
              setOver(null)
              const placed = event.dataTransfer.getData(sectionType)
              if (placed !== '') return void (placed !== section.id && save(sectionMoved(sections, placed, section.id)))
              const dragged = event.dataTransfer.getData(dragType)
              if (dragged !== '' && !event.defaultPrevented) move(dragged, section.id, null)
            }}
          >
            <ContextMenu items={sectionActions(section.id, section.name, isBase)}>
            <h2 draggable onDragStart={(event) => event.dataTransfer.setData(sectionType, section.id)} className="relative flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-muted-foreground/70">
              <Fold isOpen={isOpen} onClick={() => folds.turn(section.id, !isOpen)} className="flex min-w-0 flex-1 items-center gap-1 hover:text-muted-foreground">
                <span className="truncate">{section.name}</span>
              </Fold>
              {hidden > 0 && <ForYou count={hidden} className="group-hover/section:invisible" />}
              <DropdownMenu>
                <DropdownMenuTrigger render={<button type="button" aria-label={`${section.name} options`} className="absolute right-2.5 rounded p-0.5 opacity-0 group-hover/section:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
                  {isBase || section.id === directSection ? <Plus className="size-3.5" /> : <Ellipsis className="size-3.5" />}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <MenuActions items={sectionActions(section.id, section.name, isBase)} />
                </DropdownMenuContent>
              </DropdownMenu>
            </h2>
            </ContextMenu>
            {isOpen && section.channels.map((channel) => row(channel, section.id))}
            {isOpen && section.id === directSection && <DirectMessages openChannel={openChannel} unread={unread} onAdd={() => setAdding(true)} onNavigate={onNavigate} />}
            {isOpen && section.id !== directSection && section.channels.length === 0 && <p className="px-2.5 py-1 text-xs text-muted-foreground/70">Drag a channel here</p>}
          </section>
        )
      })}
      <MessageAnAgent isOpen={isAdding} setOpen={setAdding} onNavigate={onNavigate} />
      <Asking>{acting?.does === 'create' && <ChannelNameDialog title="Create a channel" description="Agents and people post threads in it, on every machine." initial="" action="Create" onDone={(path) => (setActing(null), path !== null && actions.create.mutate({ path }, { onSuccess: () => (onNavigate(), void navigate({ to: '/board', search: { channel: path } })) }))} />}</Asking>
      <Asking>{acting?.does === 'rename' && <ChannelNameDialog title="Rename channel" description="Every machine shows the new name." initial={acting.channel} action="Rename" onDone={(to) => (setActing(null), to !== null && to !== acting.channel && actions.rename.mutate({ path: acting.channel, to }, { onSuccess: () => openChannel === acting.channel && void navigate({ to: '/board', search: { channel: to } }) }))} />}</Asking>
      <Asking>{acting?.does === 'delete' && <ConfirmDialog title={`Delete #${acting.channel}?`} description={dynamic.has(acting.channel) ? 'The saved filter goes away. Its threads stay in their channels.' : 'The channel and its threads go away on every machine. Archive keeps them.'} action="Delete" onDone={(isConfirmed) => (setActing(null), isConfirmed && actions.remove.mutate(acting.channel, { onSuccess: () => openChannel === acting.channel && void navigate({ to: '/board', search: {} }) }))} />}</Asking>
      <Asking>{naming !== null && (
        <SectionName
          title={naming.id === null ? 'Create a section' : 'Rename section'}
          initial={naming.name}
          onDone={(name) => {
            if (name !== null) save(naming.id === null ? [{ id: `section-${Date.now().toString(36)}`, name, channels: [] }, ...sections] : sections.map((each) => (each.id === naming.id ? { ...each, name } : each)))
            setNaming(null)
          }}
        />
      )}</Asking>
    </div>
    </ContextMenu>
  )
}
