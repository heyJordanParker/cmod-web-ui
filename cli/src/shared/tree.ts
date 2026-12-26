import type { BoardMessage } from './board.js'
import { isTag } from './activity.js'

/** A reply and what stands under it. `said` is when the newest of them that is said to the person was posted. */
type Branch = { readonly message: BoardMessage; readonly under: readonly Branch[]; readonly said: string | undefined }

const newestSaid = (branches: readonly Branch[]) => branches.flatMap(({ said }) => said ?? []).toSorted().at(-1)

type Replies = { readonly message: BoardMessage; readonly replies: readonly BoardMessage[] }

/** How far replies are indented. What answers a post there stands at the same indent and names the post it answers. */
export const deepest = 3

const isPersons = (post: BoardMessage | undefined) => post?.by.actor === 'person'

/** The main replies, each with what answers it. A reply that names no post of this thread is a main reply. */
function treeOf({ message, replies }: Replies, linked?: string): readonly Branch[] {
  const byId = new Map(replies.map((each) => [each.id, each]))
  const under = new Map<string | null, BoardMessage[]>()
  for (const each of replies) {
    const parent = each.replyTo !== null && byId.has(each.replyTo) ? each.replyTo : null
    under.set(parent, [...(under.get(parent) ?? []), each])
  }
  const branchOf = (post: BoardMessage): Branch => {
    const below = (under.get(post.id) ?? []).map(branchOf)
    const answers = post.replyTo === message.id ? message : byId.get(post.replyTo ?? '')
    const isSaid = isPersons(post) || isPersons(answers) || isTag(post) || post.id === linked
    return { message: post, under: below, said: newestSaid(below) ?? (isSaid ? post.createdAt : undefined) }
  }
  return (under.get(null) ?? []).map(branchOf)
}

/** One line of a thread as it is drawn, from top to bottom: a post, the row that folds its replies, or the message box under it. `depth` is how far in it stands. */
export type Line =
  | { readonly kind: 'post'; readonly post: BoardMessage; readonly depth: number; readonly to?: BoardMessage | undefined }
  | { readonly kind: 'replies'; readonly fold: string; readonly under: string; readonly posts: readonly BoardMessage[]; readonly isOpen: boolean; readonly depth: number }
  | { readonly kind: 'box'; readonly under: BoardMessage; readonly depth: number }

type Shown = {
  /** Whether the replies the person pressed are open, by the `fold` of their row. */
  readonly folds?: Readonly<Record<string, boolean>>
  /** The post a link names, in view with the way down to it. */
  readonly linked?: string | undefined
  /** The post with the message box under it. */
  readonly answering?: string | undefined
}

const postsOf = (branches: readonly Branch[]): BoardMessage[] => branches.flatMap(({ message, under }) => [message, ...postsOf(under)])

/**
 * Each post with replies has one row that folds them. They are open when the person opened them, or when something in them is said to the person.
 * A fold is named by its post and the newest thing said to the person under it, so what they folded opens again when somebody answers them there.
 */
export function linesOf(thread: Replies, { folds = {}, linked, answering }: Shown = {}): readonly Line[] {
  const lines: Line[] = []
  const draw = ({ message, under }: Branch, depth: number, to?: BoardMessage) => {
    lines.push({ kind: 'post', post: message, depth, to })
    const said = newestSaid(under)
    const fold = `${message.id} ${said ?? ''}`
    const isOpen = folds[fold] ?? said !== undefined
    if (under.length > 0) lines.push({ kind: 'replies', fold, under: message.id, posts: postsOf(under), isOpen, depth })
    if (isOpen) for (const each of under) draw(each, Math.min(depth + 1, deepest), depth === deepest ? message : undefined)
    if (message.id === answering) lines.push({ kind: 'box', under: message, depth })
  }
  for (const each of treeOf(thread, linked)) draw(each, 0)
  return lines
}

/** The unread posts a person sees when they open the thread, from top to bottom. New replies in folded discussions are not among them. */
export function newIn({ unread = [], ...thread }: Replies & { readonly unread?: readonly string[] }): readonly string[] {
  if (unread.length === 0) return []
  const isNew = new Set(unread)
  return [thread.message.id, ...linesOf(thread).flatMap((line) => (line.kind === 'post' ? [line.post.id] : []))].filter((id) => isNew.has(id))
}
