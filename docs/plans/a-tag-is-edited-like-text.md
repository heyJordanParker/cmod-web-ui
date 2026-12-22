# A tag is edited like text

## Problem
Jordan cannot write "@jarvis, look at this". A picked tag comes with a space, and the tag is one block, so the Backspace after that space deletes the whole tag. He meets it in every post that tags an agent.

Source: Jordan, in #th_d6ejx74gt74p-35zgpj: "Those are two bespoke functionalitites stacked together".

## Module: cmod-web-ui

### Capabilities
None. The @ and / menus keep every Capability they have.

### Precedent
T3 Code's composer, as Precedent.md names it. T3 Code draws a tag as one block, which Backspace deletes whole. That is what Jordan refused, so this is a deviation.
```diff
 Precedent.md
+- Deviation: a tag in the message box is edited letter by letter, where T3 Code's composer deletes it whole <- Jordan asked for it.
```

### API changes
None.

### Depends on
No change.

## Overlaps
- #th_46n3a4vfkaz4 changes which agents the @ list holds, and waits on cmod. This Plan changes when the list opens and what a pick puts in the box. Both read `choicesFor` in `cli/src/shared/mentions.ts`: that thread owns its rows, and this one only the text an agent's row writes.
- #th_p3fximnkjdx6, the rich text editor, builds on the same box. A tag as marked text sits beside bold and italic there.

## UX changes
```diff
 UX.md, Message box
 ## Pick a row, with Return, Tab, or a click
-Sees: the agent, project, channel, thread, or Skill as a chip in the text
+Sees: its name as a chip, opened by @, or by / for a Skill, with the cursor right after it
+and no space added. A channel, a project, and a thread carry the icon the list shows.
-## Type a whole name and a space
-Sees: the name turn into the same chip
+## Delete or type a letter inside a chip
+Sees: that one letter change, the chip turn into plain text, and the list open on what is left
+## Leave the list without a pick, with Esc or by typing on
+Sees: what they typed, as plain text. A whole agent name still tags that agent once posted.
+## Put the cursor back in a typed name
+Sees: the list open again on that name
```
```text
@jar|  Tab         [@jarvis]|
,                  [@jarvis],|
Backspace twice    @jarvi|       the list opens on "jarvi"
Esc                @jarvi|       plain text
@ja|r  Tab         [@jarvis]|
@jarvis x          @jarvis x|    plain, because nothing was picked
[@cmod]| Backspace @cmo|         one letter, for a channel too
```
- **Only a pick makes a chip.** A typed whole name stays plain. Posting "@jarvis" still tags jarvis, as it does today, because Jordan asked that "@jarvis should work" (#th_46n3a4vfkaz4).
- **Every chip in the box opens with the sign that opened the list.** A channel reads "@cmod" with the channel icon, not "#cmod", so a deleted letter leaves a name the list opens on, and nothing else changes. Posted chips draw as today.
- **A thread shows its whole title and wraps.** One deleted letter leaves the rest of the title as plain text, and the list opens on the part before the cursor. A pick there takes the place of the whole title.
- **A pasted name is still a chip**, as "Paste a text" in UX.md says.
- **A draft opened again keeps a typed agent name plain.** A typed "/board" opens as a chip, because a picked one is the same text.

## Architecture
- `cli/src/app/lib/tag.ts`, new: a tag becomes a Tiptap mark on its own name, in place of an uneditable node. One function, run after each edit, takes the mark off a name that no longer reads whole.
- `cli/src/shared/typed.ts`, new: finds the name around the cursor. Tiptap's own finder reads only the text before the cursor, so "@ja|r" left the "r" behind.
- `cli/src/app/components/message-box.tsx`: the tag node, its React view, the added space, the iPhone cursor fix that space needed, and the rule that turned a typed name into a chip all go.
- An agent's pick writes `@[person+<id>]` in the draft, the form a post already holds, in place of `@jarvis`. So a draft tells a pick from a typed name. What gets posted does not change.
- `cli/src/app/styles.css`: the icon is the chip's background, so the cursor never meets an element it cannot enter.

## Verification
- Tests: the name around the cursor in each case above, a tag after each edit, and the text each pick writes.
- In the app, at Mac and iPhone size, each Done when line with its screenshot. The text the box hands on is read beside it.
- A tagged draft of each kind opens again as the same chips and posts the same text.
- `bun test` and `bun run check` in `cli/` pass.

## Done when
- Picking a tag adds no space, and "," right after it keeps the tag.
- Backspace in or at the end of a tag deletes one letter, and the list opens on what is left.
- Leaving the list, or typing a whole name, keeps the text plain, and the cursor back in it opens the list.
- A thread with a long title is edited and completed the same way.
- Tab at "@ja|r" completes the tag, with the cursor after it.
- Each case runs on desktop and on an iPhone, with its screenshot in the thread.
