import { Toast } from '@base-ui/react/toast'
import { WifiOff, X } from 'lucide-react'
import { useEffect } from 'react'
import { onConnection, reconnect } from '../lib/events.js'

const notices = Toast.createToastManager()

let settled: { readonly id: string; readonly undos: readonly (() => void)[] } | undefined

const saysOf = (did: string, count: number) => ({ title: `${count} ${did}`, timeout: 5000, actionProps: { children: 'Undo', onClick: undoLast }, onRemove: () => (settled = undefined) })

/** Says what the last presses did, as one notice with one Undo for all of them. The answer takes a refused press out of it. */
export function noticeUndo(did: string, undo: () => void): () => void {
  const undos = [...(settled?.undos ?? []), undo]
  if (settled === undefined) settled = { id: notices.add(saysOf(did, 1)), undos }
  else {
    settled = { id: settled.id, undos }
    notices.update(settled.id, saysOf(did, undos.length))
  }
  return () => {
    if (settled?.undos.includes(undo) !== true) return
    const left = settled.undos.filter((each) => each !== undo)
    if (left.length === 0) return notices.close(settled.id)
    settled = { id: settled.id, undos: left }
    notices.update(settled.id, saysOf(did, left.length))
  }
}

function undoLast(): boolean {
  if (settled === undefined) return false
  const { id, undos } = settled
  settled = undefined
  notices.close(id)
  for (const undo of undos) undo()
  return true
}

/** Says what a press on a control with several states just set, as one notice that follows each press. */
const states = new Map<string, string>()

export function noticeState(control: string, title: string): void {
  const shown = states.get(control)
  const says = { title, timeout: 2000, onRemove: () => void states.delete(control) }
  if (shown === undefined) states.set(control, notices.add(says))
  else notices.update(shown, says)
}

/** Stays until the person refreshes or dismisses it. The one id keeps it a single notice. */
export const noticeTooOld = (): void => void notices.add({ id: 'too-old', title: 'This page is too old to show everything', timeout: 0, actionProps: { children: 'Refresh', onClick: () => location.reload() } })

/** Longer than a restart of the server cuts the page, so a release says nothing, as T3 Code's banner says nothing during an update. */
const lostGraceMs = 10_000

/** Leaves by itself once the page follows its server again. */
function followConnection(): () => void {
  let wait: ReturnType<typeof setTimeout> | undefined
  const stop = onConnection((state) => {
    if (state === 'live') {
      clearTimeout(wait)
      wait = undefined
      notices.close('lost')
    } else wait ??= setTimeout(() => notices.add({ id: 'lost', type: 'lost', title: 'cmod is reconnecting', description: 'This page is not updating', timeout: 0, actionProps: { children: 'Retry now', onClick: () => reconnect() } }), lostGraceMs)
  })
  return () => {
    clearTimeout(wait)
    stop()
  }
}

/** Says what was done somewhere else, with the way there. */
export function noticeOpen(title: string, open: () => void): void {
  const id = notices.add({ title, timeout: 6000, actionProps: { children: 'Open', onClick: () => (notices.close(id), open()) } })
}

export const noticeRefused = (what: string, why: string): void => void notices.add({ title: what, description: why, timeout: 8000 })

function Shown() {
  const { toasts } = Toast.useToastManager()
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} role="status" aria-modal={undefined} className="notice">
      <Toast.Content className="flex items-center gap-3">
        {toast.type === 'lost' && <WifiOff aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
        <div className="flex min-w-0 flex-col">
          <Toast.Title className="text-[13px] font-medium" />
          <Toast.Description className="text-xs text-muted-foreground" />
        </div>
        <Toast.Action className="rounded-md px-2 py-1 text-[13px] font-medium text-primary hover:bg-foreground/6" />
        <Toast.Close aria-label="Dismiss" className="-mr-1 rounded-md p-1 text-muted-foreground hover:bg-foreground/6">
          <X className="size-3.5" />
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ))
}

const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && target.closest('input:not([type=checkbox]), textarea, [contenteditable]') !== null

/** A phone's keyboard lies over the page and leaves its size alone, so only the visible part of the page tells of it. */
function followKeyboard(): () => void {
  const root = document.documentElement
  const view = window.visualViewport
  const place = () => {
    const isUp = view !== null && view.scale === 1 && root.clientHeight - view.height > 150
    root.toggleAttribute('data-keyboard', isUp)
    root.style.setProperty('--seen-top', `${isUp ? view.offsetTop : 0}px`)
  }
  place()
  view?.addEventListener('resize', place)
  view?.addEventListener('scroll', place)
  return () => {
    view?.removeEventListener('resize', place)
    view?.removeEventListener('scroll', place)
  }
}

export function Notices() {
  useEffect(followKeyboard, [])
  useEffect(followConnection, [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'z' && (event.metaKey || event.ctrlKey) && !event.shiftKey && !isTyping(event.target) && undoLast()) event.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return (
  <Toast.Provider toastManager={notices} limit={3}>
    <Toast.Portal>
      <Toast.Viewport className="notices">
        <Shown />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
  )
}
