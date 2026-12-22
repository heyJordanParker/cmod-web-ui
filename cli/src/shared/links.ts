export const threadPath = (thread: string, { channel, at }: { readonly channel?: string | undefined; readonly at?: string | undefined } = {}): string =>
  `/board?${channel === undefined ? '' : `channel=${encodeURIComponent(channel)}&`}thread=${encodeURIComponent(thread)}${at === undefined ? '' : `&at=${encodeURIComponent(at)}`}`

export const sessionPath = (session: string, at?: string): string => `/sessions/${encodeURIComponent(session)}${at === undefined ? '' : `?at=${encodeURIComponent(at)}`}`

/** The address of one version of a post: its id, then which version, counted from 1. */
export const versionPlace = (post: string, number: number): string => `${post}.${number}`

export const versionAt = (place: string): { readonly post: string; readonly number: number } | undefined => {
  const [, post, number] = /^(.+)\.(\d+)$/.exec(place) ?? []
  return post === undefined || number === undefined ? undefined : { post, number: Number(number) }
}

export const linkOn = (address: string, href: string, origin: string): string => (href.startsWith('/') ? `${address}${href}` : href === origin || href.startsWith(`${origin}/`) ? `${address}${href.slice(origin.length)}` : href)
