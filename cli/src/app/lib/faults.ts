import { faultOf } from '../../shared/fault.js'
import { api, read } from './api.js'

const sent = new Set<string>()

/** Sends an error of one part to the server, once for each page. */
export function tellFault(part: string, error: unknown, where?: string): void {
  const fault = faultOf(part, error, __APP_VERSION__, where)
  const kind = `${fault.part}\n${fault.message}`
  if (sent.has(kind)) return
  sent.add(kind)
  console.error(error)
  read(api.faults.$post({ json: fault })).catch((unsent: unknown) => {
    sent.delete(kind)
    console.error(`cmod-web-ui could not tell the server about an error in ${part}: ${unsent instanceof Error ? unsent.message : String(unsent)}`)
  })
}
