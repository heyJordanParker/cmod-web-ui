import { expect, test } from 'bun:test'
import type { queries } from '../src/app/lib/query.js'
import { keptAnswers } from './kept-answers.js'

type Recorded<Value> = Value extends readonly (infer Item)[] ? readonly Recorded<Item>[] : Value extends object ? { readonly [Key in keyof Value]: Recorded<Value[Key]> } : Value

type Answers = { readonly [Name in keyof typeof keptAnswers]: (typeof queries)[Name] extends (...args: any[]) => { queryFn?: infer Ask } ? (Extract<Ask, (...args: any[]) => unknown> extends (...args: any[]) => infer Answer ? readonly Recorded<Awaited<Answer>>[] : never) : never }

/**
 * What a phone may still hold, read as the page reads it now. When this line fails `bun run check`, the page cannot read
 * an answer it kept: make the new field optional, or raise `keptVersion` in `src/app/lib/kept.ts` and run `bun record-kept.ts`.
 */
const readNow: Answers = keptAnswers

test('an answer of each kind the page keeps is recorded', () => {
  for (const [name, answers] of Object.entries(readNow)) expect(answers.length, name).toBeGreaterThan(0)
})
