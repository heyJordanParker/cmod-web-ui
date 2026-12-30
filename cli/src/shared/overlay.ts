/** An open pane. `address` is there while another thread stands in its place, and brings it back where it was. */
export type Opened = { readonly name: string; readonly address?: string }

/** The panes at the right, the one on top last. All of them stand at one place, and only the top one is seen. */
export type PaneStack = readonly Opened[]

/** What lies over a screen: the panes at its right, the command menu, and the window that forwards a post. `before` are the panes a refresh or a thread coming back finds, until a person opens one. */
export type Overlay<Post> = { readonly stack: PaneStack; readonly before: PaneStack; readonly isMenuOpen: boolean; readonly forwarded: Post | null }

export const noOverlay: Overlay<never> = { stack: [], before: [], isMenuOpen: false, forwarded: null }

const isLive = (name: string) => (each: Opened) => each.name === name && each.address === undefined

const without = (stack: PaneStack, name: string): PaneStack => stack.filter((each) => !isLive(name)(each))

const onTop = (stack: PaneStack, name: string): PaneStack => [...without(stack, name), { name }]

/** Panes that come back one by one, after a refresh or on another screen, each take the place they had. */
const inPlace = (stack: PaneStack, before: PaneStack, name: string): PaneStack =>
  before.some(isLive(name)) && stack.every((each) => before.some((kept) => kept.name === each.name && kept.address === each.address)) ? before.filter((each) => each.address !== undefined || each.name === name || stack.some(isLive(each.name))) : onTop(stack, name)

/** A pane that is asked for again comes on top. */
export const raised = <Post>(overlay: Overlay<Post>, name: string): Overlay<Post> => ({ ...overlay, before: [], stack: onTop(overlay.stack, name) })

/** A pane is there, or shows something else. */
export function opened<Post>(overlay: Overlay<Post>, name: string): Overlay<Post> {
  const stack = inPlace(overlay.stack, overlay.before, name)
  const isAllBack = overlay.before.every((each) => stack.some((open) => open.name === each.name && open.address === each.address))
  return { ...overlay, stack, before: isAllBack ? [] : overlay.before }
}

/** Closing a pane shows the one under it. */
export const closed = <Post>(overlay: Overlay<Post>, name: string): Overlay<Post> => ({ ...overlay, stack: without(overlay.stack, name) })

/** Opens another one of a pane on top, and keeps the one that is open where it stands, with the address that brings it back. */
export const openedOver = <Post>(overlay: Overlay<Post>, name: string, address: string): Overlay<Post> => ({ ...overlay, before: [], stack: [...overlay.stack.map((each) => (isLive(name)(each) ? { name, address } : each)), { name }] })

/** Closes the one on top, and gives the address of the one that comes back in its place, if one waits. */
export function steppedBack<Post>(overlay: Overlay<Post>, name: string): { readonly overlay: Overlay<Post>; readonly address: string } | undefined {
  const left = without(overlay.stack, name)
  const at = left.findLastIndex((each) => each.name === name)
  const address = left[at]?.address
  if (address === undefined) return undefined
  const stack = left.with(at, { name })
  return { overlay: { ...overlay, stack, before: stack }, address }
}

/** Forgets the panes that wait, and gives their addresses. */
export const forgot = <Post>(overlay: Overlay<Post>): { readonly overlay: Overlay<Post>; readonly addresses: readonly string[] } => ({
  overlay: { ...overlay, stack: overlay.stack.filter(({ address }) => address === undefined) },
  addresses: overlay.stack.flatMap(({ address }) => (address === undefined ? [] : [address])),
})

export const isOnTop = (stack: PaneStack, name: string): boolean => {
  const top = stack.at(-1)
  return top !== undefined && isLive(name)(top)
}

/** Whether Esc is for the pane on top: a field the person writes in keeps it, and so does what lies over the page, such as the command menu, the forward window, a menu, or a list. Shift+Esc is for the screen. */
export const takesEscape = ({ key, shiftKey }: { readonly key: string; readonly shiftKey: boolean }, { isTyping, isCovered }: { readonly isTyping: boolean; readonly isCovered: boolean }): boolean => key === 'Escape' && !shiftKey && !isTyping && !isCovered
