import { useNavigate, useSearch } from '@tanstack/react-router'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { examples, startOver } from './threads.js'

export const recommended = { approve: 'row', lines: 'every', typing: 'fold', start: 'recommended', numbers: false, most: 45 }
export type Settings = typeof recommended

export const useSettings = create<{ readonly settings: Settings; readonly set: (change: Partial<Settings>) => void }>()(
  persist((set) => ({ settings: recommended, set: (change) => set(({ settings }) => ({ settings: { ...settings, ...change } })) }), { name: 'cmod-web-ui:try-answers' }),
)

const selects = [
  { key: 'approve', label: 'Approve on a Proposal', of: [['row', 'One slim row on top'], ['button', 'A button beside Reply']] },
  { key: 'lines', label: 'Line that explains a choice', of: [['every', 'Under every choice'], ['picked', 'Under the one you are on'], ['none', 'Not shown']] },
  { key: 'typing', label: 'List while you type', of: [['fold', 'Folds to one line'], ['stay', 'Stays whole'], ['hide', 'Goes away']] },
  { key: 'start', label: '↑ goes first to', of: [['recommended', 'The recommended choice'], ['last', 'The choice nearest the box']], isKeys: true },
] as const

export function SettingsPanel() {
  const { thread } = useSearch({ strict: false }) as { readonly thread?: string }
  const navigate = useNavigate()
  const { settings, set } = useSettings()
  const [isOpen, setOpen] = useState(false)
  const [isCopied, setCopied] = useState(false)
  if (thread === undefined || !examples.some(({ id }) => id === thread)) return null
  return (
    <aside className="try" data-open={isOpen}>
      <button type="button" className="try__toggle" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        <SlidersHorizontal className="size-4" /> {isOpen ? 'Close' : 'Try it'}
      </button>
      <div className="try__body">
        <label className="try__field">
          What the agent asks
          <select value={thread} onChange={(event) => void navigate({ to: '/board', search: { thread: event.target.value } })}>
            {examples.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {selects.map((each) => (
          <label key={each.key} className="try__field" data-keys={'isKeys' in each}>
            {each.label}
            <select value={settings[each.key]} onChange={(event) => set({ [each.key]: event.target.value })}>
              {each.of.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        ))}
        <label className="try__field">
          Most of the screen the list takes, in %
          <input type="number" min={20} max={80} step={5} value={settings.most} onChange={(event) => set({ most: Number(event.target.value) })} />
        </label>
        <label className="try__check" data-keys>
          <input type="checkbox" checked={settings.numbers} onChange={(event) => set({ numbers: event.target.checked })} />
          Number keys pick a choice
        </label>
        <div className="try__acts">
          <button type="button" onClick={() => startOver(thread)}><RotateCcw className="size-3.5" /> Ask me again</button>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(JSON.stringify(settings, null, 2)); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{isCopied ? 'Copied' : 'Copy settings'}</button>
        </div>
      </div>
    </aside>
  )
}
