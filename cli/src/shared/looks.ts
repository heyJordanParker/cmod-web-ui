export type AgentLook = { readonly key: string; readonly name: string; readonly description: string; readonly project: string | null; readonly path: string; readonly color: string | null; readonly icon: string | null; readonly picture: string | null }

export type Looks = { readonly agents: readonly AgentLook[]; readonly authors: Readonly<Record<string, number>> }
