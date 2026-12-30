import { Link, useNavigate } from '@tanstack/react-router'
import { GitBranch, SquareArrowOutUpRight } from 'lucide-react'
import { noProject, type Agent } from '../../../shared/agents.js'
import { AgentTile } from '../../components/agent-look.js'
import { Fold } from '../../components/fold.js'
import { useMentionables } from '../../components/mention.js'
import { RoleBadges } from '../../components/role-badges.js'
import { useSessionItems } from '../../components/session-items.js'
import { ContextMenu, type Action } from '../../components/ui/context-menu.js'
import { useMeta } from '../../data/settings.js'
import { plainOf } from '../../lib/text.js'
import { cn } from '../../lib/utils.js'
import { branchOf, Mark } from './project-mark.js'
import { StateChip } from './states.js'

const claudeGlyph = 'M20.998 10.949H24v3.102h-3v3.028h-1.487V20H18v-2.921h-1.487V20H15v-2.921H9V20H7.488v-2.921H6V20H4.487v-2.921H3V14.05H0V10.95h3V5h17.998v5.949zM6 10.949h1.488V8.102H6v2.847zm10.51 0H18V8.102h-1.49v2.847z'

function Harness({ harness }: { readonly harness: string }) {
  if (!harness.startsWith('claude')) return <span className="size-3.5 shrink-0 rounded-full border border-muted-foreground/50" title={harness} />
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" aria-label="Claude Code">
      <path fillRule="evenodd" clipRule="evenodd" d={claudeGlyph} fill="#D97757" />
    </svg>
  )
}

export function AgentCard({ agent, projectName, hasCheckouts, children, isUnfolded, onFold, isSelected, onNavigate }: { readonly agent: Agent; readonly projectName: string; readonly hasCheckouts: boolean; readonly children: readonly Agent[]; readonly isUnfolded: boolean; readonly onFold: () => void; readonly isSelected: boolean; readonly onNavigate: () => void }) {
  const sessions = useMentionables()
  const subagents = children.length
  const isFaded = agent.isOffline || agent.shelf === 'settled' || agent.shelf === 'snoozed' || agent.shelf === 'deleted'
  const meta = [projectName, agent.isRemote ? agent.machine : null].filter(Boolean).join(' · ')
  const navigate = useNavigate()
  const canMove = useMeta().data?.sections.includes('machines') === true
  const { items } = useSessionItems(agent.id, canMove)
  const open: Action = { label: 'Open', icon: <SquareArrowOutUpRight />, onSelect: () => (onNavigate(), void navigate({ to: '/sessions/$id', params: { id: agent.id } })) }
  return (
    <ContextMenu items={[open, ...items]}>
    <div className={cn('rounded-lg transition-colors', isSelected ? 'bg-accent' : 'hover:bg-accent/60')}>
      <Link to="/sessions/$id" params={{ id: agent.id }} onClick={onNavigate} data-session={agent.id} className={cn('flex flex-col px-2 py-1', isFaded && 'opacity-70')}>
        <span className="flex h-5 items-center gap-1">
          <Mark name={projectName} isFolder={agent.project === noProject} />
          <span className="min-w-0 truncate text-xs text-muted-foreground/70">{meta}</span>
          {hasCheckouts && (
            <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground/70">
              <GitBranch className="size-3 shrink-0" />
              <span className="truncate">{agent.branch || branchOf(agent.checkout)}</span>
            </span>
          )}
          <span className="flex-1" />
          <StateChip agent={agent} />
        </span>
        <span className="flex items-start gap-2 *:min-h-5">
          <span className="flex shrink-0 items-center gap-2">
            <Harness harness={agent.harness} />
            <AgentTile id={agent.id} size="chip" className="-ml-0.5 size-4" />
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
            <span className={cn('max-w-max grow basis-12 truncate', isFaded ? 'text-muted-foreground' : 'text-foreground', agent.isUnread ? 'font-semibold' : 'font-medium')}>{plainOf(agent.title, sessions)}</span>
            <RoleBadges id={agent.id} />
          </span>
          {children.length + agent.resting > 0 && (
            <Fold
              isOpen={isUnfolded}
              arrow="end"
              onClick={(event) => {
                event.preventDefault()
                onFold()
              }}
              className="flex shrink-0 items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {subagents === 1 ? 'Subagent 1' : subagents === 0 ? 'Subagents' : `Subagents ${subagents}`}
            </Fold>
          )}
        </span>
        <span className="h-5 truncate text-xs text-muted-foreground/70">{agent.lastSaid === '' ? 'No reply yet' : plainOf(agent.lastSaid, sessions)}</span>
      </Link>
      {isUnfolded && children.length > 0 && (
        <div className="flex flex-col pb-1 pl-6">
          {children.map((child) => (
            <ChildRow key={child.id} child={child} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
    </ContextMenu>
  )
}

function ChildRow({ child, onNavigate }: { readonly child: Agent; readonly onNavigate: () => void }) {
  const sessions = useMentionables()
  const navigate = useNavigate()
  const canMove = useMeta().data?.sections.includes('machines') === true
  const { items } = useSessionItems(child.id, canMove)
  const open: Action = { label: 'Open', icon: <SquareArrowOutUpRight />, onSelect: () => (onNavigate(), void navigate({ to: '/sessions/$id', params: { id: child.id } })) }
  return (
    <ContextMenu items={[open, ...items]}>
            <Link to="/sessions/$id" params={{ id: child.id }} onClick={onNavigate} data-session={child.id} className="flex h-6 items-center gap-2 rounded-control px-2 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground">
              <span className="min-w-0 flex-1 truncate">{plainOf(child.title, sessions)}</span>
              <StateChip agent={child} />
            </Link>
    </ContextMenu>
  )
}
