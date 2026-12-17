import { z } from 'zod'

const changeSchema = z.enum(['add', 'remove', 'edit'])

const declarationSchema = z.looseObject({ name: z.string(), header: z.string(), line: z.number() })

const drawingSchema = z.discriminatedUnion('kind', [
  z.looseObject({ kind: z.literal('files'), files: z.array(z.looseObject({ path: z.string(), change: changeSchema, note: z.string(), diff: z.string().optional() })) }),
  z.looseObject({
    kind: z.literal('api'),
    path: z.string(),
    changes: z.array(z.looseObject({ name: z.string(), change: changeSchema, signature: z.string().optional(), note: z.string(), was: declarationSchema.optional() })),
    declarations: z.array(declarationSchema),
  }),
  z.looseObject({ kind: z.literal('diff'), path: z.string(), old: z.string(), new: z.string(), startLine: z.number(), before: z.array(z.string()), after: z.array(z.string()) }),
  z.looseObject({ kind: z.literal('table'), table: z.string(), columns: z.array(z.looseObject({ name: z.string(), type: z.string(), change: changeSchema.optional(), was: z.string().optional(), note: z.string().optional() })) }),
  z.looseObject({ kind: z.literal('diagram'), mermaid: z.string(), drawn: z.string() }),
  z.looseObject({ kind: z.literal('example'), language: z.string(), code: z.string() }),
  z.looseObject({ kind: z.literal('page'), title: z.string(), height: z.number(), html: z.string() }),
])

export type Drawing = z.infer<typeof drawingSchema>

const ideaSchema = z.looseObject({ idea: z.string(), drawing: drawingSchema.optional() })

export type Idea = z.infer<typeof ideaSchema>

export type Problem = { readonly title: string; readonly ideas: readonly Idea[]; readonly solution?: Solution | undefined; readonly problems?: readonly Problem[] | undefined }

export type Solution = { readonly title: string; readonly precedent?: string | undefined; readonly ideas: readonly Idea[]; readonly problems?: readonly Problem[] | undefined }

const problemSchema: z.ZodType<Problem> = z.lazy(() => z.looseObject({ title: z.string(), ideas: z.array(ideaSchema), solution: solutionSchema.optional(), problems: z.array(problemSchema).optional() }))

const solutionSchema: z.ZodType<Solution> = z.lazy(() => z.looseObject({ title: z.string(), precedent: z.string().optional(), ideas: z.array(ideaSchema), problems: z.array(problemSchema).optional() }))

const shippedSchema = z.looseObject({ title: z.string(), drawing: drawingSchema.optional(), evidence: z.array(z.string()) })

export type Shipped = z.infer<typeof shippedSchema>

const contentSchema = z.discriminatedUnion('kind', [
  z.looseObject({ kind: z.literal('proposal'), title: z.string(), goal: z.string(), problems: z.array(problemSchema) }),
  z.looseObject({ kind: z.literal('options'), title: z.string(), goal: z.string(), problem: z.looseObject({ title: z.string(), ideas: z.array(ideaSchema) }), options: z.array(solutionSchema) }),
  z.looseObject({ kind: z.literal('question'), title: z.string(), why: z.string() }),
  z.looseObject({ kind: z.literal('report'), title: z.string(), goal: z.string(), changes: z.array(shippedSchema), open: z.array(problemSchema).optional() }),
])

export type Content = z.infer<typeof contentSchema>

export const kinds = ['proposal', 'options', 'question', 'report'] as const

export type Kind = (typeof kinds)[number]

const authorSchema = z.looseObject({ session: z.string(), agent: z.string().optional() })

export type Author = z.infer<typeof authorSchema>

const withdrawalSchema = z.looseObject({ kind: z.literal('withdraw'), words: z.string(), revision: z.number(), by: authorSchema, at: z.string() })

const itemFields = {
  id: z.string(),
  kind: z.enum(kinds),
  project: z.string(),
  origin: authorSchema,
  subscribers: z.array(authorSchema.extend({ since: z.string() })),
  withdrawal: withdrawalSchema.optional(),
  delivers: z.array(z.string()).optional(),
  updatedAt: z.string(),
}

export const summarySchema = z.looseObject({ ...itemFields, revisions: z.array(authorSchema.extend({ at: z.string(), content: z.looseObject({ title: z.string() }) })) })

export type Summary = z.infer<typeof summarySchema>

export const itemSchema = z.looseObject({ ...itemFields, revisions: z.array(authorSchema.extend({ at: z.string(), content: contentSchema })) })

export type Item = z.infer<typeof itemSchema>

const keptSchema = z.looseObject({ from: z.enum(['sidebar', 'browser']), at: z.string() })

const noteSchema = z.looseObject({ path: z.string(), revision: z.number(), target: z.string(), words: z.string(), version: z.number().optional(), kept: keptSchema.optional() })

export type Note = z.infer<typeof noteSchema>

const answerKinds = ['approve', 'reject', 'option', 'answer', 'acknowledge', 'correct'] as const

const answerSchema = z.looseObject({ kind: z.enum(answerKinds), option: z.string().optional(), words: z.string().optional(), corrections: z.array(noteSchema).optional(), revision: z.number(), at: z.string() })

export type Answer = z.infer<typeof answerSchema>

export type Withdrawal = NonNullable<Item['withdrawal']>

export const personSchema = z.looseObject({ notes: z.array(noteSchema), answers: z.array(answerSchema), lastRead: z.number(), snoozedUntil: z.string().optional(), removedAt: z.string().optional() })

export type Person = z.infer<typeof personSchema>

const senderSchema = z.looseObject({ title: z.string(), color: z.string().optional(), isRunning: z.boolean().optional() })

export type Senders = Readonly<Record<string, z.infer<typeof senderSchema>>>

export const listedSchema = z.looseObject({ items: z.array(summarySchema), person: z.record(z.string(), personSchema), repositories: z.record(z.string(), z.string()), senders: z.record(z.string(), senderSchema) })

export type Listed = z.infer<typeof listedSchema>

export const answeredSchema = z.looseObject({ person: personSchema, isUnheard: z.boolean().optional() })

export const givenSchema = z.object({ kind: z.enum(answerKinds), option: z.string().optional(), words: z.string().optional() })

export type Given = z.infer<typeof givenSchema>

export const pendingSchema = z.looseObject({ pending: z.array(z.looseObject({ thread: z.string(), device: z.string(), reply: z.looseObject({ text: z.string() }), at: z.string() })) })
