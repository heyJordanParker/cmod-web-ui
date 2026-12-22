import { expect, test } from 'bun:test'
import { serveAssets } from '../src/server/assets.js'
import { webApp } from '../src/server/app.js'

const script = 'const words = "the same words"\n'.repeat(400)

const app = webApp(serveAssets(new Map([['index.html', new Blob(['<!doctype html>'])], ['app.js', new Blob([script])]])))

const headers = { host: '127.0.0.1:47380', 'accept-encoding': 'gzip' }

test('an answer is compressed, so a phone reads a fraction of it', async () => {
  const response = await app.request('http://127.0.0.1/assets/app.js', { headers })
  expect(response.headers.get('content-encoding')).toBe('gzip')
  const bytes = new Uint8Array(await response.arrayBuffer())
  expect(bytes.length).toBeLessThan(script.length / 10)
  expect(new TextDecoder().decode(Bun.gunzipSync(bytes))).toBe(script)
})

test('the event stream is not, so each event arrives at once', async () => {
  const leaving = new AbortController()
  const response = await app.request('http://127.0.0.1/api/events', { headers, signal: leaving.signal })
  expect(response.headers.get('content-type')).toContain('text/event-stream')
  expect(response.headers.get('content-encoding')).toBeNull()
  await response.body?.cancel()
  leaving.abort()
})
