import { heldLines, type HeldLine } from '../shared/held-lines.js'
import { SearchIndex, type Asked } from './search-index.js'

export type Question = Asked & { readonly most: number; readonly files: boolean; readonly posts: boolean }

export type FileFound = { readonly path: string; readonly name: string; readonly folder: string; readonly lines: readonly HeldLine[]; readonly more: number }

export type ThreadFound = { readonly thread: string; readonly channel: string; readonly title: string; readonly at: string; readonly posts: readonly { readonly post: string; readonly author: string; readonly at: string; readonly held: HeldLine }[] }

type List<Group> = { readonly count: number; readonly isCut: boolean; readonly near: readonly string[]; readonly groups: readonly Group[] }

export type Results = { readonly files: List<FileFound> | null; readonly posts: List<ThreadFound> | null }

const mostLines = 8

const mostRead = 1_000_000

const readAt = 16

async function filesFor(index: SearchIndex, asked: Question): Promise<List<FileFound>> {
  const { keys, near, isCut } = index.find('files', asked)
  const wanted = { text: asked.text, near, isCase: asked.isCase === true, isWord: asked.isWord === true }
  const groups: FileFound[] = []
  let passed = 0
  for (let from = 0; from < keys.length && groups.length < asked.most; from += readAt) {
    const some = keys.slice(from, from + readAt)
    const texts = await Promise.all(some.map((path) => Bun.file(path).slice(0, mostRead).text().catch(() => undefined)))
    some.forEach((path, at) => {
      const text = texts[at]
      const lines = text === undefined ? [] : heldLines(text, wanted)
      const [, repository = '', inside = ''] = /\/Developer\/([^/]+)\/(.*)$/.exec(path) ?? []
      const isNamed = inside.toLowerCase().includes(asked.text.trim().toLowerCase())
      if (text === undefined || (lines.length === 0 && !isNamed)) return void passed++
      const slash = inside.lastIndexOf('/')
      groups.push({ path, name: inside.slice(slash + 1), folder: slash === -1 ? repository : `${repository}/${inside.slice(0, slash)}`, lines: lines.slice(0, mostLines), more: Math.max(0, lines.length - mostLines) })
    })
  }
  return { count: keys.length - passed, isCut, near, groups: groups.slice(0, asked.most) }
}

function postsFor(index: SearchIndex, asked: Question): List<ThreadFound> {
  const { keys, near, isCut } = index.find('posts', asked)
  const wanted = { text: asked.text, near, isCase: asked.isCase === true, isWord: asked.isWord === true }
  const threads = new Map<string, { channel: string; at: string; posts: { post: string; author: string; at: string; held: HeldLine }[] }>()
  let passed = 0
  for (let from = 0; from < keys.length && threads.size < asked.most; from += readAt) {
    for (const { post, thread, channel, author, at, text } of index.posts(keys.slice(from, from + readAt))) {
      const [held] = heldLines(text, wanted)
      if (held === undefined) {
        passed++
        continue
      }
      const known = threads.get(thread) ?? { channel, at, posts: [] }
      known.posts.push({ post, author, at, held })
      threads.set(thread, known)
    }
  }
  const titles = new Map(index.posts([...threads.keys()]).map(({ post, text }) => [post, text.slice(0, 400)]))
  return { count: keys.length - passed, isCut, near, groups: [...threads].slice(0, asked.most).map(([thread, found]) => ({ thread, title: titles.get(thread) ?? '', ...found })) }
}

export async function resultsOf(index: SearchIndex, asked: Question): Promise<Results> {
  return { posts: asked.posts ? postsFor(index, asked) : null, files: asked.files ? await filesFor(index, asked) : null }
}

declare const self: Worker

if (!Bun.isMainThread) {
  const index = new SearchIndex(process.env['SEARCH_INDEX']!)
  const dropped = new Set<number>()
  let before = Promise.resolve()
  self.onmessage = ({ data }: MessageEvent<{ readonly id: number; readonly asked?: Question }>) => {
    const { id, asked } = data
    if (asked === undefined) return void dropped.add(id)
    before = before.then(async () => {
      // Lets the news in that nobody waits for this one any more.
      await new Promise((resolve) => setImmediate(resolve))
      if (!dropped.delete(id)) self.postMessage({ id, results: await resultsOf(index, asked) })
    })
  }
}
