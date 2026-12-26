import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { z } from 'zod'
import { fitsBeside, panelBounds, panelWidth, type PanelSize } from '../../shared/panel-width.js'
import { getLocalStorageItem, setLocalStorageItem } from '../hooks/useLocalStorage.js'
import { useResizeDrag } from '../hooks/useResizeDrag.js'
import type { Move } from '../lib/screen-motion.js'
import { cn } from '../lib/utils.js'

/** A panel at the right of what stands beside it in its row, as T3 Code's right panel. Its left edge drags to resize it, and the width is kept. On a phone it covers the screen. The page knows how wide each open one is, as `--open-<name>`. */
export function Panel({ name, size, move, isAloneWhenNarrow = false, className, children }: { readonly name: 'thread' | 'search'; readonly size: PanelSize; readonly move?: Move | undefined; /** Has the row alone where it does not fit beside the list. */ readonly isAloneWhenNarrow?: boolean; readonly className?: string; readonly children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const kept = `cmod-web-ui:${name}-width`
  const [saved, setSaved] = useState(() => getLocalStorageItem(kept, z.number()))
  const [room, setRoom] = useState(() => (typeof window === 'undefined' ? 1280 : window.innerWidth))
  useLayoutEffect(() => {
    const row = panel.current?.parentElement
    if (!row) return
    const page = document.documentElement.style
    const measure = () => {
      const { width } = row.getBoundingClientRect()
      setRoom(width)
      if (isAloneWhenNarrow) row.toggleAttribute('data-panel-alone', !fitsBeside(size, width))
    }
    measure()
    const watcher = new ResizeObserver(() => {
      measure()
      page.setProperty(`--open-${name}`, `${panel.current?.offsetWidth ?? 0}px`)
    })
    watcher.observe(row)
    if (panel.current !== null) watcher.observe(panel.current)
    return () => {
      watcher.disconnect()
      row.removeAttribute('data-panel-alone')
      page.removeProperty(`--open-${name}`)
    }
  }, [])
  const resize = useResizeDrag<HTMLDivElement>((event) => {
    const node = panel.current
    const row = node?.parentElement
    if (!node || !row || event.pointerType === 'touch') return null
    const bounds = panelBounds(size, row.getBoundingClientRect().width)
    // React wrote this value; a drag that ends without a move puts it back, since React sees no change to write.
    const before = node.style.getPropertyValue('--panel-width')
    return {
      width: node.getBoundingClientRect().width,
      edge: 'left',
      bounds,
      resize(width) {
        node.style.setProperty('--panel-width', `${width}px`)
        return width
      },
      finish(width, moved) {
        if (!moved) {
          node.style.setProperty('--panel-width', before)
          return
        }
        setSaved(width)
        try {
          setLocalStorageItem(kept, width, z.number())
        } catch {}
      },
      cleanup(committed) {
        if (!committed) node.style.setProperty('--panel-width', before)
      },
    }
  })
  return (
    <div ref={panel} data-panel={name} onAnimationEnd={(event) => event.target === panel.current && move?.onEnd()} style={{ ['--panel-width' as string]: `${panelWidth(size, saved, room)}px` }} className={cn('flex min-h-0 w-full min-w-0 flex-col border-border bg-background lg:relative lg:w-(--panel-width) lg:shrink-0 lg:border-l', move === undefined ? 'relative' : 'max-lg:absolute max-lg:inset-0 max-lg:z-10', move?.to !== undefined && `screen-over-${move.to}`, className)}>
      <div
        ref={resize.ref}
        role="separator"
        aria-orientation="vertical"
        aria-label={`Resize the ${name} panel`}
        title={`Drag to resize the ${name} panel`}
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
      {children}
    </div>
  )
}
