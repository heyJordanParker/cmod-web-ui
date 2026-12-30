import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

const most = 8

type Point = { readonly x: number; readonly y: number }

const between = ([a, b]: TouchList | readonly Touch[]): { readonly at: Point; readonly apart: number } => ({ at: { x: (a!.clientX + b!.clientX) / 2, y: (a!.clientY + b!.clientY) / 2 }, apart: Math.hypot(a!.clientX - b!.clientX, a!.clientY - b!.clientY) })

/** A picture fitted to its window. A press or a pinch zooms it at that point, and a scroll or a drag moves around in it. */
export function ZoomablePicture({ src, name, onZoomChange }: { readonly src: string; readonly name: string; readonly onZoomChange?: (isZoomed: boolean) => void }) {
  const viewport = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState({ width: 0, height: 0 })
  const [natural, setNatural] = useState({ width: 0, height: 0 })
  const [zoom, setZoom] = useState(1)
  const drag = useRef<(Point & { readonly left: number; readonly top: number }) | null>(null)
  const wasDragged = useRef(false)
  const [isDragging, setDragging] = useState(false)
  const fit = Math.min(1, room.width / (natural.width || 1), room.height / (natural.height || 1))
  const [width, height] = [natural.width * fit * zoom, natural.height * fit * zoom]

  /** Keeps what is under `point` where it is. */
  const change = (next: number, point?: Point) => {
    const view = viewport.current
    const clamped = Math.min(most, Math.max(1, next))
    const picture = view?.querySelector('img')
    if (view == null || picture == null || clamped === zoom) return
    const bounds = view.getBoundingClientRect()
    const { x, y } = point ?? { x: bounds.left + view.clientWidth / 2, y: bounds.top + view.clientHeight / 2 }
    const before = picture.getBoundingClientRect()
    const [across, down] = [(x - before.left) / before.width, (y - before.top) / before.height]
    flushSync(() => setZoom(clamped))
    const after = picture.getBoundingClientRect()
    view.scrollLeft += after.left + across * after.width - x
    view.scrollTop += after.top + down * after.height - y
  }
  const live = useRef({ zoom, change })
  live.current = { zoom, change }
  const isZoomed = zoom > 1
  useEffect(() => {
    onZoomChange?.(isZoomed)
  }, [isZoomed, onZoomChange])

  useEffect(() => {
    const view = viewport.current
    if (view === null) return
    const resized = new ResizeObserver(() => {
      setRoom({ width: view.clientWidth, height: view.clientHeight })
      setZoom(1)
    })
    resized.observe(view.parentElement!)
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey || event.deltaY === 0) return
      event.preventDefault()
      live.current.change(live.current.zoom * Math.exp(-event.deltaY * (event.deltaMode === 1 ? 16 : 1) * 0.01), { x: event.clientX, y: event.clientY })
    }
    let pinch: { readonly zoom: number; readonly apart: number } | undefined
    const start = ({ touches }: TouchEvent) => {
      if (touches.length === 2) pinch = { zoom: live.current.zoom, apart: between(touches).apart }
    }
    const move = (event: TouchEvent) => {
      if (event.touches.length !== 2 || pinch === undefined) return
      event.preventDefault()
      const { at, apart } = between(event.touches)
      live.current.change((pinch.zoom * apart) / pinch.apart, at)
    }
    view.addEventListener('wheel', wheel, { passive: false })
    view.addEventListener('touchstart', start, { passive: true })
    view.addEventListener('touchmove', move, { passive: false })
    return () => {
      resized.disconnect()
      view.removeEventListener('wheel', wheel)
      view.removeEventListener('touchstart', start)
      view.removeEventListener('touchmove', move)
    }
  }, [])

  return (
    <div className="size-full">
      <div
        ref={viewport}
        data-zoomable
        role="region"
        aria-label={`${name}, picture you can zoom`}
        tabIndex={0}
        className="flex size-full touch-pan-x touch-pan-y overflow-auto overscroll-contain outline-none [scrollbar-width:none]"
        style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in' }}
        onClick={(event) => {
          if (wasDragged.current || event.detail > 1) return
          change(zoom > 1 ? 1 : 2, { x: event.clientX, y: event.clientY })
        }}
        onKeyDown={(event) => {
          if (event.ctrlKey || event.metaKey || event.altKey) return
          const next = { Enter: zoom > 1 ? 1 : 2, ' ': zoom > 1 ? 1 : 2, '+': zoom * 1.5, '=': zoom * 1.5, '-': zoom / 1.5, 0: 1 }[event.key]
          if (next === undefined) return
          event.preventDefault()
          if (!event.repeat) change(next)
        }}
        onPointerDown={(event) => {
          wasDragged.current = false
          if (event.pointerType !== 'mouse' || event.button !== 0 || zoom <= 1) return
          drag.current = { x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop }
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
        }}
        onPointerMove={(event) => {
          const from = drag.current
          if (from === null) return
          if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 4) wasDragged.current = true
          event.currentTarget.scrollLeft = from.left - (event.clientX - from.x)
          event.currentTarget.scrollTop = from.top - (event.clientY - from.y)
        }}
        onLostPointerCapture={() => {
          drag.current = null
          setDragging(false)
        }}
      >
        <img
          src={src}
          alt={name}
          draggable={false}
          onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => setNatural({ width: naturalWidth, height: naturalHeight })}
          className="m-auto max-w-none shrink-0 select-none"
          style={natural.width === 0 ? { maxWidth: '100%', maxHeight: '100%' } : { width, height }}
        />
      </div>
    </div>
  )
}
