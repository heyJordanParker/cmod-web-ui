export type StartAgent = { readonly name: string; readonly description: string; readonly isOwn: boolean; readonly isDefault: boolean }

/** Whether a folder has an agent of its own: a file or a folder inside it defines the agent, or a mod does for that project alone. */
export const isOwnOf = (folder: string, agent: { readonly project: unknown; readonly definedBy: { readonly file?: { readonly path: string }; readonly folder?: { readonly path: string } } }): boolean =>
  agent.project !== null || (agent.definedBy.file ?? agent.definedBy.folder)?.path.startsWith(`${folder}/`) === true

/** The agents a new session can run as: the project's own first, then A to Z. */
export const inMenuOrder = (agents: readonly StartAgent[]): StartAgent[] => agents.toSorted((a, b) => Number(b.isOwn) - Number(a.isOwn) || a.name.localeCompare(b.name))

/** The agent the menu shows, and the one a start names. Nothing picked, or a pick the folder lacks, shows the default and names none. */
export const startingAs = (agents: readonly StartAgent[], picked: string | undefined): { readonly shown: string | undefined; readonly named: string | undefined } => {
  const named = agents.find((each) => each.name === picked)?.name
  return { named, shown: named ?? agents.find((each) => each.isDefault)?.name }
}
