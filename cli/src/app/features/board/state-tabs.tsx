import { useNavigate } from '@tanstack/react-router'
import { tabLook } from '../../lib/tabs.js'

export function StateTabs({ isFinished, counts }: { readonly isFinished: boolean; readonly counts: { readonly open: number; readonly closed: number } }) {
  const navigate = useNavigate({ from: '/board' })
  return (
  <div role="tablist" className="flex shrink-0 items-center gap-1 border-b border-border px-2 md:px-3">
    {([false, true] as const).map((isClosed) => (
      <button key={String(isClosed)} type="button" role="tab" data-closed={isClosed} aria-selected={(isFinished) === isClosed} onClick={() => void navigate({ search: (before) => ({ ...before, finished: isClosed ? true : undefined }), replace: true })} className={tabLook((isFinished) === isClosed)}>
        {isClosed ? 'Closed' : 'Open'}
        <span className="ml-1.5 text-xs font-normal text-muted-foreground tabular-nums">{isClosed ? counts.closed : counts.open}</span>
      </button>
    ))}
  </div>
  )
}
