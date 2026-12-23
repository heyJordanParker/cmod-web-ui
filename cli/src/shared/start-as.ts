export type StartAgent = { readonly name: string; readonly description: string; readonly isOwn: boolean; readonly isDefault: boolean }

/** Whether a folder has an agent of its own: a file or a folder inside it defines the agent, or a mod does for that project alone. */
export const isOwnOf = (folder: string, agent: { readonly project: unknown; readonly definedBy: { readonly file?: { readonly path: string }; readonly folder?: { readonly path: string } } }): boolean =>
  agent.project !== null || (agent.definedBy.file ?? agent.definedBy.folder)?.path.startsWith(`${folder}/`) === true

/** The agents a new session can run as: the project's own first, then A to Z. */
export const inMenuOrder = (agents: readonly StartAgent[]): StartAgent[] => agents.toSorted((a, b) => Number(b.isOwn) - Number(a.isOwn) || a.name.localeCompare(b.name))

/** The agent a new session runs as, which the menu shows and the start names: the one picked, then the folder's default, then `cto`, each only when the folder has it. */
export const startingAs = (agents: readonly StartAgent[], picked: string | undefined): string | undefined =>
  (agents.find((each) => each.name === picked) ?? agents.find((each) => each.isDefault) ?? agents.find((each) => each.name === 'cto'))?.name
