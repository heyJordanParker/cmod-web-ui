import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { create } from 'zustand'
import { attachmentHref } from '../../shared/pictures.js'
import { pictureSize } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { Dialog, DialogClose, DialogDescription, DialogPopup, DialogTitle } from './ui/dialog.js'
import { ZoomablePicture } from './zoomable-picture.js'

export type Shown = { readonly id: string; readonly name: string }

const layouts = { carousel: 'One, with the rest under it', scroll: 'Four, scrolls sideways', four: 'First four' } as const
type Settings = { readonly layout: keyof typeof layouts; readonly from: 2 | 4 }

const kept = 'prototype:pictures-2'
const first: Settings = { layout: 'carousel', from: 4 }
export const useSettings = create<Settings>(() => ({ ...first, ...(JSON.parse(localStorage.getItem(kept) ?? '{}') as Partial<Settings>) }))
useSettings.subscribe((now) => localStorage.setItem(kept, JSON.stringify(now)))

/** The pictures of one post, one at a time over the screen, with all of them in a strip below. */
export function PictureViewer({ pictures, at, onMove }: { readonly pictures: readonly Shown[]; readonly at: number | undefined; readonly onMove: (at: number | undefined) => void }) {
  const last = useRef(0)
  if (at !== undefined) last.current = at
  const index = Math.min(last.current, pictures.length - 1)
  const picture = pictures[index]
  const content = useRef<HTMLDivElement>(null)
  const turned = useRef(0)
  const from = useRef<{ readonly x: number; readonly y: number } | undefined>(undefined)
  if (picture === undefined) return null
  const go = (by: number) => {
    const next = index + by
    if (next >= 0 && next < pictures.length) onMove(next)
  }
  const isZoomed = () => {
    const view = content.current?.querySelector('[data-zoomable]')
    return view != null && (view.scrollWidth > view.clientWidth + 1 || view.scrollHeight > view.clientHeight + 1)
  }
  const step = 'absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-popover/90 text-foreground shadow-md hover:bg-accent disabled:opacity-0 max-md:hidden'
  return (
    <Dialog open={at !== undefined} onOpenChange={(open) => !open && onMove(undefined)}>
      <DialogPopup
        variant="media"
        showCloseButton={false}
        bottomStickOnMobile={false}
        initialFocus={() => content.current?.querySelector<HTMLElement>('[data-zoomable]') ?? true}
        onKeyDownCapture={(event) => {
          if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || isZoomed()) return
          event.preventDefault()
          event.stopPropagation()
          go(event.key === 'ArrowLeft' ? -1 : 1)
        }}
        className="fixed inset-3 max-h-none max-w-none overflow-hidden rounded-xl border-border bg-card shadow-2xl md:inset-8"
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border pr-2 pl-4 text-[13px]">
          <DialogTitle className="min-w-0 truncate text-[13px] font-medium">{picture.name}</DialogTitle>
          <DialogDescription className="sr-only">{picture.name}, full size</DialogDescription>
          <span className="flex-1 shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">{pictures.length > 1 && `${index + 1} of ${pictures.length}`}</span>
          <a href={attachmentHref(picture.id)} target="_blank" rel="noreferrer" className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Open in a new tab">
            <ExternalLink className="size-4" />
          </a>
          <DialogClose className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Close">
            <X className="size-4" />
          </DialogClose>
        </div>
        <div
          ref={content}
          className="relative min-h-0 flex-1 p-4 md:px-16 md:py-6"
          onWheel={(event) => {
            const across = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX
            if (event.ctrlKey || isZoomed() || Math.abs(across) < 8 || Math.abs(across) <= Math.abs(event.shiftKey ? 0 : event.deltaY)) return
            // One push of a trackpad is many events, and moves one picture.
            if (event.timeStamp - turned.current > 350) go(across > 0 ? 1 : -1)
            turned.current = event.timeStamp
          }}
          onTouchStart={({ touches }) => (from.current = touches.length === 1 && !isZoomed() ? { x: touches[0]!.clientX, y: touches[0]!.clientY } : undefined)}
          onTouchEnd={({ changedTouches }) => {
            const [start, end] = [from.current, changedTouches[0]]
            from.current = undefined
            if (start === undefined || end === undefined) return
            const [across, down] = [end.clientX - start.x, end.clientY - start.y]
            if (Math.abs(across) > 50 && Math.abs(across) > 2 * Math.abs(down)) go(across < 0 ? 1 : -1)
          }}
        >
          <ZoomablePicture key={picture.id} src={attachmentHref(picture.id)} name={picture.name} />
          {pictures.length > 1 && (
            <>
              <button type="button" aria-label="Previous picture" disabled={index === 0} onClick={() => go(-1)} className={cn(step, 'left-3')}><ChevronLeft className="size-5" /></button>
              <button type="button" aria-label="Next picture" disabled={index === pictures.length - 1} onClick={() => go(1)} className={cn(step, 'right-3')}><ChevronRight className="size-5" /></button>
            </>
          )}
        </div>
        {pictures.length > 1 && (
          <div className="flex shrink-0 overflow-x-auto border-t border-border p-2 [scrollbar-width:none]">
            <div className="mx-auto flex gap-2">
              {pictures.map((each, place) => (
                <button
                  key={each.id}
                  type="button"
                  tabIndex={-1}
                  ref={(row) => { if (place === index) row?.scrollIntoView({ block: 'nearest', inline: 'center' }) }}
                  aria-label={`Show ${each.name}`}
                  aria-current={place === index}
                  onClick={() => onMove(place)}
                  className="size-12 shrink-0 overflow-hidden rounded-md bg-muted opacity-60 hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-foreground/60"
                >
                  <img src={attachmentHref(each.id)} alt="" className="size-full object-cover object-left-top" />
                </button>
              ))}
            </div>
          </div>
        )}
      </DialogPopup>
    </Dialog>
  )
}

function Tile({ picture, onOpen, className, style, fit = 'object-cover object-left-top' }: { readonly picture: Shown; readonly onOpen: () => void; readonly className?: string; readonly style?: CSSProperties | undefined; readonly fit?: string }) {
  const [isDrawn, setDrawn] = useState(false)
  return (
    <button type="button" onClick={onOpen} aria-label={`Open ${picture.name}`} style={style} className={cn('block cursor-zoom-in overflow-hidden rounded-lg bg-muted/50 outline-1 -outline-offset-1 outline-border hover:outline-foreground/30 focus-visible:outline-2 focus-visible:outline-ring', !isDrawn && 'motion-safe:animate-skeleton', className)}>
      <img src={attachmentHref(picture.id)} alt={picture.name} loading="lazy" onLoad={() => setDrawn(true)} onError={() => setDrawn(true)} className={cn('size-full', fit)} />
    </button>
  )
}

/** Lets a mouse wheel, a trackpad, and a drag move a row sideways, and says at which ends more waits. */
function useSideways() {
  const row = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ before: false, after: false })
  useEffect(() => {
    const view = row.current
    if (view === null) return
    const look = () => setMore({ before: view.scrollLeft > 2, after: view.scrollLeft + view.clientWidth < view.scrollWidth - 2 })
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || !event.shiftKey || event.deltaX !== 0) return
      event.preventDefault()
      view.scrollLeft += event.deltaY
    }
    const watcher = new ResizeObserver(look)
    watcher.observe(view)
    look()
    view.addEventListener('scroll', look, { passive: true })
    view.addEventListener('wheel', wheel, { passive: false })
    return () => (watcher.disconnect(), view.removeEventListener('scroll', look), view.removeEventListener('wheel', wheel))
  }, [])
  const page = (by: number) => row.current?.scrollBy({ left: by * row.current.clientWidth, behavior: 'smooth' })
  return { row, more, page }
}

const arrow = 'absolute top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-md backdrop-blur-sm transition-opacity hover:bg-black/85 focus-visible:opacity-100 disabled:pointer-events-none disabled:opacity-0! pointer-fine:opacity-0 pointer-fine:group-hover/pictures:opacity-100 pointer-coarse:hidden'

function Arrows({ hasBefore, hasAfter, go }: { readonly hasBefore: boolean; readonly hasAfter: boolean; readonly go: (by: -1 | 1) => void }) {
  return (
    <>
      <button type="button" tabIndex={-1} aria-label="Previous picture" disabled={!hasBefore} onClick={() => go(-1)} className={cn(arrow, 'left-2')}><ChevronLeft className="size-4.5" /></button>
      <button type="button" tabIndex={-1} aria-label="Next picture" disabled={!hasAfter} onClick={() => go(1)} className={cn(arrow, 'right-2')}><ChevronRight className="size-4.5" /></button>
    </>
  )
}

const frame = 'relative w-[480px] max-w-full overflow-hidden rounded-xl border border-border bg-card'

/** Moves with the arrow keys while the focus is in the row. */
const withArrows = (go: (by: -1 | 1) => void) => (event: KeyboardEvent) => {
  if ((event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') || event.metaKey || event.altKey || event.ctrlKey) return
  event.preventDefault()
  event.stopPropagation()
  go(event.key === 'ArrowLeft' ? -1 : 1)
}

/** One picture at a time, which slides, over a strip of all of them. */
function Carousel({ pictures, onOpen }: { readonly pictures: readonly Shown[]; readonly onOpen: (at: number) => void }) {
  const slides = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const show = (next: number, behavior: ScrollBehavior = 'smooth') => {
    const view = slides.current
    if (view !== null && next >= 0 && next < pictures.length) view.scrollTo({ left: next * view.clientWidth, behavior })
  }
  useEffect(() => {
    const [row, thumb] = [strip.current, strip.current?.children[at] as HTMLElement | undefined]
    if (row != null && thumb !== undefined) row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' })
  }, [at])
  return (
    <div role="group" aria-label={`${pictures.length} pictures`} className={cn(frame, 'group/pictures')} onKeyDown={withArrows((by) => show(at + by))}>
      <div className="relative">
        <div ref={slides} tabIndex={0} aria-label={`Picture ${at + 1} of ${pictures.length}`} onScroll={({ currentTarget: view }) => setAt(Math.round(view.scrollLeft / view.clientWidth))} onKeyDown={(event) => event.key === 'Enter' && event.target === event.currentTarget && (event.preventDefault(), event.stopPropagation(), onOpen(at))} className="flex aspect-[16/10] snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [scrollbar-width:none]">
          {pictures.map((picture, index) => (
            <button key={picture.id} type="button" tabIndex={-1} onClick={() => onOpen(index)} aria-label={`Open ${picture.name}`} className="flex size-full shrink-0 cursor-zoom-in snap-center snap-always items-center justify-center p-3">
              <img src={attachmentHref(picture.id)} alt={picture.name} loading="lazy" draggable={false} className="max-h-full max-w-full rounded-md object-contain" />
            </button>
          ))}
        </div>
        <Arrows hasBefore={at > 0} hasAfter={at < pictures.length - 1} go={(by) => show(at + by)} />
        <span className="pointer-events-none absolute right-2 bottom-2 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums backdrop-blur-sm">{at + 1} / {pictures.length}</span>
      </div>
      <div ref={strip} className="relative flex gap-1.5 overflow-x-auto overscroll-x-contain border-t border-border p-2 [scrollbar-width:none]">
        {pictures.map((picture, index) => (
          <button key={picture.id} type="button" tabIndex={-1} aria-label={`Show ${picture.name}`} aria-current={index === at} onClick={() => show(index)} className="h-10 w-14 shrink-0 overflow-hidden rounded-md opacity-45 outline-1 -outline-offset-1 outline-border transition-opacity hover:opacity-80 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-foreground/60">
            <img src={attachmentHref(picture.id)} alt="" draggable={false} className="size-full object-cover object-left-top" />
          </button>
        ))}
      </div>
    </div>
  )
}

/** Two rows of pictures, four in view, which scroll sideways to the rest. */
function Sideways({ pictures, onOpen }: { readonly pictures: readonly Shown[]; readonly onOpen: (at: number) => void }) {
  const { row, more, page } = useSideways()
  return (
    <div role="group" aria-label={`${pictures.length} pictures`} className="group/pictures relative w-[480px] max-w-full" onKeyDown={withArrows(page)}>
      <div
        ref={row}
        tabIndex={0}
        aria-label={`${pictures.length} pictures, side by side`}
        className="grid snap-x snap-mandatory auto-cols-[calc((100%-0.375rem)/2.15)] grid-flow-col grid-rows-2 gap-1.5 overflow-x-auto overscroll-x-contain rounded-xl outline-none [scrollbar-width:none]"
        style={{ maskImage: `linear-gradient(to right, ${more.before ? 'transparent, #000 2rem' : '#000 0'}, ${more.after ? '#000 calc(100% - 2rem), transparent' : '#000 100%'})` }}
      >
        {pictures.map((picture, index) => <Tile key={picture.id} picture={picture} onOpen={() => onOpen(index)} className="aspect-[4/3] w-full snap-start" />)}
      </div>
      <Arrows hasBefore={more.before} hasAfter={more.after} go={page} />
      <span className="mt-1.5 block text-xs text-muted-foreground tabular-nums">{pictures.length} pictures</span>
    </div>
  )
}

/** Several pictures of one post, in the order they were added. */
export function Pictures({ pictures }: { readonly pictures: readonly Shown[] }) {
  const [at, setAt] = useState<number>()
  const { layout } = useSettings()
  return (
    <>
      {layout === 'carousel' ? (
        <Carousel pictures={pictures} onOpen={setAt} />
      ) : layout === 'scroll' ? (
        <Sideways pictures={pictures} onOpen={setAt} />
      ) : (
        <div className="relative grid w-[480px] max-w-full grid-cols-2 gap-1.5 overflow-hidden rounded-xl">
          {pictures.slice(0, 4).map((picture, index) => <Tile key={picture.id} picture={picture} onOpen={() => setAt(index)} className="aspect-[4/3]" />)}
          {pictures.length > 4 && <button type="button" onClick={() => setAt(4)} className="absolute right-2 bottom-2 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/85">{pictures.length - 4} more</button>}
        </div>
      )}
      <PictureViewer pictures={pictures} at={at} onMove={setAt} />
    </>
  )
}

const choices = [
  { key: 'layout', label: 'Pictures', values: Object.entries(layouts) },
  { key: 'from', label: 'From', values: [['2', '2 pictures'], ['4', '4 pictures']] },
] as const

/** The prototype's own controls. */
export function PrototypeControls() {
  const now = useSettings()
  const [isCopied, setCopied] = useState(false)
  useEffect(() => setCopied(false), [now])
  return (
    <div className="fixed bottom-16 left-3 z-40 flex flex-wrap items-center justify-end gap-3 rounded-lg max-md:top-14 max-md:right-2 max-md:bottom-auto max-md:left-auto max-md:max-w-[calc(100vw-1rem)] max-md:gap-1.5 bg-popover px-3 py-1.5 text-xs text-muted-foreground shadow-lg ring-1 ring-border">
      {choices.map(({ key, label, values }) => (
        <label key={key} className="flex items-center gap-1.5">
          <span className="max-md:sr-only">{label}</span>
          <select value={String(now[key])} onChange={({ target }) => useSettings.setState({ [key]: key === 'from' ? Number(target.value) : target.value })} className="rounded-md bg-accent px-1.5 py-1 text-foreground">
            {values.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      ))}
      <button type="button" className="rounded-md px-1.5 py-1 text-foreground hover:bg-accent" onClick={() => void navigator.clipboard.writeText(`Pictures: ${layouts[now.layout]}, from ${now.from} pictures`).then(() => setCopied(true))}>{isCopied ? 'Copied' : 'Copy'}</button>
    </div>
  )
}
