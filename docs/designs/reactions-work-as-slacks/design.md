# Reactions work as Slack's, and chips drag inside the box

## Problem

Jordan reacts to agents' posts and edits what he writes on the Mac and the phone. He met three things:

- The reactions under a post have no button to add one, so a new reaction takes the bar's menu.
- A selected file pill has a bright outer ring, and its corners do not nest inside each other.
- A file pill or a tag cannot be moved inside the box, so a misplaced one is deleted and added again.

## Cause

UX.md's "Pick a reaction" copied Slack's pill and left out the add button that ends Slack's row. The pill and the tag were drawn as atoms with no drag, because no UX line said what a drag in the box does.

## UX

- The reactions row ends with a smiling face and a plus. A press lists the reactions the person has not given. It is hidden once they gave all of them.
- The bar over a post holds 👍 and ✅, each adding its reaction in one press.
- A selected pill is tinted in the primary color, with its corners at 6, 2, and 4 px, each nested in the one around it.
- A pill or a tag dragged inside the box lands where it is let go, with one space before and after it, and one ⌘Z puts it back.

## Architecture

- `cli/src/app/components/post.tsx`: `AddReaction` ends the row, and the bar's quick reactions call `react()`.
- `cli/src/shared/reactions.ts`: `reactedLine` names who reacted.
- `cli/src/app/editor/extensions/drag-chips.ts`: a ProseMirror plugin that moves a dragged tag or pill in one transaction.
- `cli/src/app/components/pill.tsx`: the pill is its own drag handle.
