import { ChevronDown, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { type Rule } from '../../../shared/board.js'
import { Input } from '../../components/ui/input.js'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/menu.js'

function ChannelPicker({ rule, known, onChange }: { readonly rule: Rule; readonly known: readonly string[]; readonly onChange: (rule: Rule) => void }) {
  const [typed, setTyped] = useState('')
  const listed = [...new Set([...rule.channels, ...known])]
  const toggle = (channel: string) => onChange({ ...rule, channels: rule.channels.includes(channel) ? rule.channels.filter((each) => each !== channel) : [...rule.channels, channel] })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<button type="button" className="flex max-w-56 items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-[12px] hover:bg-accent" />}>
        <span className="truncate">{rule.channels.length === 0 ? 'Every channel' : rule.channels.join(', ')}</span>
        <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-60">
        <DropdownMenuCheckboxItem closeOnClick={false} checked={rule.channels.length === 0} onCheckedChange={() => onChange({ ...rule, channels: [] })}>
          Every channel
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {listed.map((channel) => (
          <DropdownMenuCheckboxItem key={channel} closeOnClick={false} checked={rule.channels.includes(channel)} onCheckedChange={() => toggle(channel)}>
            {channel}
          </DropdownMenuCheckboxItem>
        ))}
        <form
          className="p-1"
          onSubmit={(event) => {
            event.preventDefault()
            if (typed.trim() !== '' && !rule.channels.includes(typed.trim())) onChange({ ...rule, channels: [...rule.channels, typed.trim()] })
            setTyped('')
          }}
        >
          <Input nativeInput size="sm" aria-label="Another channel" value={typed} onChange={(event) => setTyped(event.target.value)} onKeyDown={(event) => event.key !== 'Escape' && event.stopPropagation()} placeholder="Another channel" className="sm:text-[12px]" />
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function RuleRow({ rule, known, onChange, onRemove }: { readonly rule: Rule; readonly known: readonly string[]; readonly onChange: (rule: Rule) => void; readonly onRemove?: (() => void) | undefined }) {
  const [typed, setTyped] = useState<string | null>(null)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ChannelPicker rule={rule} known={known} onChange={onChange} />
      {rule.labels.map((word) => (
        <span key={word} className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
          {word}
          <button type="button" aria-label={`Remove ${word}`} onClick={() => onChange({ ...rule, labels: rule.labels.filter((each) => each !== word) })} className="text-muted-foreground/70 hover:text-destructive">
            <X className="size-3" />
          </button>
        </span>
      ))}
      {typed === null ? (
        <button type="button" onClick={() => setTyped('')} className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-1.5 py-0.5 text-[11px] text-muted-foreground/70 hover:text-foreground">
          <Plus className="size-3" /> Label
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const word = typed.trim()
            if (word !== '' && !rule.labels.includes(word)) onChange({ ...rule, labels: [...rule.labels, word] })
            setTyped(null)
          }}
        >
          <Input nativeInput size="sm" font="mono" aria-label="Filter" autoFocus value={typed} onChange={(event) => setTyped(event.target.value)} onBlur={(event) => event.currentTarget.form?.requestSubmit()} placeholder="stage=review|build" className="w-44 sm:text-[11px]" />
        </form>
      )}
      {onRemove !== undefined && (
        <button type="button" aria-label="Remove this rule" onClick={onRemove} className="ml-auto rounded-md p-0.5 text-muted-foreground/70 hover:text-destructive">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export function FilterBar({ editing, known, setRules }: { readonly editing: readonly Rule[]; readonly known: readonly string[]; readonly setRules: (next: readonly Rule[]) => void }) {
  return (
    <div className="flex shrink-0 flex-col gap-1.5 border-b border-border px-3 py-2">
      {editing.map((rule, index) => (
        <div key={index} className="flex flex-col gap-1.5">
          {index > 0 && <span className="text-[11px] font-medium text-muted-foreground/70 uppercase">or</span>}
          <RuleRow rule={rule} known={known} onChange={(changed) => setRules(editing.map((each, at) => (at === index ? changed : each)))} onRemove={editing.length > 1 ? () => setRules(editing.filter((_, at) => at !== index)) : undefined} />
        </div>
      ))}
      <button type="button" onClick={() => setRules([...editing, { channels: [], labels: [] }])} className="w-fit text-[11px] text-muted-foreground/70 hover:text-foreground">
        + Or
      </button>
    </div>
  )
}
