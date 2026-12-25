import { useRouterState, type ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import type { BoardMessage } from '../../shared/board.js'
import { plainActivity, plainAnswer, plainThread, plainThreads, type PlainLine } from '../../shared/plain.js'
import { tellFault } from '../lib/faults.js'
import { queries, queryClient } from '../lib/query.js'
import { sendReply } from '../lib/send.js'
import { PlainComposer, PlainLines } from './part.js'

type Search = Readonly<Record<string, unknown>>

const word = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)

const heldUnder = (key: readonly unknown[]): unknown[] => queryClient.getQueriesData({ queryKey: key }).flatMap(([, data]) => (data === undefined ? [] : [data]))

function boardLines(search: Search): PlainLine[] {
  if (search['view'] === 'activity') return plainActivity(queryClient.getQueryData(queries.activity().queryKey) ?? [])
  const channel = word(search['channel'])
  const listing = channel === undefined ? undefined : (queryClient.getQueryData(queries.threads([channel], []).queryKey) ?? queryClient.getQueryData(queries.threads([], []).queryKey))
  if (channel === undefined || listing === undefined) return []
  const own = listing.threads.filter(({ message }) => message.channel === channel)
  return plainThreads({ threads: own.length === 0 ? listing.threads : own }, channel)
}

/** What the server answered for each address with no plain form of its own. */
const answersAt: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^\/usage/, ['usage']],
  [/^\/settings\/machines/, ['machines']],
  [/^\/settings\/roles/, ['looks', 'roles']],
  [/^\/settings\/agents/, ['looks']],
  [/^\/settings\/skills/, ['instructions']],
  [/^\/settings\/log/, ['log']],
  [/^\/settings/, ['meta']],
]

function linesAt(path: string, search: Search): PlainLine[] {
  if (path === '/board') return boardLines(search)
  const [, kind, one = '', two = ''] = path.split('/')
  if (kind === 'sessions') return heldUnder(['messages', one]).slice(0, 1).flatMap((messages) => (messages as readonly { readonly text?: string }[]).flatMap(({ text }) => (text === undefined ? [] : [{ text }])))
  if (kind === 'projects') return (queryClient.getQueryData(queries.projectWork(one, two).queryKey)?.tasks ?? []).flatMap((message) => plainThreads({ threads: [{ message: message as BoardMessage }] }))
  const found = answersAt.find(([at]) => at.test(path))
  return found === undefined ? [] : heldUnder(found[1]).flatMap(plainAnswer)
}

/** The places of the sidebar, each a link. */
export function PlainPlaces() {
  const channels = queryClient.getQueryData(queries.channels().queryKey) ?? []
  const sessions = queryClient.getQueryData(queries.sessions().queryKey) ?? []
  const lines: PlainLine[] = [
    { text: 'New session', to: '/' },
    { text: 'New message', to: '/board' },
    { text: 'Activity', to: '/board?view=activity' },
    ...channels.map(({ channel }) => ({ text: channel, to: `/board?channel=${encodeURIComponent(channel)}` })),
    ...sessions.map(({ id, title }) => ({ text: title || id.slice(0, 8), to: `/sessions/${id}` })),
    { text: 'Usage', to: '/usage' },
    { text: 'Settings', to: '/settings' },
  ]
  return <PlainLines lines={lines} className="h-full gap-1.5 overflow-y-auto" />
}

export function PlainThread({ id, onClose }: { readonly id: string; readonly onClose?: () => void }) {
  const held = queryClient.getQueryData(queries.thread(id).queryKey)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {onClose !== undefined && (
        <button type="button" onClick={onClose} className="self-end px-4 pt-3 text-[13px] text-muted-foreground hover:text-foreground">
          Close
        </button>
      )}
      <PlainLines lines={held === undefined ? [] : plainThread(held)} className="min-h-0 flex-1 overflow-y-auto" />
      {held !== undefined && <PlainComposer draft={`thread:${id}`} label="Reply in the thread" action="Reply" onSend={(text) => void sendReply({ thread: id, channel: held.message.channel, body: { text }, from: { box: `thread:${id}`, draft: text } })} />}
    </div>
  )
}

export function PlainFile() {
  const search = useRouterState({ select: ({ location }) => location.search as Search })
  const file = word(search['file'])
  const held = file === undefined ? undefined : queryClient.getQueryData(queries.file(file, word(search['from'])).queryKey)
  if (held === undefined) return null
  return <PlainLines lines={'text' in held ? [{ text: held.text }] : plainAnswer(held)} className="file-preview fixed inset-0 z-40 overflow-y-auto bg-background" />
}

/** A screen that can't be drawn, as the lines it holds. */
export function PlainScreen({ error, info }: ErrorComponentProps) {
  const { pathname, search } = useRouterState({ select: ({ location }) => location })
  useEffect(() => tellFault(`the screen ${pathname}`, error, info?.componentStack), [pathname, error, info])
  const thread = word((search as Search)['thread'])
  return (
    <div className="flex min-h-0 flex-1">
      <PlainLines lines={linesAt(pathname, search as Search)} className="min-h-0 min-w-0 flex-1 overflow-y-auto" />
      {thread !== undefined && <PlainThread id={thread} />}
      <nav className="absolute inset-x-0 bottom-0 flex justify-around border-t border-border bg-background py-2 text-[13px] md:hidden">
        <a href="/board?view=activity">Activity</a>
        <a href="/board">New message</a>
        <a href="/">New session</a>
      </nav>
    </div>
  )
}

/** The whole app, when even the frame around its screens can't be drawn. */
export const PlainApp = (props: ErrorComponentProps) => (
  <div className="flex h-dvh bg-background">
    <div className="w-64 shrink-0 border-r border-border max-md:hidden">
      <PlainPlaces />
    </div>
    <PlainScreen {...props} />
  </div>
)
