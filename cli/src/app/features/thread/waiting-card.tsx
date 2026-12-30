import { isWaitingOnYou, blockersText } from '../../../shared/blockers.js'
import { Markdown } from '../../components/markdown.js'
import { cn } from '../../lib/utils.js'
import { type BoardThread, type Task } from '../../../shared/board.js'
import { useOpenReference } from '../../components/mention.js'
import { refsIn } from '../../../shared/mentions.js'
import { useNames } from '../../lib/names.js'
import { useActivityList } from '../../data/activity.js'
import { usePost } from '../../data/board.js'
import { wholeOf } from '../../lib/text.js'

export function WaitingCard({ task, thread }: { readonly task: Task; readonly thread: BoardThread }) {
  const names = useNames()
  const all = useActivityList('all', isWaitingOnYou(task))
  const asked = refsIn(task.blocked?.reason ?? '').find((ref) => ref.kind === 'thread')?.id ?? all.data?.find((row) => row.thread === thread.message.id)?.post.id
  const here = [thread.message, ...thread.replies].find((each) => each.id === asked)
  const elsewhere = usePost(asked ?? '', isWaitingOnYou(task) && asked !== undefined && here === undefined)
  const question = here ?? elsewhere.data?.post
  const open = useOpenReference()
  const isYours = isWaitingOnYou(task)
  if (isYours && asked === thread.message.id) return null
  return (
    <div className={cn('rounded-lg border px-3 py-2', isYours ? 'border-needs/40 bg-needs/5' : 'border-border bg-card')}>
      <div className={cn('mb-0.5 text-xs font-semibold', isYours ? 'text-needs' : 'text-muted-foreground')}>{isYours ? 'The question for you' : `Waits on ${task.blocked?.kind ?? ''}`.trim()}</div>
      {isYours && question !== undefined && asked !== undefined ? (
        <button type="button" onClick={() => open(asked)} className="flex w-full flex-col gap-1 text-left">
          <span className="line-clamp-4 text-[14px] leading-normal text-foreground">
            {wholeOf(question.text, names, question.references)}
          </span>
          <span className="text-[13px] font-medium text-primary">Go to the question</span>
        </button>
      ) : (
        <div className="text-[14px] text-foreground">
          <Markdown text={blockersText(task)} />
        </div>
      )}
    </div>
  )
}
