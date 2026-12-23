import { replaceEqualDeep } from '@tanstack/react-query'

/** The number of each answer, which is what its `Response` or its stream said. */
const numbers = new WeakMap<object, number>()

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null

export const numberOf = (answer: unknown): number => (isObject(answer) ? (numbers.get(answer) ?? 0) : 0)

/** Gives an answer its number, or the number of the answer it was made from. */
export function numbered<Answer>(answer: Answer, number: number): Answer {
  if (isObject(answer)) numbers.set(answer, Math.max(number, numberOf(answer)))
  return answer
}

/** What the page keeps of a new answer: the parts that did not change stay the same objects, and the number goes along. */
export const shared = (before: unknown, answer: unknown): unknown => numbered(replaceEqualDeep(before, answer), numberOf(answer) || numberOf(before))
