/** Who gave one reaction, once each, as the Board stores them: `person`, or `person+<agent id>`. */
export const actorsOf = (value: unknown): readonly string[] => (Array.isArray(value) ? [...new Set(value.filter((each): each is string => typeof each === 'string'))] : [])

/** The person who reads the app reacts as `person`. */
export const isYou = (actor: string) => actor === 'person'

/** The directory's id of the agent behind an actor. */
export const agentOfActor = (actor: string) => (actor.startsWith('person+') ? actor.slice('person+'.length) : actor)

/** The actors with the person first, as Slack names "You" first. */
export const youFirst = (actors: readonly string[]): readonly string[] => [...actors.filter(isYou), ...actors.filter((actor) => !isYou(actor))]

const shown = 5

/** Who gave a reaction, as Slack names them: "You, Antigravity, and Neon", and after five names how many others. */
export function reactorsLine(names: readonly string[]): string {
  const named = names.length > shown ? [...names.slice(0, shown - 1), `${names.length - shown + 1} others`] : names
  const last = named.at(-1) ?? ''
  return named.length <= 1 ? last : named.length === 2 ? `${named[0]} and ${last}` : `${named.slice(0, -1).join(', ')}, and ${last}`
}

/** The line Slack shows over a reaction: "You, Antigravity, and Neon reacted with :thumbs_up:". */
export const reactedLine = (names: readonly string[], emoji: string): string => `${reactorsLine(names)} reacted with :${emoji}:`
