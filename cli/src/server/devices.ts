import { z } from 'zod'
import { sessionSchema, type ServerEvent, type Session } from '../shared/schemas.js'
import type { Subscription } from '@cmodjs/core/utils/subscription.js'
import { call, hereId, providersOf, type Provider } from './cmod.js'

type Device = { readonly sessions: Provider; listed: readonly Session[]; isReached: boolean; readonly subscriptions: Subscription[]; relist?: ReturnType<typeof setTimeout> }

const devices = new Map<string, Device>()

const relistMs = 5_000

const listScope = { running: true, everyProject: true }

const sessionParts = ['running', 'status', 'title', 'metadata', 'deleted', 'visit', 'goal', 'tasks', 'release']

type Tell = (event: ServerEvent) => void

type Listen = (matcher: unknown, listener: (payload: unknown) => void) => Subscription

const listen = (provider: Provider, event: string): Listen => provider[`on${event}`] as Listen

const failed = (device: Device) => (error: unknown) => {
  device.isReached = false
  console.error(`cmod-web-ui could not list the sessions of ${device.sessions.device.name}: ${error instanceof Error ? error.message : String(error)}`)
}

async function list(device: Device): Promise<void> {
  const answer = await (device.sessions['sessions'] as (scope: typeof listScope) => Promise<unknown>)(listScope)
  device.listed = z.array(sessionSchema).parse(answer).filter((session) => session.isRunning)
  device.isReached = true
}

function relist(id: string, tell: Tell): void {
  const device = devices.get(id)
  if (device === undefined || device.relist !== undefined) return
  device.relist = setTimeout(() => {
    device.relist = undefined
    void list(device).then(() => tell({ type: 'sessions' }), failed(device))
  }, relistMs)
}

function drop(id: string): void {
  const device = devices.get(id)
  if (device === undefined) return
  clearTimeout(device.relist)
  for (const subscription of device.subscriptions) subscription.remove()
  devices.delete(id)
}

export async function followDevices(tell: Tell): Promise<void> {
  const [providers, here] = await Promise.all([providersOf('cmod/Sessions'), hereId()])
  const others = providers.filter((provider) => provider.mod === 'cmod' && provider.device.id !== here)
  for (const id of devices.keys()) if (!others.some((provider) => provider.device.id === id)) drop(id)
  await Promise.all(
    others
      .filter((provider) => !devices.has(provider.device.id))
      .map(async (provider) => {
        const id = provider.device.id
        const device: Device = { sessions: provider, listed: [], isReached: false, subscriptions: [] }
        devices.set(id, device)
        device.subscriptions.push(listen(provider, 'Change')({ part: sessionParts }, () => relist(id, tell)))
        device.subscriptions.push(listen(provider, 'Change')({ part: 'messages' }, (payload) => tell({ type: 'messages', session: (payload as { readonly session: string }).session })))
        device.subscriptions.push(listen(provider, 'Change')({ part: 'mail' }, (payload) => tell({ type: 'mail', session: (payload as { readonly session: string }).session })))
        await list(device).catch(failed(device))
      }),
  )
  tell({ type: 'sessions' })
}

export const unreachedDevices = (): string[] => [...devices.values()].filter((device) => !device.isReached).map((device) => device.sessions.device.name)

export const deviceSessions = (): Session[] => [...devices.values()].flatMap((device) => device.listed)

export const deviceNames = (): Map<string, string> => new Map([...devices.values()].map(({ sessions: { device } }) => [device.id, device.name]))

export const sessionDevice = (start: string): string | undefined => [...devices.values()].find((device) => device.listed.some((listed) => listed.id.startsWith(start)))?.sessions.device.id

const holderOf = (session: string) => [...devices.values()].find((device) => device.listed.some((listed) => listed.id === session))

export const heldSession = (session: string): Session | undefined => holderOf(session)?.listed.find((listed) => listed.id === session)

/** One session, also one that ended. */
export const sessionOf = async (id: string): Promise<Session> => heldSession(id) ?? (await call(sessionSchema, 'cmod/Sessions', 'session', [id]))

export function noteDeviceVisit(session: string, at: string): void {
  const device = holderOf(session)
  if (device !== undefined) device.listed = device.listed.map((listed) => (listed.id === session ? { ...listed, visitedAt: at } : listed))
}

export async function providerOn(name: string, mod: string, session: string): Promise<Provider | undefined> {
  const device = holderOf(session)?.sessions.device.id ?? (await hereId())
  return (await providersOf(name)).find((provider) => provider.mod === mod && provider.device.id === device)
}

export async function callSession<Schema extends z.ZodType>(schema: Schema, name: 'cmod/Sessions', method: string, session: string, params: readonly unknown[]): Promise<z.infer<Schema>> {
  if (holderOf(session) === undefined) return call(schema, name, method, params)
  const provider = await providerOn(name, 'cmod', session)
  if (provider === undefined) throw new Error(`The machine that runs session ${session} provides no ${name}.`)
  return schema.parse(await (provider[method] as (...args: readonly unknown[]) => Promise<unknown>)(...params))
}
