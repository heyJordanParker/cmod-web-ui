# A tag is edited like text

## Problem
Jordan cannot write "@jarvis, look at this". A picked tag comes with a space, and the tag is one block, so the Backspace after that space deletes the whole tag. He meets it in every post that tags an agent.

Source: Jordan, in #th_d6ejx74gt74p-35zgpj: "Those are two bespoke functionalitites stacked together".

## Module: cmod-web-ui

### Capabilities
None. The @ and / menus keep every Capability they have.

### Precedent
The message box copies Slack's composer, as the Board does.
```diff
 Precedent.md
+- Deviation: a chip in the message box is edited letter by letter, and adds no space after itself <- Jordan asked for it.
```

### API changes
None.

### Depends on
No change.

## Overlaps
None. The rich text editor (#th_p3fximnkjdx6) builds on the same box, and a tag as marked text sits beside bold and italic there.

## UX changes
```diff
 UX.md, Message box
 ## Pick a row, with Return, Tab, or a click
-Sees: the agent, project, channel, thread, or Skill as a chip in the text
+Sees: the agent, project, channel, thread, or Skill as a chip in the text, with the cursor right after it and no space added. With the cursor inside a typed name, the chip takes the place of the whole name.
+## Delete or type a letter inside a chip
+Sees: that one letter change, the chip turn into plain text, and the list open again on what is left
+## Leave the list without a pick, with Esc, a space, or a comma
+Sees: what they typed, as plain text
+## Put the cursor back in a typed name
+Sees: the list open again on that name
```
```text
@jar|  Tab         [@jarvis]|
,                  [@jarvis],|
Backspace twice    @jarvi|       the list opens on "jarvi"
Esc                @jarvi|       plain text
@ja|r  Tab         [@jarvis]|
```
- "Type a whole name and a space" stays. The post mentions an agent by its whole name whether or not it was picked, so the box shows it as the chip it is.
- A channel, a project, or a thread shows its name without "@". Deleting a letter puts "@" in front, "#cmod" to "@cmo", because "@" opens the list.
- A long thread title shows its first 48 letters in the box. Posted chips do not change.

## Architecture
- `cli/src/app/lib/tag.ts`, new: a tag becomes a Tiptap mark on its own name, in place of an uneditable node. One function, run after each edit, takes the mark off a name that no longer reads whole.
- `cli/src/shared/typed.ts`, new: finds the name around the cursor. Tiptap's own finder reads only the text before the cursor, so "@ja|r" left the "r" behind.
- `cli/src/app/components/message-box.tsx`: the tag node, its React view, the added space, and the iPhone cursor fix that space needed all go.
- What the box hands on stays the same text, so drafts, posting, and mentions do not change.

## Verification
- Tests: the name around the cursor in each case above, and a tag after each edit.
- In the app, at Mac and iPhone size, each Done when line with its screenshot. The text the box hands on is read beside it.
- A tagged draft of each kind opens again as the same chips and posts the same text.
- `bun test` and `bun run check` in `cli/` pass.

## Done when
- Picking a tag adds no space, and "," right after it keeps the tag.
- Backspace in or at the end of a tag deletes one letter, and the list opens on what is left.
- Leaving the list keeps the text plain, and the cursor back in it opens the list.
- Tab at "@ja|r" completes the tag, with the cursor after it.
- Each case runs on desktop and on an iPhone, with its screenshot in the thread.
