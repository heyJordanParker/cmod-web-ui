# Every open task in one list, the most important first

## Problem
Jordan can't see how important a piece of work is, or who asked for it, until an agent has started it. On 12-23, 381 tasks are open in 16 channels, and 283 of them wait to start. The web app shows them one project at a time, by stage. So he opens threads one by one, or learns of the work once it runs.

> I can't direct the work correclty because I'm unaware of most of it
> <cite>Jordan, 12-16, #th_zpvlha3ovosy</cite>

> And formal importance so I can see the assigned importance early in the process & be able to correct.
> <cite>Jordan, 12-23, #th_c4hdoanvrip3-4r2cpj</cite>

What a priority is, who sets it, and what agents do with it is #th_femejrha2pkj. This is what he sees and presses.

## cmod-web-ui
### Capabilities
```diff title="Capabilities.md"
+- A person sees every project's open tasks in one list, the most important first, each with why it is that important and whether they approved it.
+- A person sees which tasks are new since they last looked, on top of their priority and in a tab of their own.
+- A person changes how important a task is in that list, on a project's Board, in the task's thread, and with cmd+K, and the agent that has a task hears at once that they made it urgent.
```
### Precedent
Linear, which Activity and the project's Board copy already.
- The list is Linear's issue list across all teams, grouped by priority: Urgent, High, Medium, Low, then No priority. A group's heading holds its count and folds it.
- The icons are Linear's: a filled square with an exclamation mark for Urgent, and three bars with three, two, or one filled for the rest. The icon is the button that opens the four levels, and P opens it on the picked row.
- It stands in the sidebar under Activity, as Linear's lists of issues stand under its Inbox.

```diff title="Precedent.md"
+- Deviation: a row of Tasks holds the reason for its priority, where Linear's holds only the icon <- Jordan corrects the priority from that line, without opening the thread.
+- Deviation: Tasks has a tab for what the person approved and one for what agents found, where Linear's tabs are by status <- Jordan asked to see where work came from.
+- Deviation: a new task stands in New until the person opens it, changes it, or marks all as seen, where Linear's Triage has each one accepted <- agents triage here, and about 200 tasks come in a day.
```
### API changes
```diff
+ GET  /api/board/tasks              every open task, as a row: its title, labels, task, and the reason for its priority
+ POST /api/board/tasks/:id/priority sets a priority, and tells the agent that has the task when it became urgent
+ GET  /api/board/tasks/seen         what the person has looked at
+ PUT  /api/board/tasks/seen         marks all as seen, and takes it back
+ POST /api/board/tasks/:id/seen     marks one as seen
```
### Depends on
- `cmod/Board`: `tasksList` for every channel, `thread`, and `label`, as today.
- `cmod/Sessions`: `send`, the call a prompt typed in the app uses today.
- `anyhost/KeyValue`: what the person has looked at, beside their picks and drafts, so the Mac and the phone agree.
- The labels `priority` and `source` of #th_femejrha2pkj.

### How an agent hears that its task is urgent
The app sends the session that has the task a prompt from the person: "#<the task> is urgent now." It goes to who holds the claim, or else to who the task is assigned to. A working agent gets it at its next tool call. Any other change of priority sends nothing, and counts when that agent takes its next task.

What `urgent` means stays with us, in this app and in /triage. cmod changes nothing.

Refused:
- **The Board tells the assignee.** cmod would give one of our labels a meaning, for everyone who runs it.
- **A reply in the thread in his name.** The first post of his after a question answers it, so a press on Urgent would answer an open question for him.

## Overlaps
- **Who asked for a task** is the label `source`, which #th_femejrha2pkj owns and sets beside `priority`: `jordan` when his words ask for the work or approve it, `agent` when an agent found it. This design only reads it. Its first post alone does not tell it: a program that read all 381 took a request of his for one an agent made.
- **Why a task has its priority** stays in the first post's `Priority:` line, which #th_femejrha2pkj writes. The web app reads it and stores nothing.
- **Who set a priority** is in the Board already: `thread` answers each label change with who made it. The rule of #th_femejrha2pkj that keeps his level reads it there.

## UX changes
```diff title="UX.md, a new place"
+# Tasks
+
+## Press Tasks, under Activity
+Sees: every project's open tasks in one list, under Urgent, High, Medium, Low, and No priority, each with its count. A row shows the icon of its priority, its title, the reason for its priority, whether you approved it, its project, its stage, who holds it, and its age. In each group the new tasks come first, the newest on top, bold and with a blue dot. Then comes what has not started: Todo, then Backlog, then Triage, and in each of them what you approved, the oldest first.
+Goes to: Tasks
+
+## Look at where a task came from
+Sees: "You approved" in white, for what you asked for or approved, "Agent found" in grey, and "No source" in a frame
+Goes to: stays
+
+## Look at Tasks in the sidebar
+Sees: its name in white while a task is new, as a channel's is. It has no number.
+Goes to: stays
+
+## Press New
+Sees: the tasks agents filed since you last looked, in the same groups, the newest on top. Opening one or changing its priority takes its dot, and its row stays until you leave the tab.
+Goes to: stays
+
+## Press "Mark all as seen"
+Sees: every dot gone, New at 0, and "50 marked as seen" with Undo
+Goes to: stays
+
+## Press You approved, Agents found, or No source
+Sees: those tasks alone, in the same groups. Each tab holds its count.
+Goes to: stays
+
+## Press the icon of a priority, or P on the picked row
+Sees: Urgent, High, Medium, and Low, with a check on the one that is on
+Goes to: stays
+
+## Pick another priority
+Sees: the row move to its group at once. Its reason now starts with "Was High:", so what the agent had set and why stays readable. Made urgent, its agent hears it at once. Any other change counts when that agent takes its next task.
+Goes to: stays
+
+## Press a row, or move with J and K and press Return
+Sees: its thread beside the list. On a phone it covers the list, and going back finds the same place.
+Goes to: the thread
+
+## Press the heading of a group
+Sees: the group folded to its heading, or open again
+Goes to: stays
+
+## Right click a row, or hold it on a phone
+Sees: Priority with the four levels, Copy link, Open in new tab, and Open channel
+Goes to: stays
```
```diff title="UX.md, Thread"
+## Press the priority above the first post of a task
+Sees: the same four levels
+Goes to: stays
```
```diff title="UX.md, Project Board"
 ## Press Board beside a project's Overview
-Sees: ... What waits on them comes first, then what an agent holds. ...
+Sees: ... What waits on them comes first, then what an agent holds, then the rest, the most important first. Each card starts with the icon of its priority. ...
+
+## Press the icon of a priority on a card
+Sees: the same four levels
+Goes to: stays
```
- cmd+K holds "Set priority" in an open thread, and "Tasks" under Pages.
- Tasks has no number in the sidebar, because the one red number is Activity's.
- No color marks a level, because orange means "waits on you" in this app.
- A project's Board changes one order: cards nobody holds stood the newest first, and now stand by priority, then the newest first.

## Architecture
1. **One Precedent?** Yes, Linear.
2. **Do the Modules' Precedents hold?** Yes, both copy Linear for the Board already.
3. **First principles?** Two facts on each task, its priority and who asked, each stored once as a label, and one on the person, what they have looked at. The reason is a line of the first post. The groups, order, counts, and "Was High" are worked out from them.
4. **Does today's Architecture support it?** Yes. The Board stores and lists any label, and the server already keeps lists current for every page.
5. **One simple call?** Yes. One call reads the list, one sets a priority, and whether an agent has to hear it is decided inside.

- `cli/src/shared/priorities.ts`: the levels, their names, and the priority of a task.
- `cli/src/shared/tasks.ts`: a row, its reason, who asked, and the groups in order.
- `cli/src/server/tasks.ts`: every open task of one channel or of all, the call that sets a priority, and what the person has looked at: one time, and the tasks they looked at after it. The project's Board reads through it too.
- `cli/src/server/held.ts` keeps the list and sends the rows that change. A reply reads nothing again.
- `cli/src/app/components/priority.tsx`: the icon and its menu, one for every place.
- `cli/src/app/screens/tasks.tsx`: the screen.

**The wait:** the first open reads 381 tasks in 0.6 seconds, as 62 KB. The whole texts would be 294 KB, so a row carries its title and reason alone. The page keeps its last answer, so later opens draw at once.

**Order of the build:** the server part first. The screen goes out once #th_femejrha2pkj has the labels on the tasks, as it says there. No other project changes.

## Verification
- `bun test`: the groups and their order, a task with no priority last, new tasks on top until they are looked at, the reason read from a first post, "Was High" once the label differs, and a closed task gone.
- `cli/tests/tasks.test.ts` holds seven of them.
- On the live Board through a server that refuses each write, at 1440 by 900 and at iPhone 15 size in headless Chrome:

| Check | Result |
| --- | --- |
| The count, against `cmod board tasks` | 381 and 381 |
| A press on Urgent until the icon shows it | 32 ms at Mac size, 76 ms at phone size |
| The same task in its thread and on dent's Board after | Urgent in both, and first in its column |
| 51 tasks filed in the past 3 hours | 51 dots on top of their groups, and New 51 |
| Opening one | New 50, and its row still there |
| Mark all as seen, then Undo | New 0 and "50 marked as seen", then New 50 |
| dent's task made urgent | one prompt to dent's session, "#th_w2vwi3zqbob7 is urgent now.", caught before it was sent |
| J, J, P, Esc, Return, Esc | picks, opens the levels, closes them, opens the thread, closes it |

The priorities and reasons in the pictures are examples I wrote for the trial. No finger on a real iPhone has tried it.

## Done when
- The released app's Tasks holds as many rows as `cmod board tasks` lists.
- Jordan changes a priority in Tasks, on a project's Board, and in a thread, on his Mac and his phone, and each place shows it.
- A task an agent files shows as new on both, until he looks at it on one.
- He makes a task urgent, and its agent's session holds the prompt.

## Revisions
1. The first design.
2. New tasks stand on top and in a tab of their own. The app tells the agent of an urgent task, and cmod changes nothing. `source` is owned by #th_femejrha2pkj, and its words here fit what he approved too.
