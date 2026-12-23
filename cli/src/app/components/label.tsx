import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { BoardMessage, Task } from '../../shared/board.js'
import { labelDefinitions } from '../../shared/labels.js'
import { X } from 'lucide-react'
import { cn } from '../lib/utils.js'
import { Reference } from './mention.js'
import { TimeLabel } from './time.js'
import { sendReply } from '../lib/send.js'
import { PostButton, type Press } from './press.js'

const filterBy = (word: string) => ({ rules: [{ channels: [], labels: [word] }] })

export function Hashtag({ word }: { readonly word: string }) {
  return (
    <Link to="/board" search={filterBy(word)} className="rounded-sm bg-needs/12 px-0.5 font-medium text-needs no-underline hover:bg-needs/20">
      #{word}
    </Link>
  )
}

const definedOf = (message: BoardMessage) => Object.keys(message.labels).flatMap((key) => (labelDefinitions[key] === undefined ? [] : [{ key, ...labelDefinitions[key] }]))

export function LabelPills({ message }: { readonly message: BoardMessage }) {
  return definedOf(message).map(({ key, name, description, asks }) => (
    <Link key={key} to="/board" search={filterBy(key)} title={description} className={cn('shrink-0 self-center rounded-md px-1.5 py-px text-[11px] font-semibold no-underline', asks ? 'bg-needs/15 text-needs hover:bg-needs/25' : 'bg-foreground/8 text-foreground hover:bg-foreground/12')}>
      {name}
    </Link>
  ))
}

export function LabelButtons({ message }: { readonly message: BoardMessage }) {
  const buttons = message.by.actor === 'person' ? [] : definedOf(message).flatMap((each) => each.buttons)
  if (buttons.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      {buttons.map((label) => (
        <PostButton key={label}>{label}</PostButton>
      ))}
    </div>
  )
}

export function useBoardPress(message: BoardMessage, thread: string): Press {
  const answer = useMutation({ mutationFn: (text: string) => sendReply({ thread, channel: message.channel, body: { text } }) })
  return { answer: (label) => answer.mutate(message.by.actor === 'person' ? label : `@[${message.by.actor}] ${label}`), isPending: answer.isPending }
}

export const isDone = (task: Task | undefined): task is Task => task !== undefined && ['completed', 'canceled', 'failed'].includes(task.state)

export const stateNames: Readonly<Record<string, string>> = { ready: 'Ready', waiting: 'Waiting', claimed: 'In progress', blocked: 'Blocked', completed: 'Done', canceled: 'Canceled', failed: 'Failed' }

const labelNames: Readonly<Record<string, string>> = { stage: 'Stage', owner: 'Owner', due: 'Due', goal: 'Goal', verdict: 'Verdict', status: 'Status', wake: 'Wakes' }

const labelOrder = ['stage', 'owner', 'due', 'goal', 'verdict', 'status']

export const placeOf = (name: string) => (labelOrder.includes(name) ? labelOrder.indexOf(name) : labelOrder.length)

function LabelValue({ name, value }: { readonly name: string; readonly value: string }) {
  if (value === 'person') return <>Jordan</>
  if ((name === 'owner' || name === 'wake') && /^(?:ag_|[0-9a-f]{8})/.test(value)) return <Reference kind="agent" id={value} />
  if (name === 'goal') return <Reference kind="thread" id={value} />
  if (/^\d{4}-\d\d-\d\dT/.test(value) && !Number.isNaN(Date.parse(value))) return <TimeLabel at={value} />
  return <>{['stage', 'verdict', 'status'].includes(name) ? value.charAt(0).toUpperCase() + value.slice(1) : value}</>
}

export function LabelChip({ name, value, isLate = false, onRemove }: { readonly name: string; readonly value: string; readonly isLate?: boolean; readonly onRemove?: (() => void) | undefined }) {
  return (
    <span className="group/chip relative inline-flex max-w-full items-center gap-1.5 text-[13px]">
      <span className="shrink-0 text-muted-foreground">{labelNames[name] ?? name}</span>
      <span className={cn('min-w-0 truncate font-medium text-foreground', isLate && 'text-destructive')}>
        <LabelValue name={name} value={value} />
      </span>
      {onRemove !== undefined && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="absolute top-1/2 -right-4.5 -translate-y-1/2 text-muted-foreground/70 opacity-0 group-hover/chip:opacity-100 hover:text-destructive focus-visible:opacity-100 pointer-coarse:hidden">
          <X className="size-3" />
        </button>
      )}
    </span>
  )
}


/** What a thread's row says of the thread. A closed one says how it ended, in place of its last stage and its due date. */
export function ThreadLabels({ message }: { readonly message: BoardMessage }) {
  const { labels, task } = message
  const isClosed = isDone(task)
  const shown = ['stage', 'due', 'verdict', 'goal'].filter((name) => labels[name] !== undefined && !(isClosed && (name === 'stage' || name === 'due')))
  if (shown.length === 0 && !isClosed) return null
  return (
    <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-0.5">
      {isClosed && <span className="shrink-0 text-xs font-medium text-foreground">{stateNames[task.state] ?? task.state}</span>}
      {shown.map((name) => (
        <span key={name} className={cn('flex [&_*]:text-xs', name === 'goal' ? 'min-w-0 max-w-full' : 'shrink-0')}>
          <LabelChip name={name} value={labels[name] ?? ''} isLate={name === 'due' && Date.parse(labels[name] ?? '') < Date.now()} />
        </span>
      ))}
    </span>
  )
}
