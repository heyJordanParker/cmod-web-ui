import { Part, PlainComposer } from '../../components/part.js'
import { Fragment, type ReactNode, type RefObject } from 'react'
import { type Virtualizer } from '@tanstack/react-virtual'
import { type BoardMessage } from '../../../shared/board.js'
import { cn } from '../../lib/utils.js'
import { type Line } from '../../../shared/tree.js'
import { type Audience } from '../../../shared/skills.js'
import { sendReply } from '../../lib/send.js'
import { NewLine } from './rows.js'
import { indents, replyIndents } from './indents.js'
import { MessageView } from './post.js'
import { RepliesRow } from './replies-row.js'
import { ThreadComposer } from './composer.js'

/** A row of a thread as the list draws it: its first post, each line under it, and who is thinking or typing at its end. */
export type Row = { readonly kind: 'first' } | Line | { readonly kind: 'end' }

export type ThreadVirtualizer = Virtualizer<HTMLDivElement, Element>

export const rowKey = (row: Row): string => {
  switch (row.kind) {
    case 'first':
      return 'first'
    case 'end':
      return 'end'
    case 'post':
      return row.post.id
    case 'replies':
      return `replies ${row.under}`
    case 'box':
      return `reply ${row.under.id}`
  }
}

export const rowSize = (row: Row): number => {
  switch (row.kind) {
    case 'first':
      return 240
    case 'end':
      return 0
    case 'post':
      return 140
    case 'replies':
      return 40
    case 'box':
      return 160
  }
}

/** The rows of a thread near the screen, each where the whole list would have it. */
export function ThreadLines({ id, channel, rows, virtualizer, list, first, end, opened, at, askingId, audience, unread, isArriving, onTurn, replyUnder, quote, answer, reopen, onNext }: { readonly id: string; readonly channel: string; readonly rows: readonly Row[]; readonly virtualizer: ThreadVirtualizer; readonly list: RefObject<HTMLDivElement | null>; readonly first: ReactNode; readonly end: ReactNode; readonly opened: string | null | undefined; readonly at: string | undefined; readonly askingId: string | undefined; readonly audience: Audience; readonly unread: ReadonlySet<string>; readonly isArriving: (message: BoardMessage) => boolean; readonly onTurn: (fold: string, isOpen: boolean) => void; readonly replyUnder: (post: string) => void; readonly quote: (post: string, text: string) => void; readonly answer: (post: string | undefined) => void; readonly reopen: (post: string) => void; readonly onNext: (() => void) | undefined }) {
  const drawRow = (row: Row): ReactNode => {
    switch (row.kind) {
      case 'first':
        return first
      case 'end':
        return end
      case 'post':
        return (
          <Fragment>
            {row.post.id === opened && <NewLine className={indents[row.depth]} />}
            <MessageView message={row.post} thread={id} audience={audience} isHighlighted={row.post.id === at} isAsking={row.post.id === askingId} isArriving={isArriving(row.post)} depth={row.depth} to={row.to} onReply={replyUnder} onQuote={quote} />
          </Fragment>
        )
      case 'replies':
        return <RepliesRow line={row} unread={unread} onTurn={() => onTurn(row.fold, !row.isOpen)} />
      case 'box':
        return (
          <div className={cn('reply-under pt-1 pr-4 pb-2 md:pr-5', replyIndents[row.depth])}>
            <Part name="the message box of a thread" of={id} plain={() => <PlainComposer draft={`reply:${row.under.id}`} label="Reply in the thread" action="Reply" onSend={(text) => (void sendReply({ thread: id, channel, to: row.under.id, body: { text }, from: { box: `reply:${row.under.id}`, draft: text } }), answer(undefined))} />}><ThreadComposer id={id} channel={channel} task={undefined} audience={audience} to={row.under} onSend={() => answer(undefined)} onRefused={() => reopen(row.under.id)} onCancel={() => answer(undefined)} onNext={onNext} /></Part>
          </div>
        )
    }
  }
  const margin = virtualizer.options.scrollMargin
  return (
    <div ref={list} className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().map((item) => {
        const row = rows[item.index]
        return (
          row !== undefined && (
            <div key={item.key} ref={virtualizer.measureElement} data-index={item.index} className="absolute inset-x-0 top-0" style={{ transform: `translateY(${item.start - margin}px)` }}>
              {drawRow(row)}
            </div>
          )
        )
      })}
    </div>
  )
}
