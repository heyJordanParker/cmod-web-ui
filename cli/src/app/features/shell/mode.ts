import { useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { create } from 'zustand'
import { useKeptBoardPlace } from '../../lib/board-place.js'
import { stored } from '../../lib/storage.js'

/** Which of the sidebar's two lists is shown, and the page each was last on. */
export type Mode = 'agents' | 'board'

export const useChosenMode = create<{ readonly mode: Mode }>(() => ({ mode: stored.sidebarMode.read() === 'board' ? 'board' : 'agents' }))
export const setMode = (mode: Mode) => {
  stored.sidebarMode.write(mode)
  useChosenMode.setState({ mode })
}
export const lastPages = (): Record<Mode, string> => ({ agents: '/', board: '/board', ...stored.lastPages.read() })

export function useMode(): Mode {
  useKeptBoardPlace()
  const mode = useChosenMode((state) => state.mode)
  const href = useRouterState({ select: (state) => state.location.href })
  const isBoardPage = useRouterState({ select: (state) => state.location.pathname === '/board' })
  useEffect(() => {
    if (isBoardPage) setMode('board')
  }, [isBoardPage])
  useEffect(() => stored.lastPages.write({ ...lastPages(), [isBoardPage ? 'board' : mode]: href }), [href, mode, isBoardPage])
  return mode
}
