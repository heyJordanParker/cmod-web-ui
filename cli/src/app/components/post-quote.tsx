import { useQuery } from '@tanstack/react-query'
import type { Element } from 'hast'
import { createContext, Fragment, useContext, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import type { BoardMessage, BoardThread } from '../../shared/board.js'
import { PostFiles } from '../lib/files.js'
import { queries, queryClient } from '../lib/query.js'
import { linesOfQuote, postOfQuote, type Lines } from '../lib/quoted.js'
import { quotedIn } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import { Markdown } from './markdown.js'
import { useOpenReference } from './mention.js'
import { useAuthor } from './post.js'
import { Age } from './time.js'

/** The post whose text is drawn, for the quotes in it. */
const QuotingContext = createContext<BoardMessage | null>(null)

export const Quoting = QuotingContext.Provider

const nothing = { parts: [], named: undefined }

/** The post a quote repeats, with the lines it takes from it. */
function useQuoted(quote: Element | undefined): { readonly post: BoardMessage; readonly lines: readonly Lines[] } | undefined {
  const quoting = useContext(QuotingContext)
  const quoted = useMemo(() => (quote === undefined || quoting === null ? nothing : quotedIn(quote)), [quote, quoting])
  const id = useMemo(() => {
    if (quoting === null) return undefined
    const thread = queryClient.getQueryData<BoardThread>(['board', 'thread', quoting.re ?? quoting.id])
    return postOfQuote(quoted, quoting, thread === undefined ? [] : [thread.message, ...thread.replies])
  }, [quoted, quoting])
  const post = useQuery({ ...queries.post(id ?? ''), enabled: id !== undefined }).data?.post
  return useMemo(() => {
    const lines = post === undefined || post.author.kind !== 'person' ? undefined : linesOfQuote(post, quoted.parts)
    return post === undefined || lines === undefined ? undefined : { post, lines }
  }, [post, quoted])
}

export function PostQuote({ quote, children }: { readonly quote: Element | undefined; readonly children: ReactNode }) {
  const quoted = useQuoted(quote)
  return quoted === undefined ? <blockquote>{children}</blockquote> : <Quote {...quoted} />
}

function Quote({ post, lines }: { readonly post: BoardMessage; readonly lines: readonly Lines[] }) {
  const [isOpen, setOpen] = useState(false)
  const author = useAuthor(post)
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
        <button type="button" onClick={() => open(post.id)} className="hover:text-foreground hover:underline">
          {author} · <Age at={post.createdAt} />
        </button>
        {!isWhole && (
          <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} className="font-medium text-primary hover:underline">
            {isOpen ? 'Show less' : 'Show more'}
          </button>
        )}
      </footer>
    </blockquote>
  )
}
