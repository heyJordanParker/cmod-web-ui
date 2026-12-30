import { create } from 'zustand'
import type { BoardMessage } from '../../shared/board.js'
import { noOverlay, type Overlay } from '../../shared/overlay.js'

/** What lies over the screen now. */
export const useOverlay = create<Overlay<BoardMessage>>(() => noOverlay)
