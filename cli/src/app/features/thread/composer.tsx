import { SendButton } from '../../components/part.js'
import { agentIn } from '../../../shared/direct.js'
import { useMutation } from '@tanstack/react-query'
import { useMemo, useRef } from 'react'
import { type BoardMessage } from '../../../shared/board.js'
import { isWaitingOnYou } from '../../../shared/blockers.js'
import { useAttachments } from '../../components/attach.js'
import { Composer } from '../../components/composer.js'
import { useDirectory } from '../../components/mention.js'
import { encodeMentions } from '../../../shared/mentions.js'
import { Button } from '../../components/ui/button.js'
import { draftText, useDrafts } from '../../lib/drafts.js'
import { type Body, sendReply } from '../../lib/send.js'
import { cn } from '../../lib/utils.js'
import { Loader2 } from 'lucide-react'
import { type Audience } from '../../../shared/skills.js'
import { CloseButton } from '../../components/close-thread.js'
import { useQuickAnswers } from '../../components/answers.js'
import { answersOf, type Answer } from '../../../shared/answers.js'
import { isGuest } from '../../lib/account.js'
import { canTakeCursor } from '../../lib/thread-box.js'
import { useNames } from '../../lib/names.js'
import { tellTyping as tellTheBoard } from '../../data/board.js'
import { plainOf } from '../../lib/text.js'

const typingEvery = 3000

/** The message box of a thread, at its end or under the post it answers. */
export function ThreadComposer({ id, closes, channel, task, audience, asking, isQuestion = false, isWriting = false, onAnswer, onSend, onRefused, onNext, to, onCancel }: { /** The thread this box can close. */ readonly closes?: BoardMessage; /** Whether the thread opens with the cursor in this box. */ readonly isWriting?: boolean; /** The post whose answers the box offers. */ readonly asking?: BoardMessage | undefined; /** Whether that post is a question the Board holds open. */ readonly isQuestion?: boolean; readonly onAnswer?: (post: string) => void; readonly to?: BoardMessage; readonly onCancel?: () => void; readonly onRefused?: () => void; readonly id: string; readonly channel: string; readonly task: BoardMessage['task']; readonly audience: Audience; readonly onSend: () => void; readonly onNext?: (() => void) | undefined }) {
  const draftKey = to === undefined ? `thread:${id}` : `reply:${to.id}`
  const isEmpty = useDrafts((state) => (state.drafts[draftKey]?.text ?? '') === '')
  const directory = useDirectory()
  const attached = useAttachments(draftKey)
  const names = useNames()
  const name = to === undefined ? '' : to.by.actor === 'person' ? 'Jordan' : plainOf(names.find((each) => each.id === to.author.name)?.title ?? to.author.name, [])
  const typedAt = useRef(0)
  const isNextAsked = useRef(false)
  const tellTyping = () => {
    if (isGuest() || Date.now() - typedAt.current < typingEvery) return
    typedAt.current = Date.now()
    tellTheBoard(id)
  }
  const reply = useMutation({
    mutationFn: ({ body, draft, answers: ended }: { readonly body: Body; readonly draft: string; readonly answers: readonly string[] | undefined }) => sendReply({ thread: id, channel, to: to?.id ?? null, answers: ended, body, from: { box: draftKey, draft } }),
    onError: () => onRefused?.(),
  })
  const answer = useMutation({ mutationFn: ({ text: words, post }: { readonly text: string; readonly post: BoardMessage }) => sendReply({ thread: id, channel, to: post.id === id ? null : post.id, answers: isQuestion ? [post.id] : undefined, body: { text: agentIn(channel) === undefined ? `@[${post.by.actor}] ${words}` : words } }) })
  const answers = useMemo((): readonly Answer[] => (asking === undefined ? [] : answersOf(asking)), [asking])
  const quick = useQuickAnswers(answers, isEmpty, (picked, isNext) => {
    if (asking === undefined) return
    onAnswer?.(asking.id)
    answer.mutate({ text: picked.text, post: asking })
    if (isNext) onNext?.()
  })
  return (
    <form
      data-draft={draftKey}
      onKeyDownCapture={(event) => {
        if ((event.target as HTMLElement).closest('[data-link-field]') !== null) return
        isNextAsked.current = event.key === 'Enter' && (event.metaKey || event.ctrlKey)
        if (event.key === 'Escape' && event.currentTarget.querySelector('[aria-expanded=true]') === null) onCancel?.()
        quick.onKeys(event)
        if (to === undefined && event.key === 'Escape' && !event.isPropagationStopped() && !event.nativeEvent.isComposing && event.currentTarget.querySelector('[aria-expanded=true]') === null) {
          event.stopPropagation()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }
      }}
      onFocus={quick.onFocus}
      onBlur={quick.onBlur}
      className={cn('group/box', to === undefined && 'shrink-0 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8')}
      onSubmit={(event) => {
        event.preventDefault()
        const text = draftText(draftKey)
        if (text.trim() === '') return
        onSend()
        const isNext = (event.nativeEvent as SubmitEvent).submitter === null && isNextAsked.current
        reply.mutate({ body: { text: encodeMentions(text, directory) }, draft: text, answers: isQuestion && answers.length > 0 && asking !== undefined ? [asking.id] : undefined })
        if (isNext) onNext?.()
      }}
    >
      <div className="mx-auto max-w-3xl">
        <Composer draft={draftKey} onType={tellTyping} placeholder={to !== undefined ? `Reply to ${name}` : isWaitingOnYou(task) ? 'Answer the question' : 'Reply in the thread'} audience={audience} isFocusedFirst={to !== undefined || (isWriting && canTakeCursor())} attached={attached} top={quick.list}>
          <span className="mr-auto min-w-0 truncate text-xs text-muted-foreground/70"><span className="invisible group-focus-within/box:visible pointer-coarse:hidden">{quick.hint}</span></span>
          {onCancel !== undefined && (
            <Button type="button" variant="ghost-muted" size="sm" onClick={onCancel} className="ml-auto">
              Cancel
            </Button>
          )}
          {closes !== undefined && <span className="ml-auto"><CloseButton message={closes} /></span>}
          <SendButton draft={draftKey} title={onNext === undefined ? undefined : 'Reply (↵), or reply and open the next (⌘↵)'} className="press flex items-center gap-1.5 rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
            {reply.isPending && <Loader2 className="size-3.5 animate-spin" />}
            Reply
          </SendButton>
        </Composer>
      </div>
    </form>
  )
}
