import { Part, PlainComposer } from '../../components/part.js'
import { Fragment } from 'react'
import { type BoardMessage } from '../../../shared/board.js'
import { cn } from '../../lib/utils.js'
import { notDrawnHeight, type Drawn } from '../../../shared/drawn.js'
import { type Line } from '../../../shared/tree.js'
import { type Audience } from '../../../shared/skills.js'
import { sendReply } from '../../lib/send.js'
import { NewLine } from './rows.js'
import { indents, replyIndents } from './indents.js'
import { MessageView } from './post.js'
import { RepliesRow } from './replies-row.js'
import { ThreadComposer } from './composer.js'

/** The replies of a thread: each post, each row that folds its replies, and the box under a post. */
export function ThreadLines({ id, channel, lines, drawn, opened, at, askingId, audience, unread, isArriving, onTurn, replyUnder, quote, answer, reopen, onNext }: { readonly id: string; readonly channel: string; readonly lines: readonly Line[]; readonly drawn: Drawn; readonly opened: string | null | undefined; readonly at: string | undefined; readonly askingId: string | undefined; readonly audience: Audience; readonly unread: ReadonlySet<string>; readonly isArriving: (message: BoardMessage) => boolean; readonly onTurn: (fold: string, isOpen: boolean) => void; readonly replyUnder: (post: string) => void; readonly quote: (post: string, text: string) => void; readonly answer: (post: string | undefined) => void; readonly reopen: (post: string) => void; readonly onNext: (() => void) | undefined }) {
  return (
    <>
      {drawn.from > 0 && <div aria-hidden className="[overflow-anchor:none]" style={{ height: drawn.from * notDrawnHeight }} />}
      {lines.slice(drawn.from, drawn.to).map((line) => {
        switch (line.kind) {
          case 'post':
            return (
              <Fragment key={line.post.id}>
                {line.post.id === opened && (
                  <NewLine className={indents[line.depth]} />
                )}
                <MessageView message={line.post} thread={id} audience={audience} isHighlighted={line.post.id === at} isAsking={line.post.id === askingId} isArriving={isArriving(line.post)} depth={line.depth} to={line.to} onReply={replyUnder} onQuote={quote} />
              </Fragment>
            )
          case 'replies':
            return <RepliesRow key={`replies ${line.under}`} line={line} unread={unread} onTurn={() => onTurn(line.fold, !line.isOpen)} />
          case 'box':
            return (
              <div key={`reply ${line.under.id}`} className={cn('reply-under pt-1 pr-4 pb-2 md:pr-5', replyIndents[line.depth])}>
                <Part name="the message box of a thread" of={id} plain={() => <PlainComposer draft={`reply:${line.under.id}`} label="Reply in the thread" action="Reply" onSend={(text) => (void sendReply({ thread: id, channel, to: line.under.id, body: { text }, from: { box: `reply:${line.under.id}`, draft: text } }), answer(undefined))} />}><ThreadComposer id={id} channel={channel} task={undefined} audience={audience} to={line.under} onSend={() => answer(undefined)} onRefused={() => reopen(line.under.id)} onCancel={() => answer(undefined)} onNext={onNext} /></Part>
              </div>
            )
        }
      })}
    </>
  )
}
