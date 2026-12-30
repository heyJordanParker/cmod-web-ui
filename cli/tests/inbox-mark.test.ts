import { expect, mock, test } from 'bun:test'
import type { z } from 'zod'

const real = await import('../src/server/cmod.js')
const row = { id: 'th_a', isUnread: true }
let answer: unknown = null

void mock.module('../src/server/cmod.js', () => ({
  ...real,
  call: async (schema: z.ZodType, _name: string, method: string) => (method === 'inboxMark' ? schema.parse(answer) : new Promise(() => {})),
}))

const { serveAssets } = await import('../src/server/assets.js')
const { webApp } = await import('../src/server/app.js')

const app = webApp(serveAssets(new Map()))
const mark = (path: string) => app.request(`http://127.0.0.1/api/board/inbox/th_a/${path}`, { method: 'POST', headers: { host: '127.0.0.1:47380', cookie: 'cmod-web-ui-account=person' } })

for (const path of ['read', 'unread'])
  test(`marking a thread ${path} with no Activity row answers ok, as it does with a row`, async () => {
    answer = null
    const none = await mark(path)
    expect(none.status).toBe(200)
    expect(await none.json()).toEqual({ ok: true })
    answer = row
    const some = await mark(path)
    expect(some.status).toBe(200)
    expect(await some.json()).toEqual({ ok: true })
  })
