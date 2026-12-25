/** The colors Claude Code gives an agent. */
export const colorNames = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'] as const

export type Look = { readonly color: string | null; readonly icon: string | null; readonly picture: string | null }

/** An agent, with the look its file holds. Its picture is the address the server gives it at. */
export type AgentLook = Look & { readonly name: string; readonly description: string; readonly project: string | null; readonly roles?: readonly string[] | undefined }

/** `checkouts` holds the main checkout of each repository on the app's computer. */
export type Looks = { readonly agents: readonly AgentLook[]; readonly authors: Readonly<Record<string, number>>; readonly checkouts?: Readonly<Record<string, string>> | undefined }

type Named = Pick<AgentLook, 'name' | 'project'>

export const isAgent = (a: Named, b: Named): boolean => a.name === b.name && a.project === b.project

/** The agent a session, or an author on the Board, runs as. A post names its author by the first 8 letters of its session. */
export const lookOf = ({ agents, authors }: Looks, id: string): AgentLook | undefined => agents[authors[id] ?? authors[id.slice(0, 8)] ?? -1]

export const looked = (agent: Named, look: Look) => (looks: Looks): Looks => ({ ...looks, agents: looks.agents.map((each) => (isAgent(each, agent) ? { ...each, ...look } : each)) })

/** An agent's file with this look in its header. Every other line stays as it is. */
export function withLook(text: string, look: Look): string {
  const end = text.indexOf('\n---', 3)
  if (!text.startsWith('---\n') || end === -1) throw new Error('The file has no header that could hold a look.')
  const lines = text.slice(4, end + 1).split('\n').slice(0, -1)
  let after = lines.length
  for (const key of ['color', 'icon', 'picture'] as const) {
    const at = lines.findIndex((line) => line.startsWith(`${key}:`))
    const value = look[key]
    if (value === null) {
      if (at !== -1) lines.splice(at, 1)
      if (at !== -1 && at < after) after -= 1
      continue
    }
    const line = `${key}: ${value}`
    if (at === -1) lines.splice(after, 0, line)
    else lines[at] = line
    after = (at === -1 ? after : at) + 1
  }
  return `---\n${lines.map((line) => `${line}\n`).join('')}${text.slice(end + 1)}`
}
