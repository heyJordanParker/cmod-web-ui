import { useNavigate } from '@tanstack/react-router'
import { ScrollText } from 'lucide-react'
import type { ReactElement, ReactNode, SyntheticEvent } from 'react'
import { lookOf } from '../../shared/looks.js'
import { sessionsOf } from '../../shared/roles.js'
import { openDirect, startDirect, useAgentName } from '../lib/directs.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { plainOf } from '../lib/text.js'
import { AgentTile } from './agent-look.js'
import { RoleBadges } from './role-badges.js'
import { Button } from './ui/button.js'
import { Popover, PopoverPopup, PopoverTrigger } from './ui/popover.js'

const keep = (event: SyntheticEvent) => event.stopPropagation()

/** Slack's profile card of an agent, from the id of its session, its Board author, or the Board's agent. */
function Card({ id }: { readonly id: string }) {
  const navigate = useNavigate()
  const looks = useShown(queries.looks()).data
  const sessions = useShown(queries.sessions()).data
  const name = useAgentName(id)
  const agent = looks === undefined ? undefined : lookOf(looks, id)
  const running = agent === undefined || sessions === undefined ? [] : sessionsOf(agent, sessions.filter((each) => each.isRunning))
  const session = running.find((each) => each.id.startsWith(id)) ?? running[0]
  const message = async () => {
    const channel = id.startsWith('ag_') ? openDirect(id) : agent === undefined ? undefined : await startDirect(agent.name, agent.project)
    if (channel !== undefined) void navigate({ to: '/board', search: { channel } })
  }
  return (
    <div className="flex w-[min(18rem,calc(100vw-3rem))] flex-col gap-3 p-1">
      <div className="flex items-center gap-3">
        <AgentTile id={id} size="preview" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-[15px] font-bold">{agent?.name ?? name}</span>
          <div className="flex">
            <RoleBadges id={id} />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-0.5 text-[13px] text-muted-foreground">
        {agent?.project != null && <span className="truncate">{agent.project}</span>}
        <span className="truncate">{session === undefined ? 'Not running' : `Working in ${plainOf(session.title, []) || session.id.slice(0, 8)}${session.device === undefined ? '' : ` on ${session.device.name}`}`}</span>
      </div>
      <div className="flex gap-2">
        <Button size="sm" className="flex-1" onClick={() => void message()}>
          Message
        </Button>
        {session !== undefined && (
          <Button size="sm" variant="outline" className="flex-1" onClick={() => void navigate({ to: '/sessions/$id', params: { id: session.id } })}>
            Open session
          </Button>
        )}
        {agent !== undefined && (
          <Button size="icon-sm" variant="outline" aria-label="Instructions" title="Instructions" onClick={() => void navigate({ to: '/settings/agents/$name', params: { name: agent.name }, search: agent.project === null ? {} : { project: agent.project } })}>
            <ScrollText />
          </Button>
        )}
      </div>
    </div>
  )
}

/** What names an agent, a picture, a name, or a tag, which opens its card on a press and shows it on a point. */
export function AgentCard({ id, children, render }: { readonly id: string; readonly children?: ReactNode; readonly render: ReactElement }) {
  return (
    <Popover>
      <PopoverTrigger openOnHover delay={400} nativeButton={false} onClick={keep} onPointerDown={keep} render={render} data-agent-card className="cursor-pointer">
        {children}
      </PopoverTrigger>
      <PopoverPopup data-agent-card-popup side="bottom" align="start" initialFocus={false} onClick={keep} onPointerDown={keep}>
        <Card id={id} />
      </PopoverPopup>
    </Popover>
  )
}
