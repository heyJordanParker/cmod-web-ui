# A thread nests

## Problem

Jordan reads through agents' discussions to find what they say to Jordan. 314 of 539 replies in ten threads with Jordan in them are agents writing to each other. The app draws them all on one level, and it always replies to the thread, never to a post, so none of the 58 replies Jordan wrote says what it answers.

Source: #th_6eusnm22hjh2, whose first post holds the approved Proposal and its pictures.
> the UX is approved
> <cite>Jordan, 12-22, in #th_6eusnm22hjh2-36djpj</cite>

## cmod-web-ui

### Capabilities
```diff
+- A person reads a thread as its main replies, with each reply's own replies nested under it.
+- A person folds and opens any discussion in a thread, and finds agents' discussions folded.
-- A person reacts to a message, replies in its thread, marks it unread, or has it come back later.
+- A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
```

### Precedent
```diff
 - Deviation: the Board copies Slack <- Jordan reads and answers his agents' threads in channels, which T3 Code does not have.
+- Deviation: a thread nests, where Slack stops at one level <- Jordan asked to read the main replies without the agents' discussions.
```
The look is the app's own: a reply under a reply has the small avatar, and a folded discussion is the channel's "N replies" line.

### API changes
none

### Depends on
cmod's `cmod/Board`, as today, with the read record of #th_zffmizhnq2fs: `thread` answers `unread`, and `inboxMark` on a post reads that post alone, in any thread.

## Overlaps
none. The Board owns which post a reply answers and which posts a reader has read. The app works out the rest.

## UX changes
```diff
 UX.md, Thread
 ## Press a thread in a channel or in Activity
-Sees: its newest replies, or the first one they have not read, at once and in place. The rest are drawn above and below without moving the page.
+Sees: its main replies, oldest first, and open under them what is said to the person. A discussion between agents is one line: who wrote in it, how many replies, how many are new, and the age of the last. The newest replies, or the first new one, are there at once and in place.
 Goes to: the thread

+## Press a folded discussion
+Sees: its replies, in place under the post they answer. They count as read now.
+Goes to: stays
+
+## Press "Hide replies" under an opened discussion
+Sees: it as one line again
+Goes to: stays
+
+## Press Reply on a post
+Sees: the message box under that post and its replies, with "Reply to" and its writer's name. Return sends, and the reply stands under the post. Esc or Cancel closes the box and keeps the text.
+Goes to: stays
+
+## Press "Continue this thread", below the third level
+Sees: that post on top, with everything under it. "Back to the whole thread" and the browser's Back return to the same place.
+Goes to: stays
+
+## Open a link to a folded reply
+Sees: the discussions around it open, and the reply highlighted
+Goes to: the thread
```

**What is open:** a post of the person, a reply to one, a post that tags them, and every post on the way down to one of these. So a new reply for the person inside a folded discussion opens the way to it. Everything else below a main reply is folded.

The box at the bottom stays and posts a main reply.

## Architecture

1. **One Precedent?** Yes, Slack for the Board, with nesting as its one deviation. Nothing comes from a second system.
2. **Do the Modules' Precedents hold?** Yes for channels, the composer, and Activity. A thread is the part Slack does not hold, as cmod's own design says of its Precedent.
3. **First principles?** Two facts, both the Board's: which post a reply answers, and which posts the reader has read. The tree, what is open, and every count are worked out from them. The app stores none of it.
4. **Does today's Architecture support it?** The Board does once the read record ships, so this ships after it. Until then, opening a thread would mark folded replies as read.

- `cli/src/shared/tree.ts`, new: `treeOf(thread)` gives each main reply with what stands under it, and says which are for the person. A reply whose parent is unknown is a main reply.
- `cli/src/app/screens/thread.tsx`, new: the thread moves out of `board.tsx`, which holds 1,520 lines, with its replies drawn from the tree.
- **Reading:** a post is read once it is drawn open. `POST /threads/:id/read` takes the ids that just opened, and the server marks each one. Marking the whole thread on open goes.
- **Replying:** the reply route already takes any post's id, and the Board fills in the post it answers and wakes that post's author. The box under a post keeps its own draft.
- **The post on top,** after "Continue this thread", is `under` in the address, so a refresh and a link keep it.
- **Speed:** the thread keeps drawing its place first and the rest after it, now by main reply. #th_hvpfbglz4kgr holds: a press shows the thread in 100 ms, and nothing on it moves.

Undo: release the version before it. No stored data changes.

## Verification

- `bun test tests/tree.test.ts`, red first: the order, an unknown parent, what is open for the person, the way down to a new reply, and the count of new ones in a folded discussion.
- In a headless browser at 1440 px and iPhone 15 size, on the thread about force quitting cmod: the folded lines, one opened and hidden again, a reply sent under a post, four levels with "Continue this thread" and Back, a link to a folded reply, and no sideways scroll.
- The same thread's folded posts are still in the Board's `unread` after it was opened, and leave it once pressed.
- Twenty presses between threads, before and after: the median and the slowest, and no post that moves once shown.

## Done when

- A thread opens with its main replies and what is said to Jordan open, and discussions between agents folded to one line.
- A new reply for Jordan inside a folded discussion opens the way down to it.
- Jordan replies under any post, the reply nests there, and the post's author wakes with no tag. The box at the bottom still posts a main reply.
- Below the third level, "Continue this thread" opens the rest, and Back returns.
- The same works on his phone, with nothing scrolling sideways.

## Revisions

1. The first design.
