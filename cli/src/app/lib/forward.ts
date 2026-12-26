import { create } from 'zustand'
import type { BoardMessage } from '../../shared/board.js'
import { agentIn } from '../../shared/direct.js'
import { noticeOpen } from '../components/notice.js'
import { forwarding } from './quoted.js'
import { startThread } from './send.js'

/** The post a person is about to forward. */
export const useForwarded = create<{ readonly post: BoardMessage | null }>(() => ({ post: null }))

export const askForward = (post: BoardMessage): void => useForwarded.setState({ post })

export const closeForward = (): void => useForwarded.setState({ post: null })

/** The draft of the message over a forwarded post. */
export const forwardBox = (post: string): string => `forward:${post}`

export type Receiver = { readonly name: string; readonly channel: string }

type Forward = { readonly post: BoardMessage; readonly author: string; readonly message: string; readonly draft: string; readonly to: readonly Receiver[]; readonly open: (place: { readonly channel: string; readonly thread?: string }) => void }

const names = new Intl.ListFormat('en')

/** Posts it to each place, and says where it went. A refused one says so itself, and its message is in the window again. */
export async function forward({ post, author, message, draft, to, open }: Forward): Promise<void> {
  const text = message.includes(`@${post.id}</cite>`) ? message.trim() : forwarding(message, post, author)
  const sent = await Promise.allSettled(to.map(({ channel }) => startThread(channel, { text }, { box: forwardBox(post.id), draft })))
  const arrived = to.flatMap(({ name, channel }, index) => {
    const each = sent[index]
    return each?.status === 'fulfilled' ? [{ name, place: agentIn(channel) === undefined ? { channel, thread: each.value.id } : { channel } }] : []
  })
  const [first] = arrived
  if (first !== undefined) noticeOpen(`Forwarded to ${names.format(arrived.map(({ name }) => name))}`, () => open(first.place))
}
