/** An open pane. `address` is there while another thread stands in its place, and brings it back where it was. */
export type Opened = { readonly name: string; readonly address?: string }

/** The panes at the right, the one on top last. All of them stand at one place, and only the top one is seen. */
export type PaneStack = readonly Opened[]

const isLive = (name: string) => (each: Opened) => each.name === name && each.address === undefined

/** A pane that opens, or is asked for again, comes on top. */
export const onTop = (stack: PaneStack, name: string): PaneStack => [...without(stack, name), { name }]

/** Closing a pane shows the one under it. */
export const without = (stack: PaneStack, name: string): PaneStack => stack.filter((each) => !isLive(name)(each))

/** Opens another one of a pane on top, and keeps the one that is open where it stands, with the address that brings it back. */
export const over = (stack: PaneStack, name: string, address: string): PaneStack => [...stack.map((each) => (isLive(name)(each) ? { name, address } : each)), { name }]

/** Closes the one on top, and gives the address of the one that comes back in its place, if one waits. */
export function back(stack: PaneStack, name: string): { readonly stack: PaneStack; readonly address: string } | undefined {
  const left = without(stack, name)
  const at = left.findLastIndex((each) => each.name === name)
  const address = left[at]?.address
  return address === undefined ? undefined : { stack: left.with(at, { name }), address }
}

/** Panes that come back one by one, after a refresh or on another screen, each take the place they had. */
export const inPlace = (stack: PaneStack, before: PaneStack, name: string): PaneStack =>
  before.some(isLive(name)) && stack.every((each) => before.some((kept) => kept.name === each.name && kept.address === each.address)) ? before.filter((each) => each.address !== undefined || each.name === name || stack.some(isLive(each.name))) : onTop(stack, name)
