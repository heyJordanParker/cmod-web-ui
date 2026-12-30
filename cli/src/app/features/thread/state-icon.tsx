import { Hand, X, Circle, CircleCheck, CircleDashed, CircleDot, CircleSlash } from 'lucide-react'
import { isWaitingOnYou } from '../../../shared/blockers.js'
import { cn } from '../../lib/utils.js'
import { type ReactNode } from 'react'
import { type Task } from '../../../shared/board.js'
import { stateNames } from '../../components/label.js'

export function StateIcon({ task }: { readonly task: Task | undefined }) {
  if (task === undefined) return <Circle className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Post" />
  if (isWaitingOnYou(task)) return <Hand className="size-3.5 shrink-0 text-needs" aria-label="Waiting on you" />
  const icon: Readonly<Record<string, ReactNode>> = {
    ready: <CircleDashed className="size-3.5 shrink-0 text-muted-foreground" aria-label="Ready" />,
    waiting: <CircleDashed className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Waiting" />,
    claimed: <CircleDot className="size-3.5 shrink-0 text-warning" aria-label="In progress" />,
    blocked: <CircleSlash className="size-3.5 shrink-0 text-destructive" aria-label="Blocked" />,
    completed: <CircleCheck className="size-3.5 shrink-0 text-merged" aria-label="Closed" />,
    canceled: <CircleSlash className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Not planned" />,
    failed: <X className="size-3.5 shrink-0 text-destructive" aria-label="Failed" />,
  }
  return icon[task.state] ?? <Circle className="size-3.5 shrink-0 text-muted-foreground/70" />
}

export function TaskState({ task }: { readonly task: Task }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold', isWaitingOnYou(task) ? 'bg-needs/15 text-needs' : 'bg-foreground/8 text-foreground')}>
      <StateIcon task={task} />
      {isWaitingOnYou(task) ? 'Waiting on you' : (stateNames[task.state] ?? task.state)}
    </span>
  )
}
