import { Hono, type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { accountCookie, accountOf, isTestUser, person } from '../../shared/account.js'
import { app } from '../callers.js'
import { call } from '../cmod.js'
import { isDevelopment } from '../opener.js'
import { forgetTestUsers } from '../own.js'

/** The longest a browser keeps a cookie. Each opened page starts it anew. */
const keptFor = 400 * 24 * 3_600

export const signIn = (c: Context, account: string): void => setCookie(c, accountCookie, account, { path: '/', maxAge: keptFor, sameSite: 'Lax' })

export const accountOn = (c: Context): string | undefined => accountOf(getCookie(c, accountCookie))

/** Whether a program sent this press. Each browser names its origin with a POST, which a script does not, and agent-browser's Chrome calls itself headless. */
const isFromAgent = (c: Context): boolean => c.req.header('origin') === undefined || /headless/i.test(c.req.header('user-agent') ?? '')

export const accountRoute = new Hono()
  .post('/', (c) => {
    if (!isDevelopment() && isFromAgent(c)) throw new HTTPException(403, { message: 'Only Jordan signs in here. An agent opens /sign-in/test+<name>, for the test user <name> that cmod board accounts create <name> makes.' })
    signIn(c, person)
    return c.json({ ok: true })
  })
  .delete('/', (c) => (deleteCookie(c, accountCookie, { path: '/' }), c.json({ ok: true })))

/** The one way in for a test user. */
export const testUserLink = new Hono().get('/:account', async (c) => {
  const account = c.req.param('account')
  const accounts = new Set((await call(z.array(z.looseObject({ id: z.string() })), 'cmod/Board', 'accountsList', [app()])).map(({ id }) => id))
  forgetTestUsers((name) => accounts.has(name))
  if (!isTestUser(account) || !accounts.has(account)) throw new HTTPException(404, { message: `The Board has no test user ${account}. cmod board accounts create makes one.` })
  signIn(c, account)
  return c.redirect('/board')
})
