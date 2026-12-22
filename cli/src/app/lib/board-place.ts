import { useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { placeOf } from '../../shared/board-place.js'

export const boardPlaceKey = 'cmod-web-ui:board-place'

export function useKeptBoardPlace(): void {
  const place = useRouterState({ select: ({ location }) => (location.pathname === '/board' ? placeOf(location.search) : undefined) })
  useEffect(() => {
    if (place !== undefined) localStorage.setItem(boardPlaceKey, place)
  }, [place])
}
