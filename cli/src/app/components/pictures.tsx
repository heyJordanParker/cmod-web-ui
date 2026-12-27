import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { create } from 'zustand'
import { attachmentHref } from '../../shared/pictures.js'
import { pictureSize } from '../lib/query.js'
import { cn } from '../lib/utils.js'
import { Dialog, DialogClose, DialogDescription, DialogPopup, DialogTitle } from './ui/dialog.js'
import { ZoomablePicture } from './zoomable-picture.js'

export type Shown = { readonly id: string; readonly name: string }

const layouts = { four: 'First four', grid: 'Two columns', rows: 'Small, whole' } as const
const heights = { small: 72, medium: 104, large: 152 } as const
type Settings = { readonly layout: keyof typeof layouts; readonly size: keyof typeof heights; readonly from: 2 | 4 }

const kept = 'prototype:pictures'
const first: Settings = { layout: 'four', size: 'small', from: 4 }
export const useSettings = create<Settings>(() => ({ ...first, ...(JSON.parse(localStorage.getItem(kept) ?? '{}') as Partial<Settings>) }))
useSettings.subscribe((now) => localStorage.setItem(kept, JSON.stringify(now)))

/** The pictures of one post, one at a time over the screen, with all of them in a strip below. */
export function PictureViewer({ pictures, at, onMove }: { readonly pictures: readonly Shown[]; readonly at: number | undefined; readonly onMove: (at: number | undefined) => void }) {
  const last = useRef(0)
  if (at !== undefined) last.current = at
  const index = Math.min(last.current, pictures.length - 1)
  const picture = pictures[index]
  const content = useRef<HTMLDivElement>(null)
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
                  className="size-12 shrink-0 overflow-hidden rounded-md bg-muted opacity-60 hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-primary"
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

/** Several pictures of one post, small, in the order they were added. */
export function Pictures({ pictures }: { readonly pictures: readonly Shown[] }) {
  const [at, setAt] = useState<number>()
  const { layout, size } = useSettings()
  const height = heights[size]
  return (
    <>
      {layout === 'rows' ? (
        <div className="flex max-w-3xl flex-wrap gap-2">
          {pictures.map((picture, index) => {
            const natural = pictureSize(attachmentHref(picture.id))
            const ratio = natural === undefined ? 4 / 3 : natural.width / natural.height
            return <Tile key={picture.id} picture={picture} onOpen={() => setAt(index)} fit="object-contain" className="max-w-full" style={{ height, width: Math.round(Math.min(Math.max(height * ratio, height * 0.6), height * 2.4)) }} />
          })}
        </div>
      ) : layout === 'grid' ? (
        <div className="grid w-80 max-w-full grid-cols-2 gap-2">
          {pictures.map((picture, index) => <Tile key={picture.id} picture={picture} onOpen={() => setAt(index)} className="aspect-[4/3]" />)}
        </div>
      ) : (
        <div className="relative grid w-[480px] max-w-full grid-cols-2 gap-1">
          {pictures.slice(0, 4).map((picture, index) => <Tile key={picture.id} picture={picture} onOpen={() => setAt(index)} className="aspect-[4/3]" />)}
          {pictures.length > 4 && <button type="button" onClick={() => setAt(4)} className="absolute right-2 bottom-2 h-6 rounded-md bg-popover px-2 text-xs font-medium text-foreground shadow-md hover:bg-accent">{pictures.length - 4} more</button>}
        </div>
      )}
      <PictureViewer pictures={pictures} at={at} onMove={setAt} />
    </>
  )
}

const choices = [
  { key: 'layout', label: 'Pictures', values: Object.entries(layouts) },
  { key: 'size', label: 'Size', values: [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']] },
  { key: 'from', label: 'From', values: [['2', '2 pictures'], ['4', '4 pictures']] },
] as const

/** The prototype's own controls. */
export function PrototypeControls() {
  const now = useSettings()
  const [isCopied, setCopied] = useState(false)
  useEffect(() => setCopied(false), [now])
  return (
    <div className="fixed bottom-16 left-3 z-40 flex flex-wrap items-center justify-end gap-3 rounded-lg max-md:top-14 max-md:right-2 max-md:bottom-auto max-md:left-auto max-md:max-w-[calc(100vw-1rem)] max-md:gap-1.5 bg-popover px-3 py-1.5 text-xs text-muted-foreground shadow-lg ring-1 ring-border">
      {choices.map(({ key, label, values }) => key === 'size' && now.layout !== 'rows' ? null : (
        <label key={key} className="flex items-center gap-1.5">
          <span className="max-md:sr-only">{label}</span>
          <select value={String(now[key])} onChange={({ target }) => useSettings.setState({ [key]: key === 'from' ? Number(target.value) : target.value })} className="rounded-md bg-accent px-1.5 py-1 text-foreground">
            {values.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      ))}
      <button type="button" className="rounded-md px-1.5 py-1 text-foreground hover:bg-accent" onClick={() => void navigator.clipboard.writeText(`Pictures: ${layouts[now.layout]}${now.layout === 'rows' ? `, ${now.size}` : ''}, from ${now.from} pictures`).then(() => setCopied(true))}>{isCopied ? 'Copied' : 'Copy'}</button>
    </div>
  )
}
