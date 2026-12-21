import { DetailedError, hc, parseResponse, type ClientResponse } from 'hono/client'
import type { Api } from '../../server/app.js'
import { loadIfUpdated } from './version.js'

export const api = hc<Api>('/api')

export class Refused extends Error {}

function errorOf(detail: unknown): string | undefined {
  if (typeof detail !== 'object' || detail === null) return undefined
  const fields = detail as { readonly error?: unknown; readonly data?: unknown }
  if (typeof fields.error === 'string') return fields.error
  return errorOf(fields.data)
}

export async function read<Response extends ClientResponse<unknown>>(request: Promise<Response>) {
  try {
    return await parseResponse(request)
  } catch (error) {
    if (error instanceof DetailedError && error.statusCode === 404) loadIfUpdated(location.href)
    if (error instanceof DetailedError) throw new Refused(errorOf(error.detail) ?? error.message)
    throw new Refused(error instanceof Error ? `cmod-web-ui did not answer: ${error.message}` : String(error))
  }
}
