import { useMutation } from '@tanstack/react-query'
import { Bell, BellOff, BellRing, Check } from 'lucide-react'
import { levels, threadLevels, type Level, type ThreadLevel } from '../../shared/board.js'
import { agentIn } from '../../shared/direct.js'
import { comesBackAt, pauseTimes } from '../../shared/reminders.js'
import { notifyAbout, notifyAboutThread } from '../lib/thread-acts.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { askCustomPause, usePause } from './remind.js'
import { Button } from './ui/button.js'
import { ContextMenu, type Action } from './ui/context-menu.js'
import { noticeState } from './notice.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

/** What a channel's choices are called. */
export const levelNames: Readonly<Record<Level, string>> = { all: 'All messages', mentions: 'Tags', mute: 'Mute' }

/** Discord's names for what a thread notifies about. */
export const threadLevelNames: Readonly<Record<ThreadLevel, string>> = { all: 'All messages', mentions: 'Only @mentions', nothing: 'Nothing' }

/** A channel's new posts reach nobody by themselves, so a person picks between its tags and nothing. A direct message reaches them until they pick less. */
export const pickedLevels = (channel: string | undefined): readonly Level[] => (agentIn(channel) === undefined ? ['mentions', 'mute'] : levels)

/** YouTube's three bells: it rings for everything, stands still for some, and is crossed out for nothing. */
export const bellOf = (level: Level | ThreadLevel) => (level === 'mute' || level === 'nothing' ? <BellOff /> : level === 'all' ? <BellRing /> : <Bell />)

const levelsItem = <Each extends Level | ThreadLevel>(level: Each, picked: readonly Each[], names: Readonly<Record<Each, string>>, set: (level: Each) => void): Action => ({
  label: 'Notifications',
  icon: bellOf(level),
  items: picked.map((each) => ({ label: names[each], icon: each === level ? <Check /> : <span className="size-4" />, onSelect: () => set(each) })),
})

/** A thread's choices, for every menu that acts on a thread. */
export const threadLevelsItem = (thread: string, level: ThreadLevel): Action => levelsItem(level, threadLevels, threadLevelNames, (next) => void notifyAboutThread(thread, next).catch(() => undefined))

export const isPaused = (paused: string | null | undefined) => paused !== null && paused !== undefined && Date.parse(paused) > Date.now()

export function useInboxSettings() {
  return useShown(queries.inboxSettings()).data
}

export function useLevelItems(channel: string | undefined): { readonly level: Level; readonly item: Action } {
  const settings = useInboxSettings()
  const setLevel = useMutation({ mutationFn: (level: Level) => notifyAbout(channel ?? '', level) })
  const level = (channel === undefined ? undefined : settings?.levels[channel]) ?? (agentIn(channel) === undefined ? 'mentions' : 'all')
  return { level, item: levelsItem(level, pickedLevels(channel), levelNames, setLevel.mutate) }
}

export function usePauseItem(): { readonly paused: string | null; readonly item: Action } {
  const settings = useInboxSettings()
  const pause = usePause()
  const paused = isPaused(settings?.paused) ? (settings?.paused ?? null) : null
  if (paused !== null) return { paused, item: { label: `Resume notifications (paused until ${comesBackAt(paused, new Date()).replace(/^today at /, '')})`, icon: <Bell />, onSelect: () => pause.mutate(null) } }
  return { paused, item: { label: 'Pause notifications', icon: <BellOff />, items: [...pauseTimes(new Date()).map((each) => ({ label: each.label, onSelect: () => pause.mutate(each.until) })), { label: 'Custom…', onSelect: askCustomPause }] } }
}

/** What each thread a person chose for notifies them about. */
export function useThreadLevels(): (thread: string) => ThreadLevel {
  const threads = useInboxSettings()?.threads
  return (thread) => threads?.[thread] ?? 'mentions'
}

/** A press on the bell goes to the level after this one. */
const nextLevel: Readonly<Record<ThreadLevel, ThreadLevel>> = { mentions: 'all', all: 'nothing', nothing: 'mentions' }

/** The bell above a thread: a press goes to the next level, and a right click, or a hold on a phone, opens all three. */
export function ThreadNotifications({ thread }: { readonly thread: string }) {
  const level = useThreadLevels()(thread)
  const set = (next: ThreadLevel) => {
    noticeState('thread-level', `Notifications: ${threadLevelNames[next]}`)
    void notifyAboutThread(thread, next).catch(() => undefined)
  }
  return (
    <ContextMenu items={levelsItem(level, threadLevels, threadLevelNames, set)?.items ?? []}>
      <span className="flex pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]">
        <Tooltip>
          <TooltipTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label={`Notifications: ${threadLevelNames[level]}`} onClick={() => set(nextLevel[level])} />}>{bellOf(level)}</TooltipTrigger>
          <TooltipPopup>{threadLevelNames[level]}</TooltipPopup>
        </Tooltip>
      </span>
    </ContextMenu>
  )
}
