import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { projectSectionsSchema } from '../../shared/project-sections.js'
import { agentsNow, noteProjectOrder } from '../agents.js'
import { callHere, hereId } from '../cmod.js'
import { answer } from '../held.js'

const keyValue = 'anyhost/KeyValue'

const store = 'cmod-web-ui'

async function organize(ops: readonly unknown[]): Promise<void> {
  const anyhost = Bun.spawn(['anyhost', 'organize', JSON.stringify(ops)], { stdout: 'ignore', stderr: 'pipe' })
  const [printed, code] = await Promise.all([new Response(anyhost.stderr).text(), anyhost.exited])
  if (code !== 0) throw new HTTPException(502, { message: `anyhost organize failed: ${printed.trim()}` })
}

export const agentsRoute = new Hono()
  .get('/', async (c) => c.json(await answer('agents', async () => agentsNow(await hereId()))))
  .get('/sections', async (c) => c.json(projectSectionsSchema.parse((await callHere(z.unknown(), keyValue, 'get', [store, 'projects'])) ?? { sections: [] })))
  .put('/sections', zValidator('json', projectSectionsSchema), async (c) => {
    await callHere(z.unknown(), keyValue, 'set', [store, 'projects', c.req.valid('json')])
    return c.json({ ok: true })
  })
  .post('/order', zValidator('json', z.object({ projects: z.array(z.string().min(1)).min(1), before: z.string().min(1).nullable() })), async (c) => {
    const { projects, before } = c.req.valid('json')
    await organize([{ op: 'moveProjects', projects, before }])
    noteProjectOrder({ projects, before })
    return c.json({ ok: true })
  })
