import { useSearch } from '@tanstack/react-router'
import { RotateCcw } from 'lucide-react'
import { startOver, tryThread } from './threads.js'

export function SettingsPanel() {
  const { thread } = useSearch({ strict: false }) as { readonly thread?: string }
  if (thread !== tryThread) return null
  return (
    <aside className="try">
      <button type="button" className="try__toggle" onClick={startOver}><RotateCcw className="size-4" /> Start over</button>
    </aside>
  )
}
