import { Link } from '@tanstack/react-router'
import { Gauge } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { evenOf, paceText, until } from '../../shared/pool-bar.js'
import type { Account, PoolView } from '../../shared/schemas.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { paceColor, PoolBar } from './pool-bar.js'
import { Popover, PopoverPopup, PopoverTrigger } from './ui/popover.js'

const percent = (share: number) => `${Math.round(share * 100)}%`

type Reading = NonNullable<PoolView['reading']>['status']

const agentsText = (count: number) => `${count} ${count === 1 ? 'agent' : 'agents'}`

const Fact = ({ name, children }: { readonly name: string; readonly children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-3">
    <dt className="text-muted-foreground">{name}</dt>
    <dd className="text-foreground">{children}</dd>
  </div>
)

function AccountWeek({ account, now }: { readonly account: Account; readonly now: string }) {
  const agents = Object.values(account.agents).reduce((sum, count) => sum + count, 0)
  const trouble = account.refused !== undefined ? 'refused' : account.signed_out ? 'signed out' : undefined
  return (
    <li className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate font-medium text-foreground">{account.name}</span>
        <span>{percent(account.used)}</span>
      </span>
      <PoolBar used={account.used} even={evenOf(account.resets_at, now)} className="h-1" />
      <span className="flex justify-between gap-3 text-muted-foreground">
        {trouble === undefined ? <span>{account.resets_at !== undefined && `refill in ${until(account.resets_at, now)}`}</span> : <span className="text-destructive">{trouble}</span>}
        <span>{agents > 0 && agentsText(agents)}</span>
      </span>
    </li>
  )
}

/** What changes while a person works stands here, and is seen only while they point at the pool. */
const PoolDetails = ({ pool, accounts, now }: { readonly pool: Reading['pool']; readonly accounts: readonly Account[]; readonly now: string }) => (
  <div className="flex flex-col gap-3 text-xs tabular-nums">
    <dl className="flex flex-col gap-1">
      <Fact name="Agents running">{pool.agents}</Fact>
      {pool.pace !== undefined && (
        <Fact name="Spending now">
          <span className={paceColor(pool.pace)}>{paceText(pool.pace)}</span>
        </Fact>
      )}
      {pool.next_refill !== undefined && (
        <Fact name="Next refill">
          {until(pool.next_refill, now)}
          {`, adds ${percent(pool.refill_gain)}`}
        </Fact>
      )}
    </dl>
    <ul className="flex flex-col gap-2.5 border-t border-border pt-3">
      {accounts.map((account) => (
        <AccountWeek key={account.name} account={account} now={now} />
      ))}
    </ul>
  </div>
)

/** The pool at the foot of the sidebar: its week alone, which moves too slowly to draw the eye. */
export function PoolMeter({ onNavigate }: { readonly onNavigate: () => void }) {
  const usage = useShown(queries.usage())
  const status = usage.data?.reading?.status
  const [isOpen, setOpen] = useState(false)
  if (status === undefined)
    return (
      <Link to="/usage" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
        <Gauge className="size-4" />
        <span className="flex-1">Usage</span>
        {usage.data?.problem != null && <span className="text-xs text-warning">Pool unread</span>}
      </Link>
    )
  const { pool, accounts, now } = status
  const ahead = pool.used - pool.even
  return (
    <Popover open={isOpen} onOpenChange={(next, { reason }) => setOpen(next && reason === 'trigger-hover')}>
      <PopoverTrigger
        openOnHover
        delay={150}
        nativeButton={false}
        render={
          <Link to="/usage" onClick={onNavigate} className="flex flex-col gap-1.5 rounded-control px-2.5 py-2 text-xs text-muted-foreground tabular-nums hover:bg-accent" activeProps={{ className: 'bg-accent' }}>
            <span className="flex items-baseline justify-between">
              <span>Pool</span>
              <span className="text-foreground">{percent(pool.used)}</span>
            </span>
            <PoolBar used={pool.used} even={pool.even} className="h-1" />
            <span className={paceColor(ahead)}>{paceText(ahead)} this week</span>
          </Link>
        }
      />
      <PopoverPopup side="right" align="end" sideOffset={8} width="sm">
        <PoolDetails pool={pool} accounts={accounts} now={now} />
      </PopoverPopup>
    </Popover>
  )
}
