import { expect, test } from 'bun:test'
import { serveAssets } from '../src/server/assets.js'
import { webApp } from '../src/server/app.js'

const app = webApp(serveAssets(new Map([['index.html', new Blob(['<!doctype html><div id="root"></div>'], { type: 'text/html' })]])))

const host = { host: '127.0.0.1:47380' }

test('a removed API path answers 404 with an error, so a tab from an older release never reads the page as data', async () => {
  const read = await app.request('http://127.0.0.1/api/board/drafts', { headers: host })
  expect(read.status).toBe(404)
  expect(await read.json()).toEqual({ error: 'cmod-web-ui has no API at GET /api/board/drafts.' })
  const save = await app.request('http://127.0.0.1/api/board/drafts', { method: 'PUT', headers: { ...host, cookie: 'cmod-web-ui-account=person', 'content-type': 'application/json' }, body: JSON.stringify({ key: 'thread:th_x', text: 'half a sentence' }) })
  expect(save.status).toBe(404)
  expect(await save.json()).toEqual({ error: 'cmod-web-ui has no API at PUT /api/board/drafts.' })
})

test('a screen address still opens the app', async () => {
  const response = await app.request('http://127.0.0.1/board?channel=cmod-web-ui', { headers: host })
  expect(response.status).toBe(200)
  expect(await response.text()).toContain('id="root"')
})
