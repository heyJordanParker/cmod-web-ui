import { useMutation } from '@tanstack/react-query'
import { Bell, BellOff, Check } from 'lucide-react'
import type { Level } from '../../shared/board.js'
import { comesBackAt, pauseTimes } from '../../shared/reminders.js'
import { notifyAbout } from '../lib/thread-acts.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { askCustomPause, usePause } from './remind.js'
import type { Action } from './ui/context-menu.js'

export const levelNames: Readonly<Record<Level, string>> = { all: 'All new posts', mentions: 'Tags', mute: 'Mute' }

/** A channel's new posts reach nobody by themselves, so a person picks between its tags and nothing. */
export const pickedLevels = ['mentions', 'mute'] as const satisfies readonly Level[]

export const isPaused = (paused: string | null | undefined) => paused !== null && paused !== undefined && Date.parse(paused) > Date.now()

export function useInboxSettings() {
  return useShown(queries.inboxSettings()).data
}

export function useLevelItems(channel: string | undefined): { readonly level: Level; readonly item: Action } {
  const settings = useInboxSettings()
  const setLevel = useMutation({ mutationFn: (level: Level) => notifyAbout(channel ?? '', level) })
  const level = (channel === undefined ? undefined : settings?.levels[channel]) ?? 'mentions'
  return {
    level,
    item: { label: 'Notifications', icon: level === 'mute' ? <BellOff /> : <Bell />, items: pickedLevels.map((each) => ({ label: levelNames[each], icon: each === level ? <Check /> : <span className="size-4" />, onSelect: () => setLevel.mutate(each) })) },
  }
}

export function usePauseItem(): { readonly paused: string | null; readonly item: Action } {
  const settings = useInboxSettings()
  const pause = usePause()
  const paused = isPaused(settings?.paused) ? (settings?.paused ?? null) : null
  if (paused !== null) return { paused, item: { label: `Resume notifications (paused until ${comesBackAt(paused, new Date()).replace(/^today at /, '')})`, icon: <Bell />, onSelect: () => pause.mutate(null) } }
  return { paused, item: { label: 'Pause notifications', icon: <BellOff />, items: [...pauseTimes(new Date()).map((each) => ({ label: each.label, onSelect: () => pause.mutate(each.until) })), { label: 'Custom…', onSelect: askCustomPause }] } }
}
