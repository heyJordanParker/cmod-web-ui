import { createHash } from 'node:crypto'
import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { faultSchema, promptOf, type Fault } from '../../shared/fault.js'
import { person } from '../../shared/account.js'
import { actAs } from '../account.js'
import { app } from '../callers.js'
import { call } from '../cmod.js'
import { callSession } from '../devices.js'
import { liveSessions } from '../live.js'

const mod = 'cmod-web-ui'

const orchestrator = 'cmod-web-ui-orchestrator'

const idOf = ({ part, message, version }: Fault): string => createHash('sha256').update(`${version}\n${part}\n${message}`).digest('hex').slice(0, 24)

/** cmod takes one id once, so an agent hears of each kind of error once in a version. */
async function tellAgent(fault: Fault): Promise<void> {
  const agent = (await liveSessions()).find(({ agentType }) => agentType === orchestrator)
  if (agent === undefined) return
  await callSession(z.unknown(), 'cmod/Sessions', 'send', agent.id, [agent.id, { type: 'prompt', text: promptOf(fault), id: `fault:${idOf(fault)}`, as: app() }, { caller: mod }])
}

export const faultsRoute = new Hono().post('/', zValidator('json', faultSchema), async (c) => {
  const fault = c.req.valid('json')
  await call(z.unknown(), 'cmod/Log', 'add', [{ mod, id: `page:${idOf(fault)}`, level: 'error', message: `The page could not draw ${fault.part}: ${fault.message}`, details: fault.details, at: new Date().toISOString() }])
  await actAs(person, () => tellAgent(fault))
  return c.json({ ok: true })
})
