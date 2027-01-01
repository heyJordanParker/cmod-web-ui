import { useNavigate } from '@tanstack/react-router'
import { Clock, Folder, ScrollText, SquareTerminal } from 'lucide-react'
import type { ReactElement, ReactNode, SyntheticEvent } from 'react'
import { person } from '../../shared/account.js'
import { lookOf } from '../../shared/looks.js'
import { sessionsOf } from '../../shared/roles.js'
import { useSessions } from '../data/board.js'
import { useLooks } from '../data/instructions.js'
import { isYours } from '../lib/account.js'
import { openDirect, startDirect, useAgentName } from '../lib/directs.js'
import { plainOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { ActorTile, type Actor } from './agent-look.js'
import { Button } from './ui/button.js'
import { Popover, PopoverPopup, PopoverTrigger } from './ui/popover.js'

const keep = (event: SyntheticEvent) => event.stopPropagation()

const clock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })

/** What a card says of its writer, in Slack's order: the title over it, the name, whether it is here, a line for each fact, and what the reader can do. */
type Face = { readonly title: string; readonly name: ReactNode; readonly isHere: boolean; readonly facts: readonly { readonly icon: typeof Clock; readonly text: string }[]; readonly actions: ReactNode }

function useAgentFace(id: string): Face {
  const navigate = useNavigate()
  const looks = useLooks().data
  const sessions = useSessions().data
  const name = useAgentName(id)
  const agent = looks === undefined ? undefined : lookOf(looks, id)
  const running = agent === undefined || sessions === undefined ? [] : sessionsOf(agent, sessions.filter((each) => each.isRunning))
  const session = running.find((each) => each.id.startsWith(id)) ?? running[0]
  const message = async () => {
    const channel = id.startsWith('ag_') ? openDirect(id) : agent === undefined ? undefined : await startDirect(agent.name, agent.project)
    if (channel !== undefined) void navigate({ to: '/board', search: { channel } })
  }
  return {
    title: agent?.roles?.length ? agent.roles.map((role) => role[0]?.toUpperCase() + role.slice(1)).join(', ') : 'Agent',
    name: name || (agent?.name ?? ''),
    isHere: session !== undefined,
    facts: [
      ...(agent === undefined ? [] : [{ icon: Folder, text: agent.project ?? 'Every project' }]),
      { icon: SquareTerminal, text: session === undefined ? 'Not running' : `Working in ${plainOf(session.title, []) || session.id.slice(0, 8)}${session.device === undefined ? '' : ` on ${session.device.name}`}` },
    ],
    actions: (
      <>
        <Button size="sm" variant="outline" className="flex-1" onClick={() => void message()}>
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
      </>
    ),
  }
}

function personFace(account: string, name: string): Face {
  const isYou = isYours(account)
  return {
    title: account === person ? 'Architect' : 'Test user',
    name: (
      <>
        {name}
        {isYou && <span className="font-normal text-muted-foreground"> (you)</span>}
      </>
    ),
    isHere: isYou,
    facts: [{ icon: Clock, text: `${clock.format(new Date())} local time` }],
    actions: null,
  }
}

/** Slack's profile card, the same for an agent and a person. */
function Card({ face, actor }: { readonly face: Face; readonly actor: Actor }) {
  return (
    <div className="flex w-[min(20rem,calc(100vw-2rem))] flex-col">
      <div className="border-b px-4 py-2.5 text-[13px] font-semibold">{face.title}</div>
      <div className="flex items-center gap-4 px-4 py-4">
        <ActorTile actor={actor} size="card" />
        <span className="min-w-0 truncate text-[17px] font-bold">{face.name}</span>
        <span aria-label={face.isHere ? 'Here' : 'Away'} className={cn('-ml-2 size-2.5 shrink-0 rounded-full', face.isHere ? 'bg-emerald-500' : 'border-2 border-muted-foreground/60')} />
      </div>
      <div className="flex flex-col gap-2 border-t px-4 py-3 text-[14px] text-muted-foreground">
        {face.facts.map(({ icon: Icon, text }) => (
          <span key={text} className="flex min-w-0 items-center gap-2.5">
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{text}</span>
          </span>
        ))}
      </div>
      {face.actions !== null && <div className="flex gap-2 px-4 pb-4">{face.actions}</div>}
    </div>
  )
}

const AgentFaceCard = ({ id }: { readonly id: string }) => <Card face={useAgentFace(id)} actor={{ kind: 'agent', id }} />

/** What names a writer, a picture, a name, or a tag, which opens its card on a press and shows it on a point. */
export function ActorCard({ actor, children, render }: { readonly actor: Actor; readonly children?: ReactNode; readonly render: ReactElement }) {
  return (
    <Popover>
      <PopoverTrigger openOnHover delay={400} nativeButton={false} onClick={keep} onPointerDown={keep} render={render} data-agent-card className="cursor-pointer">
        {children}
      </PopoverTrigger>
      <PopoverPopup data-agent-card-popup side="bottom" align="start" padding="none" initialFocus={false} onClick={keep} onPointerDown={keep}>
        {actor.kind === 'agent' ? <AgentFaceCard id={actor.id} /> : <Card face={personFace(actor.account, actor.name)} actor={actor} />}
      </PopoverPopup>
    </Popover>
  )
}
