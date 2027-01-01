import { RoleBadges } from '../../components/role-badges.js'
import { AgentTile } from '../../components/agent-look.js'
import { ActorCard } from '../../components/actor-card.js'
import { useAgentName } from '../../lib/directs.js'
import { Ellipsis } from 'lucide-react'
import { Button } from '../../components/ui/button.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/menu.js'
import { MenuActions, type Action } from '../../components/ui/context-menu.js'

export function DirectTitle({ agent }: { readonly agent: string }) {
  return (
    <>
      <ActorCard actor={{ kind: 'agent', id: agent }} render={<span className="flex shrink-0" />}>
        <AgentTile id={agent} size="small" className="rounded-md" />
      </ActorCard>
      <ActorCard actor={{ kind: 'agent', id: agent }} render={<span className="truncate hover:underline" />}>{useAgentName(agent)}</ActorCard>
      <span className="max-sm:hidden"><RoleBadges id={agent} /></span>
    </>
  )
}

export function DirectMenu({ items }: { readonly items: readonly Action[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Conversation actions" />}>
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <MenuActions items={items} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
