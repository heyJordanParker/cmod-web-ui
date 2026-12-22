import type { BoardMessage } from './board.js'
import { isTag } from './activity.js'

/** A reply, what stands under it, and whether it is open before anyone presses anything. */
export type Branch = { readonly message: BoardMessage; readonly under: readonly Branch[]; readonly isOpen: boolean }

type Replies = { readonly message: BoardMessage; readonly replies: readonly BoardMessage[] }

/** How far replies are indented. What is open below stands at the last indent and names the post it answers. */
export const deepest = 3

const isPersons = (post: BoardMessage | undefined) => post?.by.actor === 'person'

/** The main replies, each with what answers it. A reply that names no post of this thread is a main reply. */
export function treeOf({ message, replies }: Replies, linked?: string): readonly Branch[] {
  const byId = new Map(replies.map((each) => [each.id, each]))
  const under = new Map<string | null, BoardMessage[]>()
  for (const each of replies) {
    const parent = each.replyTo !== null && byId.has(each.replyTo) ? each.replyTo : null
    under.set(parent, [...(under.get(parent) ?? []), each])
  }
  const branchOf = (post: BoardMessage): Branch => {
    const below = (under.get(post.id) ?? []).map(branchOf)
    const answers = post.replyTo === message.id ? message : byId.get(post.replyTo ?? '')
    return { message: post, under: below, isOpen: isPersons(post) || isPersons(answers) || isTag(post) || post.id === linked || below.some((each) => each.isOpen) }
  }
  return (under.get(null) ?? []).map(branchOf)
}

/** One line of a thread as it is drawn, from top to bottom. `depth` is how far in it stands. */
export type Line =
  | { readonly kind: 'post'; readonly post: BoardMessage; readonly depth: number; readonly to?: BoardMessage }
  | { readonly kind: 'folded' | 'more'; readonly under: string; readonly posts: readonly BoardMessage[]; readonly depth: number }
  | { readonly kind: 'hide' | 'reply'; readonly under: BoardMessage; readonly depth: number }

type Shown = {
  /** The posts whose folded replies were pressed open. */
  readonly opened?: ReadonlySet<string>
  /** The post a link names, in view with the way down to it. */
  readonly linked?: string | undefined
  /** The post "Continue this thread" put on top. */
  readonly top?: string | undefined
  /** The post with the message box under it. */
  readonly answering?: string | undefined
}

const postsOf = (branches: readonly Branch[]): BoardMessage[] => branches.flatMap(({ message, under }) => [message, ...postsOf(under)])

const branchIn = (branches: readonly Branch[], id: string): Branch | undefined => {
  for (const each of branches) {
    const found = each.message.id === id ? each : branchIn(each.under, id)
    if (found !== undefined) return found
  }
  return undefined
}

export function linesOf(thread: Replies, { opened = new Set(), linked, top, answering }: Shown = {}): readonly Line[] {
  const tree = treeOf(thread, linked)
  const lines: Line[] = []
  const box = (post: BoardMessage, depth: number) => void (post.id === answering && lines.push({ kind: 'reply', under: post, depth }))
  const flat = (branches: readonly Branch[], to: BoardMessage) => {
    for (const { message, under, isOpen } of branches) {
      if (!isOpen) continue
      lines.push({ kind: 'post', post: message, depth: deepest, to })
      flat(under, message)
      box(message, deepest)
    }
  }
  const foldedIn = (branches: readonly Branch[]): BoardMessage[] => branches.flatMap((each) => (each.isOpen ? foldedIn(each.under) : postsOf([each])))
  const draw = ({ message, under }: Branch, depth: number, isOnTop = false) => {
    lines.push({ kind: 'post', post: message, depth })
    if (depth === deepest) {
      flat(under, message)
      const posts = foldedIn(under)
      if (posts.length > 0) lines.push({ kind: 'more', under: message.id, posts, depth })
      return box(message, depth)
    }
    const isWhole = isOnTop || opened.has(message.id)
    const folded = isWhole ? [] : under.filter(({ isOpen }) => !isOpen)
    for (const each of under) if (isWhole || each.isOpen) draw(each, depth + 1)
    if (folded.length > 0) lines.push({ kind: 'folded', under: message.id, posts: postsOf(folded), depth })
    if (!isOnTop && isWhole && under.some(({ isOpen }) => !isOpen)) lines.push({ kind: 'hide', under: message, depth })
    box(message, depth)
  }
  const first = top === undefined ? undefined : branchIn(tree, top)
  if (first !== undefined) draw(first, 0, true)
  else for (const each of tree) draw(each, 0)
  return lines
}

/** The unread posts a person sees when they open the thread, from top to bottom. New replies in folded discussions are not among them. */
export function newIn({ unread = [], ...thread }: Replies & { readonly unread?: readonly string[] }): readonly string[] {
  if (unread.length === 0) return []
  const isNew = new Set(unread)
  return [thread.message.id, ...linesOf(thread).flatMap((line) => (line.kind === 'post' ? [line.post.id] : []))].filter((id) => isNew.has(id))
}
