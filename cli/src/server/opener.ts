import { provide } from '@cmodjs/core/mod.js'
import { threadSchema } from '../shared/board.js'
import { threadPath } from '../shared/links.js'
import { attachmentHref } from '../shared/pictures.js'
import { call, connection } from './cmod.js'

export const openedKinds = ['thread', 'channel', 'project', 'artifact', 'attachment']

export async function hrefOf(base: string, kind: string, id: string, session?: string | undefined): Promise<string | null> {
  if (kind === 'channel') return `${base}/board?channel=${encodeURIComponent(id)}`
  if (kind === 'project') {
    const [owner, name] = id.split('/')
    return owner === undefined || name === undefined ? null : `${base}/projects/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
  }
  if (kind === 'artifact') return `${base}/${session === undefined ? 'board' : `sessions/${encodeURIComponent(session)}`}?artifact=${encodeURIComponent(id)}`
  if (kind === 'attachment') return `${base}${attachmentHref(id)}`
  if (kind !== 'thread') return null
  const channel = await call(threadSchema, 'cmod/Board', 'thread', [null, id]).then(
    (thread) => thread.message.channel,
    () => undefined,
  )
  return `${base}${threadPath(id, { channel })}`
}

type Opener = { readonly kinds: () => string[]; readonly open: (reference: { readonly kind: string; readonly id: string; readonly session?: string }) => Promise<{ href: string } | null> }

const provideTyped = provide as unknown as (name: 'cmod/Opener', methods: Opener) => unknown

export const baseOf = (tailnetName: string | undefined, port: number): string => (tailnetName === undefined || tailnetName === '' ? `http://127.0.0.1:${port}` : `https://${tailnetName}`)

export const portNow = (): number => Number(process.env['CMOD_WEB_UI_PORT'] ?? process.env['CMOD_PORT'])

export const addressNow = (): string => baseOf(process.env['CMOD_TAILNET_NAME'], portNow())

export async function provideOpener(): Promise<void> {
  await connection()
  const base = addressNow()
  provideTyped('cmod/Opener', {
    kinds: () => openedKinds,
    open: async (reference) => {
      const href = await hrefOf(base, reference.kind, reference.id, reference.session)
      return href === null ? null : { href }
    },
  })
}
