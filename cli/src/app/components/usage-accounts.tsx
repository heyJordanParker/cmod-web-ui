import { useMutation, useQuery } from '@tanstack/react-query'
import { Fragment, useState, type ReactNode } from 'react'
import { plainAnswer } from '../../shared/plain.js'
import { evenOf, paceText, until } from '../../shared/pool-bar.js'
import type { Account, Codex } from '../../shared/schemas.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { Part, PlainLines } from './part.js'
import { paceColor, PoolBar } from './pool-bar.js'
import { Age } from './time.js'
import { dayMs, moment, PanelButton, percent, Section, smallButton } from './usage-parts.js'

/** What can become of a request that got no whole answer. */
export const outcomeNames: Readonly<Record<string, string>> = { throttled: 'throttled', overloaded: 'overloaded', quota: 'refused at the weekly limit', error: 'failed', cancelled: 'stopped' }

const weekMs = 7 * dayMs

const agentsLine = (agents: Readonly<Record<string, number>>) =>
  Object.entries(agents)
    .filter(([, count]) => count > 0)
    .map(([family, count]) => `${count} ${family}`)
    .join(', ')

type Blocks = Readonly<Record<string, readonly { readonly model?: string | undefined; readonly until: string; readonly reason: string }[]>>

const unexplained = ['quota', 'credential_quota', 'unauthorized', 'invalid_grant']

const lastBlock = (account: Account, blocks: Blocks, now: string) =>
  (account.auth_index === undefined ? [] : (blocks[account.auth_index] ?? []))
    .filter((block) => Date.parse(block.until) > Date.parse(now) && !unexplained.includes(block.reason))
    .map((block) => block.until)
    .sort()
    .at(-1)

function Trouble({ text, children }: { readonly text: string; readonly children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-warning">{text}</span>
      {children}
    </div>
  )
}

function RetryButton({ account }: { readonly account: Account }) {
  const retry = useMutation({ mutationFn: () => read(api.usage.retry.$post({ json: { account: account.name } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['usage'] }) })
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={retry.isPending} onClick={() => retry.mutate()} className={smallButton}>
        Retry
      </button>
      {retry.isError && <span className="text-destructive">{retry.error.message}</span>}
    </span>
  )
}

function ResetOffer({ account, now }: { readonly account: Account; readonly now: string }) {
  const [isAsking, setAsking] = useState(false)
  const reset = useMutation({ mutationFn: () => read(api.usage.reset.$post({ json: { account: account.name } })), onSettled: () => queryClient.invalidateQueries({ queryKey: ['usage'] }) })
  const offer = account.reset
  if (offer === undefined) return null
  if (!isAsking)
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>
          {offer.left} {offer.left === 1 ? 'reset' : 'resets'} until {moment(offer.expires, now)}
        </span>
        <button type="button" onClick={() => setAsking(true)} className={smallButton}>
          Reset
        </button>
      </div>
    )
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3 text-[13px]">
      <span className="font-medium">
        Use {offer.label} on {account.name}?
      </span>
      <span className="text-muted-foreground">
        It refills {account.name}'s week now. {offer.left} {offer.left === 1 ? 'reset' : 'resets'} left.
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={reset.isPending}
          onClick={() => reset.mutate(undefined, { onSuccess: () => setAsking(false) })}
          className="rounded-md bg-primary px-2.5 py-1 text-[13px] text-white disabled:opacity-40"
        >
          Reset
        </button>
        <button type="button" onClick={() => setAsking(false)} className={smallButton}>
          Keep it
        </button>
      </div>
      {reset.isError && <span className="text-destructive">{reset.error.message}</span>}
    </div>
  )
}

/** Each account's requests by the hour. It is undefined while oneclaude can't tell. */
export function useRequests() {
  return useQuery(queries.requests()).data
}

const calendarDays = 8

function Days({ now }: { readonly now: string }) {
  const start = new Date(Date.parse(now)).setHours(12, 0, 0, 0) - dayMs
  return (
    <span className="flex text-xs font-normal text-muted-foreground">
      {Array.from({ length: calendarDays }, (_, day) => (
        <span key={day} className={cn('flex-1 text-left', day === 1 && 'font-medium text-foreground')}>{new Date(start + day * dayMs).toLocaleDateString('en', { weekday: 'short' }).slice(0, 2)}</span>
      ))}
    </span>
  )
}

/** One account's week on the calendar: what it spent since it opened, and when it runs out at this pace. */
function Lane({ account, now }: { readonly account: Account; readonly now: string }) {
  const at = Date.parse(now)
  const start = new Date(at).setHours(0, 0, 0, 0) - dayMs
  const place = (time: number) => Math.min(100, Math.max(0, ((time - start) / (calendarDays * dayMs)) * 100))
  if (account.resets_at === undefined) return null
  const resets = Date.parse(account.resets_at)
  const pace = account.used / Math.max(at - (resets - weekMs), 60 * 60 * 1000)
  const runsOut = account.empty ? at : pace === 0 ? Infinity : at + (1 - account.used) / pace
  const [left, right, nowAt] = [place(resets - weekMs), place(resets), place(at)]
  const out = Math.min(right, Math.max(nowAt, place(runsOut)))
  return (
    <div className="relative h-6" title={runsOut < resets ? `Runs out ${moment(new Date(runsOut).toISOString(), now)} at this pace` : 'Lasts until its reset at this pace'}>
      {Array.from({ length: calendarDays - 1 }, (_, day) => (
        <span key={day} className="absolute inset-y-0 w-px bg-border/60" style={{ left: `${((day + 1) / calendarDays) * 100}%` }} />
      ))}
      <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-l-full bg-foreground/20" style={{ left: `${left}%`, width: `${nowAt - left}%` }} />
      <span className="absolute top-1/2 h-2 -translate-y-1/2 bg-primary" style={{ left: `${nowAt}%`, width: `${out - nowAt}%` }} />
      {out < right && <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-r-full bg-destructive/50" style={{ left: `${out}%`, width: `${right - out}%` }} />}
      <span className="absolute inset-y-0 w-px bg-foreground" style={{ left: `${nowAt}%` }} />
    </div>
  )
}

/** Every row of the accounts table lays out on these columns, so no text in one row moves another. */
const columns = 'grid grid-cols-[minmax(0,1fr)_9.5rem_5rem] items-center sm:grid-cols-[minmax(0,1fr)_14rem_6rem_11rem] md:grid-cols-[minmax(0,1fr)_14rem_6rem_11rem_9rem] lg:grid-cols-[11rem_14rem_minmax(9rem,1fr)_6rem_11rem_9rem]'

const head = 'px-3 py-2.5 font-medium'

const cell = 'min-w-0 px-3 py-3'

function AccountRow({ account, now, blockedUntil }: { readonly account: Account; readonly now: string; readonly blockedUntil: string | undefined }) {
  const requests = useRequests()?.accounts.find(({ name }) => name === account.name)?.hours
  const total = requests?.reduce((sum, hour) => sum + hour.requests, 0)
  const failed = requests?.reduce((sum, { requests, outcomes }) => sum + requests - (outcomes['ok'] ?? 0) - (outcomes['cancelled'] ?? 0), 0)
  const even = evenOf(account.resets_at, now)
  const ahead = even === undefined || account.empty ? undefined : account.used - even
  const agents = agentsLine(account.agents)
  const room = agentsLine(account.limits)
  const throttled = account.throttled_at !== undefined && <span className="block text-warning">throttled <Age at={account.throttled_at} /></span>
  const isBroken = account.refused !== undefined || account.signed_out
  const trouble =
    account.refused !== undefined ? <Trouble text="refused"><RetryButton account={account} /></Trouble>
    : account.signed_out ? <Trouble text="signed out"><PanelButton page="sign-in" label="Sign in" /></Trouble>
    : account.signs_out_at !== undefined ? <Trouble text={`signs out at ${moment(account.signs_out_at, now)}`}><PanelButton page="sign-in" label="Sign in" /></Trouble>
    : blockedUntil !== undefined ? <Trouble text={`blocked until ${moment(blockedUntil, now)}`}><RetryButton account={account} /></Trouble>
    : null
  return (
    <div role="row" className={cn(columns, 'border-t border-border/60')}>
      <div role="cell" className={cn(cell, 'pl-5')}>
        <span className="flex flex-col">
          <span className="truncate font-medium" title={account.name}>{account.name}</span>
          {account.plan !== undefined && <span className="text-xs whitespace-nowrap text-muted-foreground">{account.plan.replace(/^default_claude_/, '').replaceAll('_', ' ')}</span>}
        </span>
      </div>
      <div role="cell" className={cell}>
        {!isBroken && !account.known && <span className="text-xs text-muted-foreground">not read yet</span>}
        {!isBroken && account.known && (
          <span className="flex flex-col gap-1.5">
            <PoolBar used={account.used} even={even} />
            <span className="flex gap-2 text-xs whitespace-nowrap">
              <span className={account.empty ? 'text-destructive' : 'tabular-nums'}>{account.empty ? 'empty' : percent(account.used)}</span>
              {ahead !== undefined && <span className={paceColor(ahead)}>{paceText(ahead)}</span>}
            </span>
            {account.projected && <span className="text-xs text-muted-foreground">refilled since its last reading</span>}
          </span>
        )}
        {trouble}
        <ResetOffer account={account} now={now} />
      </div>
      <div role="cell" className={cn(cell, 'hidden lg:block')}>{!isBroken && account.known && <Lane account={account} now={now} />}</div>
      <div role="cell" className={cn(cell, 'text-right whitespace-nowrap tabular-nums')}>{account.known ? until(account.resets_at, now) : '–'}</div>
      <div role="cell" title={room === '' ? undefined : `Room for ${room} agents on this account`} className={cn(cell, 'hidden text-xs text-muted-foreground sm:block')}>
        {/* Two lines, which break only between families, so no family is cut and the row keeps its height. */}
        <span className="line-clamp-2 leading-[1.125rem]">
          {agents === '' ? 'idle' : agents.split(', ').map((family, index) => <Fragment key={family}>{index > 0 && ', '}<span className="whitespace-nowrap">{family}</span></Fragment>)}
        </span>
        {throttled}
      </div>
      <div role="cell" className={cn(cell, 'hidden pr-5 text-right md:block')}>
        <span className="block tabular-nums">{total?.toLocaleString('en')}</span>
        {failed !== undefined && failed > 0 && <span className="block text-xs whitespace-nowrap text-muted-foreground">{failed.toLocaleString('en')} failed</span>}
      </div>
      {/* What the narrower table has no columns for. */}
      <div role="cell" className="col-span-full px-5 pb-4 lg:hidden">
        {!isBroken && account.known && account.resets_at !== undefined && (
          <>
            <Days now={now} />
            <Lane account={account} now={now} />
          </>
        )}
        <span className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-muted-foreground md:hidden">
          <span className="sm:hidden">{agents === '' ? 'idle' : agents}</span>
          {total !== undefined && <span>{total.toLocaleString('en')} requests{failed !== undefined && failed > 0 && `, ${failed.toLocaleString('en')} failed`}</span>}
          <span className="sm:hidden">{throttled}</span>
        </span>
      </div>
    </div>
  )
}

export function Accounts({ accounts, codex, blocks, now }: { readonly accounts: readonly Account[]; readonly codex: readonly Codex[]; readonly blocks: Blocks; readonly now: string }) {
  return (
    <Section title="Accounts" action={<PanelButton page="sign-in" label="Add account" />}>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <div role="table" className="text-[13px] lg:min-w-[62rem]">
          <div role="row" className={cn(columns, 'text-xs text-muted-foreground')}>
            <span role="columnheader" className={cn(head, 'pl-5')}>Account</span>
            <span role="columnheader" className={head}>Week used</span>
            <span role="columnheader" className={cn(head, 'hidden lg:block')}>
              <Days now={now} />
            </span>
            <span role="columnheader" className={cn(head, 'text-right')}>Refills in</span>
            <span role="columnheader" className={cn(head, 'hidden sm:block')}>Agents</span>
            <span role="columnheader" className={cn(head, 'hidden pr-5 text-right md:block')}>Requests, 7 days</span>
          </div>
            {[...accounts].sort((a, b) => (a.resets_at ?? '~').localeCompare(b.resets_at ?? '~')).map((account) => (
              <Part key={account.name} name="an account" of={account} plain={() => <PlainLines lines={plainAnswer(account)} />}>
                <AccountRow account={account} now={now} blockedUntil={lastBlock(account, blocks, now)} />
              </Part>
            ))}
            {codex.map((account) => {
              const even = evenOf(account.resets_at, now)
              return (
                <div role="row" key={`codex ${account.name}`} className={cn(columns, 'border-t border-border/60')}>
                  <div role="cell" className={cn(cell, 'pl-5')}><span className="block font-medium">{account.name}</span><span className="text-xs text-muted-foreground">Codex</span></div>
                  <div role="cell" className={cell}>{account.known && <span className="flex flex-col gap-1.5"><PoolBar used={account.used} even={even} /><span className="flex gap-2 text-xs whitespace-nowrap"><span className="tabular-nums">{percent(account.used)}</span>{even !== undefined && !account.empty && <span className={paceColor(account.used - even)}>{paceText(account.used - even)}</span>}</span></span>}</div>
                  <div role="cell" className="hidden lg:block" />
                  <div role="cell" className={cn(cell, 'text-right tabular-nums')}>{account.resets_at === undefined ? '–' : until(account.resets_at, now)}</div>
                </div>
              )
            })}
        </div>
      </div>
    </Section>
  )
}
