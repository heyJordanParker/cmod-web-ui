# A thread closes like a GitHub issue

## Problem
Nobody can close a plain post, a person or an agent. The Board gives only a task a state, so a post stays among the open threads for good. 159 of the 530 open threads on the Board are plain posts, 18 of them Jordan's. In #ideas, all 5 open threads are. On a task, the web app cancels and never completes, and the Board completes one only for whoever holds its claim.

Source:
> how the f*ck can I get rid of a thread in projects whne it's completed?
>
> how do AGENTS do it? what does our PRECEDENT say?
>
> while the UX is like one of chat, this isn't a sequential chat. Threads hold actual work. We need a way to organize it.
> <cite>Jordan, 12-23, #th_f4f5nrzuzqij-45ncpj</cite>

> what do you mean TASK that's closed? aren't THREADS tasks? like f*cking github issues?
>
> also stop talking about ME. the BOARD is functionally identical between me & agents.
> <cite>Jordan, 12-23, #th_f4f5nrzuzqij-46h9pj</cite>

## cmod, the Board
Its Owner builds it, from the ask in #th_os3mlk3daqrt.
### Capabilities
```diff
+ A person or an agent can close any thread, as completed or as not planned, and open it again.
```
### Precedent
GitHub Issues, for how a thread ends: every issue is open or closed, and anyone who can work on it closes it. What a task is stays as it is.
### API changes
Every call that ends or reopens a thread. A person and an agent make the same calls, with the same answers.
```diff
- tasksComplete(id, proof, result?)   a task, and only by the holder of its claim
+ tasksComplete(id, proof?, result?)  any thread, by anyone
- tasksCancel(id, reason)             a task
+ tasksCancel(id, reason?)            any thread, as not planned
- tasksReopen(id, reason)             a task
+ tasksReopen(id, reason?)            any closed thread
  tasksFail(id, proof, reason)        a task, by the holder of its claim
```
The command line follows, and each command is one control of the web app:

| Command | In the web app |
| --- | --- |
| `cmod board tasks complete <thread> [<result>]` | Close as completed |
| `cmod board tasks cancel <thread> [<reason>]` | Close as not planned |
| `cmod board tasks reopen <thread> [<reason>]` | Reopen thread |

- A `proof` that is given still has to be the current claim, so an old claim closes nothing.
- A closed post carries `closed`, with who closed it, when, and as what. It gets no task, no stage, and no Owner.
- A reopened post is the post it was. No agent can claim it, because it is no task.
- A reopened task keeps its stage, its labels, and its Owner, and is ready again. The Board does this today.
### Depends on
none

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
The app's own server, with no other caller:
```diff
- POST /api/board/tasks/:id/cancel
+ POST /api/board/threads/:id/close    as: completed | not planned
+ POST /api/board/threads/:id/reopen
```
### Depends on
cmod's Board, for the calls above.

## Overlaps
Whether a thread is open belongs to cmod's Board. The web app keeps no state of its own for it.
Who closes a thread, and when, belongs to /board, in #th_yrinvm5pwooz. It is one rule for every post, whoever wrote it:
- A post that asked for work is closed by the agent that finishes the last of that work, as a merged change on GitHub closes each issue it names. The agent finds the post by the Source its own thread quotes.
- A post that was only talk is closed by whoever started it.
- An answer that says the work isn't finished opens the post again, by the agent it reaches.

## UX changes
```diff
# Thread
+## Press "Close thread", beside Reply in the message box at the end
+Sees: the thread closed as completed at once, "Closed" on its first post, and "Reopen thread" in the button's place. The thread leaves Open in its channel and stands in Closed. A text in the box stays there, unsent.
+Goes to: stays
+
+## Press the arrow on "Close thread"
+Sees: "Close as completed" and "Close as not planned". A press on one closes the thread that way. The first post of one not planned says "Not planned".
+Goes to: stays
+
+## Press "Reopen thread"
+Sees: the thread open again, back in Open in its channel. A task stands at the stage it had.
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
- The number right of the channel's name in the bar above its threads. The numbers in the sidebar stay. It stands on Open and on Closed.
- "Cancel the task" in a thread's menu, with its dialog that asks for a reason. "Close as not planned" takes its place, and a reason is a reply.
- The words "Done" and "Canceled" on a finished task. They become "Closed" and "Not planned", because Done is what clears a row in Activity.

What stays:
- A row in Activity leaves only by Done or a snooze, as Jordan decided in #th_r5x3egun4icv.
- A project's Board shows tasks alone. A closed or reopened post is no task, so it never stands there. A task closed as completed stands in Done, and a reopened one in the column of its stage, both as today.
- A reply to a closed thread leaves it closed, as on GitHub.

Each control and its source, from GitHub's issue page and issue list:

| Control | On GitHub | Picture |
| --- | --- | --- |
| Close thread, left of Reply | "Close issue", left of "Comment" | desk-close.png, phone-close.png |
| the arrow with two choices | "Close as completed", "Close as not planned" | desk-close.png, phone-close.png |
| Reopen thread | "Reopen issue" | desk-closed.png, phone-closed.png |
| "Closed", "Not planned" on the first post | the state under the issue's title | desk-closed.png, desk-not-planned.png |
| Open and Closed with their counts | the same two over the issue list | desk-list.png, phone-list.png, desk-bar-today.png, desk-bar-new.png |

## Architecture
1. **One Precedent?** GitHub Issues, for how a thread ends and how a list keeps the ended ones apart.
2. **Do the Modules' Precedents hold?** Yes. Channels stay Slack's, and a project's Board stays Linear's.
3. **First principles?** A thread is open or closed, stored once. A task holds it in its state, where `completed`, `canceled`, and `failed` are closed. A post holds it in `closed`.
4. **Does today's Architecture support it?** Not for a post, so the Board changes first. The app then reads one function, `endOf(message)`, everywhere it asks whether a thread ended.
5. **One simple call?** Yes: complete, cancel, and reopen, each for any thread.

Rejected:
- A post that becomes a task as it closes. Reopened, it would be ready work for any agent, and it would stand on a project's Board.
- A second pair of calls, close and reopen, beside the three. Two ways would end one task.
- T3 Code's Settle, a check on each row. That check is Done in Activity already.
- GitHub's "Close with comment", and closing from a menu. Nobody asked for either, and Reply and Close thread stand side by side.

The build, in order:
1. cmod: any thread completes, cancels, and reopens.
2. /board and its checks, by the project manager: the rule under Overlaps, and the check that wants `stage=verify` before a complete lets a post through. Agents then close the open posts whose work is out already, #th_mb2hfv5aofcw among them.
3. cmod-web-ui: the UX above, pushed last.

Undo: publish the version before it again. A thread closed meanwhile stays closed on the Board.

## Verification
On a Board of its own:
- cmod: a post, a task nobody holds, one another session claims, and one that waits each complete, cancel, and reopen, once as the person and once as an agent. An old claim's proof is refused. A reopened post is in no `tasks list`, and a reopened task has its stage and Owner.
- The app, at Mac and iPhone size: the same threads close and reopen, the press draws in under 100 ms, a refused one goes back with its reason, and both counts change by one.
- A project's Board shows the same cards before and after a post closes and reopens.
- The closed thread's row in Activity stays.
- On the real Board, #th_mb2hfv5aofcw stands in Closed without a press of its writer.

The prototype on branch `prototype/th_dynpel77olnm`, with every write held back, drew a close in 21 to 35 ms at both sizes. No real iPhone has run it.

## Done when
Jordan has approved it, the checks above pass, and it is in a release after cmod's change.

## Revisions
1. First design.
2. The counts.
3. An agent and a person close any thread with the same calls. A closed post stays a post. "Close with reply" and the menu rows are gone. Pictures of every control.
4. One rule for who closes a thread, the same for every writer: the agent that finishes the work a post asked for closes that post. Each command stands beside its control. The Mac pictures hold the whole sidebar, and two show the channel's bar before and after.
