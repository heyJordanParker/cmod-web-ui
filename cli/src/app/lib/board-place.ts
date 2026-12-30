import { useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { placeOf } from '../../shared/board-place.js'
import { stored } from './storage.js'

export function useKeptBoardPlace(): void {
  const place = useRouterState({ select: ({ location }) => (location.pathname === '/board' ? placeOf(location.search) : undefined) })
  useEffect(() => {
    if (place !== undefined) stored.boardPlace.write(place)
  }, [place])
}
