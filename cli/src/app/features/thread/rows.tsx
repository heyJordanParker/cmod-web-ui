import { AgentTile } from '../../components/agent-look.js'
import { cn } from '../../lib/utils.js'
import { Initial } from '../../components/post.js'
import { nameOf } from '../../../shared/mentions.js'
import { useTyping } from '../../lib/typing.js'
import { useNames } from '../../lib/names.js'

export const NewLine = ({ className = 'pl-4 md:pl-5' }: { readonly className?: string | undefined }) => (
  <div role="separator" aria-label="New" className={cn('flex items-center gap-2 pr-5 py-1 text-xs font-bold text-destructive', className)}>
    <span className="h-px flex-1 bg-destructive/60" />
    New
  </div>
)

export function WorkingRow({ agent, name, does }: { readonly agent?: string; readonly name: string; readonly does: string }) {
  return (
    <div role="status" className="thinking-row flex items-center gap-2 px-4 py-2 md:px-5">
      <span className="w-9 shrink-0">
        {agent === undefined ? <Initial name={name} isPerson size="large" /> : <AgentTile id={agent} size="large" />}
      </span>
      <span className="min-w-0 truncate text-[15px] font-bold text-foreground">{name}</span>
      <span className="shrink-0 text-[15px] text-muted-foreground">is {does}…</span>
    </div>
  )
}

export const ThinkingRow = ({ agent }: { readonly agent: string }) => <WorkingRow agent={agent} name={nameOf(agent, useNames())} does="thinking" />

export const TypingRows = ({ thread }: { readonly thread: string }) => useTyping(thread).map(({ actor, name }) => <WorkingRow key={actor} name={name} does="typing" />)
