import { Part, PlainText } from '../../components/part.js'
import { plainPost } from '../../../shared/plain.js'
import { RoleBadges } from '../../components/role-badges.js'
import { useAuthor, Avatar, AuthorName, useMessageActions, messageItems, useLongPress, pressable, MessageActions, Attachments, Reactions } from '../../components/post.js'
import { withoutAnswers } from '../../../shared/answers.js'
import { useMutation } from '@tanstack/react-query'
import { useMemo, memo, useState, useRef, type ReactNode } from 'react'
import { type BoardMessage, type ThreadLevel } from '../../../shared/board.js'
import { LinkOrigin } from '../../components/file-preview.js'
import { SkillNames, useSkillsOf } from '../../components/skill.js'
import { Quoting } from '../../components/post-quote.js'
import { PlaceProvider, PressProvider } from '../../components/press.js'
import { Markdown } from '../../components/markdown.js'
import { PostFiles } from '../../lib/files.js'
import { Button } from '../../components/ui/button.js'
import { ContextMenu, type Action } from '../../components/ui/context-menu.js'
import { cn } from '../../lib/utils.js'
import { TimeLabel } from '../../components/time.js'
import { withoutFrontMatter } from '../../lib/text.js'
import { Reply } from 'lucide-react'
import { EditedMenu } from '../../components/post-versions.js'
import { type Audience } from '../../../shared/skills.js'
import { LabelPills, useBoardPress } from '../../components/label.js'
import { QuoteBar } from '../../components/quote-bar.js'
import { bothHandlers, useSwipe } from '../../lib/useSwipe.js'
import { sourceOf } from '../../lib/quoted.js'
import { encodeMentions } from '../../../shared/mentions.js'
import { MessageBox } from '../../components/message-box.js'
import { useDirectory } from '../../components/mention.js'
import { draftText, useEdit } from '../../lib/drafts.js'
import { editPost } from '../../lib/thread-acts.js'
import { indents } from './indents.js'

const noActions: readonly Action[] = []

export const MessageView = memo(function MessageView(props: Parameters<typeof PostView>[0]) {
  const { message, depth = 0 } = props
  return (
    <Part name="a post" of={message} plain={() => <div data-message-id={message.id} className={cn('py-2 pr-4 md:pr-5', indents[depth])}><PlainText text={plainPost(message).text} /></div>}>
      <PostView {...props} />
    </Part>
  )
})

function PostView({ message, thread, audience, isHighlighted = false, isArriving = false, isAsking = false, level, taskItems = noActions, about, depth = 0, to, onReply, onQuote }: { readonly onQuote: (post: string, text: string) => void; /** The list on the message box holds this post's answers. */ readonly isAsking?: boolean; readonly level?: ThreadLevel; readonly depth?: number; readonly to?: BoardMessage | undefined; readonly onReply?: ((id: string) => void) | undefined; readonly message: BoardMessage; readonly thread: string; readonly audience: Audience; readonly isHighlighted?: boolean; readonly isArriving?: boolean; readonly taskItems?: readonly Action[]; readonly about?: ReactNode }) {
  const editKey = `edit ${message.id}`
  const { text: editing, setText: setEditing, close: closeEdit } = useEdit(editKey)
  const directory = useDirectory()
  const edit = useMutation({
    mutationFn: (text: string) => editPost(message.id, text),
    onMutate: closeEdit,
    onError: (_error, text) => setEditing(text),
  })
  const author = useAuthor(message)
  const [isSheetOpen, setSheetOpen] = useState(false)
  const [isHovered, setHovered] = useState(false)
  const [isBarOpen, setBarOpen] = useState(false)
  const reply = onReply === undefined ? undefined : () => onReply(message.id)
  const quoteWhole = () => onQuote(message.id, sourceOf(message, author))
  const press = useLongPress(() => editing === null && setSheetOpen(true))
  const row = useRef<HTMLDivElement>(null)
  const swipe = useSwipe(row, editing === null && reply !== undefined, () => reply?.(), 'reply')
  const actions = useMessageActions(message, thread)
  const isOwn = message.by.actor === 'person'
  const onEdit = () => setEditing(message.text)
  const boardPress = useBoardPress(message, thread)
  const place = useMemo(() => ({ post: message.id }), [message.id])
  const { names } = useSkillsOf(message.text, audience)
  return (
    <SkillNames value={names}>
    <PressProvider value={boardPress}>
    <PlaceProvider value={place}>
    <ContextMenu items={editing === null ? () => [...messageItems(actions, message, isOwn, reply, onEdit, level, 'Reply', quoteWhole), ...(taskItems.length > 0 ? [null, ...taskItems] : [])] : []} isTouchSheet>
    <div className="relative overflow-x-clip">
    <Reply aria-hidden data-swipe-reply className="absolute top-3 left-4 size-5 text-primary opacity-0" />
    <div ref={row} onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)} {...bothHandlers(press.handlers, swipe.handlers)} data-message-id={message.id} className={cn('group relative flex touch-pan-y flex-col gap-1 pr-4 hover:bg-foreground/4 md:pr-5', depth === 0 ? 'py-2' : 'py-1.5', indents[depth], isHighlighted && 'bg-needs/8 shadow-[inset_3px_0_0] shadow-needs hover:bg-needs/12', editing === null && pressable, isArriving && 'post-in')}>
        <div className="flex items-center gap-2">
          <span className={cn('shrink-0 md:self-start', depth === 0 ? 'md:-ml-11 md:mr-1 md:h-6' : 'md:-ml-8 md:h-5')}>
            <Avatar message={message} name={author} size={depth === 0 ? 'large' : 'small'} />
          </span>
          <span className={cn('flex min-w-0 flex-wrap items-baseline gap-x-2', to !== undefined && 'max-w-3/5 shrink-0')}>
            <AuthorName message={message} name={author} />
            <RoleBadges id={message.author.handle} />
          </span>
          {to !== undefined && <AnswerTo post={to} />}
          <LabelPills message={message} />
          <TimeLabel at={message.createdAt} className="shrink-0 text-xs text-muted-foreground tabular-nums" />
          {message.editedAt !== null && <EditedMenu id={message.id} />}
        </div>
        {about}
        {editing !== null ? (
          <form
            data-draft={editKey}
            className="flex flex-col gap-2"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && (event.target as HTMLElement).getAttribute('aria-expanded') !== 'true') {
                event.preventDefault()
                closeEdit()
              }
            }}
            onSubmit={(event) => {
              event.preventDefault()
              const next = draftText(editKey)
              if (next.trim() !== '') edit.mutate(encodeMentions(next, directory))
            }}
          >
            <div data-message-card className="rounded-xl border border-border bg-card px-2 py-1.5 focus-within:border-foreground/25">
              <MessageBox draft={editKey} placeholder="Edit message" audience={audience} isFocusedFirst />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={edit.isPending}>
                Save
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={closeEdit}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div data-quotable={message.id} className="quotable text-[15px] leading-[1.46668] text-foreground">
            <LinkOrigin value={{ session: message.author.handle }}>
              <PostFiles value={message.attachments}><Quoting value={message}><Markdown text={withoutFrontMatter(isAsking ? withoutAnswers(message.text) : message.text)} from={message} /></Quoting></PostFiles>
            </LinkOrigin>
          </div>
        )}
        <Attachments message={message} />
        <Reactions message={message} />
      {editing === null && (isHovered || isBarOpen || isSheetOpen) && <MessageActions message={message} actions={actions} level={level} isOwn={isOwn} isActive={isHovered} isSheetOpen={isSheetOpen} onSheetChange={setSheetOpen} onMenuChange={setBarOpen} onReply={reply} replyName="Reply" onEdit={onEdit} onQuote={quoteWhole} />}
      <QuoteBar post={message.id} onQuote={(text) => onQuote(message.id, text)} onMore={() => setSheetOpen(true)} />
    </div>
    </div>
    </ContextMenu>
    </PlaceProvider>
    </PressProvider>
    </SkillNames>
  )
}

const AnswerTo = ({ post }: { readonly post: BoardMessage }) => <span className="min-w-0 truncate text-xs text-muted-foreground">to {useAuthor(post)}</span>
