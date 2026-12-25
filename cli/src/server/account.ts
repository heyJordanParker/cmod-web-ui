import { AsyncLocalStorage } from 'node:async_hooks'
import { HTTPException } from 'hono/http-exception'
import { isTestUser, person } from '../shared/account.js'

const acting = new AsyncLocalStorage<string>()

/** Whose app this is now: a test user's while a request of theirs runs, and the person's for everything else. A guest reads what the person sees. */
export const accountNow = (): string => acting.getStore() ?? person

export const actAs = <Answer>(account: string, run: () => Answer): Answer => acting.run(account, run)

/** A value of its own for each account, so nothing a test user reads or changes reaches the person. */
export function perAccount<Value>(make: () => Value): { readonly now: () => Value; readonly all: () => IterableIterator<Value> } {
  const values = new Map<string, Value>()
  const now = () => {
    const account = accountNow()
    const value = values.get(account) ?? make()
    values.set(account, value)
    return value
  }
  return { now, all: () => values.values() }
}

/** The writes that change only what is an account's own. A test user makes no other, so a new route is refused until it stands here. */
const own = /^\/api\/(?:account|board|drafts|picks|agents\/sections)(?:\/|$)/

/** Signing in, and what a page says went wrong in it. */
const anyones: ReadonlySet<string> = new Set(['/api/account', '/api/faults'])

/** Refuses a write that this account can't make. */
export function checkWrite(account: string | undefined, path: string): void {
  if (anyones.has(path)) return
  if (account === undefined) throw new HTTPException(401, { message: 'You are reading as a guest. Refresh this page, and sign in as Jordan.' })
  if (isTestUser(account) && !own.test(path)) throw new HTTPException(403, { message: 'A test user changes nothing real.' })
}
