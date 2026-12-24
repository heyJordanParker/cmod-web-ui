# A person sees what each commit and each finished task took, in time and tokens

## Request
Jordan, 12-17:
> this should also add the proejct view to our web view; and we want to have a dashboard for each project as it's first tab (in both the herdr view & the web view) - in that dashboard we want to track our stats similar to how the php# session is tracking them - time/tokens per commit and task, token usage per minute/hour, total # of agents running, latest commits,  current work from the board, current goals, etc - useful data for me to overview how things are going

- **"time/tokens per commit"**: each line of Latest commits says it.
- **"and task"**: a new list, Finished tasks, says it for the last six.
- The rest of the sentence is on the Overview since 1.2.

## Related requests
Jordan, 12-14:
> also we want to be able to track this data per project automatically for all projects

It reads any project that has a checkout on the machine.

Jordan, 12-20:
> we need HISTORICAL DATA to be able to tell us what costs how much, nto a LIVE fukcing track.

The numbers come from cmod's log of past requests.

Jordan, 12-24:
> this needs to be planned accordingly & definitely won't be part of CMOD.

He said it on comparing agents before and after a change. This design adds nothing to cmod. It reads the sum cmod has today, in one file, so another source can take its place there.

## Problem
Jordan opens a project's Overview to see how work goes. It lists commits and open tasks, and says of none what it took. On 12-24 the thread that put files into the message box took 28.4M tokens and 45 minutes, and only a command in a terminal says so.

## Why
He sees which work was expensive where he already looks.

## Goal
> also we currently track our numbers? i.e. how much each task takes in terms of time, tokens, etc?
> <cite>Jordan, 12-20</cite>

## Current state
A commit shows its hash, its checkout, and its age. Finished tasks stand only on the project's Board, with no cost.

## Solution
The server asks cmod for the sums by commit and by task, keeps them, and the Overview draws them in the lines it has. Herdr's Overview already draws the same lists with the same words, and both apps count by the same rules.

## User's perspective
- **New:** the tokens and the active time of a commit and of a finished task.
- **Stays:** everything on the Overview.
- **Gives up:** nothing.

Two things the numbers can not say, because cmod counts by turn, and a turn belongs to the tasks its prompt names:
- Several commits of one turn share its cost. The line says so, "shared by 3 commits".
- Work inside another task's turn counts to that task. Two of the six newest finished tasks here, both releases, say "no work recorded" for that reason.

## UX
Jordan opens the Overview of cmod-web-ui. Latest commits and Finished tasks are there at once. The costs come into their lines after the sum answers, 13 seconds later on a Mac at load 100, and at once on every later visit. He reads "28.4M tokens · 45m" under a finished task and presses it to read its thread.

| Change | Asked, approved, or neither |
| --- | --- |
| Tokens and time on a commit's line | Asked |
| Finished tasks, with tokens and time | Asked, "per commit and task" |
| "shared by 3 commits" | Part of the number, which is false without it |

| Control | Taken from |
| --- | --- |
| A finished task's line, and its press | The Overview's own Current work |
| The words and the list of six | Herdr's Overview |

Changes to `UX.md`, a new place before `# Project Board`:
```diff
+# Project Overview
+## Look at Latest commits
+Sees: the eight newest commits, each with the tokens and the active time it took, its hash, its checkout, and its age. Commits made in one turn say how many share the cost. One no session made says "no session". A cost not read yet is left out, and comes into the line by itself.
+Goes to: stays
+## Look at Finished tasks
+Sees: the six tasks finished last, each with the tokens and the active time of every agent that worked on it, and its age. One with nothing in the log says "no work recorded".
+Goes to: stays
+## Press a finished task
+Sees: its thread
+Goes to: the thread
```

## Architecture
```text
 the Overview
      |  asks every minute while it is open
      v
 /api/projects/:owner/:name/costs      + answers at once with what is held
      |                    |
      v                    v
 cli/src/server/costs.ts   the Board's finished tasks
      |  + runs behind the answer, one read at a time for each list
      v
 cmod telemetry sum --by commit | task
```
`costsOf` in `cli/src/shared/project.ts` turns the rows into the cost of one commit or task:
- **Every row counts.** A commit made over two turns is in two rows, so its cost is both. Here 14 of 80 commits were.
- **A name counts once in a row.** One commit stood twice in its row and read twice its cost.
- **A sum starts an hour before the work was written.** It takes the author's time, because a rebase renews the commit's own. By the commit's own time, one commit read 1.4M tokens in place of 11.0M.
- **A task counts every project's agents.** With this project's alone, the message box thread read 20.7M in place of 28.4M, because its review ran in another project.

1. **One Precedent?** Yes. The Overview copies Linear's project overview, as Herdr's does.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact, the logged request, stored once by cmod. A cost is worked out from it.
4. **Does today's Architecture support it?** Yes. The server holds what the page asks often in other places too.
5. **One simple call?** Yes, one route answers both lists.

The wait: the page draws in 1 to 2 seconds, as today, and waits for no sum. The first sums took 2 to 3 seconds for 8 hours of work, and over 30 for two days at load 100. A call to `cmod/Telemetry` ends at 30 seconds, so the server runs the command, which has no such end. The load: a list is read again after 10 minutes, only while the page is open, and only until its newest item is an hour old. After that nothing in it changes.

Decisions: none.

## cmod-web-ui, `.`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person starts a session as any agent a folder has, on any machine, with a prompt.
 - A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
 - A person can see on every screen that the page has stopped updating, and have it try again.
 - A person gets a browser notification when a session starts to need them.
 - A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
 - A person turns each of our mods on or off, removes it, and sets its options in Settings.
 - A person reads the Log of every mod's failures and warnings, filtered by mod, and copies one.
 - A person reads the Board as Slack: channels in sections, each a stream of threads, a thread beside it, and a composer that posts with Return.
 - A person creates, renames, archives, and deletes channels, and saves a filter of channels and labels as a dynamic channel every Board client lists.
 - A person types / in any message box to find any Skill the agent it goes to can run, and sends it as one.
 - A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
 - A person can copy a reference from a post and paste it anywhere as a working reference.
 - A person types # in a message to the Board to pick the hashtag that says what it is.
 - A person finds what they pick most and latest first in the @, /, and # menus, on every device.
 - A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back.
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
 - A person can see an artifact full screen, with what they set in it kept.
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
 - A person reads what an edited post said before, and what each edit changed.
 - A person reads one time the same way in every app, and opens its date and clock time from the label.
 - A person sees who is typing in a thread, and which agent is thinking in it.
 - A person reads a thread as its main replies, with each reply's own replies nested under it.
 - A person folds and opens any discussion in a thread, and finds agents' discussions folded.
 - A person answers a Proposal, a Question, or Options with one press or one key, or types a reply as always.
 - A person selects any text of a post in a thread, and quotes it in their reply, as many parts as they answer.
 - A person swipes a post to reply to it.
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
 - A person sees what needs their answer above everything else unread, and answers one and gets the next, from the keyboard or the phone.
 - A person can read the key of an action beside it, in its menu or on its button.
 - A person gets a row in Activity only when an agent asks or tags them, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
 - A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Report, and its thread's stage, due date, verdict, and goal.
 - A person sees the result of every press at once, and a press the server refuses goes back and says why.
 - A person finds the thread they just had open when they go back to Activity on the phone.
 - A person undoes a snooze.
 - A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
 - A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
 - A person opens a project's Overview: agents running, tokens per minute and per hour, open tasks, goals, and the newest commits across its checkouts, the same numbers Herdr's Overview shows.
+- A person can see on a project's Overview what each of its newest commits and finished tasks took, in tokens and active time, the same numbers Herdr's Overview shows.
 - A person opens a project's Board: its tasks in one column per stage, each with who holds it, what it waits on, and its age, and the past day's finished tasks in Done.
 - A person sees how important a task is on its card and in its thread, and changes it there.
 - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
 - A person sees each project's roles and the role each session works in.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```
### Precedent
T3 Code's web app. No new deviation.
### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `cmod/Opener`: opens a thread, channel, or project reference, or an artifact full screen over the `session` it names, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.
### Depends on
```diff
+- cmod: the command `cmod telemetry sum`, for what a commit and a task took.
```
The rest stays as in `Module.md`.

## Related work
Decisions: [0002](../../architecture/decisions/0002-the-web-app-draws-its-own-ui.md), so the web app and Herdr share the data and not the drawing.
Designs: none

## Overlaps
The four rules of a cost stand in Herdr's `herdr/project.js` too, because no code is shared between the two apps. cmod owns the log and its rows.

## Plan
1. The server's costs and the lines on the Overview, in one push.

## Verification
- `bun test tests/project.test.ts tests/costs.test.ts`: a commit in two rows has the cost of both, a name counts once, and old work is read once.
- The Overview of cmod-web-ui in a headless browser at Mac and iPhone size: eight commits and six tasks, each with a cost or its words.
- One commit's tokens beside `cmod telemetry sum --by commit --commit <sha>`: the same.

## Done when
- Each of the newest commits and finished tasks on the Overview shows its tokens and time, or says that none are recorded.
- The same commit shows the same numbers in Herdr.

## Revisions
1. The first.
