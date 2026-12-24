import { ChevronDown, CircleCheck, CircleDot, CircleSlash } from 'lucide-react'
import { endOf, type BoardMessage } from '../../shared/board.js'
import { closeThread, reopenThread } from '../lib/thread-acts.js'
import { Button } from './ui/button.js'
import { MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'

const closeItems = (id: string): Action[] => [
  { label: 'Close as completed', icon: <CircleCheck className="text-merged" />, onSelect: () => void closeThread(id, 'completed') },
  { label: 'Close as not planned', icon: <CircleSlash />, onSelect: () => void closeThread(id, 'canceled') },
]

/** GitHub's Close issue, beside the button that comments. */
export function CloseButton({ message }: { readonly message: BoardMessage }) {
  if (endOf(message) !== undefined)
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => void reopenThread(message.id)}>
        <CircleDot />
        Reopen thread
      </Button>
    )
  return (
    <span className="flex">
      <Button type="button" variant="outline" size="sm" className="rounded-r-none border-r-0" onClick={() => void closeThread(message.id, 'completed')}>
        <CircleCheck className="text-merged" />
        Close thread
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="icon-sm" className="rounded-l-none" aria-label="Choose how it closes" />}>
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <MenuActions items={closeItems(message.id)} />
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
