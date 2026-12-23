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
**Which post asks Jordan.** Activity owns it: the row's `post`, while the row is unread. Its `why` does not matter, so a post that asks with a tag alone gets its list too. The list reads that row and works out nothing of its own. An answer takes the row out of Unread at the press, so the list leaves with it, and a refused answer brings both back. #th_xhnof36a7kcs moves the same fields to cmod's Board later, and the list does not change.

## UX changes
```diff
 UX.md, Thread
+## Open a thread that asks you something
+Sees: the answers as a list joined to the top of the message box, each with its explanation under it when the agent wrote one, and the cursor free to type. Approve is one slim row. The post is drawn without the choices the list holds.
+Goes to: stays
+
+## Press an answer
+Sees: it as your reply under the post that asked, and the list gone. What you had typed stays in the box, unsent. The post shows its choices again, as what was offered.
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

**Where the answers come from.** The post's own text, in the form /present gives agents:

1. The items of the numbered list under `**Replies**`. "(recommended)" is the mark, and an indented line under an item is its explanation.
2. Approve, on a post with the Proposal label (`labels.proposal`, which `#proposal` in its text sets) and no `**Replies**`.

A post with neither shows no list, and Jordan types as today. An item with a part to fill in, such as `<what looks wrong>`, is no whole answer, so the list leaves it out and the post keeps showing it. /present now asks for whole answers only, and no post in Activity holds such an item.

**What the list shows on the 14 threads that wait on Jordan now**, read from the live app on 12-23 with this rule and no change to any row:

| Posts | The list |
| --- | --- |
| 9 | the 2 to 4 answers written under `**Replies**`, the recommended one marked |
| 1, #th_7y6c7l4odmam | Approve: a Proposal with no `**Replies**` |
| 4: #th_sskla536f4kw, #th_renhq2b7ivcq, #th_b5m2vnw7mka6, #th_t2pzmc4hizny | none: they ask in sentences, or for facts such as an address |

The 4 other unread rows are tags that ask nothing, and get no list.

**What Approve loses.** Today every post with the Proposal label shows Approve, answered or not. With the list, only the one that waits does. Of the threads in Activity, no other post shows Approve today, so nobody loses one.

**Files**
- `cli/src/shared/answers.ts`, new: a post's text in, its answers and the text without them out.
- `cli/src/app/components/answers.tsx`, new: the list.
- `cli/src/app/screens/thread.tsx`: the box at the bottom holds the list, and sends the answer through `sendReply` under the post that asked. The box Reply opens under one post does not hold it.
- `cli/src/app/components/label.tsx`: `LabelButtons` is deleted, because Approve moves to the list.

Undo: publish the version before it again.

## Verification

In a headless browser at 1440 px and iPhone 15 size, with every send stubbed, so no agent gets a test's answer:

- the threads that wait on Jordan at that moment, opened as they are, with no state made up: each shows the list the rule gives, and the ones with none show none
- on a private Board, a post that asks with a tag alone, and a real agent's Proposal written with /present: each shows its list
- a press sends one reply, which names the agent and answers the post that asked
- typing at once after a thread opens loses no letter, and the box does not move as the list folds
- with words already in the box, a press sends the answer alone, and the words are still there
- a refused answer brings the list and the row back
- `bun test`: a list, an explanation, Approve, an item with a part to fill in, and a `**Replies**` inside a code block, which is no answer

## Done when

- On a Mac and a phone, a thread that asks shows its answers on top of the message box, as in the approved working version.
- Jordan types at once, with nothing to close first.
- One press sends the answer as a reply to the agent that asked.

## Revisions

1. The first design.
2. Takes one form of answers, the one agents write.
3. Shows the list on every unread row that asks, whatever its reason. Says what makes a post a Proposal. Drops the answer that went into the box. Counts what shows on the real rows.
