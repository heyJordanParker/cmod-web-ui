import type { OptionsFile } from '@cmodjs/core/artifacts.js'
import { z } from 'zod'
import type { ArtifactAnswer } from './artifacts.js'
import type { Drafts } from './drafts.js'

/** What a person picked and wrote in a file of options, by cmod's names: `pick 0 1`, `comment 0 1`, and `other 0`. */
export type Items = Readonly<Record<string, string>>

export type Question = OptionsFile['questions'][number]

const pickOf = (question: number, option: number): string => `pick ${question} ${option}`

export const commentOf = (question: number, option: number): string => `comment ${question} ${option}`

export const otherOf = (question: number): string => `other ${question}`

export const isPicked = (items: Items, question: number, option: number): boolean => items[pickOf(question, option)] === '1'

export const wrote = (items: Items, item: string): string => items[item]?.trim() ?? ''

export const isAnswered = (items: Items, { options }: Question, at: number): boolean => wrote(items, otherOf(at)) !== '' || options.some((_, option) => isPicked(items, at, option))

/** The answer of one question in words: each picked option, then what was written beside them. */
export const answerIn = (items: Items, { options }: Question, at: number): string => [...options.filter((_, option) => isPicked(items, at, option)).map(({ label }) => label), wrote(items, otherOf(at))].filter((each) => each !== '').join(', ')

export const withItem = (items: Items, item: string, value: string): Items => Object.fromEntries(Object.entries({ ...items, [item]: value }).filter(([, each]) => each !== ''))

/** The picks after a press on an option. One that takes the place of another leaves only itself, and a second press takes a pick back. */
export function withPick(items: Items, { options, multiSelect }: Question, at: number, option: number): Items {
  const others = multiSelect === true ? items : options.reduce<Items>((now, _, each) => withItem(now, pickOf(at, each), ''), items)
  return withItem(others, pickOf(at, option), isPicked(items, at, option) ? '' : '1')
}

const draftsOf = (id: string): string => `page:${id}@`

/** The draft of the picks in one version of an agent's options. Each version has its own, because a pick is a place in that version's list. */
export const optionsDraft = (id: string, version: number): string => `${draftsOf(id)}${version}`

export const itemsIn = (draft: string): Items => (draft === '' ? {} : (JSON.parse(draft) as Items))

/** The version of an agent's options a person sees first: the newest, unless picks they never sent stand in an earlier one. */
export function versionShown(id: string, newest: number, drafts: Drafts, answers: readonly Pick<ArtifactAnswer, 'version'>[]): number {
  if ((drafts[optionsDraft(id, newest)]?.text ?? '') !== '' || answers.some(({ version }) => version === newest)) return newest
  const begun = Object.entries(drafts).flatMap(([key, { text }]) => (key.startsWith(draftsOf(id)) && Object.keys(itemsIn(text)).length > 0 ? [Number(key.slice(draftsOf(id).length))] : []))
  return begun.length === 0 ? newest : Math.max(...begun)
}

/** What stands in one version: picks still being written, or the last answer sent on it. */
export function standing<Answer extends Pick<ArtifactAnswer, 'version' | 'items'>>(draft: string, answers: readonly Answer[], version: number): { readonly items: Items; readonly sent: Answer | undefined } {
  const sent = draft === '' ? answers.findLast((each) => each.version === version) : undefined
  return { items: sent?.items ?? itemsIn(draft), sent }
}

const askedSchema = z.object({ questions: z.array(z.object({ options: z.array(z.object({ label: z.string(), description: z.string().optional() })) })) })

/** What Claude Code's question tool says about each choice, by its label. */
export const describedIn = (input: unknown): ReadonlyMap<string, string> => new Map(askedSchema.safeParse(input).data?.questions.flatMap(({ options }) => options.flatMap(({ label, description }) => (description === undefined || description === '' ? [] : [[label, description] as const]))))
