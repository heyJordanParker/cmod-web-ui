import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, BookOpen, Bot, Contrast, Crown, FastForward, ListChecks, Paintbrush, Sparkles, SquarePen, ThumbsUp, type LucideIcon } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import type { AgentLook } from '../../shared/looks.js'
import { iconOf } from './constructs.js'
import { queries } from './query.js'

export type Look = Pick<AgentLook, 'color' | 'icon' | 'picture'>

/** The colors Claude Code gives an agent, dark enough here for a white icon. */
export const colors: Readonly<Record<string, string>> = { red: '#dc2626', orange: '#ea580c', yellow: '#ca8a04', green: '#16a34a', cyan: '#0891b2', blue: '#2563eb', purple: '#9333ea', pink: '#db2777' }

export const colorOf = (name: string | null): string | undefined => (name === 'magenta' ? colors['pink'] : name === null ? undefined : colors[name])

const more: Readonly<Record<string, LucideIcon>> = { crown: Crown, tasks: ListChecks, verified: BadgeCheck, paintbrush: Paintbrush, robot: Bot, sparkle: Sparkles, 'thumbs-up': ThumbsUp, adjust: Contrast, forward: FastForward, 'pencil-square-o': SquarePen, book: BookOpen }

export const lookIcon = (name: string | null): LucideIcon | undefined => (name === null ? undefined : (more[name] ?? iconOf(name)))

export const iconNames = ['crown', 'robot', 'lightbulb', 'sparkle', 'star', 'rocket', 'bolt', 'flag', 'heart', 'shield', 'verified', 'eye', 'search', 'bug', 'wrench', 'gear', 'terminal', 'branch', 'paintbrush', 'pencil', 'tasks', 'list', 'file', 'folder', 'tag', 'link', 'lock', 'user', 'question', 'info', 'warning', 'ban', 'clock', 'history', 'play', 'forward', 'thumbs-up', 'dollar', 'adjust', 'check']

/** The prototype keeps what is picked in this browser. The build writes the agent's file. */
const store = 'prototype:looks'
let picked: Readonly<Record<string, Look>> = JSON.parse(localStorage.getItem(store) ?? '{}')
const watching = new Set<() => void>()
export const pickLook = (key: string, look: Look): void => {
  picked = { ...picked, [key]: look }
  localStorage.setItem(store, JSON.stringify(picked))
  for (const each of [...watching]) each()
}
const usePicked = () => useSyncExternalStore((changed) => (watching.add(changed), () => void watching.delete(changed)), () => picked)

export const useAgentLooks = (): readonly AgentLook[] => {
  const mine = usePicked()
  return (useQuery(queries.looks()).data?.agents ?? []).map((each) => ({ ...each, ...mine[each.key] }))
}

export function useLook(id: string | undefined): AgentLook | undefined {
  const mine = usePicked()
  const looks = useQuery(queries.looks()).data
  const found = id === undefined ? undefined : looks?.agents[looks.authors[id] ?? looks.authors[id.slice(0, 8)] ?? -1]
  return found === undefined ? undefined : { ...found, ...mine[found.key] }
}
