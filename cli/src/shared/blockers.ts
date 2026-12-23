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
