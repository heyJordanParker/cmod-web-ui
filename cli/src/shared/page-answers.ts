type Holder = Readonly<Record<string, unknown>> | readonly unknown[]

const isHolder = (value: unknown): value is Holder => typeof value === 'object' && value !== null

/** What a JSON text holds, or nothing for a text that is only words. */
function holderIn(text: unknown): Holder | undefined {
  if (typeof text !== 'string' || !/^\s*[[{]/.test(text)) return undefined
  try {
    const value: unknown = JSON.parse(text)
    return isHolder(value) ? value : undefined
  } catch {
    return undefined
  }
}

const isSame = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other)

const isEmpty = (value: unknown): boolean => value === undefined || value === null || value === false || value === '' || value === 0 || (isHolder(value) && Object.values(value).every(isEmpty))

const areAlike = (one: Holder, other: Holder): boolean => (Array.isArray(one) ? Array.isArray(other) && one.length === other.length : !Array.isArray(other))

function merged(before: unknown, after: unknown, current: unknown): unknown {
  if (isSame(before, after)) return current
  if (isSame(before, current) || isSame(after, current)) return after
  // Two copies that started from nothing: an answer nobody gave replaces none.
  if (before === undefined && isEmpty(after)) return current
  if (before === undefined && isEmpty(current)) return after
  const [afterText, currentText] = [holderIn(after), holderIn(current)]
  if (afterText !== undefined && currentText !== undefined) return JSON.stringify(merged(holderIn(before), afterText, currentText))
  if (!isHolder(after) || !isHolder(current) || !areAlike(after, current)) return after
  const was = isHolder(before) && areAlike(before, after) ? before : undefined
  const at = (holder: Holder | undefined, key: string): unknown => (holder === undefined || !Object.hasOwn(holder, key) ? undefined : (holder as Readonly<Record<string, unknown>>)[key])
  const answers = [...new Set([...Object.keys(current), ...Object.keys(after)])].map((key) => [key, merged(at(was, key), at(after, key), at(current, key))] as const).filter(([, value]) => value !== undefined)
  return Array.isArray(after) ? answers.map(([, value]) => value) : Object.fromEntries(answers)
}

/** What a page stored, with only the answers that changed from `before` to `after` put into `current`, so a copy of the page that missed the news of another device replaces none of it. Each is the JSON of the page's `localStorage`, empty for none. */
export const withChanged = (before: string, after: string, current: string): string => {
  const next = merged(before === '' ? undefined : before, after, current === '' ? undefined : current)
  return typeof next === 'string' ? next : after
}
