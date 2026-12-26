import { useRouterState } from '@tanstack/react-router'
import { ArrowLeft, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { z } from 'zod'
import { paneBounds, paneWidth } from '../../shared/pane-width.js'
import { getLocalStorageItem, setLocalStorageItem } from '../hooks/useLocalStorage.js'
import { useResizeDrag } from '../hooks/useResizeDrag.js'
import { forgetThread } from '../lib/held-post.js'
import { closed, forgetWaiting, opened, setPlace, usePanes, type PaneName } from '../lib/panes.js'
import type { Move } from '../lib/screen-motion.js'
import { cn } from '../lib/utils.js'
import { Button } from './ui/button.js'

/** The bar on top of every pane: what it is, what it can do, and the cross. On a phone the arrow at its left closes it. */
export function PaneBar({ icon, title, detail, onClose, children }: { readonly icon?: ReactNode; readonly title: string; readonly detail?: ReactNode; readonly onClose: () => void; readonly children?: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border px-3 pt-[calc(env(safe-area-inset-top)+0.375rem)] pb-1.5 lg:pl-5">
      <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label="Back" className="-ml-1 lg:hidden">
        <ArrowLeft />
      </Button>
      {icon !== undefined && <span className="mr-1.5 shrink-0 text-muted-foreground [&>svg]:size-4">{icon}</span>}
      <div className="flex min-h-9 min-w-0 flex-1 flex-col justify-center leading-tight">
        <span className="truncate text-[15px] font-bold">{title}</span>
        {detail !== undefined && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
      </div>
      {children}
      <Button variant="ghost-muted" size="icon-sm" onClick={onClose} aria-label="Close" title="Close (Esc)" className="max-lg:hidden">
        <X />
      </Button>
    </div>
  )
}

/** Esc closes the pane on top, once the cursor is in no field and no menu or window is open. */
export function useEscape(onClose: () => void, isOnTop: boolean): void {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!isOnTop) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.shiftKey || (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable=true]') !== null) || document.querySelector('[role=dialog]:not([hidden]), [role=menu], [role=option]') !== null) return
      event.preventDefault()
      event.stopImmediatePropagation()
      close.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [isOnTop])
}

/** One of the things that open at the right of a screen. A new one lies over the one that is open, at the same place and as wide, and closing it shows that one again. `raisedBy` names what it holds: once that changes, the pane comes on top. */
export function Pane({ name, raisedBy, onClose, move, children }: { readonly name: PaneName; readonly raisedBy?: string; readonly onClose: () => void; readonly move?: Move | undefined; readonly children: ReactNode }) {
  const { stack, place } = usePanes()
  const isFirst = useRef(true)
  useLayoutEffect(() => {
    opened(name)
    return () => closed(name)
  }, [name])
  useEffect(() => {
    if (!isFirst.current) opened(name)
    isFirst.current = false
  }, [name, raisedBy])
  const at = stack.findIndex((each) => each.name === name && each.address === undefined)
  useEscape(onClose, at !== -1 && at === stack.length - 1)
  if (place === null) return null
  return createPortal(
    <section data-pane={name} inert={at !== stack.length - 1} style={{ zIndex: at + 1 }} onAnimationEnd={(event) => event.target === event.currentTarget && move?.onEnd()} className={cn('absolute inset-0 flex min-h-0 min-w-0 flex-col bg-background', move?.to !== undefined && `screen-over-${move.to}`)}>
      {children}
    </section>,
    place,
  )
}

/** Kept under the name it had when only a thread opened here, so a person's width stays. */
const kept = 'cmod-web-ui:thread-width'

/** The one place at the right of every screen where panes open. Its left edge drags, and the width is kept. On a phone it covers the screen. */
export function PanePlace() {
  const { stack } = usePanes()
  const isOpen = stack.length > 0
  const isThreadOpen = useRouterState({ select: ({ location }) => (location.search as { readonly thread?: string }).thread !== undefined })
  useEffect(() => {
    if (!isThreadOpen) for (const thread of forgetWaiting()) forgetThread(thread)
  }, [isThreadOpen])
  const place = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    setPlace(place.current)
    return () => setPlace(null)
  }, [])
  const [saved, setSaved] = useState(() => getLocalStorageItem(kept, z.number()))
  const [room, setRoom] = useState(() => window.innerWidth)
  useLayoutEffect(() => {
    const row = place.current?.parentElement
    if (!isOpen || !row) return
    const page = document.documentElement.style
    const watcher = new ResizeObserver(() => {
      setRoom(row.getBoundingClientRect().width)
      page.setProperty('--open-pane', `${place.current?.offsetWidth ?? 0}px`)
    })
    setRoom(row.getBoundingClientRect().width)
    watcher.observe(row)
    watcher.observe(place.current!)
    return () => {
      watcher.disconnect()
      page.removeProperty('--open-pane')
    }
  }, [isOpen])
  const resize = useResizeDrag<HTMLDivElement>((event) => {
    const node = place.current
    const row = node?.parentElement
    if (!node || !row || event.pointerType === 'touch') return null
    // React wrote this value; a drag that ends without a move puts it back, since React sees no change to write.
    const before = node.style.getPropertyValue('--pane-width')
    return {
      width: node.getBoundingClientRect().width,
      edge: 'left',
      bounds: paneBounds(row.getBoundingClientRect().width),
      resize(width) {
        node.style.setProperty('--pane-width', `${width}px`)
        return width
      },
      finish(width, moved) {
        if (!moved) {
          node.style.setProperty('--pane-width', before)
          return
        }
        setSaved(width)
        try {
          setLocalStorageItem(kept, width, z.number())
        } catch {}
      },
      cleanup(committed) {
        if (!committed) node.style.setProperty('--pane-width', before)
      },
    }
  })
  return (
    <aside ref={place} style={{ ['--pane-width' as string]: `${paneWidth(saved, room)}px` }} className={cn('border-border max-lg:absolute max-lg:inset-0 max-lg:z-20 max-lg:overflow-x-clip lg:relative lg:w-(--pane-width) lg:shrink-0 lg:border-l', !isOpen && 'hidden')}>
      <div
        ref={resize.ref}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the pane"
        title="Drag to resize the pane"
        onPointerDown={resize.onPointerDown}
        onPointerMove={resize.onPointerMove}
        onPointerUp={resize.onPointerUp}
        onPointerCancel={resize.onPointerCancel}
        onLostPointerCapture={resize.onLostPointerCapture}
        onDoubleClick={() => {
          setSaved(null)
          try {
            localStorage.removeItem(kept)
          } catch {}
        }}
        className="absolute inset-y-0 -left-1 z-20 hidden w-2 cursor-col-resize touch-none select-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:transition-colors hover:after:bg-primary/50 lg:block"
      />
    </aside>
  )
}
