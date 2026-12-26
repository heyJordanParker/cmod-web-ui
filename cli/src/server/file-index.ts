import { Database, type SQLQueryBindings } from 'bun:sqlite'
import { startsNear } from '../shared/near.js'
import { partsOf, type AskedPlaces } from '../shared/places.js'

/** A file as it was read. `stamp` tells whether it changed since. */
export type ReadFile = { readonly path: string; readonly stamp: string; readonly text: string }

export type FoundFiles = { readonly paths: readonly string[]; readonly near: readonly string[] }

/** More files than this are said as "1,000+", because nobody goes through them. */
export const mostFiles = 1000

/** So many words can hold the typed letters. A part that more of them hold has filled the list before. */
const mostHolding = 1000

const mostNear = 20

const wordsIn = (text: string): readonly string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

const quoted = (word: string) => `"${word}"`

const anyOf = (words: readonly string[]) => `(${words.map(quoted).join(' OR ')})`

/** Which file holds which words. It holds no text, and it can be deleted and made again from the files. */
export class FileIndex {
  readonly #db: Database
  /** The words this reading met already, because files share most of theirs. */
  readonly #met = new Set<string>()
  constructor(path: string) {
    this.#db = new Database(path, { create: true })
    this.#db.run('pragma busy_timeout = 10000')
    this.#db.run('pragma journal_mode = wal')
    this.#db.run('pragma synchronous = normal')
    // Filling the index writes hundreds of MB, and a busy disk makes each checkpoint and each read of it slow.
    this.#db.run('pragma wal_autocheckpoint = 16000')
    this.#db.run('pragma cache_size = -65536')
    this.#db.run('create table if not exists files (id integer primary key autoincrement, path text unique not null, root text not null, stamp text not null)')
    this.#db.run('create table if not exists words (id integer primary key, word text unique not null)')
    this.#db.run(`create virtual table if not exists letters using fts5(word, content='', contentless_delete=1, tokenize='trigram')`)
    this.#db.run(`create virtual table if not exists held using fts5(text, content='', contentless_delete=1, prefix='2 3', tokenize="unicode61 remove_diacritics 0")`)
  }
  /** Ends a reading of files. */
  forgetWords(): void {
    this.#met.clear()
  }
  roots(): readonly string[] {
    return (this.#db.query('select distinct root from files').values() as [string][]).map(([root]) => root)
  }
  stamps(root: string): ReadonlyMap<string, string> {
    return new Map(this.#db.query('select path, stamp from files where root = ?').values(root) as [string, string][])
  }
  /**
   * Holds the words of these files as they are now, and leaves out the ones that are gone.
   * SQLite writes its whole search index out at a row lower than the last one, and at a statement that says "returning". So the old rows go first, from the lowest on.
   */
  replace(root: string, changed: readonly ReadFile[], gone: readonly string[] = []): void {
    if (changed.length === 0 && gone.length === 0) return
    this.#db.transaction(() => {
      const held = this.#db.query('select id from files where path = ?')
      const old = [...changed.map(({ path }) => path), ...gone].flatMap((path) => (held.values(path) as [number][]).map(([id]) => id)).sort((a, b) => a - b)
      for (const id of old) {
        this.#db.query('delete from files where id = ?').run(id)
        this.#db.query('delete from held where rowid = ?').run(id)
      }
      for (const { path, stamp, text } of changed) {
        const { lastInsertRowid } = this.#db.query('insert into files (path, root, stamp) values (?, ?, ?)').run(path, root, stamp)
        this.#db.query('insert into held (rowid, text) values (?, ?)').run(lastInsertRowid, text)
        this.#add(text)
      }
    })()
  }
  #add(text: string): void {
    const add = this.#db.query('insert or ignore into words (word) values (?)')
    const spell = this.#db.query('insert into letters (rowid, word) values (?, ?)')
    for (const word of wordsIn(text)) {
      if (word.length < 3 || word.length > 40 || this.#met.has(word)) continue
      this.#met.add(word)
      const { changes, lastInsertRowid } = add.run(word)
      if (changes > 0) spell.run(lastInsertRowid, word)
    }
  }
  /** The files that hold a search, by folder and name: first those that hold it as typed, also inside a longer word, then those that hold each of its words apart. A typo counts only when neither finds any. */
  find(asked: AskedPlaces): FoundFiles {
    const typed = wordsIn(asked.text)
    if (typed.length === 0) return { paths: [], near: [] }
    const scope = this.#scope(asked)
    const paths = new Set<string>()
    const query = this.#db.query(`select path from files where id in (select rowid from held where held match ?) ${scope.sql} limit ${mostFiles}`)
    const take = (...matches: readonly (string | undefined)[]) => {
      const found = new Set<string>()
      for (const match of matches) if (match !== undefined && paths.size + found.size < mostFiles) for (const [path] of query.values(match, ...scope.values) as [string][]) found.add(path)
      for (const path of [...found].sort()) paths.add(path)
    }
    const end = asked.isWord ? '' : '*'
    const inside = asked.isWord ? [] : typed.map((word) => this.#wordsHolding(word))
    const every = (lists: readonly (readonly string[])[]) => (lists.length > 0 && lists.every((words) => words.length > 0) ? lists.map(anyOf).join(' AND ') : undefined)
    const typedSo = `"${typed.join(' ')}"${end}`
    if (typed.length === 1) take(typedSo, every(inside))
    else {
      take(typedSo)
      take(typed.map((word) => quoted(word) + end).join(' AND '), every(inside))
    }
    if (paths.size > 0 || asked.isWord || asked.isCase) return { paths: [...paths].slice(0, mostFiles), near: [] }
    const near = typed.map((word) => (word.length < 4 ? [] : this.#wordsNear(word)))
    take(every(typed.map((_, index) => [...inside[index]!, ...near[index]!])))
    return { paths: [...paths], near: paths.size > 0 ? near.flat() : [] }
  }
  #wordsHolding(part: string): readonly string[] {
    if (part.length < 3) return []
    return (this.#db.query(`select word from words where id in (select rowid from letters where letters match ?) limit ${mostHolding}`).values(quoted(part)) as [string][]).map(([word]) => word)
  }
  /** The words a typed one may have meant. They start with its first letter, because that one is rarely wrong and spares most of the words. */
  #wordsNear(typed: string): readonly string[] {
    const first = typed[0]!
    const rows = this.#db.query('select word from words where word >= ? and word < ? and length(word) between ? and ?').values(first, `${first}\u{10ffff}`, typed.length - 2, typed.length + 2) as [string][]
    return rows.map(([word]) => word).filter((word) => word !== typed && startsNear(word, typed)).slice(0, mostNear)
  }
  #scope({ within, without }: AskedPlaces): { readonly sql: string; readonly values: readonly SQLQueryBindings[] } {
    const globOf = (place: string) => (/[*/.]/.test(place) ? `*${place.startsWith('*') ? '' : '/'}${place.replace(/^\*+/, '')}${place.endsWith('*') || /\.\w+$/.test(place) ? '' : '*'}` : `*/${place}/*`)
    const [inside, outside] = [partsOf(within).map(globOf), partsOf(without).map(globOf)]
    const any = (globs: readonly string[]) => `(${globs.map(() => 'path glob ?').join(' or ')})`
    return { sql: `${inside.length > 0 ? `and ${any(inside)}` : ''} ${outside.length > 0 ? `and not ${any(outside)}` : ''}`, values: [...inside, ...outside] }
  }
  close(): void {
    this.#db.close()
  }
}
