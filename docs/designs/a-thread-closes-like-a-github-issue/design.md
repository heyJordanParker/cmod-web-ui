# A thread closes like a GitHub issue

## Problem
Whoever reads a channel in the web app can not close a thread once its work is done. The app cancels a task and finishes none, and a plain post can not end at all. So every finished thread started as a plain post stands among the open ones for good. 128 of the 496 open threads on the Board are plain posts, 17 of them Jordan's. In #ideas, all 5 open threads are.

Source:
> how the f*ck can I get rid of a thread in projects whne it's completed?
>
> how do AGENTS do it? what does our PRECEDENT say?
>
> while the UX is like one of chat, this isn't a sequential chat. Threads hold actual work. We need a way to organize it.
> <cite>Jordan, 12-23, #th_f4f5nrzuzqij-45ncpj</cite>

> aren't THREADS tasks? like f*cking github issues?
> <cite>Jordan, 12-23, #th_f4f5nrzuzqij-46h9pj</cite>

## cmod-web-ui
### Capabilities
```diff
- A person filters any channel for a moment, with finished work hidden until they show it.
+ A person filters any channel for a moment.
+ A person closes any thread, as completed or as not planned, and opens it again.
+ A person reads a channel's open threads and its closed threads apart.
```
### Precedent
```diff
+- Deviation: a thread closes and opens again as a GitHub issue does, and a channel lists Open and Closed <- Jordan asked why a thread is not like a GitHub issue, and Slack's threads never end.
```
### API changes
None for others. In the app's own API, `POST /api/board/threads/:id/close` with `as: completed | not planned`, and `POST /api/board/threads/:id/reopen`. `POST /api/board/tasks/:id/cancel` goes.
### Depends on
cmod's Board, for one change: a thread completes without a claim, as it already cancels without one, and a plain post becomes a task as it closes.
Today `tasksComplete` refuses whoever holds no claim, and `tasksClaim` refuses a task that is assigned to another, claimed by another, or waiting. So a person could close only a task nobody holds.

## Overlaps
none

## UX changes
```diff
# Thread
+## Press "Close thread", beside Reply in the message box at the end
+Sees: the thread closed as completed at once, "Closed" on its first post, and "Reopen thread" in the button's place. The thread leaves Open in its channel and stands in Closed.
+Goes to: stays
+
+## Press the arrow on "Close thread"
+Sees: "Close as completed" and "Close as not planned". A press on one closes the thread that way.
+Goes to: stays
+
+## Type a reply, then press "Close with reply"
+Sees: the reply sent, and the thread closed
+Goes to: stays
+
+## Press "Reopen thread"
+Sees: the thread open again, and back in Open in its channel
+Goes to: stays
+
+## Right click a thread in a channel, hold it on a phone, or open the three dots of an open thread
+Sees: "Close as completed" and "Close as not planned" at the end of the menu, or "Reopen thread" on a closed one
+Goes to: stays
# Channels
+## Open a channel
+Sees: its open threads. Over them stand Open and Closed, each with its count.
+Goes to: the channel
+
+## Press Closed
+Sees: the closed threads alone, in the same order
+Goes to: stays
```
What goes, and what takes its place:
- The "Finished" button above a channel, which mixed finished threads into the open ones. Closed takes its place.
- The number beside a channel's name. It stands on Open and on Closed.
- "Cancel the task", with its dialog that asks for a reason. "Close as not planned" takes its place, and a reason is a reply sent with it.
- The words "Done" and "Canceled" on a closed thread. They become "Closed" and "Not planned", because Done is what clears a row in Activity.
- The hint "Close" on the cross of a thread's panel. It becomes "Close the panel", because "Close thread" now says something else.

What stays: a thread's row in Activity leaves only by Done or a snooze, as Jordan decided. A reply to a closed thread leaves it closed, as on GitHub.

Each control and its source, all from GitHub's issue page and issue list:

| Control | On GitHub |
| --- | --- |
| Close thread, left of Reply | "Close issue", left of "Comment" |
| Close with reply | "Close with comment" |
| the arrow with two choices | "Close as completed", "Close as not planned" |
| Reopen thread | "Reopen issue" |
| Open 5, Closed 2 | "Open" and "Closed" with their counts, over the list |

The two lists are drawn with the tabs Activity has.

## Architecture
1. **One Precedent?** GitHub Issues, for how a thread ends and how a list keeps the ended ones apart.
2. **Do the Modules' Precedents hold?** Yes. Channels stay Slack's, and a project's Board stays Linear's, whose Done column shows a thread closed as completed.
3. **First principles?** A thread is open or closed. The Board's task state holds it: `completed` and `canceled` are closed, and everything else, a plain post included, is open.
4. **Does today's Architecture support it?** Yes, with the one change in cmod. A press draws at once and goes back when the Board refuses it.
5. **One simple call?** `closeThread(thread, as)`.

Rejected: T3 Code's Settle, a check on each row with a folded section under the list. That check is Done in Activity already, so one sign would do two things, and a channel's newest thread stands at the bottom, where the section would be.

Undo: publish the version before it again. A thread closed meanwhile stays closed, and that version shows it under Finished.

## Verification
On a Board of its own, at Mac and iPhone size:
- a plain post, a task nobody holds, one an agent claimed, and one that waits each close as completed and as not planned, and reopen
- the press draws in under 100 ms, and a refused one goes back with its reason
- a closed thread stands only in Closed, and both counts change by one
- "Close with reply" stores the reply and closes the thread
- the closed thread's row in Activity stays

The prototype on branch `prototype/th_dynpel77olnm` drew a close in 28 ms on the Mac size and 33 ms on the iPhone size, with every write held back.

## Done when
Jordan has approved it, the checks above pass, and it is in a release after cmod's change.

## Revisions
1. First design.
