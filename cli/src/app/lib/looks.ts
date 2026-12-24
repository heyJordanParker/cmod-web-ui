import { useMemo } from 'react'
import { BadgeCheck, BookOpen, Bot, Contrast, Crown, FastForward, ListChecks, Paintbrush, Sparkles, SquarePen, ThumbsUp, type LucideIcon } from 'lucide-react'
import { colorNames, isAgent, looked, lookOf, type AgentLook, type Look } from '../../shared/looks.js'
import { api, read } from './api.js'
import { iconOf } from './constructs.js'
import { numbered, numberOf } from './number.js'
import { change, useShown } from './pending.js'
import { queries, queryClient } from './query.js'

/** Claude Code's colors, dark enough here for a white icon. */
export const colors: Readonly<Record<(typeof colorNames)[number], string>> = { red: '#dc2626', orange: '#ea580c', yellow: '#ca8a04', green: '#16a34a', cyan: '#0891b2', blue: '#2563eb', purple: '#9333ea', pink: '#db2777' }

/** Claude Code takes magenta as another name for pink. */
export const colorNamed = (name: string | null): (typeof colorNames)[number] | undefined => colorNames.find((each) => each === (name === 'magenta' ? 'pink' : name))

/** The names Claude Code's badge draws and a post's icons do not. */
const more: Readonly<Record<string, LucideIcon>> = { crown: Crown, tasks: ListChecks, verified: BadgeCheck, paintbrush: Paintbrush, robot: Bot, sparkle: Sparkles, 'thumbs-up': ThumbsUp, adjust: Contrast, forward: FastForward, 'pencil-square-o': SquarePen, book: BookOpen }

export const lookIcon = (name: string | null): LucideIcon | undefined => (name === null ? undefined : (more[name] ?? iconOf(name)))

export const iconNames = ['crown', 'robot', 'lightbulb', 'sparkle', 'star', 'rocket', 'bolt', 'flag', 'heart', 'shield', 'verified', 'eye', 'search', 'bug', 'wrench', 'gear', 'terminal', 'branch', 'paintbrush', 'pencil', 'tasks', 'list', 'file', 'folder', 'tag', 'link', 'lock', 'user', 'question', 'info', 'warning', 'ban', 'clock', 'history', 'play', 'forward', 'thumbs-up', 'dollar', 'adjust', 'check']

const plain: Look = { color: null, icon: null, picture: null }

/** The look of the agent a session or an author runs as, once the looks are here. One with no file shows the robot on grey. */
export function useLook(id: string): Look | undefined {
  const looks = useShown(queries.looks()).data
  return useMemo(() => looks === undefined ? undefined : (lookOf(looks, id) ?? plain), [looks, id])
}

/** The look of an agent by its name: the one of this project, and else the one every project shares. */
export function useNamedLook(name: string, project?: string | null): Look | undefined {
  const agents = useShown(queries.looks()).data?.agents
  return useMemo(() => {
    if (agents === undefined) return undefined
    const named = agents.filter((each) => each.name === name)
    return named.find((each) => each.project === project) ?? named.find((each) => each.project === null) ?? named[0] ?? plain
  }, [agents, name, project])
}

/** Draws the look everywhere at once, and saves it into the agent's file. */
export function pickLook(agent: AgentLook, look: Look): void {
  const { queryKey } = queries.looks()
  const send = async () => {
    const held = queryClient.getQueryData(queryKey)?.agents.find((each) => isAgent(each, agent)) ?? agent
    const only = ({ color, icon, picture }: Look): Look => ({ color, icon, picture })
    const answer = await read(api.instructions.agents[':name'].look.$put({ param: { name: agent.name }, query: { project: agent.project ?? undefined }, json: { look: only({ ...look, picture: look.picture === agent.picture ? held.picture : look.picture }), base: only(held) } }))
    queryClient.setQueryData(queryKey, (now) => (now === undefined ? now : numbered(looked(agent, answer.look)(now), numberOf(now))))
    void queryClient.invalidateQueries({ queryKey: ['instructions', 'agents', agent.name] })
    return answer
  }
  void change({ lane: `look ${agent.project ?? ''} ${agent.name}`, draws: [{ key: queryKey, draw: looked(agent, look) }], send, refused: `The look of ${agent.name} is not saved` }).catch(() => queryClient.invalidateQueries({ queryKey }))
}
