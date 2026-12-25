import type { BoardMessage } from './board.js'

const directs = 'dm/'

/** The agent a direct message is with, or undefined for any other channel. A direct message is the channel `dm/<agent id>`, so its path says it. */
export const agentIn = (channel: string | undefined): string | undefined => (channel?.startsWith(directs) === true ? channel.slice(directs.length) : undefined)

export const directWith = (agent: string): string => directs + agent

/** What a post says of the place it stands in. */
export const channelLabel = (channel: string): string => (agentIn(channel) === undefined ? `#${channel}` : 'Direct message')

type Row = { readonly channel: string; readonly at: string }

/** The direct messages in the list of channels, the newest first, as Slack sorts them. One with no message yet was just added, so it is on top. */
export const directsIn = <Each extends Row>(channels: readonly Each[], newest: ReadonlyMap<string, string>): (Each & { readonly agent: string })[] =>
  channels
    .flatMap((each) => {
      const agent = agentIn(each.channel)
      return agent === undefined ? [] : [{ ...each, agent, at: [each.at, newest.get(each.channel) ?? ''].sort().at(-1)! }]
    })
    .toSorted((a, b) => Number(isEmpty(b)) - Number(isEmpty(a)) || b.at.localeCompare(a.at) || a.channel.localeCompare(b.channel))

const isEmpty = ({ at }: Row) => Date.parse(at) === 0

const together = 5 * 60_000

type Post = Pick<BoardMessage, 'by' | 'createdAt'>

/** Whether a message goes on under the picture and name of the one before it: the same writer, within five minutes, on one day. */
export const goesOn = (before: Post | undefined, post: Post): boolean =>
  before !== undefined && before.by.actor === post.by.actor && Date.parse(post.createdAt) - Date.parse(before.createdAt) < together && new Date(before.createdAt).toDateString() === new Date(post.createdAt).toDateString()
