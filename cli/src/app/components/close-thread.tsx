import { ChevronDown, CircleCheck, CircleDot, CircleSlash } from 'lucide-react'
import type { BoardMessage } from '../../shared/board.js'
import { closeThread, reopenThread } from '../lib/thread-acts.js'
import { isDone } from './label.js'
import { Button } from './ui/button.js'
import { MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'

export function closeItems(message: BoardMessage, before?: () => void): Action[] {
  if (isDone(message.task)) return [{ label: 'Reopen thread', icon: <CircleDot />, onSelect: () => void reopenThread(message.id) }]
  return [
    { label: 'Close as completed', icon: <CircleCheck className="text-merged" />, onSelect: () => (before?.(), void closeThread(message.id, 'completed')) },
    { label: 'Close as not planned', icon: <CircleSlash />, onSelect: () => (before?.(), void closeThread(message.id, 'canceled')) },
  ]
}

/** GitHub's Close issue, beside the button that comments. */
export function CloseButton({ message, hasText, onSend }: { readonly message: BoardMessage; readonly hasText: boolean; readonly onSend: () => void }) {
  if (isDone(message.task))
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => void reopenThread(message.id)}>
        <CircleDot />
        Reopen thread
      </Button>
    )
  const before = hasText ? onSend : undefined
  return (
    <span className="flex">
      <Button type="button" variant="outline" size="sm" className="rounded-r-none border-r-0" onClick={() => closeItems(message, before)[0]?.onSelect?.()}>
        <CircleCheck className="text-merged" />
        {hasText ? 'Close with reply' : 'Close thread'}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="icon-sm" className="rounded-l-none" aria-label="Choose how it closes" />}>
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <MenuActions items={closeItems(message, before)} />
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
