import { useMutation } from '@tanstack/react-query'
import { Bell, BellOff, Check } from 'lucide-react'
import { threadLevels, type Level, type ThreadLevel } from '../../shared/board.js'
import { comesBackAt, pauseTimes } from '../../shared/reminders.js'
import { notifyAbout, notifyAboutThread } from '../lib/thread-acts.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { askCustomPause, usePause } from './remind.js'
import { Button } from './ui/button.js'
import { MenuActions, type Action } from './ui/context-menu.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/menu.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

/** Discord's names for what a thread or a channel notifies about. A muted channel still lets a tag through. */
export const levelNames: Readonly<Record<Level | ThreadLevel, string>> = { all: 'All messages', mentions: 'Only @mentions', nothing: 'Nothing', mute: 'Mute' }

/** A channel's new posts reach nobody by themselves, so a person picks between its tags and nothing. */
export const pickedLevels = ['mentions', 'mute'] as const satisfies readonly Level[]

const bellOf = (level: Level | ThreadLevel) => (level === 'mute' || level === 'nothing' ? <BellOff /> : <Bell />)

const levelsItem = <Each extends Level | ThreadLevel>(level: Each, picked: readonly Each[], set: (level: Each) => void): Action => ({
  label: 'Notifications',
  icon: bellOf(level),
  items: picked.map((each) => ({ label: levelNames[each], icon: each === level ? <Check /> : <span className="size-4" />, onSelect: () => set(each) })),
})

/** A thread's choices, for every menu that acts on a thread. */
export const threadLevelsItem = (thread: string, level: ThreadLevel): Action => levelsItem(level, threadLevels, (next) => void notifyAboutThread(thread, next).catch(() => undefined))

export const isPaused = (paused: string | null | undefined) => paused !== null && paused !== undefined && Date.parse(paused) > Date.now()

export function useInboxSettings() {
  return useShown(queries.inboxSettings()).data
}

export function useLevelItems(channel: string | undefined): { readonly level: Level; readonly item: Action } {
  const settings = useInboxSettings()
  const setLevel = useMutation({ mutationFn: (level: Level) => notifyAbout(channel ?? '', level) })
  const level = (channel === undefined ? undefined : settings?.levels[channel]) ?? 'mentions'
  return { level, item: levelsItem<Level>(level, pickedLevels, setLevel.mutate) }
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

/** Discord's bell above a thread: one menu that says what it notifies about, and changes it. */
export function ThreadNotifications({ thread }: { readonly thread: string }) {
  const level = useThreadLevels()(thread)
  const item = threadLevelsItem(thread, level)
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Notifications" />} />}>{bellOf(level)}</TooltipTrigger>
        <TooltipPopup>Notifications: {levelNames[level]}</TooltipPopup>
      </Tooltip>
      <DropdownMenuContent align="end">
        <MenuActions items={item?.items ?? []} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
