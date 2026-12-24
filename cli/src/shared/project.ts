export const commitCount = 8

export const finishedCount = 6

export type TokenCounts = { readonly input: number; readonly output: number; readonly cache_read: number; readonly cache_write: number }

export type Commit = { readonly hash: string; readonly at: number; readonly subject: string; readonly checkout: string }

export type AgentRow = { readonly repo?: string | null; readonly repoFolder?: string | null; readonly cwd?: string | null; readonly machine?: string | null; readonly deleted?: boolean }

export const totalOf = (tokens: TokenCounts | undefined) => (tokens?.input ?? 0) + (tokens?.output ?? 0) + (tokens?.cache_read ?? 0) + (tokens?.cache_write ?? 0)

export const nameOf = (folder: string) => folder.split('/').pop() ?? folder

export const keyOf = (repo: string | null | undefined) => (typeof repo === 'string' && repo.split('/').length >= 3 ? repo.split('/').slice(-2).join('/').toLowerCase() : undefined)

export const checkoutOf = (row: AgentRow) => {
  if (typeof row.cwd !== 'string') return undefined
  const inner = row.repoFolder ?? ''
  return inner === '' ? row.cwd : row.cwd.endsWith(`/${inner}`) ? row.cwd.slice(0, -(inner.length + 1)) : undefined
}

export const checkoutsOf = (key: string, rows: readonly AgentRow[], here: string) =>
  [...new Set(rows.filter((row) => row.deleted !== true && row.machine === here && keyOf(row.repo) === key).map(checkoutOf))].filter((folder): folder is string => folder !== undefined).sort()

export const summed = <Row extends { readonly key: string; readonly tokens: TokenCounts }, Shape>(tables: readonly { readonly rows?: readonly Row[] }[], toRow: (row: Row) => Shape) => {
  const rows = new Map<string, Shape & { readonly tokens: number }>()
  for (const table of tables) for (const row of table.rows ?? []) rows.set(row.key, { ...toRow(row), tokens: (rows.get(row.key)?.tokens ?? 0) + totalOf(row.tokens) })
  return [...rows.values()]
}

/** A commit as the Overview names it, in its line and in its cost. */
export const shortHash = (sha: string) => sha.slice(0, 9)

export const commitsOf = (logs: readonly string[], folders: readonly string[]): Commit[] => {
  const commits = new Map<string, Commit>()
  logs.forEach((log, index) => {
    for (const line of log.trim().split('\n').filter(Boolean)) {
      const [hash = '', at = '0', ...subject] = line.split('\t')
      if (!commits.has(hash)) commits.set(hash, { hash: shortHash(hash), at: Number(at) * 1000, subject: subject.join('\t'), checkout: nameOf(folders[index] ?? '') })
    }
  })
  return [...commits.values()].sort((a, b) => b.at - a.at).slice(0, commitCount)
}

export type CostRow = { readonly group: Readonly<Record<string, string | undefined>>; readonly input: number; readonly output: number; readonly cacheRead: number; readonly cacheCreation: number; readonly activeMs: number }

/** What a commit or a task took. `shared` counts the commits made in the same turns, itself included. */
export type Cost = { readonly tokens: number; readonly activeMs: number; readonly shared: number }

/** The cost of each commit or task that cmod's rows name. A row names every commit of one turn, so a commit made over several turns is in several rows, and a commit a turn made twice is named twice in one. */
export function costsOf(rows: readonly CostRow[], by: 'commit' | 'task'): Record<string, Cost> {
  const found = new Map<string, { tokens: number; activeMs: number; readonly names: Set<string> }>()
  for (const row of rows) {
    const names = new Set((row.group[by] ?? 'none').split(', ').filter((name) => name !== 'none'))
    for (const name of names) {
      const cost = found.get(name) ?? { tokens: 0, activeMs: 0, names: new Set<string>() }
      cost.tokens += row.input + row.output + row.cacheRead + row.cacheCreation
      cost.activeMs += row.activeMs
      for (const each of names) cost.names.add(each)
      found.set(name, cost)
    }
  }
  return Object.fromEntries([...found].map(([name, { tokens, activeMs, names }]) => [name, { tokens, activeMs, shared: names.size }]))
}

export const isIn = (folders: readonly string[]) => (cwd: unknown) => typeof cwd === 'string' && folders.some((folder) => cwd === folder || cwd.startsWith(`${folder}/`))
