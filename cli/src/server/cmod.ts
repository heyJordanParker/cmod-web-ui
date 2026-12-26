import { homedir } from 'node:os'
import { providers, type ActingAccount } from '@cmodjs/core/mod.js'
import { connect, type Connection } from '@cmodjs/core/rpc.js'
import { RpcError, rpcCodes } from '@cmodjs/core/runtime/rpc.js'
import { z } from 'zod'

export const cmodStore = `${process.env['XDG_DATA_HOME'] || `${homedir()}/.local/share`}/cmod`

export const cmodProgram = `${cmodStore}/programs/cmod`

let connecting: Promise<Connection> | undefined

export const connection = (): Promise<Connection> => (connecting ??= connect())

const isClosed = (error: unknown) => error instanceof RpcError && error.code === rpcCodes.closed

let checking: Promise<void> | undefined

const checkConnection = () =>
  (checking ??= (providers as (name: string) => Promise<unknown>)('cmod/Sessions').then(
    () => {
      checking = undefined
    },
    (error: unknown) => {
      console.error(`cmod-web-ui lost its connection to cmod serve, so it exits and its service starts it again: ${error instanceof Error ? error.message : String(error)}`)
      process.exit(1)
    },
  ))

async function restartWhenClosed(error: unknown): Promise<never> {
  if (isClosed(error)) await checkConnection()
  throw error
}

/** cmod refuses a Board call that names nobody. It takes only `versions` without a caller. */
type ParamsOf<Name extends string, Method extends string> = Name extends 'cmod/Board' ? (Method extends 'versions' ? readonly [string] : readonly [ActingAccount, ...unknown[]]) : readonly unknown[]

export async function call<Schema extends z.ZodType, Name extends string, Method extends string>(schema: Schema, name: Name, method: Method, params: ParamsOf<Name, Method>): Promise<z.infer<Schema>> {
  const answer = await (await connection()).call(name, method, params).catch(restartWhenClosed)
  return schema.parse(answer)
}

export type Provider = { readonly mod: string; readonly device: { readonly id: string; readonly name: string } } & Readonly<Record<string, unknown>>

export const providersOf = async (name: string) => {
  await connection()
  return (providers as (name: string) => Promise<readonly Provider[]>)(name).catch(restartWhenClosed)
}

let hereDevice: Promise<{ readonly id: string; readonly name: string }> | undefined

export const here = () => (hereDevice ??= runCmod(['device', '--json']).then((printed) => z.object({ id: z.string(), name: z.string() }).parse(JSON.parse(printed))))

export const hereId = async () => (await here()).id

export async function providerHere(name: string): Promise<Provider> {
  const [listed, here] = await Promise.all([providersOf(name), hereId()])
  const found = listed.find((provider) => provider.device.id === here)
  if (found === undefined) throw new NotProvided(`No program on this computer provides ${name}.`)
  return found
}

export async function callHere<Schema extends z.ZodType>(schema: Schema, name: string, method: string, params: readonly unknown[]): Promise<z.infer<Schema>> {
  const provider = await providerHere(name)
  const run = provider[method]
  if (typeof run !== 'function') throw new NotProvided(`${provider.mod}'s ${name} answers no ${method}.`)
  return schema.parse(await (run as (...args: readonly unknown[]) => Promise<unknown>)(...params).catch(restartWhenClosed))
}

export class NotProvided extends Error {}

export class CommandFailed extends Error {}

export async function runCmod(args: readonly string[]): Promise<string> {
  const child = Bun.spawn([cmodProgram, ...args], { stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' })
  const [stdout, stderr, exitCode] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
  if (exitCode !== 0) throw new CommandFailed(`cmod ${args.join(' ')} exited with ${exitCode}: ${stderr.trim() || stdout.trim()}`)
  return stdout
}
