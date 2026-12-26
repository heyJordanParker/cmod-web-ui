import NumberFlow from '@number-flow/react'
import { Link } from '@tanstack/react-router'
import { Gauge } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { evenOf, paceParts, paceText, until } from '../../shared/pool-bar.js'
import type { Account, PoolView } from '../../shared/schemas.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { paceColor, PoolBar } from './pool-bar.js'
import { Popover, PopoverPopup, PopoverTrigger } from './ui/popover.js'

const percent = (share: number) => `${Math.round(share * 100)}%`

type Reading = NonNullable<PoolView['reading']>['status']

const agentsText = (count: number) => `${count} ${count === 1 ? 'agent' : 'agents'}`

/** How often the pace of now changes on the screen. The pool sends a new one about each second. */
const paceEvery = 5000

/** The newest value, taken once in each stretch of time. */
function useSampled<Value>(value: Value, every: number): Value {
  const newest = useRef(value)
  useEffect(() => void (newest.current = value))
  const [shown, setShown] = useState(value)
  useEffect(() => {
    const timer = setInterval(() => setShown(newest.current), every)
    return () => clearInterval(timer)
  }, [every])
  return shown
}

const roll = { duration: 900, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }

/** How fast the agents spend now. Its digits roll to the next value. */
function PaceNow({ pace, children }: { readonly pace: number; readonly children?: ReactNode }) {
  const { points, words } = paceParts(pace)
  return (
    <span className={cn('transition-colors duration-900', paceColor(pace))}>
      <NumberFlow value={points} suffix="%" transformTiming={roll} spinTiming={roll} opacityTiming={roll} willChange /> {words}
      {children}
    </span>
  )
}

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

/** The pool at a glance, seen while a person points at it. */
const PoolDetails = ({ pool, pace, accounts, now }: { readonly pool: Reading['pool']; readonly pace: number | undefined; readonly accounts: readonly Account[]; readonly now: string }) => (
  <div className="flex flex-col gap-3 text-xs tabular-nums">
    <dl className="flex flex-col gap-1">
      <Fact name="This week">
        <span className={paceColor(pool.used - pool.even)}>{paceText(pool.used - pool.even)}</span>
      </Fact>
      {pace !== undefined && (
        <Fact name="Spending now">
          <PaceNow pace={pace} />
        </Fact>
      )}
      <Fact name="Agents running">{pool.agents}</Fact>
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

/** The pool at the foot of the sidebar: its week, how fast the agents spend now, and its next refill. */
export function PoolMeter({ onNavigate }: { readonly onNavigate: () => void }) {
  const usage = useShown(queries.usage())
  const status = usage.data?.reading?.status
  if (status !== undefined) return <Meter status={status} onNavigate={onNavigate} />
  return (
    <Link to="/usage" onClick={onNavigate} className="flex items-center gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" activeProps={{ className: 'bg-accent !text-foreground' }}>
      <Gauge className="size-4" />
      <span className="flex-1">Usage</span>
      {usage.data?.problem != null && <span className="text-xs text-warning">Pool unread</span>}
    </Link>
  )
}

function Meter({ status: { pool, accounts, now }, onNavigate }: { readonly status: Reading; readonly onNavigate: () => void }) {
  const [isOpen, setOpen] = useState(false)
  const pace = useSampled(pool.pace, paceEvery)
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
            <span className="flex flex-col gap-0.5">
              <span className="flex justify-between gap-3">
                <span className={cn('truncate', paceColor(ahead))}>{paceText(ahead)} this week</span>
                {pool.next_refill !== undefined && <span className="shrink-0">refill in {until(pool.next_refill, now)}</span>}
              </span>
              {pace !== undefined && <PaceNow pace={pace}> now</PaceNow>}
            </span>
          </Link>
        }
      />
      <PopoverPopup side="right" align="end" sideOffset={8} width="sm">
        <PoolDetails pool={pool} pace={pace} accounts={accounts} now={now} />
      </PopoverPopup>
    </Popover>
  )
}
