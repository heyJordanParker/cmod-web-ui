import { z } from 'zod'
import { sessionSchema, type ServerEvent, type Session } from '../shared/schemas.js'
import type { Subscription } from '@cmodjs/core/utils/subscription.js'
import { call, hereId, providersOf, type Provider } from './cmod.js'

type Device = { readonly sessions: Provider; ui?: Provider; listed: readonly Session[]; readonly subscriptions: Subscription[]; relist?: ReturnType<typeof setTimeout> }

const devices = new Map<string, Device>()

const relistMs = 300

const listScope = { running: true, everyProject: true }

const sessionParts = ['running', 'status', 'title', 'metadata', 'deleted', 'visit', 'goal', 'tasks', 'release']

const uiEvents = ['Change', 'Redraw', 'Open', 'Close', 'Notify'] as const

type Tell = (event: ServerEvent) => void

type Listen = (matcher: unknown, listener: (payload: unknown) => void) => Subscription

const listen = (provider: Provider, event: string): Listen => provider[`on${event}`] as Listen

async function list(device: Device): Promise<void> {
  const answer = await (device.sessions['sessions'] as (scope: typeof listScope) => Promise<unknown>)(listScope)
  device.listed = z.array(sessionSchema).parse(answer).filter((session) => session.isRunning)
}

function relist(id: string, tell: Tell): void {
  const device = devices.get(id)
  if (device === undefined) return
  clearTimeout(device.relist)
  device.relist = setTimeout(() => {
    list(device).then(
      () => tell({ type: 'sessions' }),
      (error: unknown) => console.error(`cmod-web-ui could not list the sessions of ${device.sessions.device.name}: ${error instanceof Error ? error.message : String(error)}`),
    )
  }, relistMs)
}

function drop(id: string): void {
  const device = devices.get(id)
  if (device === undefined) return
  clearTimeout(device.relist)
  for (const subscription of device.subscriptions) subscription.remove()
  devices.delete(id)
}

export function uiEventOf(kind: (typeof uiEvents)[number], payload: unknown): ServerEvent {
  const { session, part, mod, id, isAsked, title, text } = payload as { readonly session: string; readonly part?: string; readonly mod?: string; readonly id?: string; readonly isAsked?: boolean; readonly title?: string; readonly text?: string }
  if (kind === 'Notify') return { type: 'notify', place: session, title: title ?? '', text: text ?? '' }
  return { type: 'ui', kind, place: session, ...(part === undefined ? {} : { part }), ...(mod === undefined ? {} : { mod }), ...(id === undefined ? {} : { id }), ...(isAsked === true ? { isAsked } : {}) }
}

export async function followDevices(tell: Tell): Promise<void> {
  const [sessionProviders, uiProviders, here] = await Promise.all([providersOf('cmod/Sessions'), providersOf('cmod/UI'), hereId()])
  const others = sessionProviders.filter((provider) => provider.mod === 'cmod' && provider.device.id !== here)
  for (const id of devices.keys()) if (!others.some((provider) => provider.device.id === id)) drop(id)
  await Promise.all(
    others.map(async (provider) => {
      const id = provider.device.id
      const ui = uiProviders.find((each) => each.mod === 'cmod' && each.device.id === id)
      const known = devices.get(id)
      if (known !== undefined) {
        known.ui = ui
        return
      }
      const device: Device = { sessions: provider, ui, listed: [], subscriptions: [] }
      devices.set(id, device)
      device.subscriptions.push(listen(provider, 'Change')({ part: sessionParts }, () => relist(id, tell)))
      device.subscriptions.push(listen(provider, 'Change')({ part: 'messages' }, (payload) => tell({ type: 'messages', session: (payload as { readonly session: string }).session })))
      if (ui !== undefined) for (const kind of uiEvents) device.subscriptions.push(listen(ui, kind)(undefined, (payload) => tell(uiEventOf(kind, payload))))
      await list(device).catch((error: unknown) => console.error(`cmod-web-ui could not list the sessions of ${provider.device.name}: ${error instanceof Error ? error.message : String(error)}`))
    }),
  )
  tell({ type: 'sessions' })
}

export const deviceSessions = (): Session[] => [...devices.values()].flatMap((device) => device.listed)

const holderOf = (session: string) => [...devices.values()].find((device) => device.listed.some((listed) => listed.id === session))

export const heldSession = (session: string): Session | undefined => holderOf(session)?.listed.find((listed) => listed.id === session)

export function heldProvider(name: 'cmod/Sessions' | 'cmod/UI', session: string): Provider | undefined {
  const device = holderOf(session)
  return name === 'cmod/Sessions' ? device?.sessions : device?.ui
}

export async function callSession<Schema extends z.ZodType>(schema: Schema, name: 'cmod/Sessions' | 'cmod/UI', method: string, session: string, params: readonly unknown[]): Promise<z.infer<Schema>> {
  const provider = heldProvider(name, session)
  if (provider === undefined) return call(schema, name, method, params)
  return schema.parse(await (provider[method] as (...args: readonly unknown[]) => Promise<unknown>)(...params))
}
