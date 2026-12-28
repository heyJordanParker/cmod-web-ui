# One reader of a text: Breadboard

Detail A of shape A in [shaping.md](shaping.md).

## Places

| # | Place | Description |
|---|-------|-------------|
| P1 | A thread, a channel, or a session | Its posts and its message box, where Jordan reads and writes |

## UI affordances

| # | Place | Component | UI affordance | Control | Wires Out | Returns To |
|---|-------|-----------|---------------|---------|-----------|------------|
| U1 | P1 | `Composer` | the message box's text | type, paste, open | N6 | |
| U2 | P1 | `Markdown` | a post's text | render | N4 | |

## Code affordances

| # | Place | Component | Code affordance | Control | Wires Out | Returns To |
|---|-------|-----------|-----------------|---------|-----------|------------|
| N1 | P1 | `text.ts` | `remarkPlugins`: `quotesEnded`, `ownStars`, `remarkGfm`, `remarkBreaks`, `underlines` | call | | N2, N4 |
| N2 | P1 | `text.ts` | `markdownTreeOf(text)`, new | call | N1 | N5 |
| N3 | P1 | `text.ts` | `markdownOf`, without its star escape | call | | N4 |
| N4 | P1 | `markdown.tsx`, `text.ts` | react-markdown and `treeOf`, built from N1 | render | N1 | U2 |
| N5 | P1 | `draft.ts` | `docOf(text, inlineOf)`, walking N2's tree | call | N2 | N6 |
| N6 | P1 | `box.ts` | `openBox` and `followDraft`, which read a draft into the editor | call, observe | N5, N7 | U1 |
| N7 | P1 | `draft.ts` | `written`, `writtenIn` | call | | S1 |

## Stores

| # | Place | Store | Description |
|---|-------|-------|-------------|
| S1 | P1 | the draft (`lib/drafts.ts`) | the Markdown the box writes, read back by N6 on open and on another device's change |
