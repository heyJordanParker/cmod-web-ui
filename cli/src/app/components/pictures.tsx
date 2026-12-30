import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { attachmentHref } from '../../shared/pictures.js'
import { acrossOf, pushOf } from '../../shared/row-step.js'
import { cn } from '../lib/utils.js'
import { Dialog, DialogClose, DialogDescription, DialogPopup, DialogTitle } from './ui/dialog.js'
import { ZoomablePicture } from './zoomable-picture.js'

type Shown = { readonly id: string; readonly name: string }

/** The pictures of one post, one at a time over the screen, with all of them in a strip below. */
export function PictureViewer({ pictures, open, at, onMove, onOpenChange }: { readonly pictures: readonly Shown[]; readonly open: boolean; readonly at: number; readonly onMove: (at: number) => void; readonly onOpenChange: (open: boolean) => void }) {
  const index = Math.min(at, pictures.length - 1)
  const picture = pictures[index]
  const content = useRef<HTMLDivElement>(null)
  const isZoomed = useRef(false)
  const turned = useRef(0)
  const from = useRef<{ readonly x: number; readonly y: number } | undefined>(undefined)
  if (picture === undefined) return null
  const go = (by: number) => {
    const next = index + by
    if (next >= 0 && next < pictures.length) onMove(next)
  }
  const step = 'absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-popover/90 text-foreground shadow-md hover:bg-accent disabled:opacity-0 max-md:hidden'
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        variant="media"
        showCloseButton={false}
        bottomStickOnMobile={false}
        initialFocus={() => content.current?.querySelector<HTMLElement>('[data-zoomable]') ?? true}
        onKeyDownCapture={(event) => {
          const step = acrossOf(event)
          if (step === 0 || isZoomed.current) return
          event.preventDefault()
          event.stopPropagation()
          go(step)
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
            const step = pushOf(event)
            if (step === 0 || isZoomed.current) return
            // One push of a trackpad is many events, and moves one picture.
            if (event.timeStamp - turned.current > 350) go(step)
            turned.current = event.timeStamp
          }}
          onTouchStart={({ touches }) => (from.current = touches.length === 1 && !isZoomed.current ? { x: touches[0]!.clientX, y: touches[0]!.clientY } : undefined)}
          onTouchEnd={({ changedTouches }) => {
            const [start, end] = [from.current, changedTouches[0]]
            from.current = undefined
            if (start === undefined || end === undefined) return
            const [across, down] = [end.clientX - start.x, end.clientY - start.y]
            if (Math.abs(across) > 50 && Math.abs(across) > 2 * Math.abs(down)) go(across < 0 ? 1 : -1)
          }}
        >
          <ZoomablePicture key={picture.id} src={attachmentHref(picture.id)} name={picture.name} onZoomChange={(zoomed) => (isZoomed.current = zoomed)} />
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

const arrow = 'absolute top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-md backdrop-blur-sm transition-opacity hover:bg-black/85 focus-visible:opacity-100 disabled:pointer-events-none disabled:opacity-0! pointer-fine:opacity-0 pointer-fine:group-hover/pictures:opacity-100 pointer-coarse:hidden'

function Arrows({ hasBefore, hasAfter, go }: { readonly hasBefore: boolean; readonly hasAfter: boolean; readonly go: (by: -1 | 1) => void }) {
  return (
    <>
      <button type="button" tabIndex={-1} aria-label="Previous picture" disabled={!hasBefore} onClick={() => go(-1)} className={cn(arrow, 'left-2')}><ChevronLeft className="size-4.5" /></button>
      <button type="button" tabIndex={-1} aria-label="Next picture" disabled={!hasAfter} onClick={() => go(1)} className={cn(arrow, 'right-2')}><ChevronRight className="size-4.5" /></button>
    </>
  )
}

/** One picture at a time, which slides, over a strip of all of them. */
export function PictureCarousel({ pictures, at, onMove, onOpen }: { readonly pictures: readonly Shown[]; readonly at: number; readonly onMove: (at: number) => void; readonly onOpen: (at: number) => void }) {
  const slides = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const show = (next: number) => {
    const view = slides.current
    if (view !== null && next >= 0 && next < pictures.length) view.scrollTo({ left: next * view.clientWidth, behavior: 'smooth' })
  }
  // The place follows the slides as they scroll, so only a move made elsewhere, as over the screen, scrolls them.
  useEffect(() => {
    const view = slides.current
    if (view !== null && view.clientWidth > 0 && Math.round(view.scrollLeft / view.clientWidth) !== at) view.scrollTo({ left: at * view.clientWidth, behavior: 'instant' })
  }, [at])
  useEffect(() => {
    const [row, thumb] = [strip.current, strip.current?.children[at] as HTMLElement | undefined]
    if (row != null && thumb !== undefined) row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' })
  }, [at])
  return (
    <div
      role="group"
      aria-label={`${pictures.length} pictures`}
      className="group/pictures w-[480px] max-w-full"
      onKeyDown={(event) => {
        const step = acrossOf(event)
        if (step === 0) return
        event.preventDefault()
        event.stopPropagation()
        show(at + step)
      }}
    >
      <div className="relative overflow-hidden rounded-xl bg-foreground/4">
        <div ref={slides} tabIndex={0} aria-label={`Picture ${at + 1} of ${pictures.length}`} onScroll={({ currentTarget: view }) => view.clientWidth > 0 && onMove(Math.round(view.scrollLeft / view.clientWidth))} onKeyDown={(event) => event.key === 'Enter' && event.target === event.currentTarget && (event.preventDefault(), event.stopPropagation(), onOpen(at))} className="flex aspect-[16/10] snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [scrollbar-width:none]">
          {pictures.map((picture, index) => (
            <button key={picture.id} type="button" tabIndex={-1} onClick={() => onOpen(index)} aria-label={`Open ${picture.name}`} className="flex size-full shrink-0 cursor-zoom-in snap-center snap-always items-center justify-center">
              <img src={attachmentHref(picture.id)} alt={picture.name} loading="lazy" draggable={false} className="size-full object-contain" />
            </button>
          ))}
        </div>
        <Arrows hasBefore={at > 0} hasAfter={at < pictures.length - 1} go={(by) => show(at + by)} />
      </div>
      <div ref={strip} className="relative mt-1.5 flex gap-1.5 overflow-x-auto overscroll-x-contain rounded-lg [scrollbar-width:none]">
        {pictures.map((picture, index) => (
          <button key={picture.id} type="button" tabIndex={-1} aria-label={`Show ${picture.name}`} aria-current={index === at} onClick={() => show(index)} className="h-11 w-[4.25rem] shrink-0 overflow-hidden rounded-lg opacity-40 transition-opacity hover:opacity-75 aria-[current=true]:opacity-100">
            <img src={attachmentHref(picture.id)} alt="" loading="lazy" draggable={false} className="size-full object-cover object-left-top" />
          </button>
        ))}
      </div>
      <span className="mt-1.5 block text-xs text-muted-foreground tabular-nums">{at + 1} of {pictures.length} pictures</span>
    </div>
  )
}
