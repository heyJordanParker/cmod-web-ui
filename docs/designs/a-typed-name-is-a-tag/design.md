# A typed name is a tag

## Problem

Jordan tags agents and Skills in most posts, and types the names in full. Since 1.43.5 only a picked name becomes a chip, so a typed "@jarvis" or "/cc" looks like it tags nobody. An agent's name does tag once posted, and nothing in the box says so.

Source:
> typing a f*cking skill or FULL agent handle should f*cking highlight it & tag it.
> <cite>Jordan, 12-22, in #th_x6dtactxgmcd-3976pj</cite>

This changes one line of the accepted design in #th_lgiiizlddlbl: "Only a pick makes a chip."

## cmod-web-ui

### Capabilities
none

### Precedent
Slack, which the Board already copies: a typed name is highlighted once it is whole. T3 Code's composer stays the message box's Precedent.

### API changes
none

### Depends on
No change.

## Overlaps
none

## UX changes
```diff
 UX.md, Message box
+## Type the whole name of an agent or a Skill
+Sees: it as a chip at once, with nothing picked. The post tags it.
+Goes to: stays
 ## Leave the list without a pick, with Esc or by typing on
-Sees: what they typed, as plain text. A whole agent name still tags that agent once posted.
+Sees: what they typed, as plain text, unless it is a whole name
```
- **The list stays open on a whole name** while a longer one starts with it, so "@cmod" still offers "cmod-web-ui".
- **A comma keeps the chip, and Backspace takes one letter,** as #th_lgiiizlddlbl settled. The rest is plain text again, with the list open on it.
- **A Skill is a chip only when whoever reads the message can run it,** as in a post.

## Architecture

1. **One Precedent?** Yes, Slack's highlight of a typed name.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact: the text. Which names it tags is worked out from it, so the chip is drawn over the text and never stored.
4. **Does today's Architecture support it?** Yes. `partsOf` in `cli/src/shared/mentions.ts` already finds the names a post tags, by the same rule `encodeMentions` sends them with.

- `cli/src/app/lib/tag.ts`: `typedIn` finds the whole names, and `typedTags` draws them as an editor decoration.
- `cli/src/app/components/message-box.tsx`: adds it, and redraws when the known agents or Skills change.
- A picked chip keeps its mark, because it says which of two agents with one name was meant.

Undo: release v1.46.7.

## Verification

- `bun test tests/typed-names.test.ts`: a whole and a partial name, the longest name, several lines, code, an address, and the same names in the box as in the sent post.
- In a headless browser, at 1440 px and iPhone 15 size: type "@jarvis, run /cc", take one letter off each, and read the text a reply sends.

## Done when

- An agent's full handle, typed without a pick, is highlighted in the message box and tags that agent.
- A Skill's full name, typed without a pick, is highlighted and tagged too.
- A comma right after a tag keeps it, and Backspace takes one letter.

## Revisions

1. The first design.
