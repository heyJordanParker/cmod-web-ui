import { z } from 'zod'

const added = { by: z.string(), since: z.string() }

export const blockerSchema = z.discriminatedUnion('kind', [
  z.looseObject({ kind: z.literal('person'), ...added }),
  z.looseObject({ kind: z.literal('agent'), agent: z.string(), ...added }),
  z.looseObject({ kind: z.literal('thread'), thread: z.string(), ...added }),
  z.looseObject({ kind: z.literal('reply'), reply: z.string(), ...added }),
  z.looseObject({ kind: z.literal('check'), command: z.string(), ...added }),
])

export type Blocker = z.infer<typeof blockerSchema>

type Blocked = { readonly blocked?: { readonly reason: string; readonly kind?: string | null | undefined } | null | undefined; readonly blockedBy: readonly Blocker[] }

type Post = { readonly id: string; readonly createdAt: string; readonly by: { readonly actor: string }; readonly references?: readonly { readonly kind: string; readonly start: number }[] | undefined }

export const isBlocked = (task: Blocked | undefined) => task !== undefined && (task.blocked != null || task.blockedBy.length > 0)

export const isWaitingOnYou = (task: Blocked | undefined) => task !== undefined && (task.blocked?.kind === 'jordan' || task.blockedBy.some((blocker) => blocker.kind === 'person'))

const blockerText = (blocker: Blocker): string => {
  switch (blocker.kind) {
    case 'person':
      return 'You'
    case 'agent':
      return `@[person+${blocker.agent.replace(/^person\+/, '')}]`
    case 'thread':
      return `#${blocker.thread}`
    case 'reply':
      return `#${blocker.reply}`
    case 'check':
      return `\`${blocker.command}\``
  }
}

export const blockersText = (task: Blocked): string => [...(task.blocked == null ? [] : [task.blocked.reason]), ...task.blockedBy.map(blockerText)].join('\n\n')

/** When the person was first asked, or null when the block keeps no time. */
export const waitingSince = (task: Blocked): string | null => task.blockedBy.find((blocker) => blocker.kind === 'person')?.since ?? null

/** A post that opens with an agent's tag speaks to that agent. */
const isToAgent = ({ references = [] }: Post) => references.some(({ kind, start }) => kind === 'agent' && start === 0)

/** The asker's last post before the question, past the ones that speak to another agent. */
export const questionIn = (task: Blocked, posts: readonly Post[]): string | undefined => {
  const asked = task.blockedBy.find((blocker) => blocker.kind === 'person')
  if (asked === undefined) return undefined
  const theirs = posts.filter((post) => post.by.actor === asked.by && post.createdAt <= asked.since)
  return (theirs.findLast((post) => !isToAgent(post)) ?? theirs.at(-1))?.id
}
