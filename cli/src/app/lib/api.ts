import { DetailedError, hc, parseResponse, type ClientResponse } from 'hono/client'
import { numberHeader } from '../../shared/number.js'
import type { Api } from '../../server/app.js'
import { mustSignIn, NotSignedIn } from './account.js'
import { numbered } from './number.js'

/** A guest who presses something is asked to sign in, and then it is sent. An error of the page is told for anyone. */
const ask = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  if (init?.method !== 'GET' && !String(input).endsWith('/api/faults')) await mustSignIn('other')
  return fetch(input, init)
}

export const api = hc<Api>('/api', { fetch: ask })

export class Refused extends Error {}

/** The server did not answer, as while it restarts. The tailnet's proxy then answers in its place, and never in JSON as the server does. */
export class Unanswered extends Refused {}

const isFromServer = ({ detail }: DetailedError): boolean => typeof (detail as { readonly data?: unknown } | undefined)?.data === 'object'

function errorOf(detail: unknown): string | undefined {
  if (typeof detail !== 'object' || detail === null) return undefined
  const fields = detail as { readonly error?: unknown; readonly data?: unknown }
  if (typeof fields.error === 'string') return fields.error
  return errorOf(fields.data)
}

/** The server answers every read in JSON. Anything else came from another app at its address, such as the tailnet's page while the server is away or an app that took the address. */
const isJson = (response: { readonly headers: Headers }): boolean => response.headers.get('content-type')?.startsWith('application/json') ?? false

export async function read<Response extends ClientResponse<unknown>>(request: Promise<Response>) {
  try {
    const response = await request
    if (!isJson(response)) throw new Error('Another app answered at this address.')
    return numbered(await parseResponse(response), Number(response.headers.get(numberHeader) ?? 0))
  } catch (error) {
    if (error instanceof NotSignedIn) throw error
    if (error instanceof DetailedError && isFromServer(error)) throw new Refused(errorOf(error.detail) ?? error.message)
    throw new Unanswered(navigator.onLine === false ? 'This device has no network.' : 'The server did not answer. Check the network of this device.')
  }
}

const longestWaitMs = 16_000

const inMs = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

/** Asks until the server takes or refuses it. No answer says neither: the server may have it, and answers the same key with the same post. */
export async function untilTaken<Answer>(ask: () => Promise<Answer>, { wait = inMs, isAsked = (error) => error instanceof Unanswered }: { readonly wait?: (ms: number) => Promise<void>; /** Whether it is asked again after this error. */ readonly isAsked?: (error: unknown) => boolean } = {}): Promise<Answer> {
  for (let waitMs = 1000; ; waitMs = Math.min(waitMs * 2, longestWaitMs)) {
    try {
      return await ask()
    } catch (error) {
      if (!isAsked(error)) throw error
      await wait(waitMs)
    }
  }
}
