import { provide } from '@cmodjs/core/mod.js'
import { threadSchema } from '../shared/board.js'
import { threadPath } from '../shared/links.js'
import { attachmentHref } from '../shared/pictures.js'
import { z } from 'zod'
import { app } from './callers.js'
import { call, connection, hereId, providersOf } from './cmod.js'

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
  const channel = await call(threadSchema, 'cmod/Board', 'thread', [app(), id]).then(
    (thread) => thread.message.channel,
    () => undefined,
  )
  return `${base}${threadPath(id, { channel })}`
}

type Opener = { readonly kinds: () => string[]; readonly open: (reference: { readonly kind: string; readonly id: string; readonly session?: string }) => Promise<{ href: string } | null> }

const provideTyped = provide as unknown as (name: 'cmod/Opener', methods: Opener) => unknown

export const addressInterface = 'cmod-web-ui/Address'

/** Whether this is a copy a developer started, and not the app cmod runs as its service. */
export const isDevelopment = (): boolean => process.env['CMOD_WEB_UI_PORT'] !== undefined

export const portNow = (): number => Number(process.env['CMOD_WEB_UI_PORT'] ?? process.env['CMOD_PORT'])

const versionServedAt = (address: string): Promise<string | undefined> =>
  fetch(`${address}/version.json`, { signal: AbortSignal.timeout(2000), redirect: 'manual' }).then(
    async (answer) => (answer.ok ? await answer.text() : undefined),
    () => undefined,
  )

/** This machine's address on the tailnet, or null when another app holds it, because cmod leaves port 443 to the app that has it. */
export async function ownAddress(address: string | undefined, local: string): Promise<string | null> {
  if (address === undefined) return null
  const [mine, answered] = await Promise.all([versionServedAt(local), versionServedAt(address)])
  return mine !== undefined && mine === answered ? address : null
}

/** The first address a person can open: this machine's, then another machine's, whose app shows the same Board and sessions, then 127.0.0.1. */
export async function firstAddress(own: string | null, others: () => Promise<readonly (string | null)[]>, local: string): Promise<string> {
  return own ?? (await others()).find((address) => address !== null) ?? local
}

const localNow = () => `http://127.0.0.1:${portNow()}`

const ownNow = () => {
  const name = process.env['CMOD_TAILNET_NAME'] ?? ''
  return ownAddress(name === '' ? undefined : `https://${name}`, localNow())
}

async function othersNow(): Promise<(string | null)[]> {
  const [providers, mine] = await Promise.all([providersOf(addressInterface), hereId()])
  return Promise.all(
    providers
      .filter(({ device }) => device.id !== mine)
      .map((provider) =>
        (provider['own'] as () => Promise<unknown>)().then(
          (address) => z.string().nullable().parse(address),
          () => null,
        ),
      ),
  )
}

export const addressNow = async (): Promise<string> => firstAddress(await ownNow(), () => othersNow().catch(() => []), localNow())

export async function provideOpener(): Promise<void> {
  await connection()
  ;(provide as unknown as (name: string, methods: { readonly own: typeof ownNow }) => unknown)(addressInterface, { own: ownNow })
  provideTyped('cmod/Opener', {
    kinds: () => openedKinds,
    open: async (reference) => {
      const href = await hrefOf(await addressNow(), reference.kind, reference.id, reference.session)
      return href === null ? null : { href }
    },
  })
}
