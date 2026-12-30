import { AlarmClock, Circle, CircleCheck, CircleDashed, CircleHelp, SquareStack, type LucideIcon } from 'lucide-react'
import { agentStates, type Agent, type AgentState, type Counts } from '../../../shared/agents.js'
import { Age } from '../../components/time.js'
import { lengthSince } from '../../lib/time.js'

const stateLooks: Readonly<Record<AgentState, { readonly name: string; readonly icon: LucideIcon; readonly color: string }>> = {
  blocked: { name: 'Needs you', icon: CircleHelp, color: '#fbbf24' },
  done: { name: 'Done', icon: CircleCheck, color: '#34d399' },
  working: { name: 'Working', icon: CircleDashed, color: '#38bdf8' },
  tasks: { name: 'Tasks running', icon: SquareStack, color: '#a78bfa' },
  idle: { name: 'Idle', icon: Circle, color: '#9b9b9b' },
}

export function CountsLine({ counts }: { readonly counts: Counts }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      {agentStates
        .filter((state) => counts[state] > 0)
        .map((state) => {
          const { icon: Icon, color, name } = stateLooks[state]
          return (
            <span key={state} title={name} className="flex items-center gap-1 text-xs font-medium tabular-nums" style={{ color }}>
              <Icon className="size-3" />
              {counts[state]}
            </span>
          )
        })}
    </span>
  )
}

export function StateChip({ agent }: { readonly agent: Agent }) {
  if (agent.isOffline) return <span className="shrink-0 text-xs text-muted-foreground/70">Offline</span>
  if (agent.shelf === 'snoozed')
    return (
      <span className="flex shrink-0 items-center gap-1 text-xs" style={{ color: stateLooks.working.color }}>
        <AlarmClock className="size-3" />
        {new Date(agent.snoozedUntil).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
      </span>
    )
  if (agent.shelf === 'settled' || agent.shelf === 'deleted' || agent.state === 'idle') return <span className="shrink-0 text-xs text-muted-foreground/70 tabular-nums"><Age at={agent.at} /></span>
  const { icon: Icon, color, name } = stateLooks[agent.state]
  return (
    <span className="flex h-5 shrink-0 items-center gap-1 rounded-[4px] px-1 text-xs" style={{ color, backgroundColor: `${color}24` }}>
      <Icon className="size-3" />
      {agent.state === 'done' ? name : `${name} ${lengthSince(agent.since)}`}
    </span>
  )
}
