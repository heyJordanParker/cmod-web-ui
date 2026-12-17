export const commitCount = 8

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

export const commitsOf = (logs: readonly string[], folders: readonly string[]): Commit[] => {
  const commits = new Map<string, Commit>()
  logs.forEach((log, index) => {
    for (const line of log.trim().split('\n').filter(Boolean)) {
      const [hash = '', at = '0', ...subject] = line.split('\t')
      if (!commits.has(hash)) commits.set(hash, { hash: hash.slice(0, 9), at: Number(at) * 1000, subject: subject.join('\t'), checkout: nameOf(folders[index] ?? '') })
    }
  })
  return [...commits.values()].sort((a, b) => b.at - a.at).slice(0, commitCount)
}

export const isIn = (folders: readonly string[]) => (cwd: unknown) => typeof cwd === 'string' && folders.some((folder) => cwd === folder || cwd.startsWith(`${folder}/`))
