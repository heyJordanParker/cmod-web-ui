import { Database, type SQLQueryBindings } from 'bun:sqlite'
import { startsNear } from '../shared/near.js'

export type Post = { readonly post: string; readonly thread: string; readonly channel: string; readonly author: string; readonly at: string; readonly text: string }

export type SourceFile = { readonly path: string; readonly root: string; readonly stamp: string; readonly text: string }

export type Asked = { readonly text: string; readonly isCase?: boolean; readonly isWord?: boolean; readonly within?: string; readonly without?: string }

export type FoundWords = { readonly keys: readonly string[]; readonly near: readonly string[]; readonly isCut: boolean }

type Kind = 'posts' | 'files'

/** More places than this are said as "1,000+", because nobody reads them and counting them all costs the most. */
export const mostFound = 1000

const mostVariants = 200

const mostNear = 20

/** With this many found, the words inside longer ones and the typos are left out, because they cost the most and say the least. */
const enough = 10

const wordsIn = (text: string): readonly string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

const quoted = (word: string) => `"${word}"`

const anyOf = (words: readonly string[]) => `(${words.map(quoted).join(' OR ')})`

/** Every word of one table's texts, so a typed word is looked up inside longer ones and by its typos. */
class Vocabulary {
  readonly #words: Set<string>
  #joined: string
  readonly #byLetter = new Map<string, string[]>()
  constructor(words: readonly string[]) {
    this.#words = new Set(words)
    for (const word of words) this.#file(word)
    this.#joined = `\n${words.join('\n')}\n`
  }
  #file(word: string): void {
    const held = this.#byLetter.get(word[0]!)
    if (held === undefined) this.#byLetter.set(word[0]!, [word])
    else held.push(word)
  }
  add(text: string): void {
    let more = ''
    for (const word of wordsIn(text)) if (!this.#words.has(word)) (this.#words.add(word), this.#file(word), (more += `${word}\n`))
    this.#joined += more
  }
  holding(part: string): readonly string[] {
    const found: string[] = []
    for (let at = this.#joined.indexOf(part); at !== -1 && found.length < mostVariants; ) {
      const end = this.#joined.indexOf('\n', at)
      found.push(this.#joined.slice(this.#joined.lastIndexOf('\n', at) + 1, end))
      at = this.#joined.indexOf(part, end)
    }
    return found
  }
  /** The words a typed one may have meant. Its first letter is tried first, because it is rarely the wrong one and spares most of the words. */
  near(typed: string): readonly string[] {
    const isNear = (word: string) => word !== typed && Math.abs(word.length - typed.length) <= 2 && startsNear(word, typed)
    const same = (this.#byLetter.get(typed[0]!) ?? []).filter(isNear)
    return (same.length > 0 || this.#words.has(typed) ? same : [...this.#byLetter].flatMap(([letter, words]) => (letter === typed[0] ? [] : words.filter(isNear)))).slice(0, mostNear)
  }
}

const tokens = `tokenize="unicode61 remove_diacritics 0"`

/** The words of every post and every file, in one database that can be made again from both. */
export class SearchIndex {
  readonly #db: Database
  readonly #vocabulary: Record<Kind, Vocabulary>
  constructor(path: string) {
    this.#db = new Database(path, { create: true })
    this.#db.run('pragma journal_mode = wal')
    this.#db.run('pragma synchronous = normal')
    this.#db.run('create table if not exists posts (id integer primary key, key text unique not null, thread text not null, channel text not null, author text not null, at text not null, text text not null)')
    this.#db.run('create table if not exists files (id integer primary key, key text unique not null, root text not null, stamp text not null)')
    this.#db.run(`create virtual table if not exists posts_words using fts5(text, content='', contentless_delete=1, prefix='2 3', ${tokens})`)
    this.#db.run(`create virtual table if not exists files_words using fts5(name, text, content='', contentless_delete=1, prefix='2 3', ${tokens})`)
    const wordsOf = (kind: Kind) => {
      this.#db.run(`create virtual table temp.${kind}_vocabulary using fts5vocab(main, ${kind}_words, row)`)
      return new Vocabulary((this.#db.query(`select term from ${kind}_vocabulary`).values() as string[][]).map(([term]) => term!))
    }
    this.#vocabulary = { posts: wordsOf('posts'), files: wordsOf('files') }
  }
  /** Writes many at once, which is far faster than one by one. */
  together(write: () => void): void {
    this.#db.transaction(write)()
  }
  drop(kind: Kind, key: string): void {
    const row = this.#db.query(`delete from ${kind} where key = ? returning id`).get(key) as { id: number } | null
    if (row !== null) this.#db.query(`delete from ${kind}_words where rowid = ?`).run(row.id)
  }
  /** A changed text takes a new place at the end, so the newest stands last in the table. */
  putPost({ post, thread, channel, author, at, text }: Post): void {
    this.drop('posts', post)
    const { id } = this.#db.query('insert into posts (key, thread, channel, author, at, text) values (?, ?, ?, ?, ?, ?) returning id').get(post, thread, channel, author, at, text) as { id: number }
    this.#db.query('insert into posts_words (rowid, text) values (?, ?)').run(id, text)
    this.#vocabulary.posts.add(text)
  }
  putFile({ path, root, stamp, text }: SourceFile): void {
    this.drop('files', path)
    const { id } = this.#db.query('insert into files (key, root, stamp) values (?, ?, ?) returning id').get(path, root, stamp) as { id: number }
    const name = path.slice(root.length + 1)
    this.#db.query('insert into files_words (rowid, name, text) values (?, ?, ?)').run(id, name, text)
    this.#vocabulary.files.add(name)
    this.#vocabulary.files.add(text)
  }
  stamps(root: string): ReadonlyMap<string, string> {
    return new Map(this.#db.query('select key, stamp from files where root = ?').values(root) as [string, string][])
  }
  posts(keys: readonly string[]): readonly Post[] {
    const read = this.#db.query('select key as post, thread, channel, author, at, text from posts where key = ?')
    return keys.flatMap((key) => (read.get(key) as Post | null) ?? [])
  }
  /** The posts or files that hold every word: side by side first, then close together, then inside longer words. A typo counts only when a word stands nowhere. The newest comes first. */
  find(kind: Kind, asked: Asked): FoundWords {
    const typed = wordsIn(asked.text)
    if (typed.length === 0) return { keys: [], near: [], isCut: false }
    const scope = this.#scope(kind, asked)
    const ids = new Set<number>()
    const query = this.#db.query(`select rowid from ${kind}_words where ${kind}_words match ? ${scope.sql} order by rowid desc limit ${mostFound}`)
    const take = (match: string) => {
      for (const [id] of query.values(match, ...scope.values) as [number][]) ids.add(id)
      return ids.size >= mostFound
    }
    const end = asked.isWord === true ? '' : '*'
    const vocabulary = this.#vocabulary[kind]
    const near: string[] = []
    const tiers: (() => string | undefined)[] = [
      () => `"${typed.join(' ')}"${end}`,
      () => (typed.length === 1 ? undefined : kind === 'files' ? `NEAR(${typed.map((word) => quoted(word) + end).join(' ')}, 10)` : typed.map((word) => quoted(word) + end).join(' AND ')),
      ...(asked.isWord === true
        ? []
        : [
            () => {
              if (ids.size >= enough) return undefined
              const held = typed.map((word) => vocabulary.holding(word))
              return held.every((words) => words.length > 0) ? held.map(anyOf).join(' AND ') : undefined
            },
            () => {
              if (ids.size > 0 || asked.isCase === true) return undefined
              const held = typed.map((word) => {
                const close = word.length < 4 ? [] : vocabulary.near(word)
                near.push(...close)
                return [...vocabulary.holding(word), ...close]
              })
              return held.every((words) => words.length > 0) ? held.map(anyOf).join(' AND ') : undefined
            },
          ]),
    ]
    for (const tier of tiers) {
      const match = tier()
      if (match !== undefined && take(match)) break
    }
    if (ids.size === 0) near.length = 0
    const key = this.#db.query(`select key from ${kind} where id = ?`)
    return { keys: [...ids].slice(0, mostFound).map((id) => (key.get(id) as { key: string }).key), near, isCut: ids.size >= mostFound }
  }
  /** Where to look: names of projects and channels, folders, and patterns such as `*.ts`, parted by commas. */
  #scope(kind: Kind, { within = '', without = '' }: Asked): { readonly sql: string; readonly values: readonly SQLQueryBindings[] } {
    const values: string[] = []
    const one = (place: string): string => {
      const isPattern = /[*/.]/.test(place)
      if (kind === 'posts') {
        if (isPattern) return '0'
        values.push(place.replace(/^[#@]/, ''))
        return 'channel = ?'
      }
      values.push(isPattern ? `*${place.startsWith('*') ? '' : '/'}${place.replace(/^\*+/, '')}${place.endsWith('*') || /\.\w+$/.test(place) ? '' : '*'}` : `*/${place}/*`)
      return 'key glob ?'
    }
    const each = (text: string) => text.split(',').map((place) => place.trim()).filter((place) => place !== '').map(one)
    const [inside, outside] = [each(within), each(without)]
    const wanted = [...(inside.length > 0 ? [`(${inside.join(' or ')})`] : []), ...(outside.length > 0 ? [`not (${outside.join(' or ')})`] : [])]
    return wanted.length === 0 ? { sql: '', values } : { sql: `and rowid in (select id from ${kind} where ${wanted.join(' and ')})`, values }
  }
  close(): void {
    this.#db.close()
  }
}
