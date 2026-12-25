/** What changed in a list between two looks at it. `order` is there only when the rows moved, and `linked` holds the posts a thread links since. */
export type RowChange = { readonly rows: readonly unknown[]; readonly gone: readonly string[]; readonly order?: readonly string[] | undefined; readonly rest?: Readonly<Record<string, unknown>> | undefined; readonly linked?: Readonly<Record<string, unknown>> | undefined }

type Shape = { readonly under?: string; readonly id: (row: any) => string }

const listShapes = {
  agents: { under: 'agents', id: (row: { id: string }) => row.id },
  sessions: { id: (row: { id: string }) => row.id },
  activity: { id: (row: { thread: string }) => row.thread },
  marks: { id: (row: { thread: string }) => row.thread },
  thread: { under: 'replies', id: (row: { id: string }) => row.id },
  threads: { under: 'threads', id: (row: { message: { id: string } }) => row.message.id },
} satisfies Readonly<Record<string, Shape>>

const shapeOf = (list: string): Shape => listShapes[(list.split(' ')[0] ?? '') as keyof typeof listShapes]

export const threadsList = (channels: readonly string[], labels: readonly string[]): string => `threads ${JSON.stringify([channels, labels])}`

export const threadList = (id: string): string => `thread ${id}`

export const isThreadList = (list: string): boolean => list.startsWith('thread ')

export const isThreadsList = (list: string): boolean => list.startsWith('threads ')

export const filterOf = (list: string): { readonly channels: readonly string[]; readonly labels: readonly string[] } => {
  const [channels, labels] = JSON.parse(list.slice('threads '.length)) as [string[], string[]]
  return { channels, labels }
}

const split = (value: any, { under }: Shape): { readonly rows: readonly unknown[]; readonly rest: Readonly<Record<string, unknown>>; readonly linked: Readonly<Record<string, unknown>> } => {
  if (under === undefined) return { rows: value, rest: {}, linked: {} }
  const { [under]: rows, linked = {}, ...rest } = value
  return { rows, rest, linked }
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

export function changeOf(list: string, before: unknown, after: unknown): RowChange | undefined {
  const shape = shapeOf(list)
  const [was, is] = [split(before, shape), split(after, shape)]
  const known = new Map(was.rows.map((row) => [shape.id(row), row]))
  const ids = is.rows.map(shape.id)
  const kept = new Set(ids)
  const rows = is.rows.filter((row) => !known.has(shape.id(row)) || !same(known.get(shape.id(row)), row))
  const gone = [...known.keys()].filter((id) => !kept.has(id))
  const left = [...[...known.keys()].filter((id) => kept.has(id)), ...ids.filter((id) => !known.has(id))]
  const order = left.every((id, index) => id === ids[index]) ? undefined : ids
  const rest = same(was.rest, is.rest) ? undefined : is.rest
  const added = Object.entries(is.linked).filter(([id]) => was.linked[id] === undefined)
  const linked = added.length === 0 ? undefined : Object.fromEntries(added)
  return rows.length === 0 && gone.length === 0 && order === undefined && rest === undefined && linked === undefined ? undefined : { rows, gone, order, rest, linked }
}

export function withChange<List>(list: string, value: List, { rows, gone, order, rest }: RowChange): List {
  const shape = shapeOf(list)
  const was = split(value, shape)
  const changed = new Map(rows.map((row) => [shape.id(row), row]))
  const left = new Set(gone)
  const byId = new Map(was.rows.flatMap((row) => (left.has(shape.id(row)) ? [] : [[shape.id(row), changed.get(shape.id(row)) ?? row] as const])))
  for (const [id, row] of changed) byId.set(id, row)
  const next = order === undefined ? [...byId.values()] : order.flatMap((id) => (byId.has(id) ? [byId.get(id)] : []))
  return (shape.under === undefined ? next : { ...(rest ?? was.rest), [shape.under]: next }) as List
}
