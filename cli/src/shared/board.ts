import { z } from 'zod'
import type { Why } from './activity.js'
import { blockerSchema, ended } from './blockers.js'
import { threadStatusSchema } from './statuses.js'

const jsonSchema = z.json()

export const taskSchema = z.looseObject({
  state: z.string(),
  owner: z.string().nullable().optional(),
  for: z.string().nullable().optional(),
  claim: z.looseObject({ actor: z.string(), until: z.string() }).nullable().optional(),
  blocked: z.looseObject({ reason: z.string(), kind: z.string().nullable().optional() }).nullable().optional(),
  blockedBy: z.array(blockerSchema),
  result: z.string().nullable().optional(),
  reason: z.string().nullable().optional(),
  closed: z.looseObject({ at: z.string(), by: z.string() }).nullable().optional(),
})

export type Task = z.infer<typeof taskSchema>

/** Where the Board cuts the name of a thread, in the middle of a word and without a sign of it. */
const cutAt = 80

/** A name the Board cut ends at its last whole word, and says that more follows. */
export const wholeWords = (label: string): string => (label.length < cutAt || label.endsWith('…') ? label : `${label.replace(/[\s,.:;]+\S*$/, '')}…`)

export const boardMessageSchema = z.looseObject({
  id: z.string(),
  channel: z.string(),
  text: z.string(),
  re: z.string().nullable(),
  replyTo: z.string().nullable(),
  thread: z.string(),
  labels: z.record(z.string(), z.string()),
  reactions: z.record(z.string(), jsonSchema),
  createdAt: z.string(),
  editedAt: z.string().nullable(),
  deleted: z.boolean(),
  attachments: z.array(z.looseObject({ id: z.string(), name: z.string(), type: z.string(), size: z.number() })),
  author: z.looseObject({ kind: z.string(), handle: z.string(), name: z.string() }),
  /** The questions its sender said it answers. */
  answersTo: z.array(z.string()).optional(),
  by: z.looseObject({ actor: z.string() }),
  task: taskSchema.optional(),
  /** How a post with no task ended. A task says it in its state. */
  closed: z.looseObject({ as: z.enum(['completed', 'canceled']) }).nullable().optional(),
  references: z.array(z.looseObject({ kind: z.string(), id: z.string(), start: z.number(), end: z.number(), label: z.string().transform(wholeWords).optional() })).optional(),
})

export const versionsSchema = z.array(z.looseObject({ text: z.string(), at: z.string(), author: boardMessageSchema.shape.author }))

export type PostVersion = z.infer<typeof versionsSchema>[number]

export type BoardMessage = z.infer<typeof boardMessageSchema>

/** How a thread ended, or undefined while it is open. */
export const endOf = ({ task, closed }: Pick<BoardMessage, 'task' | 'closed'>): string | undefined => (task === undefined ? closed?.as : ended.has(task.state) ? task.state : undefined)

export const ownerOf = ({ by, task }: { readonly by: { readonly actor: string }; readonly task?: Pick<Task, 'for'> | undefined }): string | undefined => (task === undefined ? undefined : (task.for ?? by.actor).replace(/^person\+/, ''))

/** The computers an answer lacks, by name. cmod 33.16.0 says since when, too. */
const unreachedSchema = z.array(z.union([z.string(), z.looseObject({ device: z.string() }).transform(({ device }) => device)])).optional()

export const threadsSchema = z.looseObject({
  threads: z.array(z.looseObject({ message: boardMessageSchema, replies: z.number(), last: boardMessageSchema.nullable(), statuses: z.array(threadStatusSchema).default([]) })),
  older: z.string().nullable(),
  unreached: unreachedSchema,
})

export type BoardThreads = z.infer<typeof threadsSchema>

export const threadSchema = z.looseObject({ message: boardMessageSchema, replies: z.array(boardMessageSchema), unread: z.array(z.string()).default([]), statuses: z.array(threadStatusSchema).default([]) })

export type BoardThread = z.infer<typeof threadSchema>

export const tasksSchema = z.looseObject({ tasks: z.array(boardMessageSchema), cursor: z.string().nullable(), unreached: unreachedSchema })

export const channelSchema = z.object({ channel: z.string(), threads: z.number(), at: z.string(), rules: z.array(z.lazy(() => ruleSchema)).optional() })

export type Channel = z.infer<typeof channelSchema>

export const ruleSchema = z.object({ channels: z.array(z.string().min(1)), labels: z.array(z.string().min(1)) })

export type Rule = z.infer<typeof ruleSchema>


export const downloadSchema = z.looseObject({ id: z.string(), name: z.string(), type: z.string(), size: z.number(), data: z.string() })

export const inboxItemSchema = z.looseObject({ thread: z.string(), snoozed: z.string().nullable(), first: z.looseObject({ channel: z.string() }).nullable() })

export const inboxPageSchema = z.looseObject({ items: z.array(inboxItemSchema), older: z.string().nullable() })

export const activityItemSchema = z.object({ thread: z.string(), first: boardMessageSchema.nullable(), post: boardMessageSchema, why: z.enum(['question', 'tag', 'direct', 'follow']).nullable(), question: z.object({ since: z.string() }).nullable(), isUnread: z.boolean(), isAnswered: z.boolean(), snoozed: z.string().nullable(), saved: z.string().nullable(), cleared: z.string().nullable() })

export const levels = ['all', 'mentions', 'mute'] as const

export type Level = (typeof levels)[number]

export const threadLevels = ['all', 'mentions', 'nothing'] as const

export type ThreadLevel = (typeof threadLevels)[number]

export const inboxSettingsSchema = z.object({ paused: z.string().nullable(), levels: z.record(z.string(), z.enum(levels)), threads: z.record(z.string(), z.enum(threadLevels)).optional() })

export type InboxSettings = z.infer<typeof inboxSettingsSchema>

export type ActivityItem = {
  readonly thread: string
  readonly first: BoardMessage
  /** The post that put the thread in Activity. */
  readonly post: BoardMessage
  readonly why: Why | null
  readonly label: string | null
  readonly since: string | null
  /** Whether it stands in Unread. Only Done and a snooze take it out. */
  readonly isUnread: boolean
  /** Whether the person replied or reacted since it last reached them. What a phone kept before 1.55 does not say it. */
  readonly isAnswered?: boolean
  readonly snoozed: string | null
  readonly saved: string | null
  readonly cleared: string | null
  readonly at: string
}

export const activityPageSchema = z.looseObject({ items: z.array(activityItemSchema.loose()), older: z.string().nullable() })

/** What is new in a thread as a person opens it: how many posts, and the first of them from the top. A snoozed thread is here with nothing new too. */
export type ReadMark = { readonly thread: string; readonly channel: string; readonly unread: number; readonly unreadFrom: string | null; readonly snoozed: string | null }

export const sectionSchema = z.object({ id: z.string().min(1), name: z.string().trim().min(1), channels: z.array(z.string().min(1)) })

export type Section = z.infer<typeof sectionSchema>

export const sidebarSchema = z.object({ sections: z.array(sectionSchema) })

export type Sidebar = z.infer<typeof sidebarSchema>
