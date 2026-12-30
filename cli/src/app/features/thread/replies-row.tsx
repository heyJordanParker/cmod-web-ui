import { useAuthor, Avatar } from '../../components/post.js'
import { type BoardMessage } from '../../../shared/board.js'
import { cn } from '../../lib/utils.js'
import { Age } from '../../components/time.js'
import { type Line } from '../../../shared/tree.js'
import { Fold } from '../../components/fold.js'
import { indents } from './indents.js'

export const repliesText = (count: number) => `${count} ${count === 1 ? 'reply' : 'replies'}`

/** The row under a post that folds and opens its replies. Folded, it says who wrote them, how many are new, and how long ago the last came. */
export function RepliesRow({ line, unread, onTurn }: { readonly line: Extract<Line, { kind: 'replies' }>; readonly unread: ReadonlySet<string>; readonly onTurn: () => void }) {
  const writers = [...new Map(line.posts.map((each) => [each.by.actor, each])).values()]
  const last = line.posts.reduce((latest, each) => (each.createdAt > latest.createdAt ? each : latest))
  const fresh = line.posts.filter((each) => unread.has(each.id)).length
  return (
    <div className={cn('pr-4 pb-1 md:pr-5', indents[line.depth])}>
      <Fold isOpen={line.isOpen} data-replies={line.under} onClick={onTurn} className={cn('-ml-1.5 flex max-w-full items-center gap-1.5 rounded-md px-1.5 text-[13px] whitespace-nowrap hover:bg-card pointer-coarse:min-h-11', line.isOpen ? 'min-h-6 text-muted-foreground hover:text-foreground' : 'min-h-8 py-1')}>
        {!line.isOpen && (
          <span className="flex">
            {writers.slice(0, 3).map((each) => (
              <Writer key={each.by.actor} post={each} />
            ))}
          </span>
        )}
        <span className={cn(!line.isOpen && 'font-bold text-primary')}>{repliesText(line.posts.length)}</span>
        {!line.isOpen && fresh > 0 && <span className="font-semibold text-foreground">{fresh} new</span>}
        {!line.isOpen && <span className="truncate text-muted-foreground">Last reply <Age at={last.createdAt} /></span>}
      </Fold>
    </div>
  )
}

const Writer = ({ post }: { readonly post: BoardMessage }) => (
  <span className="rounded-full ring-2 ring-background not-first:-ml-1.5">
    <Avatar message={post} name={useAuthor(post)} size="small" />
  </span>
)
