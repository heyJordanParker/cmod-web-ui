import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/button.js'
import { cn } from '../../lib/utils.js'
import { Loading } from '../../components/loading.js'
import { readThreadAgain } from '../../data/board.js'

/** How long a thread is awaited before the person can ask for it again. */
const longWait = 5_000

/** Stands where a thread's posts will be. A read that failed, or that never answers, is asked again by a press. */
export function AwaitedPosts({ id, error, className }: { readonly id: string; readonly error: Error | null; readonly className?: string }) {
  const [isLong, setLong] = useState(false)
  useEffect(() => {
    if (isLong) return
    const timer = window.setTimeout(() => setLong(true), longWait)
    return () => window.clearTimeout(timer)
  }, [isLong])
  const again = async () => {
    setLong(false)
    await readThreadAgain(id)
  }
  return (
    <div className={cn('flex flex-col', className)}>
      {error === null ? <Loading shape="posts" /> : <p className="px-6 pt-16 text-center text-destructive">{error.message}</p>}
      {(isLong || error !== null) && (
        <Button size="sm" variant="outline" onClick={() => void again()} className="mt-3 self-center">
          Try again
        </Button>
      )}
    </div>
  )
}
