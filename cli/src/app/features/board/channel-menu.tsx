import { Archive, CheckCheck, Bookmark, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { type Rule } from '../../../shared/board.js'
import { ChannelNameDialog, ConfirmDialog } from '../../components/channel-actions.js'
import { useChannelActions } from '../../data/board.js'
import { Button } from '../../components/ui/button.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/menu.js'
import { MenuActions, type Action } from '../../components/ui/context-menu.js'
import { useMarkChannelRead } from '../../components/mark-all-read.js'
import { useLevelItems } from '../../components/notification-settings.js'
import { Asking } from '../../components/asked.js'

export function useChannelMenu({ channel, isDynamic, rules, onGone, onSaved }: { readonly channel: string | undefined; readonly isDynamic: boolean; readonly rules: readonly Rule[]; readonly onGone: () => void; readonly onSaved: (path: string) => void }) {
  const actions = useChannelActions()
  const [asking, setAsking] = useState<'save' | 'rename' | 'delete' | null>(null)
  const markRead = useMarkChannelRead(channel)
  const notifications = useLevelItems(isDynamic ? undefined : channel)
  const items: Action[] =
    channel === undefined
      ? []
      : [
          { label: 'Mark as read', shortcut: 'Esc', icon: <CheckCheck />, isDisabled: markRead.count === 0, onSelect: markRead.mark },
          ...(isDynamic ? [] : [notifications.item]),
          { label: 'Rename channel', icon: <Pencil />, onSelect: () => setAsking('rename') },
          ...(isDynamic ? [] : [{ label: 'Archive channel', icon: <Archive />, onSelect: () => actions.archive.mutate(channel, { onSuccess: onGone }) }]),
          null,
          { label: 'Delete channel', icon: <Trash2 />, isDestructive: true, onSelect: () => setAsking('delete') },
        ]
  const dialogs = (
    <>
      <Asking>{asking === 'save' && (
        <ChannelNameDialog title="Save as a dynamic channel" description="It lists every thread this filter matches, live, on every machine." initial="" action="Save" onDone={(path) => (setAsking(null), path !== null && actions.create.mutate({ path, rules }, { onSuccess: () => onSaved(path) }))} />
      )}</Asking>
      <Asking>{asking === 'rename' && channel !== undefined && <ChannelNameDialog title="Rename channel" description="Every machine shows the new name." initial={channel} action="Rename" onDone={(to) => (setAsking(null), to !== null && to !== channel && actions.rename.mutate({ path: channel, to }, { onSuccess: () => onSaved(to) }))} />}</Asking>
      <Asking>{asking === 'delete' && channel !== undefined && (
        <ConfirmDialog title={`Delete #${channel}?`} description={isDynamic ? 'The saved filter goes away. Its threads stay in their channels.' : 'The channel and its threads go away on every machine. Archive keeps them.'} action="Delete" onDone={(isConfirmed) => (setAsking(null), isConfirmed && actions.remove.mutate(channel, { onSuccess: onGone }))} />
      )}</Asking>
    </>
  )
  const update = () => {
    if (channel === undefined) return
    actions.remove.mutate(channel, { onSuccess: () => actions.create.mutate({ path: channel, rules }, { onSuccess: () => onSaved(channel) }) })
  }
  return { items, dialogs, error: actions.error, update, save: () => setAsking('save'), markRead: markRead.mark }
}

export function ChannelMenu({ menu, isDynamic, isChanged, isSaved }: { readonly menu: ReturnType<typeof useChannelMenu>; readonly isDynamic: boolean; readonly isChanged: boolean; readonly isSaved: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {menu.error !== null && <span className="max-w-48 truncate text-xs text-destructive">{menu.error.message}</span>}
      {isChanged && isDynamic && (
        <Button size="sm" onClick={menu.update}>
          Update<span className="max-sm:hidden"> channel</span>
        </Button>
      )}
      {(isChanged || !isSaved) && (
        <Button size="sm" variant={isDynamic ? 'outline' : 'default'} onClick={menu.save}>
          <Bookmark />
          <span className="max-sm:sr-only">Save as channel</span>
        </Button>
      )}
      {menu.items.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Channel actions" />}>
            <Ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <MenuActions items={menu.items} />
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {menu.dialogs}
    </div>
  )
}
