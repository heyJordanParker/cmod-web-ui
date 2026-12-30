import { Link, useNavigate } from '@tanstack/react-router'
import { Archive, BellOff, CheckCheck, Ellipsis, FolderInput, Hash, ListFilter, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Section } from '../../../shared/board.js'
import { directSection } from '../../../shared/board-sections.js'
import { useMarkChannelRead } from '../../components/mark-all-read.js'
import { useLevelItems } from '../../components/notification-settings.js'
import { ContextMenu, MenuActions, type Action } from '../../components/ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/menu.js'
import { dropLine } from '../../lib/drop-line.js'
import { useFilterThreads } from '../../lib/filters.js'
import { cn } from '../../lib/utils.js'

function Count({ channel }: { readonly channel: string }) {
  const listing = useFilterThreads([{ channels: [channel], labels: [] }], { hideReminded: true })
  return listing.threads.length > 0 ? <span className="text-xs text-muted-foreground/70 tabular-nums">{listing.threads.length}</span> : null
}

export const ForYou = ({ count, className }: { readonly count: number; readonly className: string }) => <span aria-label={`${count} waiting on your answer`} className={cn('text-xs font-normal text-muted-foreground tabular-nums', className)}>{count}</span>

export const dragType = 'text/x-cmod-channel'

export function ChannelLink({ channel, isDynamic, section, sections, isHere, isUnread, forYou, onNavigate, onMove, onDropBefore, onAct }: { readonly channel: string; readonly isDynamic: boolean; readonly section: string; readonly sections: readonly Section[]; readonly isHere: boolean; readonly isUnread: boolean; readonly forYou: number; readonly onNavigate: () => void; readonly onMove: (to: string) => void; readonly onDropBefore: (dragged: string) => void; readonly onAct: (does: 'rename' | 'archive' | 'delete') => void }) {
  const [isOver, setOver] = useState(false)
  const navigate = useNavigate()
  const actions: Action[] = [
    { label: 'Rename channel', icon: <Pencil />, onSelect: () => onAct('rename') },
    { label: 'Move to', icon: <FolderInput />, items: sections.filter((each) => each.id !== directSection).map((each) => ({ label: each.name, isDisabled: each.id === section, onSelect: () => onMove(each.id) })) },
    ...(isDynamic ? [] : [{ label: 'Archive channel', icon: <Archive />, onSelect: () => onAct('archive') }]),
    null,
    { label: 'Delete channel', icon: <Trash2 />, isDestructive: true, onSelect: () => onAct('delete') },
  ]
  const open: Action = { label: 'Open', icon: <Hash />, onSelect: () => (onNavigate(), void navigate({ to: '/board', search: { channel } })) }
  const markRead = useMarkChannelRead(channel)
  const read: Action = { label: 'Mark as read', icon: <CheckCheck />, isDisabled: markRead.count === 0, onSelect: markRead.mark }
  const notifications = useLevelItems(isDynamic ? undefined : channel)
  const isMuted = notifications.level === 'mute'
  const menu: Action[] = isDynamic ? [open, read, null, ...actions] : [open, read, notifications.item, null, ...actions]
  return (
    <ContextMenu items={menu}>
    <div
      draggable
      onDragStart={(event) => event.dataTransfer.setData(dragType, channel)}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(dragType)) return
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        setOver(false)
        const dragged = event.dataTransfer.getData(dragType)
        if (dragged === '' || dragged === channel) return
        event.preventDefault()
        onDropBefore(dragged)
      }}
      className={cn('group/channel relative flex items-center rounded-control', isOver && dropLine)}
    >
      <Link to="/board" search={{ channel }} onClick={onNavigate} className={cn('flex min-w-0 flex-1 items-center gap-2 rounded-control px-2.5 py-1 text-muted-foreground hover:bg-accent hover:text-foreground', isHere && 'bg-accent !text-foreground')}>
        {isDynamic ? <ListFilter className="size-3.5 shrink-0 text-muted-foreground/70" /> : <Hash className="size-3.5 shrink-0 text-muted-foreground/70" />}
        <span className={cn('min-w-0 flex-1 truncate', isMuted ? 'text-muted-foreground/50' : isUnread && 'font-semibold text-foreground')}>{channel}</span>
        {isMuted && <BellOff aria-label="Muted" className="size-3 shrink-0 text-muted-foreground/50 group-hover/channel:invisible" />}
        {isDynamic && <span className="group-hover/channel:invisible"><Count channel={channel} /></span>}
        {forYou > 0 && <ForYou count={forYou} className="group-hover/channel:invisible" />}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger render={<button type="button" aria-label={`${channel} options`} className="absolute right-1 rounded p-0.5 text-muted-foreground opacity-0 group-hover/channel:opacity-100 hover:bg-accent hover:text-foreground data-[popup-open]:opacity-100" />}>
          <Ellipsis className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <MenuActions items={isDynamic ? actions : [read, notifications.item, null, ...actions]} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    </ContextMenu>
  )
}
