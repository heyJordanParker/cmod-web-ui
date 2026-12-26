import type { Tag } from '../../shared/mentions.js'
import { pickedAgain } from '../../shared/picks.js'
import { isGuest } from './account.js'
import { api, read } from './api.js'
import { queries, queryClient } from './query.js'

/** Counts one pick of an item, so the menus list it higher on every device. */
export const countPick = ({ kind, id }: Tag): void => count(`${kind}:${id}`)

/** Counts one pick in the menu of ⌘P, by the key it is listed under. */
export const countMenuPick = (key: string): void => count(key)

function count(key: string): void {
  if (isGuest()) return
  queryClient.setQueryData(queries.picks().queryKey, (picks) => ({ ...picks, [key]: pickedAgain(picks?.[key], Date.now()) }))
  read(api.picks.$post({ json: { key } })).catch((error: unknown) => console.error(`cmod-web-ui did not count the pick of ${key}: ${error instanceof Error ? error.message : String(error)}`))
}
