import { create } from 'zustand'
import { pickBox, type DropCandidate } from '../../shared/drop-pick.js'
import { pageDragSchema } from '../../shared/artifacts.js'

type Point = { readonly left: number; readonly top: number }

/** A message box that takes dropped files: its card, and how it puts files in its text, at a point or at its cursor. */
export type DropBox = { readonly id: string; readonly element: HTMLElement; readonly add: (files: readonly File[], at?: Point) => void }

/** Where a dragged file goes: the box, or a new message or session, and the part of the page that shows it. */
export type DropOver = { readonly box: string | null; readonly area: HTMLElement; readonly words: 'attach' | 'message' | 'session' }

/** The boxes that take files, where a dragged file goes now, and the files a new box takes once it is there. */
export const useDrop = create<{ readonly boxes: readonly DropBox[]; readonly over: DropOver | null; readonly waiting: readonly File[] }>(() => ({ boxes: [], over: null, waiting: [] }))

const focusedAt = new WeakMap<HTMLElement, number>()

/** A box takes dropped files from now on, and the files that wait for a new box. */
export function registerBox(box: DropBox): () => void {
  const onFocus = () => focusedAt.set(box.element, performance.now())
  box.element.addEventListener('focusin', onFocus)
  if (box.element.contains(document.activeElement)) onFocus()
  const { boxes, waiting } = useDrop.getState()
  useDrop.setState({ boxes: [...boxes, box], waiting: [] })
  if (waiting.length > 0) box.add(waiting)
  return () => {
    box.element.removeEventListener('focusin', onFocus)
    useDrop.setState((state) => ({ boxes: state.boxes.filter((each) => each !== box), over: state.over?.box === box.id ? null : state.over }))
  }
}

const hasFiles = (event: DragEvent): boolean => event.dataTransfer?.types.includes('Files') === true

const isReachable = (element: Element): boolean => element.closest('[inert]') === null

/** The window on top, when one is open. An artifact in a post is an open `dialog` too, and only counts once it is full screen. */
const isWindow = (element: Element): boolean => isReachable(element) && (!(element instanceof HTMLDialogElement) || element.matches(':modal'))
const topWindow = (): Element | undefined => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter(isWindow).at(-1)

const mainArea = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-drop-area="main"]')

type Pick = { readonly over: DropOver | null; readonly box?: DropBox }

/** Where a file dragged onto `target` goes. */
function pickAt(target: Element, kind: 'message' | 'session'): Pick {
  const dialog = topWindow()
  const boxes = useDrop.getState().boxes.filter((each) => isReachable(each.element) && (dialog === undefined || dialog.contains(each.element)))
  const card = target.closest('[data-message-card]')
  const area = target.closest('[data-drop-area]')
  const topPane = [...document.querySelectorAll('[data-pane]')].find(isReachable)
  const main = mainArea()
  const candidates: DropCandidate[] = boxes.map((each) => ({
    id: each.id,
    isUnder: card === each.element,
    isInArea: area?.contains(each.element) === true,
    isFocused: each.element.contains(document.activeElement),
    focusedAt: focusedAt.get(each.element) ?? 0,
    isInTopPane: topPane?.contains(each.element) === true,
    isInMain: main?.contains(each.element) === true,
  }))
  const picked = pickBox(candidates, dialog !== undefined)
  if ('nothing' in picked) return { over: null }
  if ('new' in picked) return { over: main === null ? null : { box: null, area: main, words: kind } }
  const box = boxes.find((each) => each.id === picked.box)
  if (box === undefined) return { over: null }
  return { box, over: { box: box.id, area: box.element.closest<HTMLElement>('[data-drop-area]') ?? box.element, words: 'attach' } }
}

const setOver = (over: DropOver | null) => {
  const now = useDrop.getState().over
  if (now?.box !== over?.box || now?.area !== over?.area || now?.words !== over?.words) useDrop.setState({ over })
}

/** Puts dropped files in the box picked for them, or opens a new box, which takes them as it registers. */
function dropOn(picked: Pick, files: readonly File[], at: Point | undefined, open: (kind: 'message' | 'session') => void) {
  setOver(null)
  if (files.length === 0 || picked.over === null) return
  if (picked.box !== undefined) return picked.box.add(files, at)
  useDrop.setState({ waiting: files })
  open(picked.over.words === 'session' ? 'session' : 'message')
}

/** The window takes every file dropped on the app, and hands it to one message box. A frame's page tells of a file dragged over it by message. Called once, from the shell. */
export function followDrops({ kind, open }: { readonly kind: () => 'message' | 'session'; readonly open: (kind: 'message' | 'session') => void }): () => void {
  // A drag that moves between elements leaves one before it enters the next, so the drag left the page only when every enter was left.
  let depth = 0
  const isOwnedBy = (event: DragEvent) => !hasFiles(event) || (event.target instanceof Element && event.target.closest('[data-takes-files]') !== null)
  const onEnter = (event: DragEvent) => {
    if (hasFiles(event)) depth += 1
  }
  const onOver = (event: DragEvent) => {
    if (isOwnedBy(event) || !(event.target instanceof Element)) return
    event.preventDefault()
    event.stopPropagation()
    const picked = pickAt(event.target, kind())
    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = picked.over === null ? 'none' : 'copy'
    setOver(picked.over)
  }
  const onLeave = (event: DragEvent) => {
    if (!hasFiles(event)) return
    depth = Math.max(0, depth - 1)
    if (depth === 0) setOver(null)
  }
  const onDrop = (event: DragEvent) => {
    depth = 0
    if (isOwnedBy(event) || !(event.target instanceof Element)) return setOver(null)
    event.preventDefault()
    event.stopPropagation()
    const picked = pickAt(event.target, kind())
    const isOnCard = picked.box?.element.contains(event.target) === true
    dropOn(picked, [...(event.dataTransfer?.files ?? [])], isOnCard ? { left: event.clientX, top: event.clientY } : undefined, open)
  }
  const onEnd = () => ((depth = 0), setOver(null))
  const onMessage = (event: MessageEvent) => {
    const said = pageDragSchema.safeParse(event.data).data
    if (said === undefined) return
    const frame = [...document.querySelectorAll('iframe')].find((each) => each.contentWindow !== null && each.contentWindow === event.source)
    if (frame === undefined) return
    if (said.at === null) return setOver(null)
    const picked = pickAt(frame, kind())
    if (said.type === 'artifact.drag') setOver(picked.over)
    else dropOn(picked, said.files, undefined, open)
  }
  const listened = [
    ['dragenter', onEnter],
    ['dragover', onOver],
    ['dragleave', onLeave],
    ['drop', onDrop],
    ['dragend', onEnd],
  ] as const
  for (const [name, listener] of listened) window.addEventListener(name, listener, true)
  window.addEventListener('message', onMessage)
  return () => {
    for (const [name, listener] of listened) window.removeEventListener(name, listener, true)
    window.removeEventListener('message', onMessage)
  }
}
