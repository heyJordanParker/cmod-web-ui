import { Minus } from 'lucide-react'
import type { BoardMessage } from '../../shared/board.js'
import { priorities, priorityNames, priorityOf, type Priority } from '../../shared/priorities.js'
import { changeLabels } from '../lib/thread-acts.js'
import { cn } from '../lib/utils.js'
import { MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'

/** Linear's icon for urgent: a filled square with an exclamation mark. */
const Urgent = ({ className }: { readonly className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}>
    <path fill="currentColor" fillRule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm3.7 3.5.4 7h1.8l.4-7Zm1.3 8.8a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z" />
  </svg>
)

/** Linear's icon for the other three: three bars, with as many filled as the level. */
const barsOf = (filled: number) => ({ className }: { readonly className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={className}>
    <rect x="3" y="13" width="4.5" height="8" rx="1.2" />
    <rect x="9.75" y="8" width="4.5" height="13" rx="1.2" opacity={filled > 1 ? 1 : 0.3} />
    <rect x="16.5" y="3" width="4.5" height="18" rx="1.2" opacity={filled > 2 ? 1 : 0.3} />
  </svg>
)

const icons = { urgent: Urgent, high: barsOf(3), medium: barsOf(2), low: barsOf(1) } as const

export function PriorityIcon({ priority, className }: { readonly priority: Priority | null; readonly className?: string }) {
  const Icon = priority === null ? Minus : icons[priority]
  return <Icon className={cn('size-4 shrink-0', priority === null ? 'text-muted-foreground/60' : 'text-foreground', className)} />
}

const levelItems = (message: Pick<BoardMessage, 'id' | 'labels'>): Action[] =>
  priorities.map((priority) => ({
    label: priorityNames[priority],
    icon: <PriorityIcon priority={priority} />,
    isOn: priorityOf(message) === priority,
    onSelect: () => void changeLabels(message.id, { set: { priority } }).catch(() => undefined),
  }))

/** The priority of a task, and the menu that changes it. */
export function PriorityMenu({ message, hasName = false, className }: { readonly message: Pick<BoardMessage, 'id' | 'labels'>; readonly hasName?: boolean; readonly className?: string }) {
  const priority = priorityOf(message)
  const name = priority === null ? 'No priority' : priorityNames[priority]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<button type="button" data-priority={priority ?? 'none'} aria-label={`Priority: ${name}`} title={hasName ? undefined : name} className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-md hover:bg-foreground/10 data-[popup-open]:bg-foreground/10', hasName ? '-mx-1.5 px-1.5 py-0.5 text-[13px] font-medium text-foreground' : 'size-7 justify-center pointer-coarse:size-10', className)} />}>
        <PriorityIcon priority={priority} />
        {hasName && name}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <MenuActions items={levelItems(message)} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
