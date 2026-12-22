import { afterEach, describe, expect, test } from 'bun:test'
import { addressNow } from '../src/server/opener.js'
import { linkOn, sessionPath, threadPath, versionAt, versionPlace } from '../src/shared/links.js'

const before = { name: process.env['CMOD_TAILNET_NAME'], port: process.env['CMOD_PORT'], own: process.env['CMOD_WEB_UI_PORT'] }

const set = (key: string, value: string | undefined) => (value === undefined ? delete process.env[key] : (process.env[key] = value))

afterEach(() => {
  set('CMOD_TAILNET_NAME', before.name)
  set('CMOD_PORT', before.port)
  set('CMOD_WEB_UI_PORT', before.own)
})

describe('a copied link opens the exact place, on any device', () => {
  test('a thread, one of its replies, and a message of a session', () => {
    expect(threadPath('th_a')).toBe('/board?thread=th_a')
    expect(threadPath('th_a', { channel: 'cmod/web', at: 'th_a-2b' })).toBe('/board?channel=cmod%2Fweb&thread=th_a&at=th_a-2b')
    expect(sessionPath('6a9f', 'm1')).toBe('/sessions/6a9f?at=m1')
  })

  test('one version of a post, whatever its id looks like', () => {
    for (const post of ['th_a-2b', '6649fe37-2vuo']) expect(versionAt(versionPlace(post, 3))).toEqual({ post, number: 3 })
    expect(versionAt('th_a-2b')).toBeUndefined()
  })

  test('starts with the tailnet address, or this computer without one', () => {
    set('CMOD_WEB_UI_PORT', undefined)
    set('CMOD_PORT', '47380')
    set('CMOD_TAILNET_NAME', 'computer.example.ts.net')
    expect(addressNow()).toBe('https://computer.example.ts.net')
    set('CMOD_TAILNET_NAME', undefined)
    expect(addressNow()).toBe('http://127.0.0.1:47380')
  })

  test('moves a link of the app to that address, and leaves any other site alone', () => {
    const address = 'https://computer.example.ts.net'
    expect(linkOn(address, '/usage?by=model', 'http://127.0.0.1:47380')).toBe('https://computer.example.ts.net/usage?by=model')
    expect(linkOn(address, 'http://127.0.0.1:47380/board?thread=th_a', 'http://127.0.0.1:47380')).toBe('https://computer.example.ts.net/board?thread=th_a')
    expect(linkOn(address, 'https://example.com/a', 'http://127.0.0.1:47380')).toBe('https://example.com/a')
  })
})
