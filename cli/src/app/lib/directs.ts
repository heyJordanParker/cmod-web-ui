import type { Channel } from '../../shared/board.js'
import { directWith } from '../../shared/direct.js'
import { useDirectory } from '../components/mention.js'
import { api, read } from './api.js'
import { useNames } from './names.js'
import { nameOf } from '../../shared/mentions.js'
import { change } from './pending.js'
import { queries } from './query.js'
import { plainOf } from './text.js'

/** An agent's name in the Board's directory, or its session's title until the directory is there. */
export function useAgentName(agent: string): string {
  return useAgentNames()(agent)
}

/** The same name for any agent, for a list of them. */
export function useAgentNames(): (agent: string) => string {
  const directory = useDirectory()
  const names = useNames()
  return (agent) => plainOf(directory.find(({ id }) => id === agent)?.name ?? nameOf(agent, names), [])
}

const never = new Date(0).toISOString()

/** Opens the conversation with an agent, which stands in the sidebar at once. */
export function openDirect(agent: string): string {
  const channel = directWith(agent)
  change({
    lane: `channel ${channel}`,
    draws: [{ key: queries.channels().queryKey, isExact: true, draw: (channels: readonly Channel[]) => (channels.some((each) => each.channel === channel) ? channels : [...channels, { channel, threads: 0, at: never }]) }],
    refused: 'Conversation not opened',
    send: () => read(api.board.directs.$post({ json: { agent } })),
  }).catch(() => undefined)
  return channel
}

/** Opens the conversation with an agent no session runs as, which starts it. Only the Board knows its id. */
export const startDirect = async (agentType: string, project: string | null): Promise<string> => (await read(api.board.directs.$post({ json: { agentType, project } }))).path
