import { Part, PlainComposer } from '../../components/part.js'
import { useMutation } from '@tanstack/react-query'
import { useMemo, useEffect, useState, useRef } from 'react'
import { audienceOf } from '../../../shared/skills.js'
import { type Action } from '../../components/ui/context-menu.js'
import { useThreadLevels } from '../../components/notification-settings.js'
import { useArrived } from '../../lib/arrived.js'
import { cn } from '../../lib/utils.js'
import { foldsKey, useLeaving, useThreadScroll } from '../../lib/thread-scroll.js'
import { linesOf, newIn } from '../../../shared/tree.js'
import { readPosts, unblockTask } from '../../lib/thread-acts.js'
import { useSearch } from '@tanstack/react-router'
import { Circle } from 'lucide-react'
import { isBlocked } from '../../../shared/blockers.js'
import { isDone } from '../../components/label.js'
import { useSelecting } from '../../lib/selected.js'
import { answersOf } from '../../../shared/answers.js'
import { thinkingIn } from '../../../shared/statuses.js'
import { useIsGuest } from '../../lib/account.js'
import { sendReply } from '../../lib/send.js'
import { isThreadCurrent, listedOf, useThread } from '../../data/board.js'
import { useFolds } from '../../lib/folds.js'
import { tabStore } from '../../lib/storage.js'
import { ThinkingRow, TypingRows } from './rows.js'
import { AwaitedPosts } from './awaited-posts.js'
import { ThreadComposer } from './composer.js'
import { type InActivity, ThreadBar } from './thread-bar.js'
import { useReplyBoxes } from './use-reply-boxes.js'
import { useHeldQuestion } from './use-held-question.js'
import { FirstPost } from './first-post.js'
import { ThreadLines, rowKey, rowSize, type Row } from './thread-lines.js'

export function ThreadPane({ id, onClose, inbox, isWriting }: { readonly isWriting: boolean; readonly id: string; readonly onClose: () => void; readonly inbox?: InActivity | undefined }) {
  const thread = useThread(id)
  const level = useThreadLevels()(id)
  const { at } = useSearch({ strict: false })
  const place = `${id} ${at ?? ''}`
  const isRead = thread.data !== undefined && !(thread.isPlaceholderData && listedOf(id)?.replies !== 0)
  const [opened, setOpened] = useState<string | null>()
  if (opened === undefined && isRead) setOpened(newIn(thread.data)[0] ?? null)
  const unblock = useMutation({ mutationFn: () => unblockTask(id) })
  const { folds, turn } = useFolds(foldsKey(place), { store: tabStore })
  const [answering, setAnswering] = useState<string>()
  const scroller = useRef<HTMLDivElement>(null)
  const lines = useMemo(() => (isRead ? linesOf(thread.data, { folds, linked: at, answering }) : []), [isRead, thread.data, folds, at, answering])
  const isArriving = useArrived(id, isRead ? thread.data.replies : undefined)
  const target = at ?? opened
  const isReady = isRead && (at !== undefined || opened !== undefined)
  const list = useRef<HTMLDivElement>(null)
  const rows = useMemo((): readonly Row[] => [{ kind: 'first' }, ...lines, { kind: 'end' }], [lines])
  const threadRows = useMemo(() => {
    const at = new Map(rows.map((row, index) => [row.kind === 'post' ? row.post.id : row.kind === 'first' ? id : '', index]))
    return { count: rows.length, key: (index: number) => rowKey(rows[index] ?? { kind: 'end' }), size: (index: number) => rowSize(rows[index] ?? { kind: 'end' }), indexOf: (post: string) => at.get(post) ?? -1 }
  }, [rows, id])
  const { virtualizer, isPlaced, toEnd, stay } = useThreadScroll(scroller, list, place, threadRows, { isReady, opensAt: target == null ? null : { post: target } })
  useLeaving(id)
  const unread = useMemo(() => new Set(thread.data?.unread ?? []), [thread.data?.unread])
  const isReadOnly = useIsGuest()
  useEffect(() => {
    if (!isReady) return
    const posts = [id, ...lines.flatMap((line) => (line.kind === 'post' ? [line.post.id] : []))].filter((each) => unread.has(each))
    if (posts.length > 0) void readPosts(id, posts)
  }, [isReady, lines, unread, isReadOnly])
  const { answer, replyUnder, reopen, writeAtEnd, quote } = useReplyBoxes({ id, answering, setAnswering, scroller, stay })
  useSelecting(scroller, isReady)
  const first = thread.data?.message
  const { needing, asking, answered } = useHeldQuestion({ id, thread: thread.data, lines, scroller })
  const audience = useMemo(() => (first === undefined ? {} : audienceOf(first)), [first])
  if (thread.data === undefined)
    return (
      <>
        <ThreadBar id={id} onClose={onClose} inbox={inbox} />
        <AwaitedPosts id={id} error={thread.error} />
      </>
    )
  const { message } = thread.data
  const task = message.task
  const taskItems: Action[] =
    task === undefined || isDone(task)
      ? []
      : isBlocked(task) ? [{ label: 'Unblock', icon: <Circle />, onSelect: () => unblock.mutate() }] : []
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ThreadBar id={id} message={message} taskItems={taskItems} onClose={onClose} inbox={inbox} />
      <div
        ref={scroller}
        className="relative min-h-0 flex-1 overflow-y-auto"
      >
        <div className={cn('mx-auto flex max-w-3xl flex-col gap-3 px-4 py-3 md:px-8', !isPlaced && 'invisible')}>
          <div className="-mx-4 md:-mx-8">
            <ThreadLines
              id={id}
              channel={message.channel}
              rows={rows}
              virtualizer={virtualizer}
              list={list}
              first={<FirstPost id={id} thread={thread.data} audience={audience} isHighlighted={message.id === at} isAsking={message.id === asking?.id} level={level} taskItems={taskItems} onReply={writeAtEnd} onQuote={quote} />}
              end={
                <>
                  {isThreadCurrent(id) && thinkingIn(thread.data.statuses).map((agent) => <ThinkingRow key={agent} agent={agent} />)}
                  <TypingRows thread={id} />
                </>
              }
              opened={opened}
              at={at}
              askingId={asking?.id}
              audience={audience}
              unread={unread}
              isArriving={isArriving}
              onTurn={(fold, isOpen) => (stay(), turn(fold, isOpen))}
              replyUnder={replyUnder}
              quote={quote}
              answer={answer}
              reopen={reopen}
              onNext={inbox?.onNext}
            />
          </div>
        </div>
        {!isPlaced && <AwaitedPosts id={id} error={thread.error} className="absolute inset-x-0 top-0 mx-auto max-w-3xl md:px-8" />}
      </div>
      <Part name="the message box of a thread" of={id} plain={() => <PlainComposer draft={`thread:${id}`} label="Reply in the thread" action="Reply" onSend={(text) => (void sendReply({ thread: id, channel: message.channel, to: null, answers: needing?.why === 'question' && asking !== undefined && answersOf(asking).length > 0 ? [asking.id] : undefined, body: { text }, from: { box: `thread:${id}`, draft: text } }), toEnd())} />}><ThreadComposer id={id} closes={message} channel={message.channel} task={task} audience={audience} asking={asking} isQuestion={needing?.why === 'question'} isWriting={isWriting} onSend={toEnd} onAnswer={(post) => (post === id ? toEnd() : (stay(), answered(post)))} onNext={inbox?.onNext} /></Part>
    </div>
  )
}
