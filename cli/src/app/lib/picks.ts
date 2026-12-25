import type { Tag } from '../../shared/mentions.js'
import { pickedAgain } from '../../shared/picks.js'
import { isGuest } from './account.js'
import { api, read } from './api.js'
import { queries, queryClient } from './query.js'

/** Counts one pick of an item, so the menus list it higher on every device. */
export function countPick({ kind, id }: Tag): void {
  if (isGuest()) return
  const key = `${kind}:${id}`
  queryClient.setQueryData(queries.picks().queryKey, (picks) => ({ ...picks, [key]: pickedAgain(picks?.[key], Date.now()) }))
  read(api.picks.$post({ json: { key } })).catch((error: unknown) => console.error(`cmod-web-ui did not count the pick of ${key}: ${error instanceof Error ? error.message : String(error)}`))
}
