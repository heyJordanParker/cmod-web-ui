# A person sees what used the week

## Request
> can we get similar levels of data, improved UX, and a way better overall design quality of our web ui?
> <cite>Jordan, 12-26</cite>

He wrote it under two pictures of oneclaude's dashboard, split by project and by worktree.

- **"similar levels of data"**: every number of the dashboard about his spending, his accounts, and their requests also stands on our Usage page.
- **"improved UX"**: he finds what used the week without reading a table, and goes from a project to its worktrees.
- **"way better overall design quality of our web ui"**: on this page, because he wrote it about these numbers.

> sure but we want a breakdown by worktree too
> <cite>Jordan, 12-26</cite>

- **"a breakdown by worktree too"**: which checkout of a project spent what.

I showed him a prototype with two layouts, and asked which one he wants:

> jesus christ; get it going. This is an internal tool; I shouldn't babysit this
> <cite>Jordan, 12-26</cite>

- **"get it going"**: he saw the prototype, and wants it built. The layout is mine to pick.

## Related requests
none

## Problem
Jordan opens oneclaude's dashboard to see which project used his week, because our Usage page says less.

### Cause
1. Our page has no split by worktree, no colors in its days, no requests, and one day of the log.
2. It was made from the two calls oneclaude had then, `status()` and `usage()`. The dashboard reads the proxy itself, and got more numbers since.
3. oneclaude gave other mods only what a mod had asked for, and nobody asked for the rest.

**Root cause:** our page was decided once, from what oneclaude gave then, and nobody decided that it shows what the dashboard shows.
**Also causes:** nothing else, searched in the designs of both projects.
**Proof:** the dashboard and the page of 1.79.0, side by side with the same week.
**Decided by:** the cmod-web-ui orchestrator.

## Why
He sees what used the week at one look, and can act on it from any device.

## Goal
none

## Current state
The page has the week's bar, a table with a plain chart, the accounts, a calendar of resets, and the log of one day, one under the other.

## Solution
The page answers three questions from the top down: how much of the week is gone, what used it, and which account runs out. Requests and the log follow. oneclaude gives the requests by the hour in a new call, `history()`.

## Ways
A is one page in that order. B has a tab each for Usage, Accounts, and Requests and log. C shows oneclaude's own dashboard in a frame.

| What has to hold | A | B | C |
|---|---|---|---|
| "similar levels of data" | yes | yes | yes |
| What used the week and which account runs out, in one look | yes | no | no |
| "way better overall design quality of our web ui" | yes | yes | no |
| It works on his phone, and Retry and Reset stay | yes | yes | no |

## User's perspective
He reads his week in our app, and needs the dashboard only for the proxy's settings and the switch of an account. Every number and button he has here today stays.

## UX
Jordan opens Usage. The bar says 78% of the week, 34% over an even pace. Under it stand $50,545 for 7 days, and a column for each day with a color for each project. He sees that parkerlabs took a fifth, and presses it: the same place shows its worktrees. He scrolls to the accounts, and sees on each one's calendar when it runs out.

Each change against today, all of them for "similar levels of data" and "improved UX":
- **What was spent stands first**, with the total, the days in colors, and each row's share and cached part.
- **Worktree** is a breakdown, and a press on a project shows its worktrees.
- **An account's calendar stands in its row**, where Weekly resets repeated each account in a second list. On a phone it stands under the account's name, with its agents and its requests.
- **Requests** by the hour, with those that failed, and the log of 7 days in place of one.

The sections stand in [ux.md](ux.md).

## Architecture
```mermaid
flowchart TD
  P["Usage page, changed: keeps only what is picked, in its address"] -->|"GET /api/usage, and /table by worktree"| S["The web server: keeps the last reading of the pool"]
  P -->|"GET /api/usage/history, new"| S
  S -->|"status, usage"| O["oneclaude/Pool: owns the accounts, the costs, and the requests"]
  S -->|"history, new"| O
```

oneclaude counts and prices everything, and our page only draws it. `history()` answers 180 KB, so the page asks for it as it opens, and not at each news of the pool.

The five projects, worktrees, or models that spent the most in 30 days have a color each, and keep it in every period. The rest is grey.

1. **One Precedent?** Yes, oneclaude's dashboard for what is shown, which he pointed at. Its look is the app's own.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact is owned by oneclaude: each request, with its cost, account, project, and result. Every number here is a sum of those.
4. **Does today's Architecture support it?** Yes, with `history()`, which oneclaude 0.17.2 has.
5. **One simple call for each action?** Yes, one for each kind of number.

No check refuses an agent anything. Decisions: none added. Data: none kept.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
 - A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
 - A person can see the subagents of a session under it, and open one.
 - A person can look at the sessions of one project, or of one worktree, alone.
 - A person can sign in to the web app once in each browser.
 - A person goes to any command, channel, thread, session, project, page, mod, or file with cmd+P or cmd+K, by its name.
 - A person finds words inside any post or conversation with cmd+P or cmd+K, also with a typo in them, and opens the place that holds them.
 - A person searches every post, and every file in the repositories of the computer the app runs on, from a panel on the right, narrows it, and opens each place beside it.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person can read what a session ran, read, and edited, and what each call gave back.
 - A person can copy any message of a session, or a link to it.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person starts a session as any agent a folder has, on any machine, with a prompt.
 - A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
 - A person can see on every screen that the page has stopped updating, and have it try again.
 - A person can read and answer everything else while one part of it can't be drawn.
 - A person gets a browser notification when a session starts to need them.
 - A person can get a browser notification when a snoozed thread comes back.
 - A person can pause every notification until a time they pick.
 - A person can set how much each channel notifies them.
 - A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
 - A person can add an account to the pool, and sign in to one again.
 - A person can use a reset an account has, and retry one the pool refused.
-- A person can read cost and tokens by account, model, agent type, project, or time.
+- A person can read cost and tokens by account, model, agent type, project, worktree, or time.
+- A person can see what each day cost, split by project, worktree, model, agent type, or account.
+- A person can see how much of their input came from the cache.
+- A person can see how many requests each hour and each account had, and how many failed.
 - A person can have an agent optimize their usage.
 - A person turns each of our mods on or off, removes it, and sets its options in Settings.
 - A person reads the Log of every mod's failures and warnings, filtered by mod, and copies one.
 - A person reads the Board as Slack: channels in sections, each a stream of threads, a thread beside it, and a composer that posts with Return.
 - A person can start a thread in any channel, and correct a post they wrote.
 - A person can message any agent directly, and read its answer there.
 - A person can pick which agents stand in their direct messages.
 - A person can search the threads of a channel by a word.
 - A person can mark a channel, or the whole Board, as read.
 - A person creates, renames, archives, and deletes channels, and saves a filter of channels and labels as a dynamic channel every Board client lists.
 - A person types / in any message box to find any Skill the agent it goes to can run, and sends it as one.
 - A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
 - A person can copy a reference from a post and paste it anywhere as a working reference.
 - A person types # in a message to the Board to pick the hashtag that says what it is.
 - A person finds what they pick most and latest first in the @, /, and # menus and in cmd+P, on every device.
 - A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back.
 - A person can find the message they were writing on every device, until they send it.
 - A person can format a message while they write it, with headings, bold, italic, struck through, code, lists, quotes, and links.
 - A person can paste text from any app with its formatting kept.
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person can put the sections of the Board in their own order.
 - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
 - A person can see an artifact full screen, with what they set in it kept.
 - A person can find their words and picks in an artifact again after another thread, after a reload, and on every device.
 - A person can answer with a button in an artifact, which sends the answer straight to the agent that placed it.
 - A person can pick from an agent's options in a post or a reply, open each for its details, comment on it, and send the picks to the agent that asked.
 - A person can see what they answered in an artifact again, on the version they answered, and answer again.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
 - A person can browse the files of a git repository in a tree beside a thread, search them by name, and open any of them.
 - A person can see what a thread changed in a git repository, commit by commit, beside that thread.
 - A person can see what is uncommitted in a git repository, what its branch changed, and any commit a post links or a file has.
 - A person opens any picture and zooms into it to read its details.
 - A person can read code in its colors, diffs, and diagrams in a post, and copy each.
 - A person reads what an edited post said before, and what each edit changed.
 - A person reads one time the same way in every app, and opens its date and clock time from the label.
 - A person sees who is typing in a thread, and which agent is thinking in it.
 - A person reads a thread as its main replies, with each reply's own replies nested under it.
 - A person folds and opens any discussion in a thread, and finds agents' discussions folded.
 - A person answers a Proposal, a Question, or Options with one press or one key, or types a reply as always.
 - A person selects any text of a post in a thread, and quotes it in their reply, as many parts as they answer.
 - A person swipes a post to reply to it.
 - A person can read the whole message a quote of a person comes from, in place, and go to it.
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
 - A person forwards any post to agents and channels, with a message of their own.
 - A person sees what needs their answer above everything else unread, and answers one and gets the next, from the keyboard or the phone.
 - A person can read the key of an action beside it, in its menu or on its button.
 - A person gets a row in Activity only when an agent asks them, tags them, or writes them a direct message, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
 - A person gets a row in Activity for every direct message an agent writes them, unless they set that conversation to tags only or muted it. (not built)
 - A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Report, and its thread's stage, due date, verdict, and goal.
 - A person sees the result of every press at once, and a press the server refuses goes back and says why.
 - A person finds the thread they just had open when they go back to Activity on the phone.
 - A person undoes a snooze.
 - A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
 - A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
 - A person opens a project's Overview: agents running, tokens per minute and per hour, open tasks, goals, and the newest commits across its checkouts, the same numbers Herdr's Overview shows.
 - A person opens a project's Board: its tasks in one column per stage, each with who holds it, what it waits on, and its age, and the past day's finished tasks in Done.
 - A person sees how important a task is on its card and in its thread, and changes it there.
 - A person can set a task's stage, hand it to an agent, unblock it, and add or take off its labels.
 - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
 - A person can read and edit the instructions of any agent and any Skill, and see what each save changed.
 - A person sees each project's roles and the role each session works in.
 - A person can see an agent's roles beside its name, on its row and on each post.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```
### Precedent
T3 Code's web app, which has a Usage page. No line changes.
### API
No line changes. The calls of [Module.md](../../../Module.md) stay:
```diff
 - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
 - `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
 - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
 - `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
 - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```
### Depends on
cmod serve, anyhost, and oneclaude, for what [Module.md](../../../Module.md) says of each. No line changes.

## Related work
Decisions: none
Designs: [the-pool-says-its-pace-in-color](../the-pool-says-its-pace-in-color/design.md), whose bar and words each account uses. [the-usage-bar-stays](../the-usage-bar-stays/design.md), whose last reading the page shows while oneclaude is away.
Other projects: oneclaude, whose `history()` gives the requests and the log.

## Overlaps
oneclaude's dashboard shows the same numbers, and stays, because it belongs to the proxy and works without our app. Both read them from oneclaude.

## Verification
- The page's totals for today, 7, and 30 days, and its requests, equal those of the dashboard, read at the same moment.
- A headless browser picks each period, breakdown, and unit, presses a project, and goes back, on a Mac and at the size of a phone.
- `bun run check` in `cli/`: every answer of oneclaude is typed.

## Done when
- Every number the dashboard shows of spending, accounts, and requests stands on the page.
- A press on a project shows its worktrees.
- Retry, Reset, Sign in, Add account, Optimize usage, and the log work as before.

## Revisions
3. A phone shows each account's calendar, agents, and requests. Revision 2 hid them there, and 1.79.0 shows them.
2. The words of UX.md for going back from a project.
1. The first.
