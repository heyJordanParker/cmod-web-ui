export type Condition = { readonly key: string; readonly test: (value: string | undefined) => boolean }

export function conditionOf(word: string): Condition {
  if (word.startsWith('!')) return { key: word.slice(1), test: (value) => value === undefined }
  const unequal = word.indexOf('!=')
  if (unequal > 0) return { key: word.slice(0, unequal), test: (value) => value !== word.slice(unequal + 2) }
  const equal = word.indexOf('=')
  if (equal < 0) return { key: word, test: (value) => value !== undefined }
  const allowed = word.slice(equal + 1).split('|')
  return { key: word.slice(0, equal), test: (value) => value !== undefined && allowed.includes(value) }
}

export const taskPrefix = 'task.'

export const isTaskWord = (word: string) => conditionOf(word).key.startsWith(taskPrefix)
