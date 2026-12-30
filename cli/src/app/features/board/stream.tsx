import { type RefObject } from 'react'
import { Part, PlainLines } from '../../components/part.js'
import { threadPath } from '../../../shared/links.js'
import { plainPost } from '../../../shared/plain.js'
import { goesOn } from '../../../shared/direct.js'
import { DirectStart, thinkingOn } from '../../components/direct-conversation.js'
import { Fragment } from 'react'
import { type BoardMessage } from '../../../shared/board.js'
import { useMarks } from '../../data/activity.js'
import { useThreadLevels } from '../../components/notification-settings.js'
import { cn } from '../../lib/utils.js'
import { useFilterThreads, type Listed } from '../../lib/filters.js'
import { Loading } from '../../components/loading.js'
import { StreamMessage } from './stream-message.js'
import { NewLine, ThinkingRow } from '../thread/rows.js'

function useReadMarks() {
  const marks = useMarks()
  return new Map((marks.data ?? []).map((mark) => [mark.thread, mark]))
}

function dayOf(at: string): string {
  const day = new Date(at)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (day.toDateString() === today.toDateString()) return 'Today'
  if (day.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return day.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', ...(day.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })
}

export function Stream({ streamRef, listing, shown, stream, visible, older, step, showOlder, isSettled, direct, channel, thread, words, isFiltered, isFinished, newFrom, askedId, onlyChannel, open, isArriving }: { readonly streamRef: RefObject<HTMLDivElement | null>; readonly listing: ReturnType<typeof useFilterThreads>; readonly shown: readonly Listed[]; readonly stream: readonly Listed[]; readonly visible: readonly Listed[]; readonly older: number; readonly step: number; readonly showOlder: () => void; readonly isSettled: boolean; readonly direct: string | undefined; readonly channel: string | undefined; readonly thread: string | undefined; readonly words: string; readonly isFiltered: boolean; readonly isFinished: boolean; readonly newFrom: string | undefined; readonly askedId: string | undefined; readonly onlyChannel: string | undefined; readonly open: (id: string) => void; readonly isArriving: (message: BoardMessage) => boolean }) {
  const marks = useReadMarks()
  const levelOf = useThreadLevels()
  const isListed = !listing.isPending && !listing.isPlaceholder
  const days = visible.reduce<{ day: string; threads: Listed[] }[]>((groups, each) => {
    const day = dayOf(each.message.createdAt)
    const group = groups.at(-1)
    if (group?.day === day) group.threads.push(each)
    else groups.push({ day, threads: [each] })
    return groups
  }, [])
  return (
    <div ref={streamRef} className="min-h-0 flex-1 overflow-y-auto pt-5 pb-2">
    <div className={cn(direct !== undefined && 'flex min-h-full flex-col justify-end')}>
      {listing.isPending && listing.threads.length === 0 && <Loading shape="posts" rows={5} />}
      {direct !== undefined && isListed && older === 0 && words === '' && <DirectStart agent={direct} />}
      {listing.error !== null && <p className="px-4 py-3 text-destructive">{listing.error.message}</p>}
      {older > 0 && isSettled && (
        <button
          type="button"
          onClick={(event) => {
            const element = streamRef.current
            const fromBottom = element === null ? 0 : element.scrollHeight - element.scrollTop
            showOlder()
            requestAnimationFrame(() => element !== null && (element.scrollTop = element.scrollHeight - fromBottom))
            event.currentTarget.blur()
          }}
          className="mx-auto mb-2 block rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          Show {step} older of {older}
        </button>
      )}
      {days.map(({ day, threads }) => (
        <section key={day} className="relative">
          <div className="flex items-center gap-3 px-5 py-1.5 max-md:hidden" aria-hidden>
            <span className="h-px flex-1 bg-border" />
            <span className="h-px flex-1 bg-border" />
          </div>
          <span className="pointer-events-none sticky -top-3 z-10 -mt-[18px] -mb-1.5 flex justify-center max-md:-top-5 max-md:my-0 max-md:border-b max-md:border-border max-md:bg-background max-md:py-1.5">
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground shadow-sm">{day}</span>
          </span>
          {threads.map((each, index) => (
            <Fragment key={each.message.id}>
            {each.message.id === newFrom && <NewLine />}
            <Part name="a post in a channel" of={each} plain={() => <PlainLines lines={[{ ...plainPost(each.message), to: threadPath(each.message.id, { channel: channel }) }]} />}>
            <StreamMessage
              isDirect={direct !== undefined}
              isGoingOn={direct !== undefined && each.message.id !== newFrom && (each.message.answersTo ?? []).length === 0 && goesOn(threads[index - 1]?.message, each.message)}
              isAsking={each.message.id === askedId}
              showChannel={onlyChannel === undefined}
              each={each}
              isSelected={each.message.id === thread}
              isUnread={direct === undefined && (marks.get(each.message.id)?.unread ?? 0) > 0}
              level={levelOf(each.message.id)}
              openThread={open}
              isArriving={isArriving(each.message)}
            />
            </Part>
            </Fragment>
          ))}
        </section>
      ))}
      {direct !== undefined && thinkingOn(stream).map((agent) => <ThinkingRow key={agent} agent={agent} />)}
      {(direct === undefined || words !== '') && isListed && listing.error === null && shown.length === 0 && <p className="px-6 py-16 text-center text-[13px] text-muted-foreground/70">{words === '' && !isFiltered ? (isFinished ? 'No closed threads.' : 'No open threads.') : 'No thread matches this filter.'}</p>}
    </div>
    </div>
  )
}
