type Handlers = { readonly onOpen: () => void; readonly onLost: () => void; readonly onMessage: (data: string) => void }

const askAgainMs = 1000

/**
 * Follows the server's events for as long as the page is open. The browser itself comes back after a lost line,
 * and gives up for good once it gets an error, as the tailnet's proxy answers while the server restarts.
 */
export function followStream(address: string, handlers: Handlers, askAgain = askAgainMs): void {
  const source = new EventSource(address)
  source.onopen = handlers.onOpen
  source.onmessage = (message) => handlers.onMessage(message.data as string)
  source.onerror = () => {
    handlers.onLost()
    if (source.readyState === EventSource.CLOSED) setTimeout(() => followStream(address, handlers, askAgain), askAgain)
  }
}
