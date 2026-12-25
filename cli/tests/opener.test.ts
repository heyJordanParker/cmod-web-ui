import { describe, expect, test } from 'bun:test'
import { firstAddress, hrefOf, openedKinds, ownAddress } from '../src/server/opener.js'

describe('the browser app as the opener of references', () => {
  test('opens threads, channels, projects, artifacts, and files, and leaves agents to their terminal', () => {
    expect(openedKinds).toEqual(['thread', 'channel', 'project', 'artifact', 'attachment'])
  })

  test('a channel and a project open their pages', async () => {
    expect(await hrefOf('http://127.0.0.1:5', 'channel', 'cmod-web-ui')).toBe('http://127.0.0.1:5/board?channel=cmod-web-ui')
    expect(await hrefOf('http://127.0.0.1:5', 'project', 'acme/shop')).toBe('http://127.0.0.1:5/projects/acme/shop')
    expect(await hrefOf('http://127.0.0.1:5', 'project', 'shop')).toBeNull()
    expect(await hrefOf('http://127.0.0.1:5', 'artifact', 'ar_abcdefghijkl')).toBe('http://127.0.0.1:5/board?artifact=ar_abcdefghijkl')
  })

  test('an artifact of a session opens over that session, so its buttons have a message box', async () => {
    expect(await hrefOf('http://127.0.0.1:5', 'artifact', 'ar_abcdefghijkl', 'd784a290')).toBe('http://127.0.0.1:5/sessions/d784a290?artifact=ar_abcdefghijkl')
  })

  test('a file of a post opens where the app serves it', async () => {
    expect(await hrefOf('http://127.0.0.1:5', 'attachment', '6649fe37-ff18f65d')).toBe('http://127.0.0.1:5/api/board/attachments/6649fe37-ff18f65d')
  })

  test('a machine whose tailnet address belongs to another app opens references on the machine that has its own', async () => {
    expect(await firstAddress(null, async () => [null, 'https://laptop.example.ts.net'], 'http://127.0.0.1:47380')).toBe('https://laptop.example.ts.net')
  })

  test('a machine with its own address opens references there, and one with no address in reach opens them on 127.0.0.1', async () => {
    expect(await firstAddress('https://computer.example.ts.net', async () => ['https://laptop.example.ts.net'], 'http://127.0.0.1:47380')).toBe('https://computer.example.ts.net')
    expect(await firstAddress(null, async () => [null], 'http://127.0.0.1:47380')).toBe('http://127.0.0.1:47380')
  })

  test('an address is the machine\'s own only when this web app answers there, not another app', async () => {
    const serving = (answer: () => Response) => Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: answer })
    const app = serving(() => Response.json({ version: 'a1' }))
    const mapped = serving(() => Response.json({ version: 'a1' }))
    const other = serving(() => new Response('Not Found', { status: 404 }))
    const login = serving(() => Response.redirect('/login', 302))
    const at = (server: { readonly port?: number | undefined }) => `http://127.0.0.1:${server.port}`
    expect(await ownAddress(at(mapped), at(app))).toBe(at(mapped))
    expect(await ownAddress(at(other), at(app))).toBeNull()
    expect(await ownAddress(at(login), at(app))).toBeNull()
    expect(await ownAddress(undefined, at(app))).toBeNull()
    await Promise.all([app, mapped, other, login].map((server) => server.stop(true)))
  })
})
