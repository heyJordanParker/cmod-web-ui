import { isBoardHome } from '../../shared/home.js'
import { BoardHome } from '../features/board/board-home.js'
import { BoardStream } from '../features/board/board-stream.js'
import { boardRoute } from '../router.js'

export function BoardScreen() {
  const search = boardRoute.useSearch()
  return isBoardHome(search) ? <BoardHome /> : <BoardStream />
}
