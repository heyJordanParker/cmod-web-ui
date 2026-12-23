type Handlers = { readonly onOpen: () => void; readonly onLost: () => void; readonly onMessage: (data: string) => void }

const longestWaitMs = 16_000

/**
 * Follows the server's events for as long as the page is open. The browser itself comes back after a lost line,
 * and gives up for good once it gets an error, as the tailnet's proxy answers while the server restarts.
 * Each try that fails doubles the wait before the next.
 */
export function followStream(address: string, handlers: Handlers, firstWaitMs = 1000, waitMs = firstWaitMs): void {
  const source = new EventSource(address)
  source.onopen = () => {
    waitMs = firstWaitMs
    handlers.onOpen()
  }
  source.onmessage = (message) => handlers.onMessage(message.data as string)
  source.onerror = () => {
    handlers.onLost()
    if (source.readyState === EventSource.CLOSED) setTimeout(() => followStream(address, handlers, firstWaitMs, Math.min(waitMs * 2, longestWaitMs)), waitMs)
  }
}
