import { Bot, FolderGit2, Hash, MessageSquareText, SquareSlash, Tag as TagIcon, User } from 'lucide-react'
import { memo, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from 'zustand'
import { matchIn } from '../../shared/known.js'
import type { TagKind } from '../../shared/mentions.js'
import type { Box, Knows } from '../editor/types.js'
import { cn } from '../lib/utils.js'
import { AgentTile } from './agent-look.js'
import { pressOverBox } from '../lib/press.js'

const icons: Readonly<Record<TagKind, ReactNode>> = {
  agent: <Bot className="size-4" />,
  project: <FolderGit2 className="size-4" />,
  channel: <Hash className="size-4" />,
  thread: <MessageSquareText className="size-4" />,
  time: null,
  person: <User className="size-4" />,
  skill: <SquareSlash className="size-4" />,
  label: <TagIcon className="size-4" />,
}

export function Underlined({ label, query }: { readonly label: string; readonly query: string }) {
  const range = matchIn(label, query)
  if (range === undefined) return <>{label}</>
  return (
    <>
      {label.slice(0, range[0])}
      <span className="underline decoration-muted-foreground/70 underline-offset-2">{label.slice(...range)}</span>
      {label.slice(range[1])}
    </>
  )
}

const edge = 8
const gap = 6
/** Three suggestions, the least a list above the box shows. */
const least = 144

/** The list stands above the whole box, so it covers none of the text, with the first choice at its bottom. A box too near the top has it underneath, in the same order. It is drawn after the letter that changed it, so no letter waits for it. */
export const SuggestionList = memo(function SuggestionList({ box, knows }: { readonly box: Box; readonly knows: Knows }) {
  const id = useId()
  const now = useStore(box.look, ({ list, isFocused }) => (isFocused ? list : null))
  /** What the list held last stays in it while it closes, then unmounts so closed choices hold no DOM. */
  const [last, setLast] = useState(now)
  if (now !== null && now !== last) setLast(now)
  useEffect(() => {
    if (now !== null || last === null) return
    const timer = window.setTimeout(() => setLast(null), 200)
    return () => window.clearTimeout(timer)
  }, [now, last])
  const listed = useDeferredValue(last)
  const choices = useMemo(() => (listed === null ? [] : box.rowsOf(listed)), [box, listed, knows])
  const isOpen = now !== null && choices.length > 0
  const picked = Math.min(now?.picked ?? 0, Math.max(choices.length - 1, 0))
  const query = listed?.query ?? ''
  const editor = box.editor
  const shell = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const element = shell.current
    const box = editor.view.dom.closest('[data-message-card]')
    if (!isOpen || element === null || box === null) return
    const place = () => {
      const card = box.getBoundingClientRect()
      const view = window.visualViewport
      const [top, tall] = [view?.offsetTop ?? 0, view?.height ?? innerHeight]
      const frame = element.offsetHeight - (list.current?.parentElement?.offsetHeight ?? 0)
      const above = card.top - top - parseFloat(getComputedStyle(element).scrollMarginTop) - gap - edge - frame
      const below = top + tall - card.bottom - gap - edge - frame
      const wanted = list.current?.scrollHeight ?? 0
      const isUnder = above < Math.min(wanted, least) && below > above
      element.style.width = `${card.width}px`
      element.style.setProperty('--most', `${Math.min(384, isUnder ? below : above)}px`)
      element.style.translate = isUnder ? `${card.left}px ${card.bottom + gap}px` : `${card.left}px calc(${card.top - gap}px - 100%)`
      setHeight(wanted)
    }
    place()
    const resized = new ResizeObserver(() => {
      editor.commands.scrollIntoView()
      place()
    })
    resized.observe(box)
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    window.addEventListener('scroll', place, true)
    return () => {
      resized.disconnect()
      window.visualViewport?.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('scroll', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [editor, isOpen, query, choices])
  useEffect(() => {
    if (isOpen) list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [isOpen, picked, choices])
  useLayoutEffect(() => {
    const { dom } = editor.view
    dom.setAttribute('aria-expanded', String(isOpen))
    dom.setAttribute('aria-controls', id)
    if (isOpen) dom.setAttribute('aria-activedescendant', `${id}-${picked}`)
    else dom.removeAttribute('aria-activedescendant')
  }, [editor, id, isOpen, picked])
  const groups = [...new Set(choices.map((choice) => choice.group))].map((group) => ({ group, rows: choices.flatMap((choice, index) => (choice.group === group ? [{ choice, index }] : [])) }))
  return createPortal(
    <div ref={shell} data-open={isOpen} className="suggestion-list" aria-hidden={!isOpen}>
      <div className="suggestion-list-card">
        <div className="suggestion-list-clip" style={{ height }}>
          <div ref={list} id={id} role="listbox" aria-label="Suggestions" className="suggestion-list-rows">
            {groups.map(({ group, rows }) => (
              <div key={group} role="group" aria-label={group} className="suggestion-list-group">
                <div aria-hidden className="suggestion-list-heading px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted-foreground/80">
                  {group}
                </div>
                {rows.map(({ choice, index }) => (
                  <div key={`${choice.kind}:${choice.id}`} role="presentation" className="suggestion-list-row" style={{ '--i': Math.min(index, 6) } as React.CSSProperties}>
                    <div
                      id={`${id}-${index}`}
                      role="option"
                      data-kind={choice.kind}
                      aria-selected={index === picked}
                      {...pressOverBox()}
                      onPointerMove={() => index !== picked && box.point(index)}
                      onClick={() => box.pick(choice)}
                      className={cn('flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition-colors duration-100', index === picked && 'bg-accent')}
                    >
                      <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground/8 text-foreground/75">
                        {choice.kind === 'agent' ? <AgentTile id={choice.id} size="small" className="size-7" /> : icons[choice.kind]}
                        {choice.isWorking === true && <span aria-label="Working" className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-popover bg-working" />}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          <Underlined label={choice.label} query={query} />
                        </span>
                        {choice.detail !== '' && <span className="truncate text-xs text-muted-foreground">{choice.detail}</span>}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {isOpen ? `${choices.length} found. Up and down move, Enter picks.` : ''}
      </span>
    </div>,
    document.body,
  )
})
