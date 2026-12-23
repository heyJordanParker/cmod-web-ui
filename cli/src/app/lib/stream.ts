type Handlers = { readonly onOpen: () => void; readonly onLost: () => void; readonly onMessage: (data: string) => void }

const longestWaitMs = 16_000
/** The server sends a ping every 15 seconds, so a line without two of them is dead, as after a sleep or a change of network. */
const quietMs = 35_000

/**
 * Follows the server's events for as long as the page is open. The browser itself comes back after a lost line,
 * and gives up for good once it gets an error, as the tailnet's proxy answers while the server restarts.
 * Each try that fails doubles the wait before the next. A line that went silent is opened again too, because no browser reports it.
 * What it returns tries again now.
 */
export function followStream(address: string, handlers: Handlers, firstWaitMs = 1000): () => void {
  let source: EventSource
  let waitMs = firstWaitMs
  let next: ReturnType<typeof setTimeout> | undefined
  const tryAgain = () => {
    clearTimeout(next)
    source.close()
    open()
  }
  const heard = () => {
    clearTimeout(next)
    next = setTimeout(() => {
      handlers.onLost()
      tryAgain()
    }, quietMs)
  }
  const open = () => {
    source = new EventSource(address)
    heard()
    source.onopen = () => {
      waitMs = firstWaitMs
      heard()
      handlers.onOpen()
    }
    source.addEventListener('ping', heard)
    source.onmessage = (message) => {
      heard()
      handlers.onMessage(message.data as string)
    }
    source.onerror = () => {
      handlers.onLost()
      if (source.readyState !== EventSource.CLOSED) return
      clearTimeout(next)
      next = setTimeout(tryAgain, waitMs)
      waitMs = Math.min(waitMs * 2, longestWaitMs)
    }
  }
  open()
  return tryAgain
}
