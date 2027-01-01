import { RoleBadges } from '../../components/role-badges.js'
import { useAuthor, Avatar, AuthorName, useMessageActions, messageItems, useLongPress, pressable, MessageActions, Attachments, Reactions } from '../../components/post.js'
import { channelLabel } from '../../../shared/direct.js'
import { withoutAnswers } from '../../../shared/answers.js'
import { AnsweredQuestion } from '../../components/direct-conversation.js'
import { Hand } from 'lucide-react'
import { useMemo, memo, useState } from 'react'
import { type ThreadLevel } from '../../../shared/board.js'
import { isWaitingOnYou } from '../../../shared/blockers.js'
import { SkillNames, useSkillsOf } from '../../components/skill.js'
import { audienceOf } from '../../../shared/skills.js'
import { Quoting } from '../../components/post-quote.js'
import { PlaceProvider } from '../../components/press.js'
import { Markdown } from '../../components/markdown.js'
import { PostFiles } from '../../lib/files.js'
import { quoteIn } from '../../lib/quote-message.js'
import { prefetchThread } from '../../data/board.js'
import { ContextMenu } from '../../components/ui/context-menu.js'
import { cn } from '../../lib/utils.js'
import { type Listed } from '../../lib/filters.js'
import { Age, ClockTime, TimeLabel } from '../../components/time.js'
import { withoutFrontMatter } from '../../lib/text.js'
import { Folded } from './folded.js'

export const StreamMessage = memo(function StreamMessage({ each, isSelected, isUnread, level, isArriving, openThread, showChannel, isDirect = false, isGoingOn = false, isAsking = false }: { /** Whether it stands in a direct message, where a press opens no thread. */ readonly isDirect?: boolean; /** Whether it stands under the picture and name of the message before it. */ readonly isGoingOn?: boolean; /** Whether the message box holds its answers. */ readonly isAsking?: boolean; readonly each: Listed; readonly isSelected: boolean; readonly isUnread: boolean; readonly level: ThreadLevel; readonly isArriving: boolean; readonly openThread: (id: string) => void; readonly showChannel: boolean }) {
  const onOpen = () => openThread(each.message.id)
  const place = useMemo(() => ({ post: each.message.id }), [each.message.id])
  const { message, replies, last } = each
  const author = useAuthor(message)
  const waiting = isWaitingOnYou(message.task) ? (message.task?.blocked?.reason ?? '') : undefined
  const [isSheetOpen, setSheetOpen] = useState(false)
  const [isHovered, setHovered] = useState(false)
  const [isBarOpen, setBarOpen] = useState(false)
  const press = useLongPress(() => setSheetOpen(true))
  const actions = useMessageActions(message, message.id)
  const isOwn = message.by.actor === 'person'
  const { names } = useSkillsOf(message.text, audienceOf(message))
  const quote = showChannel ? undefined : () => quoteIn(`channel:${message.channel}`, message, author)
  return (
    <SkillNames value={names}>
    <ContextMenu items={() => messageItems(actions, message, isOwn, onOpen, undefined, level, 'Reply in thread', quote)} isTouchSheet>
    <div
      role="button"
      onPointerEnter={() => {
        setHovered(true)
        prefetchThread(message.id)
      }}
      onPointerLeave={() => setHovered(false)}
      tabIndex={-1}
      data-thread={message.id}
      {...press.handlers}
      onClick={(event) => {
        if (press.wasPressed() || isDirect) return
        if ((event.target as HTMLElement).closest('a, button, input, summary, [role=menu]') === null) onOpen()
      }}
      className={cn('group relative flex gap-2 px-4 md:px-5', isDirect ? (isGoingOn ? 'py-0.5' : 'pt-2 pb-0.5') : 'cursor-pointer py-2', pressable, isSelected ? 'bg-primary/8' : 'hover:bg-foreground/4')}
    >
      {isGoingOn ? (
        <span className="flex w-9 shrink-0 justify-end self-start pt-1 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums opacity-0 group-hover:opacity-100 pointer-coarse:hidden">
          <ClockTime at={message.createdAt} />
        </span>
      ) : (
        <span className="mt-1 size-9 shrink-0 self-start">
          <Avatar message={message} name={author} size="large" />
        </span>
      )}
      <div className={cn('flex min-w-0 flex-1 flex-col gap-0.5', isGoingOn && 'pointer-coarse:pl-11')}>
        {!isGoingOn && <div className="flex items-baseline gap-2">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <AuthorName message={message} name={author} />
            <RoleBadges id={message.author.handle} />
          </span>
          {showChannel && <span className="truncate text-xs text-muted-foreground">{channelLabel(message.channel)}</span>}
          <TimeLabel at={message.createdAt} className="shrink-0 text-xs text-muted-foreground tabular-nums" />
          {isUnread && <span className="size-2 shrink-0 self-center rounded-full bg-primary" aria-label="Unread" />}
        </div>}
        {isDirect && message.answersTo?.map((id) => <AnsweredQuestion key={id} id={id} />)}
        <PlaceProvider value={place}>
          <PostFiles value={message.attachments}><Quoting value={message}><Folded text={withoutFrontMatter(isAsking ? withoutAnswers(message.text) : message.text)} from={message} isSelected={isSelected} /></Quoting></PostFiles>
        </PlaceProvider>
        {waiting !== undefined && (
          <p className="flex items-start gap-1.5 text-[13px] text-warning-foreground">
            <Hand className="mt-0.5 size-3.5 shrink-0" />
            <span className="line-clamp-3 min-w-0 [&_.prose-cmod]:inline [&_p]:inline">
              Waiting on you{waiting !== '' && <>: <Markdown text={waiting} /></>}
            </span>
          </p>
        )}
        <Attachments message={message} />
        <Reactions message={message} />
        {replies > 0 && (
          <button type="button" onClick={onOpen} className="-ml-1 flex w-fit items-center gap-2 rounded-md px-1 py-0.5 text-[13px] hover:bg-card">
            <span className="font-bold text-primary">
              {replies} {replies === 1 ? 'reply' : 'replies'}
            </span>
            {last !== undefined && last !== null && <span className="text-muted-foreground">Last reply <Age at={last.createdAt} /></span>}
          </button>
        )}
      </div>
      {(isHovered || isBarOpen || isSheetOpen) && <MessageActions message={message} actions={actions} level={level} isOwn={isOwn} isActive={isHovered} isSheetOpen={isSheetOpen} onSheetChange={setSheetOpen} onMenuChange={setBarOpen} onReply={onOpen} onQuote={quote} />}
    </div>
    </ContextMenu>
    </SkillNames>
  )
})
