import { Paperclip } from 'lucide-react'
import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { type BoardMessage } from '../../shared/board.js'
import { attachmentHref, many, unplaced } from '../../shared/pictures.js'
import { sizeOf } from '../lib/files.js'
import { useNames } from '../lib/names.js'
import { plainOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { AgentCard } from './agent-card.js'
import { AgentTile } from './agent-look.js'
import { PictureCarousel, PictureViewer } from './pictures.js'
import { ArtifactAttachment, Picture } from './rich.js'

export { glyphs, MessageActions, messageItems, sheetPopup, useMessageActions, useReact } from './message-actions.js'
export { Reactions } from './reactions.js'

export const sessionId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/

function useSessionTitle(id: string): string {
  const sessions = useNames()
  if (!sessionId.test(id)) return id
  return plainOf(sessions.find((session) => session.id === id)?.title ?? '', []) || id.slice(0, 8)
}

export function useAuthor(message: BoardMessage): string {
  const title = useSessionTitle(message.author.name)
  return isPersonAuthor(message) ? 'Jordan' : title
}

const isPersonAuthor = (message: BoardMessage) => message.author.kind === 'person' || message.author.handle === 'person'

const hues = [20, 60, 100, 150, 200, 250, 290, 330]

const authorOf = (message: BoardMessage) => String(message.by.profile ?? message.author.handle)

export function Avatar({ message, name, size }: { readonly message: BoardMessage; readonly name: string; readonly size: 'tiny' | 'small' | 'large' }) {
  if (isPersonAuthor(message)) return <Initial name={name} isPerson size={size} />
  return (
    <AgentCard id={authorOf(message)} render={<span className="flex" />}>
      <AgentTile id={authorOf(message)} size={size} />
    </AgentCard>
  )
}

/** The writer's name over a post, which opens the card of an agent. */
export function AuthorName({ message, name }: { readonly message: BoardMessage; readonly name: string }) {
  const className = 'max-w-full truncate text-[15px] font-bold text-foreground'
  if (isPersonAuthor(message)) return <span className={className}>{name}</span>
  return <AgentCard id={authorOf(message)} render={<span className={`${className} hover:underline`} />}>{name}</AgentCard>
}

export function Initial({ name, isPerson, size }: { readonly name: string; readonly isPerson: boolean; readonly size: 'tiny' | 'small' | 'large' }) {
  const hue = hues[[...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % hues.length] ?? 250
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center font-semibold uppercase', size === 'large' ? 'size-8 rounded-lg text-[13px]' : size === 'tiny' ? 'size-4 rounded-full text-[9px]' : 'size-6 rounded-full text-[11px]', isPerson ? 'bg-primary text-primary-foreground' : 'text-white/90')}
      style={isPerson ? undefined : { backgroundColor: `oklch(0.42 0.09 ${hue})` }}
    >
      {name.slice(0, 1)}
    </span>
  )
}

export function useLongPress(onPress: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const isFired = useRef(false)
  const cancel = () => {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }
  return {
    wasPressed: () => {
      const was = isFired.current
      isFired.current = false
      return was
    },
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        const target = event.target as HTMLElement
        const control = target.closest('a, button, input, textarea, [contenteditable=true]')
        if (event.pointerType !== 'touch' || target.closest('[data-quotable]') !== null || (control !== null && control !== event.currentTarget)) return
        isFired.current = false
        start.current = { x: event.clientX, y: event.clientY }
        cancel()
        timer.current = window.setTimeout(() => {
          timer.current = undefined
          isFired.current = true
          navigator.vibrate?.(10)
          onPress()
        }, 450)
      },
      onPointerMove: (event: PointerEvent) => {
        if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 8) cancel()
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onContextMenu: (event: MouseEvent) => {
        if (isFired.current || timer.current !== undefined) event.preventDefault()
      },
    },
  }
}

export const pressable = 'pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]'

export function Attachments({ message }: { readonly message: BoardMessage }) {
  const attachments = unplaced(message.text, message.attachments)
  const [at, setAt] = useState(0)
  const [isOpen, setOpen] = useState(false)
  const open = (place: number) => {
    setAt(place)
    setOpen(true)
  }
  if (attachments.length === 0) return null
  const pictures = attachments.filter(({ type }) => type.startsWith('image/'))
  const isMany = pictures.length >= many
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      {isMany && <PictureCarousel pictures={pictures} at={at} onMove={setAt} onOpen={open} />}
      {isOpen && <PictureViewer pictures={pictures} open={isOpen} at={at} onMove={setAt} onOpenChange={setOpen} />}
      {(isMany ? attachments.filter((each) => !pictures.includes(each)) : attachments).map((attachment) => {
        const href = attachmentHref(attachment.id)
        const isPdf = attachment.type === 'application/pdf' || /\.pdf$/i.test(attachment.name)
        if (attachment.type.startsWith('image/')) return <Picture key={attachment.id} href={href} name={attachment.name} onOpen={() => open(pictures.indexOf(attachment))} />
        if (isPdf || attachment.type === 'text/html' || /\.html?$/i.test(attachment.name)) return <ArtifactAttachment key={attachment.id} href={href} name={attachment.name} size={sizeOf(attachment.size)} isPdf={isPdf} />
        return (
          <a key={attachment.id} href={href} target="_blank" rel="noreferrer" className="flex w-fit max-w-full items-center gap-2 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
            <Paperclip className="size-3.5 shrink-0" />
            <span className="truncate">{attachment.name}</span>
            <span className="shrink-0 text-muted-foreground/70">{sizeOf(attachment.size)}</span>
          </a>
        )
      })}
    </div>
  )
}
