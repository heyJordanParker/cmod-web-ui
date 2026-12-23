import { useSearch } from '@tanstack/react-router'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { startOver, tryThread } from './threads.js'

export type Settings = { readonly hold: 'select' | 'menu'; readonly box: 'stays' | 'scrolls' }
export const recommended: Settings = { hold: 'select', box: 'stays' }

export const useSettings = create<{ readonly settings: Settings; readonly set: (change: Partial<Settings>) => void }>()(
  persist((set) => ({ settings: recommended, set: (change) => set(({ settings }) => ({ settings: { ...settings, ...change } })) }), { name: 'cmod-web-ui:try-quote' }),
)

const selects = [
  { key: 'hold', label: 'Holding a post on the phone', of: [['select', 'Selects the word'], ['menu', 'Opens the menu, with Select text']] },
  { key: 'box', label: 'The box while you scroll the post', of: [['stays', 'Stays in view'], ['scrolls', 'Stays under the post']] },
] as const

export function SettingsPanel() {
  const { thread } = useSearch({ strict: false }) as { readonly thread?: string }
  const { settings, set } = useSettings()
  const [isOpen, setOpen] = useState(false)
  const [isCopied, setCopied] = useState(false)
  useEffect(() => void Object.assign(document.documentElement.dataset, settings), [settings])
  if (thread !== tryThread) return null
  return (
    <aside className="try" data-open={isOpen}>
      <button type="button" className="try__toggle" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <SlidersHorizontal className="size-4" /> {isOpen ? 'Close' : 'Try it'}
      </button>
      <div className="try__body">
        {selects.map((each) => (
          <label key={each.key} className="try__field">
            {each.label}
            <select value={settings[each.key]} onChange={(event) => set({ [each.key]: event.target.value })}>
              {each.of.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        ))}
        <div className="try__acts">
          <button type="button" onClick={startOver}><RotateCcw className="size-3.5" /> Start over</button>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(JSON.stringify(settings, null, 2)); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{isCopied ? 'Copied' : 'Copy settings'}</button>
        </div>
      </div>
    </aside>
  )
}
