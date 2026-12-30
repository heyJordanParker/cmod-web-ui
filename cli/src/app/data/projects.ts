import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'

/** Everything a project's page draws. */
export const useProject = (owner: string, name: string) => ({
  project: useShown(queries.project(owner, name)),
  agents: useShown(queries.projectAgents(owner, name)),
  tokens: useShown(queries.projectTokens(owner, name)),
  commits: useShown(queries.projectCommits(owner, name)),
  work: useShown(queries.projectWork(owner, name)),
})
