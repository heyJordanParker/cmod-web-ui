import type { AnyExtension, Editor, Range } from '@tiptap/core'
import type { StoreApi } from 'zustand/vanilla'
import type { Placed } from '../../shared/attachments.js'
import type { Choice, Known } from '../../shared/known.js'
import type { Tag } from '../../shared/mentions.js'
import type { Picks } from '../../shared/picks.js'
import type { readersOf, Audience, Skills } from '../../shared/skills.js'
import type { Trigger } from '../../shared/typed.js'

/** Everything a box knows besides its text. A new object comes in when any of it changes. */
export type Knows = {
  readonly known: Known
  readonly skills: Skills | undefined
  readonly workers: Parameters<typeof readersOf>[3]
  readonly audience: Audience
  /** The titles of threads the list of threads does not hold, by their id. */
  readonly titles: ReadonlyMap<string, string>
  readonly picks: Picks
}

/** The open list: what opened it, what was typed after that, and the picked row. */
export type List = { readonly trigger: Trigger; readonly query: string; readonly range: Range; readonly order: Picks; readonly picked: number }

/** What is drawn around the text of a box. */
export type Look = { readonly isEmpty: boolean; readonly isFocused: boolean; readonly isLinking: boolean; readonly list: List | null }

export type Box = {
  readonly editor: Editor
  readonly look: StoreApi<Look>
  /** Takes in names, Skills, and picks that changed. */
  readonly know: (knows: Knows) => void
  /** Takes in a text that was written somewhere else. `isOwn` says the person did it in this page, as with a quote, so they can undo it and go on under it. */
  readonly enter: (text: string, isOwn: boolean) => void
  readonly rowsOf: (list: List) => readonly Choice[]
  readonly pick: (choice: Choice) => void
  readonly point: (row: number) => void
  readonly link: (isLinking: boolean) => void
  readonly put: (files: readonly Placed[], at?: { readonly left: number; readonly top: number }) => void
  readonly takeOut: (id: string) => void
  readonly close: () => void
}

export type BoxOptions = {
  readonly text: string
  readonly knows: Knows
  readonly label: string
  readonly id?: string | undefined
  readonly className: string
  readonly isFocusedFirst: boolean
  /** What the box draws with components, such as a file's pill. */
  readonly drawn: readonly AnyExtension[]
  readonly canLink: (editor: Editor) => boolean
  readonly onWrite: (text: string) => void
  readonly onPick: (tag: Tag) => void
  /** An error in the box's own code. The box is closed, and `text` is what stood in it. */
  readonly onFail: (error: unknown, text: string, wasFocused: boolean) => void
}

/** The text as the draft has it, so a change from outside is told from the box's own. */
export type Stored = { text: string }
