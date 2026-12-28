# Breadboard: a long paste is sent whole, and stands in the message as a reference

## Places

- P1: a message box (`Composer`), in a thread, a channel, a new message, a session, and a new session
- P2: a sent post, in a thread, a channel, Activity, and a forwarded card
- P3: the open pasted text, over the screen

## UI affordances

| # | Place | Affordance | Wires out |
| --- | --- | --- | --- |
| U1 | P1 | paste of a text over 10,000 characters | N1 |
| U2 | P1 | pill "Pasted text #1 +412 lines" at the cursor | U4, U5 |
| U3 | P2 | the same pill in the post | U4, U5 |
| U4 | P1, P2 | pointing at a pill shows its first lines | none |
| U5 | P1, P2 | a press on a pill opens P3 | P3 |
| U6 | P3 | the whole text in monospace, with Copy and the cross | none |
| U7 | P1 | Backspace right after the pill, and ⌘Z | N2 |

## Code affordances

| # | Place | Affordance | Wires out |
| --- | --- | --- | --- |
| N1 | `lib/box.ts` | `paste`: over 10,000 characters, inserts a `pasted` node with `text` | N3 |
| N2 | `components/pill.tsx` | `PastedNode`: atom block node, deleted whole, undone by the editor's history | N3 |
| N3 | `lib/draft.ts` | `written` writes the node as a `<pasted_content>` block; `read` turns it back | draft, send |
| N4 | `lib/text.ts` | allows `pasted_content`, draws it as `PastedPill` | U3 |
| N5 | `lib/text.ts` | `titleOf`, `plainOf`, `saidIn` read the block as its label | titles, Activity |
| N6 | `components/pill.tsx` | `PastedPill`: label from the text's line count and its number in the message | U2, U3 |

## Data

None new. The pasted text is part of the message's text, in the draft and on the Board.
