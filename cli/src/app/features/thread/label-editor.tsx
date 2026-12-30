import { useMutation } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { type BoardMessage, ownerOf } from '../../../shared/board.js'
import { Input } from '../../components/ui/input.js'
import { isDone, LabelChip, placeOf } from '../../components/label.js'
import { labelDefinitions } from '../../../shared/labels.js'
import { assignTo, changeLabels, type LabelChange } from '../../lib/thread-acts.js'
import { PriorityMenu } from '../../components/priority.js'
import { TaskState } from './state-icon.js'

export function LabelEditor({ message }: { readonly message: BoardMessage }) {
  const [adding, setAdding] = useState<string | null>(null)
  const label = useMutation({
    mutationFn: (change: LabelChange) => changeLabels(message.id, change),
    onMutate: () => setAdding(null),
  })
  const assign = useMutation({
    mutationFn: (to: string | null) => assignTo(message.id, to),
    onMutate: () => setAdding(null),
  })
  const owner = ownerOf(message)
  const { task, closed } = message
  const labels = Object.entries(message.labels)
    .filter(([name]) => name !== 'board.task' && name !== 'owner' && name !== 'priority' && labelDefinitions[name] === undefined)
    .concat(owner === undefined ? (message.labels['owner'] === undefined ? [] : [['owner', message.labels['owner']]]) : [['owner', owner]])
    .toSorted(([a], [b]) => placeOf(a) - placeOf(b))
  const removerOf = (name: string) => {
    if (name === 'owner' && owner !== undefined) return task?.for == null ? undefined : () => assign.mutate(null)
    return name.startsWith('board.') ? undefined : () => label.mutate({ unset: [name] })
  }
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-1.5 py-1 pointer-coarse:gap-x-5">
      {task !== undefined ? <TaskState task={task} /> : closed != null && <TaskState task={{ state: closed.as, blockedBy: [] }} />}
      {task !== undefined && !isDone(task) && (
        <span className="inline-flex items-center gap-3 text-[13px]">
          <span className="text-muted-foreground">Priority</span>
          <PriorityMenu message={message} hasName />
        </span>
      )}
      {labels.map(([name, value]) => (
        <LabelChip key={name} name={name} value={value} isLate={name === 'due' && !(task !== undefined && isDone(task)) && Date.parse(value) < Date.now()} onRemove={removerOf(name)} />
      ))}
      {adding === null ? (
        <button type="button" onClick={() => setAdding('')} className="inline-flex items-center gap-1 text-[13px] text-muted-foreground/70 hover:text-foreground">
          <Plus className="size-3" /> Label
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const [name = '', ...rest] = adding.split('=')
            const value = rest.join('=').trim()
            if (name.trim() === '' || rest.length === 0) return
            if (name.trim() === 'owner' && owner !== undefined) assign.mutate(value === '' ? null : value)
            else label.mutate({ set: { [name.trim()]: value } })
          }}
        >
          <Input nativeInput size="sm" aria-label="Label" autoFocus value={adding} onChange={(event) => setAdding(event.target.value)} onBlur={() => adding === '' && setAdding(null)} placeholder="stage=review" className="w-40 sm:text-[12px]" />
        </form>
      )}
    </div>
  )
}
