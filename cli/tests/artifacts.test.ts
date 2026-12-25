import { describe, expect, test } from 'bun:test'
import { artifactIn, framedPage, isDeleted, pageMessageSchema, shortReason } from '../src/shared/artifacts.js'
import { pageStore } from '../src/shared/page-store.js'
import { withWords } from '../src/shared/quotes.js'
import { plainOf, saidIn, titleOf } from '../src/app/lib/text.js'

const theme = { appearance: 'dark', colors: { background: '#000', 'chart-1': 'oklch(0.571 0.21 264)' } } as const

describe('an artifact in a text', () => {
  test('is named by its address, and a picture is none', () => {
    expect(artifactIn('artifact:ar_abcdefghijkl')).toBe('ar_abcdefghijkl')
    expect(artifactIn('attachment:6649fe37-ab12')).toBeUndefined()
    expect(artifactIn('artifact:')).toBeUndefined()
  })

  test('gives a post its title only when the post says nothing else', () => {
    const chart = '![Contacts search](artifact:ar_abcdefghijkl)'
    expect(titleOf(`${chart}\nThe index is missing.`, [])).toBe('Contacts search')
    expect(saidIn(`The index is missing.\n\n${chart}`, [])).toBe('The index is missing.')
    expect(saidIn(chart, [])).toBe('Contacts search')
    expect(plainOf('![old](attachment:a-1)', [])).toBe('')
  })
})

describe('the page of an artifact', () => {
  test('has the colors of the app and reaches public names only, before any script of its own', () => {
    const page = framedPage('<!DOCTYPE html><html><head><script>one()</script></head><body>hi</body></html>', theme)
    expect(page.match(/<!doctype/gi)).toHaveLength(1)
    expect(page).toContain('--chart-1:oklch(0.571 0.21 264)')
    expect(page.indexOf('Content-Security-Policy')).toBeLessThan(page.indexOf('one()'))
    const allowed = /default-src ([^;]*)/.exec(page)?.[1]?.split(' ') ?? []
    expect(allowed).toContain('https://*.com')
    expect(allowed).toContain('https://*.jsdelivr.net')
    for (const open of ['https:', 'http:', '*', 'https://*.net']) expect(allowed).not.toContain(open)
  })

  test('is heard only in the messages cmod gives a page', () => {
    expect(pageMessageSchema.safeParse({ type: 'artifact.size', height: 420 }).success).toBe(true)
    expect(pageMessageSchema.safeParse({ type: 'artifact.size', height: 0 }).success).toBe(false)
    expect(pageMessageSchema.safeParse({ type: 'other' }).success).toBe(false)
  })
})

describe('what a page stores', () => {
  const opened = (stored: string) => {
    const said: unknown[] = []
    const page: { localStorage?: Storage } = {}
    new Function('window', 'parent', pageStore(stored))(page, { postMessage: (message: unknown) => said.push(message) })
    return { said, store: page.localStorage as Storage & Record<string, string> }
  }

  test('is there when it opens again, and the app hears all of it after each change', () => {
    const { store, said } = opened('{"votes":"[0]"}')
    expect(store.getItem('votes')).toBe('[0]')
    store.setItem('note', 'Too long')
    store['order'] = 'B'
    store.removeItem('votes')
    expect(said.at(-1)).toEqual({ type: 'artifact.stored', items: { note: 'Too long', order: 'B' } })
    expect([store.length, store['note'], store.getItem('votes')]).toEqual([2, 'Too long', null])
  })

  test('is refused over its limit, as a browser does, and keeps what it held', () => {
    const { store } = opened('{"note":"Too long"}')
    expect(() => store.setItem('all', 'x'.repeat(200_000))).toThrow('A page can store 200000 characters.')
    expect([store.length, store.getItem('note')]).toEqual([1, 'Too long'])
  })

  test('never ends the script it stands in', () => {
    expect(framedPage('<body></body>', theme, JSON.stringify({ note: '</script><b>' }))).not.toContain('</script><b>')
  })
})

test('an artifact that is not read says why in one short line', () => {
  expect(shortReason('Mac Studio is off, and it holds version 2 of ar_abcdefghijkl. Read it again once Mac Studio is on.')).toBe('Mac Studio is off')
  expect(shortReason('artifact not found: ar_abcdefghijkl')).toBe('This was deleted')
  expect(isDeleted('artifact not found: ar_abcdefghijkl')).toBe(true)
  expect(isDeleted('Mac Studio is off, and it holds version 2 of ar_abcdefghijkl.')).toBe(false)
})

describe('the words of a pressed button', () => {
  test('stand in an empty box alone, and under what is written already', () => {
    expect(withWords('', 'Show the slow ones')).toBe('Show the slow ones')
    expect(withWords('First this.\n', 'Then that')).toBe('First this.\nThen that')
  })

  test('are no part of a quote above them', () => {
    expect(withWords('> the index', 'Add it')).toBe('> the index\n\nAdd it')
  })
})
