import type { ServerEvent } from '../shared/schemas.js'
import { numberHeader } from '../shared/number.js'
import { person } from '../shared/account.js'
import { actAs, checkWrite } from './account.js'
import { accepted } from './accepted.js'
import { heldAt } from './held.js'
import { numberNow } from './number.js'
import { Hono } from 'hono'
import { compress } from 'hono/compress'
import { HTTPException } from 'hono/http-exception'
import { streamSSE } from 'hono/streaming'
import { ZodError } from 'zod'
import { CommandFailed, NotProvided } from './cmod.js'
import { hear } from './live.js'
import { accountOn, accountRoute, signIn, testUserLink } from './routes/account.js'
import { agentsRoute } from './routes/agents.js'
import { faultsRoute } from './routes/faults.js'
import { filesRoute } from './routes/files.js'
import { draftsRoute } from './routes/drafts.js'
import { picksRoute } from './routes/picks.js'
import { boardRoute } from './routes/board.js'
import { instructionsRoute } from './routes/instructions.js'
import { machinesRoute } from './routes/machines.js'
import { log, meta, mods } from './routes/mods.js'
import { rolesRoute } from './routes/roles.js'
import { skillsRoute } from './routes/skills.js'
import { projectsRoute } from './routes/projects.js'
import { searchRoute } from './routes/search.js'
import { sessions } from './routes/sessions.js'
import { usageRoute } from './routes/usage.js'

const isOwnTailnet = (request: Request, hostName: string) => {
  const { CMOD_TAILNET_NAME: name = '', CMOD_TAILNET_LOGIN: login = '' } = process.env
  return name !== '' && hostName === name && request.headers.get('tailscale-user-login') === login
}

const api = new Hono()
  .use(async (c, next) => {
    const account = accountOn(c)
    if (c.req.method !== 'GET') checkWrite(account, c.req.path)
    await actAs(account ?? person, next)
  })
  .use(async (c, next) => {
    const asked = numberNow()
    await next()
    if (c.res.status >= 400) return
    const number = c.req.method === 'GET' ? asked : accepted(c.req.path)
    if (number !== undefined) c.header(numberHeader, String(number))
  })
  .route('/account', accountRoute)
  .route('/meta', meta)
  .route('/sessions', sessions)
  .route('/agents', agentsRoute)
  .route('/mods', mods)
  .route('/log', log)
  .route('/machines', machinesRoute)
  .route('/usage', usageRoute)
  .route('/board', boardRoute)
  .route('/drafts', draftsRoute)
  .route('/picks', picksRoute)
  .route('/roles', rolesRoute)
  .route('/projects', projectsRoute)
  .route('/instructions', instructionsRoute)
  .route('/files', filesRoute)
  .route('/faults', faultsRoute)
  .route('/skills', skillsRoute)
  .route('/search', searchRoute)
  .get('/events', (c) =>
    streamSSE(c, async (stream) => {
      let open = true
      const send = (event: ServerEvent) => void stream.writeSSE({ data: JSON.stringify(event) })
      send({ type: 'held', at: heldAt() })
      const stop = hear(send)
      stream.onAbort(() => {
        open = false
        stop()
      })
      while (open) {
        await stream.writeSSE({ event: 'ping', data: '' })
        await stream.sleep(15_000)
      }
    }),
  )

export type Api = typeof api

export function webApp(assets: (path: string) => Response | Promise<Response>) {
  return new Hono()
    .use(compress())
    .use(async (c, next) => {
      const host = c.req.header('host') ?? ''
      const hostName = host.replace(/:\d+$/, '')
      if (hostName !== '127.0.0.1' && hostName !== 'localhost' && !isOwnTailnet(c.req.raw, hostName)) throw new HTTPException(421, { message: 'cmod-web-ui answers only 127.0.0.1, localhost, and you on your tailnet.' })
      const origin = c.req.header('origin')
      if (c.req.method !== 'GET' && origin !== undefined && new URL(origin).host !== host) throw new HTTPException(403, { message: 'cmod-web-ui takes changes only from its own pages.' })
      await next()
    })
    .route('/api', api)
    .route('/sign-in', testUserLink)
    .all('/api/*', (c) => c.json({ error: `cmod-web-ui has no API at ${c.req.method} ${c.req.path}.` }, 404))
    .get('*', async (c) => {
      const account = accountOn(c)
      const answer = await assets(c.req.path)
      if (account === undefined || c.req.path.includes('.')) return answer
      signIn(c, account)
      return c.newResponse(answer.body, answer)
    })
    .onError((error, c) => {
      if (error instanceof HTTPException) return c.json({ error: error.message }, error.status)
      if (error instanceof ZodError) return c.json({ error: `cmod answered in a shape cmod-web-ui does not read: ${error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}` }, 502)
      if (error instanceof CommandFailed) return c.json({ error: error.message }, 502)
      if (error instanceof NotProvided) return c.json({ error: error.message }, 503)
      return c.json({ error: error instanceof Error ? error.message : String(error) }, 500)
    })
}
