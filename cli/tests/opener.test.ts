import { describe, expect, test } from 'bun:test'
import { hrefOf, openedKinds } from '../src/server/opener.js'

describe('the browser app as the opener of references', () => {
  test('opens threads, channels, and projects, and leaves agents to their terminal', () => {
    expect(openedKinds).toEqual(['thread', 'channel', 'project'])
  })

  test('a channel and a project open their pages', async () => {
    expect(await hrefOf('http://127.0.0.1:5', 'channel', 'cmod-web-ui')).toBe('http://127.0.0.1:5/board?channel=cmod-web-ui')
    expect(await hrefOf('http://127.0.0.1:5', 'project', 'acme/shop')).toBe('http://127.0.0.1:5/projects/acme/shop')
    expect(await hrefOf('http://127.0.0.1:5', 'project', 'shop')).toBeNull()
  })
})
