# Quick answers on the message box

## Problem

Jordan answers agents all day. The one quick answer, Approve, sits at the end of a long post, away from the box Jordan types in. Every other choice an agent offers has to be typed.

Source:
> Option 4: a list on top of your message box
> this one; it will work well on mobile too (although it needs optimizing everywhere)
> <cite>Jordan, 12-22, in #th_5sj4mji65dsg-36lvpj</cite>

> I already approved this
> <cite>Jordan, 12-22, in #th_5sj4mji65dsg-3htipj</cite>

The look is the working version at 6afdef4, with the settings it opens with. Its settings panel and its made-up threads are not built.

## cmod-web-ui

### Capabilities
```diff
+- A person answers a Proposal, a Question, or Options with one press or one key, or types a reply as always.
```

### Precedent
```diff
+- Deviation: quick answers copy Claude Code's question tool, with the message box open in place of its "Type something" row <- Jordan picked it.
```

### API changes
none

### Depends on
No change. Which post asks comes from the thread's row in Activity, as today.

## Overlaps
**Which post asks Jordan.** Activity owns it: the row's `why` is `question`, and its `post` is the one. The list reads that row and works out nothing of its own. #th_xhnof36a7kcs moves the same fields to cmod's Board later, and the list does not change.

## UX changes
```diff
 UX.md, Thread
+## Open a thread that asks you something
+Sees: the answers as a list joined to the top of the message box, each with its explanation under it when the agent wrote one, and the cursor free to type. Approve is one slim row. The post is drawn without the choices the list holds.
+Goes to: stays
+
+## Press an answer
+Sees: it as your reply under the post that asked, and the list gone. What you had typed stays in the box. An answer with a part to fill in goes into the box instead, with the cursor at that part.
+Goes to: stays
+
+## Press up in the empty box
+Sees: the recommended answer picked. Up and down move, Return sends it, ⌘Return sends it and opens the next thread, and Esc goes back to typing.
+Goes to: stays
+
+## Type, or tap into the box on a phone
+Sees: the list as one line, "3 quick answers". A press on it opens the list again. Approve stays, because it is one row.
+Goes to: stays
```

The list takes at most 45% of the screen and scrolls inside. Number keys pick nothing.

## Architecture

1. **One Precedent?** Yes, Claude Code's question tool.
2. **Do the Modules' Precedents hold?** Yes. The message box stays T3 Code's, and the thread stays Slack's.
3. **First principles?** Two facts: which post asks, and which answers it offers. Activity holds the first, and the post's own text the second. Nothing new is stored.
4. **Does today's Architecture support it?** Yes. The answer goes out through the route a typed reply uses.

**Where the answers come from.** Agents write them in the form /present gives them, a numbered list under `**Replies**`. The working version read only `<button>`, which no agent has used to ask in the 516 threads since 12-16. So the list takes one form:

1. the items under `**Replies**`, with "(recommended)" as the mark, an indented line under an item as its explanation, and `<...>` as a part to fill in
2. Approve, on a Proposal without them

A post with neither shows no list. A `<button>` in a post stays where it is and works as today.

**Files**
- `cli/src/shared/answers.ts`, new: a post's text in, its answers and the text without them out.
- `cli/src/app/components/answers.tsx`, new: the list.
- `cli/src/app/screens/thread.tsx`: the box at the bottom holds the list. The box under one post does not.
- `cli/src/app/components/label.tsx`: `LabelButtons` is deleted, because Approve moves to the list.

Undo: publish the version before it again.

## Verification

In a headless browser at 1440 px and iPhone 15 size, with every send stubbed, so no agent gets a test's answer:

- the real posts #th_2o3k6zspskxu and #th_el4skzers5g6-3lknpj, shown as open questions: the list holds the answers written in each
- a press sends one reply, which names the agent and answers the post that asked
- typing at once after a thread opens loses no letter, and the box does not move as the list folds
- `bun test`: a list, an explanation, Approve, a part to fill in, and a `**Replies**` inside a code block, which is no answer

## Done when

- On a Mac and a phone, a thread that asks shows its answers on top of the message box, as in the approved working version.
- Jordan types at once, with nothing to close first.
- One press sends the answer as a reply to the agent that asked.

## Revisions

1. The first design.
2. Takes one form of answers, the one agents write.
