import { useQuery } from '@tanstack/react-query'
import type { Element } from 'hast'
import { createContext, Fragment, useContext, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { BoardMessage, BoardThread } from '../../shared/board.js'
import { PostFiles } from '../lib/files.js'
import { queries, queryClient } from '../lib/query.js'
import { linesOfQuote, postOfQuote, type Lines } from '../lib/quoted.js'
import { quotedIn, saidIn, withoutFrontMatter } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { LinkOrigin } from './file-preview.js'
import { useBoardPress } from './label.js'
import { Markdown } from './markdown.js'
import { useMentionables, useOpenReference } from './mention.js'
import { Attachments, Avatar, useAuthor } from './post.js'
import { PlaceProvider, PressProvider } from './press.js'
import { Age, TimeLabel } from './time.js'
import { X } from 'lucide-react'
import { channelLabel } from '../../shared/direct.js'

/** The post whose text is drawn, for the quotes in it. */
const QuotingContext = createContext<BoardMessage | null>(null)

export const Quoting = QuotingContext.Provider

const nothing = { parts: [], named: undefined }

/** The post a quote repeats, with the lines it takes from it, or no lines when it is the whole post. */
function useQuoted(quote: Element | undefined): { readonly post: BoardMessage; readonly lines: readonly Lines[] | undefined } | undefined {
  const quoting = useContext(QuotingContext)
  const quoted = useMemo(() => (quote === undefined || quoting === null ? nothing : quotedIn(quote)), [quote, quoting])
  const id = useMemo(() => {
    if (quoting === null) return undefined
    const thread = queryClient.getQueryData<BoardThread>(['board', 'thread', quoting.re ?? quoting.id])
    return postOfQuote(quoted, quoting, thread === undefined ? [] : [thread.message, ...thread.replies])
  }, [quoted, quoting])
  const post = useQuery({ ...queries.post(id ?? ''), enabled: id !== undefined }).data?.post
  return useMemo(() => {
    if (post === undefined || post.deleted) return undefined
    if (quoted.parts.length === 0) return { post, lines: undefined }
    const lines = post.author.kind !== 'person' ? undefined : linesOfQuote(post, quoted.parts)
    return lines === undefined ? undefined : { post, lines }
  }, [post, quoted])
}

export function PostQuote({ quote, children }: { readonly quote: Element | undefined; readonly children: ReactNode }) {
  const quoted = useQuoted(quote)
  if (quoted === undefined) return <blockquote>{children}</blockquote>
  return quoted.lines === undefined ? <WholePost post={quoted.post} /> : <Quote post={quoted.post} lines={quoted.lines} />
}

/** Who wrote a quoted post and when. A press on it goes there. */
function Source({ post }: { readonly post: BoardMessage }) {
  const author = useAuthor(post)
  const open = useOpenReference()
  return (
    <button type="button" onClick={() => open(post.id)} className="hover:text-foreground hover:underline">
      {author} · <Age at={post.createdAt} />
    </button>
  )
}

/** How much of a message its card shows before "Show more". `--message-lines` stands in the stylesheet, for each place a card is in. */
const folded = 'calc(var(--message-lines) * 1.46668em)'

/** A whole message inside another one: who wrote it, where, and when, over what it says. What a person answers in it goes to the original. */
export function WholePost({ post, onRemove, isShort = false }: { readonly post: BoardMessage; readonly onRemove?: (() => void) | undefined; /** Whether it is one line of its words until it is opened. */ readonly isShort?: boolean }) {
  const names = useMentionables()
  const place = useMemo(() => ({ post: post.id }), [post.id])
  const press = useBoardPress(post, post.thread)
  const author = useAuthor(post)
  const open = useOpenReference()
  const body = useRef<HTMLDivElement>(null)
  const [isWhole, setWhole] = useState(false)
  const [isLonger, setLonger] = useState(false)
  const most = isWhole ? undefined : folded
  useLayoutEffect(() => {
    const at = body.current
    if (at === null) return
    const measure = () => setLonger(at.scrollHeight > at.clientHeight + 4)
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(at)
    if (at.firstElementChild !== null) watcher.observe(at.firstElementChild)
    return () => watcher.disconnect()
  }, [most, post])
  const more = (
    <button type="button" aria-expanded={isWhole} onClick={() => setWhole(!isWhole)} className="text-[13px] font-medium whitespace-nowrap text-primary select-none hover:underline">
      {isWhole ? 'Show less' : 'Show more'}
    </button>
  )
  return (
    <div className="message-card group/card">
      <div className="flex items-center gap-1.5 text-[14px] text-muted-foreground select-none">
        <Avatar message={post} name={author} size="small" />
        <button type="button" onClick={() => open(post.id)} className="ml-1 truncate font-medium text-foreground hover:underline">{author}</button>
        <button type="button" onClick={() => open(post.id)} className="min-w-0 truncate font-medium text-foreground hover:underline">
          <span className="font-normal text-muted-foreground">in </span>
          {channelLabel(post.channel).replace(/^#/, '')}</button>
        <TimeLabel at={post.createdAt} className="ml-0.5 shrink-0" />
        {isShort && isWhole && <span className="ml-auto">{more}</span>}
        {onRemove !== undefined && (
          <button type="button" aria-label="Take out the message" onClick={onRemove} className={cn('-my-1 -mr-1 rounded-md p-1 hover:bg-accent hover:text-foreground focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-coarse:p-2', !(isShort && isWhole) && 'ml-auto')}>
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {isShort && !isWhole ? (
        <button type="button" aria-expanded={false} onClick={() => setWhole(true)} className="block w-full truncate text-left text-[15px] leading-[1.46668]">
          {saidIn(post.text, names, post.references)}
        </button>
      ) : (
        <PressProvider value={press}>
          <PlaceProvider value={place}>
            <LinkOrigin value={{ session: post.author.handle }}>
              <div ref={body} className="mt-1.5 overflow-hidden text-[15px] leading-[1.46668]" style={most === undefined ? undefined : { maxHeight: most, ...(isLonger ? { maskImage: 'linear-gradient(#000 calc(100% - 2.5em), transparent)' } : {}) }}>
                <div>
                  <PostFiles value={post.attachments}>
                    <QuotingContext value={null}>
                      <Markdown text={withoutFrontMatter(post.text)} from={post} />
                    </QuotingContext>
                  </PostFiles>
                  <Attachments message={post} />
                </div>
              </div>
            </LinkOrigin>
          </PlaceProvider>
        </PressProvider>
      )}
      {!isShort && (isLonger || isWhole) && <div className="mt-1.5">{more}</div>}
    </div>
  )
}

/** The post a person forwards, which its window shows at length. */
export const ForwardedContext = createContext<string | undefined>(undefined)

/** The message a draft names, in the box it is written in. It stands there in two lines, as an attachment does, so two of them and the line under them fit. */
export function NamedPost({ id, onRemove }: { readonly id: string; readonly onRemove: () => void }) {
  const post = useQuery(queries.post(id)).data?.post
  const isForwarded = useContext(ForwardedContext) === id
  if (post === undefined || post.deleted) return <div className="message-card h-16 animate-pulse" />
  return <WholePost post={post} onRemove={onRemove} isShort={!isForwarded} />
}

function Quote({ post, lines }: { readonly post: BoardMessage; readonly lines: readonly Lines[] }) {
  const [isOpen, setOpen] = useState(false)
  const open = useOpenReference()
  const written = post.text.split('\n')
  const part = (from: number, to: number) => written.slice(from, to + 1).join('\n')
  const isWhole = lines.length === 1 && part(0, lines[0]![0] - 1).trim() === '' && part(lines[0]![1] + 1, written.length).trim() === ''
  const press = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest('a, button, input, summary') !== null || window.getSelection()?.isCollapsed === false) return
    event.stopPropagation()
    if (event.metaKey || event.ctrlKey) open(post.id)
    else if (!isWhole) setOpen(!isOpen)
  }
  return (
    <blockquote className={cn('post-quote', !isWhole && 'cursor-pointer')} onClick={press}>
      <PostFiles value={post.attachments}>
        <QuotingContext value={null}>
          {lines.map(([from, to], index) => {
            const before = part(index === 0 ? 0 : lines[index - 1]![1] + 1, from - 1)
            return (
              <Fragment key={from}>
                {isOpen ? before.trim() !== '' && <Markdown text={before} from={post} /> : index > 0 && <div aria-hidden>…</div>}
                <div className={isOpen ? 'text-foreground' : undefined}>
                  <Markdown text={part(from, to)} from={post} />
                </div>
              </Fragment>
            )
          })}
          {isOpen && <Markdown text={part((lines.at(-1)?.[1] ?? 0) + 1, written.length)} from={post} />}
        </QuotingContext>
      </PostFiles>
      <footer className="mt-1 flex items-center gap-3 text-[13px] select-none">
        <Source post={post} />
        {!isWhole && (
          <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} className="font-medium text-primary hover:underline">
            {isOpen ? 'Show less' : 'Show more'}
          </button>
        )}
      </footer>
    </blockquote>
  )
}
