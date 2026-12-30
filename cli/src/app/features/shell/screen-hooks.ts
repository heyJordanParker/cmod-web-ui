import { useNavigate, useParams, useRouterState } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { nextRow, stepOf } from '../../../shared/row-step.js'
import { rowsOf } from '../../../shared/rows.js'
import { useSessions } from '../../data/sessions.js'
import { useMeta } from '../../data/settings.js'
import { followDrops } from '../../lib/drop.js'
import { isForScreen } from '../../lib/screen-keys.js'
import { openPane } from '../../lib/search-pane.js'
import { useChosenMode } from './mode.js'

export function useSessionKeys() {
  const sessions = useSessions()
  const params = useParams({ strict: false }) as { readonly id?: string }
  const navigate = useNavigate()
  const isBoard = useRouterState({ select: (state) => state.location.pathname === '/board' })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isBoard || !isForScreen(event)) return
      const order = [...document.querySelectorAll<HTMLElement>('[data-session]')].map((element) => element.dataset['session'] ?? '')
      const by = stepOf(event)
      const move = (by: 1 | -1) => {
        const next = nextRow(order, params.id, by)
        if (next === undefined) return
        void navigate({ to: '/sessions/$id', params: { id: next } })
        document.querySelector(`[data-session="${next}"]`)?.scrollIntoView({ block: 'nearest' })
      }
      const current = rowsOf(sessions.data ?? []).find((row) => row.session.id === params.id)
      if (by !== 0) move(by)
      else if (event.key === 'Enter' && current !== undefined) document.querySelector<HTMLElement>('#prompt')?.focus()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sessions.data, params.id, navigate, isBoard])
}

/** The window takes every dropped file. Where no box is in view, a file starts a new message, or a new session while the sidebar is on Agents, as "cmod" at the top left does. */
export function useDrops() {
  const navigate = useNavigate()
  const meta = useMeta()
  const chosen = useChosenMode((state) => state.mode)
  const mode = new Set(meta.data?.sections ?? []).has('board') ? chosen : 'agents'
  const kind = useRef<'message' | 'session'>('message')
  useEffect(() => void (kind.current = mode === 'board' ? 'message' : 'session'))
  useEffect(() => followDrops({ kind: () => kind.current, open: (to) => void navigate(to === 'message' ? { to: '/board', search: {} } : { to: '/' }) }), [navigate])
}

/** ⇧⌘F opens the search. */
export function useSearchKey() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'f' || !event.shiftKey || !(event.metaKey || event.ctrlKey) || event.altKey) return
      event.preventDefault()
      openPane()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
