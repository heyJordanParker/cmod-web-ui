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
cmod's `cmod/Board`, as today, with the read record of #th_zffmizhnq2fs: `thread` answers `unread`, and `inboxMarkPosts` reads exactly the posts it names, the first post included, and leaves the thread's row in Activity.

## Overlaps
none. The Board owns which post a reply answers and which posts a reader has read. The app works out the rest.

## UX changes
```diff
 UX.md, Thread
 ## Press a thread in a channel or in Activity
-Sees: its newest replies, or the first one they have not read, at once and in place. The rest are drawn above and below without moving the page.
+Sees: its main replies, oldest first, and open under them what is said to the person. A discussion between agents is one line: who wrote in it, how many replies, how many are new, and the age of the last. It opens at the first new reply that is open, or at the newest replies when there is none, at once and in place. A new reply in a folded discussion never moves where it opens.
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
+Sees: the message box under that post and its replies, with "Reply to" and its writer's name. Return sends, and the reply stands under the post, in view on every level. Esc or Cancel closes the box and keeps the text.
+Goes to: stays
+
+## Press "Continue this thread", the folded line of a post on the third level
+Sees: that post on top, with everything under it. "Back to the whole thread" and the browser's Back return to the same place, with the same discussions open.
+Goes to: stays
+
+## Refresh, or come back to the tab after a new version loaded
+Sees: the same discussions open and hidden, and the same post at the same height. Opening another thread and coming back starts fresh, as today.
+Goes to: stays
+
+## Open a link to a folded reply
+Sees: the way down to it open, and the reply highlighted, on every level
+Goes to: the thread
+
+# Channels
+
+## Look at the channels
+Sees: a channel's name in white while a thread they take part in holds a new reply that is open when they press it. New replies in folded discussions show only as "3 new" on their own line. The dot on a thread in the channel follows the same rule.
+Goes to: stays
```

**What is open:** a post of the person, a reply to one, a post that tags them, and every post on the way down to one of these. So a new reply for the person inside a folded discussion opens the way to it. Everything else below a main reply is folded.

**What new means outside the fold:** only an unread post that is open counts. A channel's name, the dot on a thread, and where a thread opens all use that one count. Once Jordan has read what is open, the channel is no longer white, however many folded replies he skipped. Activity is not touched: it lists what #th_a2fcilq7wtid says reaches him.

**Below the third level:** main replies start at the edge, and three levels under them are indented. What is open below that stands at the third indent, in the tree's order, and names the post it answers, as "to cmod". `cmod board read` prints deeper replies the same way. So a reply Jordan sends there, the answer to it, and a linked reply are always in view, and the text gets no narrower. Only what is folded sits behind "Continue this thread", with its count of replies and of new ones. In 31 threads of Jordan's, 90 of 1,397 replies are that deep today.

The box at the bottom stays and posts a main reply.

## Architecture

1. **One Precedent?** Yes, Slack for the Board, with nesting as its one deviation. Nothing comes from a second system.
2. **Do the Modules' Precedents hold?** Yes for channels, the composer, and Activity. A thread is the part Slack does not hold, as cmod's own design says of its Precedent.
3. **First principles?** Two facts, both the Board's: which post a reply answers, and which posts the reader has read. The tree, what is open at first, and every count are worked out from them, and stored nowhere. What Jordan pressed open or hid is a third fact, about one tab and not about the thread, so the tab keeps it.
4. **Does today's Architecture support it?** The Board does once the read record ships, so this ships after it. Until then, opening a thread would mark folded replies as read.

- `cli/src/shared/tree.ts`, new: `treeOf(thread)` gives each main reply with what stands under it, and says which are open. `newIn(thread)` gives the unread posts among the open ones. The server and the page both use it, so no two places count differently. A reply whose parent is unknown is a main reply.
- `cli/src/app/screens/thread.tsx`, new: the thread moves out of `board.tsx`, which holds 1,520 lines, with its replies drawn from the tree.
- **Reading:** a post is read once it is drawn open. `POST /threads/:id/read` takes the ids that just opened, and the server marks each one. Marking the whole thread on open goes.
- **Channels and the dot:** `readMarksOf` in `cli/src/server/routes/board.ts` will list `threads({ unread: true })` and answer each thread's `newIn` count and its first post, in place of the inbox item's `unread` and `unreadFrom`. The server keeps each answer until that thread or its read marks change, as `cli/src/server/activity.ts` keeps its own today. Done keeps clearing a thread's mark, pressed or by its thread closing.
- **What is pressed open or hidden:** the tab's `sessionStorage`, under the thread's id, beside the scroll place that `useKeptScroll` keeps there today. A refresh and a new version read it back before the first drawing. It goes when Jordan leaves the thread, and stays through "Continue this thread" and Back. A new reply for Jordan inside a discussion he hid removes that entry, so the way to the reply opens.
- **Where the page stands:** `useKeptScroll` keeps a pixel count today, which is wrong once a reply arrives above. In a thread it will keep the post at the top of the screen and its distance from the edge. A reply that nests above while Jordan reads holds that post still the same way.
- **Replying:** the reply route already takes any post's id, and the Board fills in the post it answers and wakes that post's author. The box under a post keeps its own draft.
- **The post on top,** after "Continue this thread", is `under` in the address, so a refresh and a link keep it.
- **Speed:** the thread keeps drawing its place first and the rest after it, now by main reply. #th_hvpfbglz4kgr holds: a press shows the thread in 100 ms, and nothing on it moves.

Undo: release the version before it. No stored data changes.

## Verification

- `bun test tests/tree.test.ts`, red first: the order, an unknown parent, what is open for the person, the way down to a new reply, the count of new ones in a folded discussion, `newIn` with only folded posts unread, and a reply for the person five levels deep.
- In a headless browser at 1440 px and iPhone 15 size, on the thread about force quitting cmod: the folded lines, one opened and hidden again, a reply sent under a post, four levels with "Continue this thread" and Back, a link to a folded reply, and no sideways scroll.
- The same thread's folded posts are still in the Board's `unread` after it was opened, and leave it once pressed.
- With only folded replies unread: the channel's name is not white, the thread has no dot, and it opens at its newest replies. One new reply to Jordan turns the name white, and the thread opens there.
- On the fourth level and deeper: a sent reply, the answer to it, and a link to it are each in view, and "Continue this thread" holds the rest.
- One discussion opened and one hidden, then a refresh, and then a new version loaded in a hidden tab, with a reply arriving above in between: the same two states, and the same post at the same height, to the pixel.
- Twenty presses between threads, before and after: the median and the slowest, and no post that moves once shown.

## Done when

- A thread opens with its main replies and what is said to Jordan open, and discussions between agents folded to one line.
- A new reply for Jordan inside a folded discussion opens the way down to it.
- Jordan replies under any post, the reply nests there, and the post's author wakes with no tag. The box at the bottom still posts a main reply.
- Below the third level, what is said to Jordan and what he sends stay in view, "Continue this thread" opens the rest, and Back returns.
- A channel is white only for a new reply that is open when he presses the thread, and the thread opens at the first of those.
- A refresh or a new version keeps what he opened, what he hid, and the post he was reading.
- The same works on his phone, with nothing scrolling sideways.

## Revisions

1. The first design.
2. After Jarvis's round 1: new replies in folded discussions count only on their own line. What is said to Jordan stays in view below the third level. The tab keeps what Jordan opened or hid, and the post he was reading.
