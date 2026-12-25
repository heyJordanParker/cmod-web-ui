import { describe, expect, test } from 'bun:test'
import { baseOf, hrefOf, openedKinds } from '../src/server/opener.js'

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

  test('a tag opens on the tailnet address while Tailscale serves the app, and on 127.0.0.1 without it', () => {
    expect(baseOf('computer.example.ts.net', 47380)).toBe('https://computer.example.ts.net')
    expect(baseOf(undefined, 47380)).toBe('http://127.0.0.1:47380')
    expect(baseOf('', 47380)).toBe('http://127.0.0.1:47380')
  })
})
