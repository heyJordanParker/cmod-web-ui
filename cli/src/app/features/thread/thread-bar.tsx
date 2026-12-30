import { useMessageActions } from '../../components/post.js'
import { channelLabel } from '../../../shared/direct.js'
import { useMutation } from '@tanstack/react-query'
import { Bookmark, Ellipsis, AlarmClock, Check, CircleDot, Link2 } from 'lucide-react'
import { type BoardMessage } from '../../../shared/board.js'
import { Button } from '../../components/ui/button.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/menu.js'
import { MenuActions, type Action } from '../../components/ui/context-menu.js'
import { useThreadLevels, threadLevelsItem, ThreadNotifications } from '../../components/notification-settings.js'
import { Link } from '@tanstack/react-router'
import { type ReactNode } from 'react'
import { Tooltip, TooltipPopup, TooltipTrigger } from '../../components/ui/tooltip.js'
import { useActivity } from '../../data/activity.js'
import { inboxAct } from '../../lib/thread-acts.js'
import { PaneBar } from '../../components/pane.js'

/** What Activity adds to an open thread: its row's buttons, and the way to the next row. */
export type InActivity = { readonly buttons: ReactNode; readonly onNext: () => void; /** Marks the row Done and opens the next one. */ readonly onDone: (() => void) | undefined }

function ThreadMenu({ message, thread, taskItems }: { readonly message: BoardMessage; readonly thread: string; readonly taskItems: readonly Action[] }) {
  const { mark, settle, reminders, copyLink } = useMessageActions(message, thread)
  const level = useThreadLevels()(thread)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Thread actions" />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <MenuActions
          items={[
            { label: 'Copy link', icon: <Link2 />, onSelect: copyLink },
            { label: 'Mark unread', icon: <CircleDot />, onSelect: () => mark.mutate('unread') },
            { label: 'Snooze', icon: <AlarmClock />, items: reminders },
            threadLevelsItem(thread, level),
            { label: 'Save for later', icon: <Bookmark />, onSelect: () => settle.mutate('save') },
            { label: 'Done', icon: <Check />, onSelect: () => settle.mutate('done') },
            ...(taskItems.length > 0 ? [null, ...taskItems] : []),
          ]}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** E writes a letter while the cursor is in a box. */
const DoneHint = ({ hasKey }: { readonly hasKey: boolean }) => (hasKey && document.activeElement?.closest('input, textarea, [contenteditable]') == null ? 'Done (E)' : 'Done')

/** T3 Code's Settle: a check, on a thread that has a row to clear. */
function DoneButton({ thread, inbox }: { readonly thread: string; readonly inbox: InActivity | undefined }) {
  const hasRow = useActivity().data?.some((row) => row.thread === thread && row.cleared === null) === true
  const done = useMutation({ mutationFn: () => inboxAct(thread, 'done') })
  const onDone = inbox === undefined ? (hasRow ? () => done.mutate() : undefined) : inbox.onDone
  if (onDone === undefined) return null
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Done" onClick={onDone} />}>
        <Check />
      </TooltipTrigger>
      <TooltipPopup>
        <DoneHint hasKey={inbox !== undefined} />
      </TooltipPopup>
    </Tooltip>
  )
}

export function ThreadBar({ id, message, taskItems = [], onClose, inbox }: { readonly inbox?: InActivity | undefined; readonly id: string; readonly message?: BoardMessage; readonly taskItems?: readonly Action[]; readonly onClose: () => void }) {
  return (
    <PaneBar
      title="Thread"
      detail={
        message !== undefined && (
          <Link to="/board" search={{ channel: message.channel, thread: id }} className="no-underline hover:text-foreground hover:underline">
            {channelLabel(message.channel)}
          </Link>
        )
      }
      onClose={onClose}
    >
      {inbox?.buttons}
      {message !== undefined && (
        <>
          <DoneButton thread={id} inbox={inbox} />
          <ThreadNotifications thread={id} />
          <ThreadMenu message={message} thread={id} taskItems={taskItems} />
        </>
      )}
    </PaneBar>
  )
}
