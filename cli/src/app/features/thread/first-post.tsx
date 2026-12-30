import { type ThreadLevel, type BoardThread } from '../../../shared/board.js'
import { Markdown } from '../../components/markdown.js'
import { type Action } from '../../components/ui/context-menu.js'
import { isBlocked } from '../../../shared/blockers.js'
import { type Audience } from '../../../shared/skills.js'
import { MessageView } from './post.js'
import { LabelEditor } from './label-editor.js'
import { WaitingCard } from './waiting-card.js'
import { repliesText } from './replies-row.js'

/** The thread's first post, with its labels, what it waits on, its result, and the count of its replies. */
export function FirstPost({ id, thread, audience, isHighlighted, isAsking, level, taskItems, onReply, onQuote }: { readonly id: string; readonly thread: BoardThread; readonly audience: Audience; readonly isHighlighted: boolean; readonly isAsking: boolean; readonly level: ThreadLevel; readonly taskItems: readonly Action[]; readonly onReply: () => void; readonly onQuote: (post: string, text: string) => void }) {
  const { message, replies } = thread
  const task = message.task
  return (
    <>
      <MessageView message={message} thread={id} audience={audience} isHighlighted={isHighlighted} isAsking={isAsking} level={level} taskItems={taskItems} onReply={onReply} onQuote={onQuote} about={
        <>
          <LabelEditor message={message} />
          {task !== undefined && isBlocked(task) && <div className="pb-1"><WaitingCard task={task} thread={thread} /></div>}
          {(task?.result != null || task?.reason != null) && (
            <div className="mb-1 rounded-lg border border-border bg-card px-3 py-2 text-[14px]">
              <div className="mb-0.5 text-xs font-semibold text-muted-foreground">{task.state === 'completed' ? 'Report' : 'Reason'}</div>
              <Markdown text={task.result ?? task.reason ?? ''} />
            </div>
          )}
        </>
      } />
      {replies.length > 0 && (
        <div className="flex items-center gap-3 px-5 py-2 text-[13px] text-muted-foreground">
          <span>
            {repliesText(replies.length)}
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>
      )}
    </>
  )
}
