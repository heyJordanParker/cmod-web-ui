import { $ } from 'bun'
import { provide } from '@cmodjs/core/mod.js'
import { realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute } from 'node:path'
import { fileAnswerSchema, firstHolding, isMarkdown, type FileAnswer } from '../shared/files.js'
import { connection, here, providersOf } from './cmod.js'
import { deviceNames, sessionDevice } from './devices.js'

export const filesInterface = 'cmod-web-ui/Files'

const mostBytes = 1_000_000

const refuse = (problem: string, isMissing = false): FileAnswer => ({ problem, isMissing })

/** Reads one text file of this machine for the file preview, from inside a git checkout only. */
export async function readFileHere(asked: string): Promise<FileAnswer> {
  const given = asked.replace(/^~(?=\/)/, homedir())
  if (!isAbsolute(given)) return refuse('A file opens by its full path.')
  const path = await realpath(given).catch(() => undefined)
  if (path === undefined) return refuse(`${given} does not exist.`, true)
  const about = await stat(path)
  const name = basename(path)
  if (!about.isFile()) return refuse(`${name} is a folder.`)
  const folder = dirname(path)
  const root = (await $`git -C ${folder} rev-parse --show-toplevel`.quiet().nothrow().text()).trim()
  if (root === '') return refuse(`${name} is outside a git checkout, so it does not open here.`)
  const isIgnored = (await $`git -C ${folder} check-ignore -q ${path}`.quiet().nothrow()).exitCode !== 1
  if (isIgnored && !isMarkdown(path)) return refuse(`Git ignores ${name}, and an ignored file opens here only when it is Markdown.`)
  if (about.size > mostBytes) return refuse(`${name} is larger than 1 MB.`)
  const text = await Bun.file(path).text()
  if (text.includes('\u0000')) return refuse(`${name} is not a text file.`)
  return { file: { path, name, place: `${basename(root)}${folder.slice(root.length)}`, text, changedAt: about.mtime.toISOString() } }
}

type Read = (path: string) => Promise<unknown>

/** Asks the machine its author's session runs on first, then this one, then the others. */
export async function openFile(path: string, from: string | undefined) {
  const [providers, mine] = await Promise.all([providersOf(filesInterface), here()])
  const others = [...deviceNames()].map(([id, name]) => {
    const read = providers.find((provider) => provider.device.id === id)?.['read'] as Read | undefined
    return { id, name, read: async () => (read === undefined ? refuse(`${name} runs no cmod-web-ui, so it shows no files.`) : fileAnswerSchema.parse(await read(path))) }
  })
  const first = from === undefined ? undefined : sessionDevice(from)
  const machines = [{ id: mine.id, name: mine.name, read: () => readFileHere(path) }, ...others]
  return firstHolding(machines.toSorted((a, b) => Number(b.id === first) - Number(a.id === first)))
}

export async function provideFiles(): Promise<void> {
  await connection()
  ;(provide as unknown as (name: string, methods: { readonly read: typeof readFileHere }) => unknown)(filesInterface, { read: readFileHere })
}
