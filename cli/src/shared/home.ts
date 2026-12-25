import { agentIn } from './direct.js'

type BoardSearch = { readonly view?: string; readonly channel?: string; readonly rules?: readonly unknown[]; readonly thread?: string; readonly q?: string; readonly finished?: boolean }
type ChannelRow = { readonly channel: string; readonly at: string; readonly rules?: readonly unknown[] }

export const isBoardHome = (search: BoardSearch) => search.view === undefined && search.channel === undefined && search.rules === undefined && search.thread === undefined && search.q === undefined

export const postableChannels = (channels: readonly ChannelRow[]) =>
  channels
    .filter((each) => each.rules === undefined && !each.channel.includes(':') && agentIn(each.channel) === undefined)
    .toSorted((a, b) => b.at.localeCompare(a.at))
    .map((each) => each.channel)

export const homeChannel = (postable: readonly string[], last: string | null) => (last !== null && postable.includes(last) ? last : (postable[0] ?? ''))
