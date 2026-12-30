import { agentIn } from '../../../shared/direct.js'
import { useAsked, useAtEnd, useReadDirect } from '../../components/direct-conversation.js'
import { useDirectItems } from '../../components/direct-messages.js'
import { useNavigate } from '@tanstack/react-router'
import { useReducer, useEffect, useState, useCallback, useRef } from 'react'
import { type Rule } from '../../../shared/board.js'
import { nowhere, placed } from '../../../shared/place.js'
import { useMarks } from '../../data/activity.js'
import { useChannels } from '../../data/board.js'
import { useArrived } from '../../lib/arrived.js'
import { useScreenMotion } from '../../lib/screen-motion.js'
import { writeIn } from '../../lib/thread-box.js'
import { cn } from '../../lib/utils.js'
import { sameRules, useFilterThreads } from '../../lib/filters.js'
import { useKeptScroll } from '../../lib/useKeptScroll.js'
import { boardRoute } from '../../router.js'
import { FilterBar } from './filter-bar.js'
import { useChannelMenu } from './channel-menu.js'
import { ChannelHeader } from './channel-header.js'
import { StateTabs } from './state-tabs.js'
import { useStreamWindow } from './use-stream-window.js'
import { Stream } from './stream.js'
import { MessageBox } from './message-box.js'
import { useBoardKeys } from './use-board-keys.js'
import { OpenThread } from '../thread/open-thread.js'

const blankRules: readonly Rule[] = [{ channels: [], labels: [] }]

export function BoardStream() {
  const search = boardRoute.useSearch()
  const navigate = useNavigate({ from: '/board' })
  const channels = useChannels()
  const current = search.channel === undefined ? undefined : channels.data?.find((each) => each.channel === search.channel)
  const isDynamic = current?.rules !== undefined
  const base: readonly Rule[] = search.channel === undefined ? blankRules : (current?.rules ?? [{ channels: [search.channel], labels: [] }])
  const rules = search.rules ?? (search.channel === undefined ? blankRules : [{ channels: [search.channel], labels: [] }])
  const direct = search.rules === undefined ? agentIn(search.channel) : undefined
  const isChanged = search.rules !== undefined && !sameRules(search.rules, base)
  const listing = useFilterThreads(rules, { showFinished: search.finished === true, isWhole: direct !== undefined, hideReminded: isDynamic })
  const asked = useAsked(direct === undefined ? undefined : search.channel)
  const directItems = useDirectItems(direct === undefined ? undefined : search.channel, () => void navigate({ search: { view: 'activity' } })).items
  const [isEditing, setEditing] = useState(false)
  const typed = search.q ?? ''
  const setTyped = (q: string) => void navigate({ search: (before) => ({ ...before, q: q === '' ? undefined : q }), replace: true })
  const words = typed.trim().toLowerCase()
  const shown = words === '' ? listing.threads : listing.threads.filter(({ message }) => `${message.channel}\n${message.author.name}\n${message.text}`.toLowerCase().includes(words))
  const stream = shown.toSorted((a, b) => a.message.createdAt.localeCompare(b.message.createdAt))
  const place = JSON.stringify([search.channel, search.rules, typed])
  const drawn = useStreamWindow(stream, place, search.thread)
  const { isSettled } = drawn
  const streamRef = useRef<HTMLDivElement>(null)
  const isFolded = !isEditing && !isChanged && search.channel !== undefined
  const editing = search.rules ?? base
  const ruleText = editing.map((rule) => [rule.channels.length === 0 ? 'every channel' : rule.channels.join(', '), ...rule.labels].join(' · ')).join('  or  ')
  const known = (channels.data ?? []).flatMap((each) => (agentIn(each.channel) === undefined ? [each.channel] : []))
  const setRules = (next: readonly Rule[]) => void navigate({ search: (before) => ({ ...before, rules: sameRules(base, next) ? undefined : [...next] }) })
  const screens = useScreenMotion(search.thread)
  const { start } = screens
  const [at, move] = useReducer(placed, nowhere)
  const open = useCallback((thread: string | undefined, isWalking = false) => (start(thread), move(thread === undefined ? { type: 'close' } : { type: 'open', thread, isWriting: !isWalking }), void navigate({ search: (before) => ({ ...before, thread, at: undefined, under: undefined }) }), thread !== undefined && !isWalking && writeIn(thread)), [navigate, start])
  const isArriving = useArrived(place, listing.isPending || listing.isPlaceholder ? undefined : listing.threads.map((each) => each.message))
  const channelMenu = useChannelMenu({ channel: search.channel, isDynamic, rules: editing, onGone: () => void navigate({ search: {} }), onSaved: (path) => (setEditing(false), void navigate({ search: { channel: path } })) })


  useEffect(() => setEditing(false), [search.channel])
  useEffect(() => {
    if (search.thread === undefined) return
    const frame = requestAnimationFrame(() => document.querySelector(`[data-thread="${CSS.escape(search.thread ?? '')}"]`)?.scrollIntoView({ block: 'nearest' }))
    return () => cancelAnimationFrame(frame)
  }, [search.thread])
  const newFrom = useReadDirect(direct === undefined ? undefined : search.channel, stream, useMarks().data)
  const toEnd = useAtEnd(streamRef, direct !== undefined && isSettled ? place : undefined)
  useKeptScroll(streamRef, place, {
    isReady: !listing.isPending && direct === undefined,
    isSaving: !listing.isPlaceholder,
    isLasting: true,
    start: (element) => {
      const selected = search.thread === undefined ? null : element.querySelector(`[data-thread="${CSS.escape(search.thread)}"]`)
      if (selected === null) element.scrollTop = element.scrollHeight
      else selected.scrollIntoView({ block: 'center' })
    },
  })
  useBoardKeys({ stream, thread: search.thread, channel: search.channel, direct, markRead: channelMenu.markRead, open })
  const onlyChannel = !isDynamic && rules.length === 1 && rules[0]?.channels.length === 1 ? rules[0].channels[0] : undefined
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-x-clip">
      <ChannelHeader under={screens.under} typed={typed} setTyped={setTyped} direct={direct} isFolded={isFolded} setEditing={setEditing} ruleText={ruleText} channelMenu={channelMenu} directItems={directItems} isDynamic={isDynamic} isChanged={isChanged} channel={search.channel} />
      <div className="flex min-h-0 flex-1">
        <div className={cn('flex min-h-0 min-w-0 flex-1 flex-col', screens.under)}>
          {!isFolded && <FilterBar editing={editing} known={known} setRules={setRules} />}
          {direct === undefined && <StateTabs isFinished={search.finished === true} counts={listing.counts} />}
          <Stream streamRef={streamRef} listing={listing} shown={shown} stream={stream} {...drawn} direct={direct} channel={search.channel} thread={search.thread} words={words} isFiltered={search.rules !== undefined} isFinished={search.finished === true} newFrom={newFrom} askedId={asked.asking?.id} onlyChannel={onlyChannel} open={open} isArriving={isArriving} />
          <MessageBox direct={direct} channel={search.channel} isWritable={!isDynamic && search.rules === undefined} asked={asked} toEnd={toEnd} open={open} />
        </div>
        {screens.shown !== undefined && <OpenThread id={screens.shown} isWriting={screens.shown !== at.walked} onClose={() => open(undefined)} move={screens.move} />}
      </div>
    </div>
  )
}
