export const threadPath = (thread: string, { channel, at }: { readonly channel?: string | undefined; readonly at?: string | undefined } = {}): string =>
  `/board?${channel === undefined ? '' : `channel=${encodeURIComponent(channel)}&`}thread=${encodeURIComponent(thread)}${at === undefined ? '' : `&at=${encodeURIComponent(at)}`}`

export const sessionPath = (session: string, at?: string): string => `/sessions/${encodeURIComponent(session)}${at === undefined ? '' : `?at=${encodeURIComponent(at)}`}`

export const linkOn = (address: string, href: string, origin: string): string => (href.startsWith('/') ? `${address}${href}` : href === origin || href.startsWith(`${origin}/`) ? `${address}${href.slice(origin.length)}` : href)
