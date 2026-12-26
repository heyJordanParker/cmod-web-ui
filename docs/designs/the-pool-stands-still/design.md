# The pool changes calmly in the sidebar, and a popup holds the rest

## Request
> let's move the agents # & some rich context in a popup when I hover the pool
> right now the constant changing is distracting
> <cite>Jordan, 12-26</cite>

> the next refill, and current pace should be visible in the main bar again
> just make the current pace update slower (every 5 seconds) & transition ultra smoothly not jump
>
> keep the hover as is but also the weekly pace so it's an overview too
> <cite>Jordan, 12-26</cite>

- **"visible in the main bar again"**: both stand under the pool's bar, beside the week's pace.
- **"every 5 seconds"**: the page takes the newest pace once in 5 seconds.
- **"transition ultra smoothly not jump"**: each digit rolls to the next one, and nothing beside it moves.
- **"also the weekly pace"**: the popup's first line.
- **"the agents #"**: how many agents run, the last words under the pool's bar. It moves to the popup.
- **"some rich context"**: what the pool knows beside that number. The popup holds the pace now, the next refill, and each account.
- **"a popup when I hover the pool"**: it opens while the pointer rests on the pool, and leaves with it.
- **"the constant changing is distracting"**: the numbers jumped every second or two, and the line broke into two and back.

## Related requests
> the pool shows overuse and underuse with the same yellow bar; it's confusing [...] plus the web one has less context than the CLI one
> <cite>Jordan, 12-26</cite>

Every fact he asked for then is still there. The colors stay.

## Problem
Under the pool's bar stand how fast the agents spend now and how many run. The app stands on his screen all day, and both change every few seconds, at the edge of whatever he reads. The line also breaks into a second one and back.

### Cause
**Root cause:** the design of that line, on 12-26, copied each fact of the terminal's line into the sidebar. A terminal's line is read once and scrolls away, and the sidebar stays in view. Nobody asked which facts stand still.
**Also causes:** nothing else. The Usage page shows the same facts, and he opens it to read them.
**Proof:** between two readings ten seconds apart, the agents went from 19 to 18, and the pace now from 790% to 809%. The week stayed at 80%.
**Decided by:** the cmod-web-ui orchestrator.

## Why
He reads without something moving beside it, and has more about the pool than before when he wants it.

## Goal
none

## Current state
The sidebar shows the week, the pace now, the refill, and the agents. An account's state is on the Usage page alone.

## Solution
The sidebar keeps the percent, the bar, the week's pace, the next refill, and the pace now. The pace now changes every 5 seconds, by digits that roll, and each fact has a place of its own, so none moves another. A popup holds all of it, with the agents and a line for each account.

## Ways
A moves the number of agents alone. B moves all that changes within a day, and adds the accounts. C keeps the line and updates it once an hour.

| What has to hold | A | B | C |
|---|---|---|---|
| "the agents #" in a popup | yes | yes | no |
| "some rich context" in it | no | yes | no |
| "the constant changing" ends | no | yes | yes |
| Every fact is still there, and true | yes | yes | no |

## User's perspective
He glances at the week, and points at it for the rest. He gives up nothing: each fact of the line is in the popup, and on the Usage page.

## UX
He points at the pool. A popup opens beside it: this week 37% over pace, spending now 641% over pace, 20 agents running, next refill in 1d 23h, which adds 16%. Under that stands each account with its percent, its bar, its refill, and its agents. He moves away, and it is gone. A press opens Usage, as today.

- **The popup** was asked for by him. It is the app's own, as a time's card, and opens at once.
- **An account that is refused or signed out** says so in red.
- **On a phone** nothing hovers. A tap opens Usage, which holds all of it.

```diff
-## Look at Pool at the foot of the sidebar
-Sees: how much of the week's pool is used, as a number and a bar, then how far the week is over or under an even pace, how fast the agents spend now, when the next refill comes, and how many agents run. The bar is blue up to an even pace. The part beyond it has the color of the words "over pace this week": yellow, and red far over it.
-Goes to: Usage
+## Look at Pool at the foot of the sidebar
+Sees: how much of the week's pool is used, as a number and a bar, and under it how far the week is over or under an even pace, when the next refill comes, and how fast the agents spend now. The pace of now changes every 5 seconds, and its digits roll to the new number while everything else stands still. The bar is blue up to an even pace. The part beyond it has the color of the words "over pace this week": yellow, and red far over it.
+Goes to: stays
+
+## Point at Pool
+Sees: a popup beside it, with how far the week is over or under pace, how fast the agents spend now, how many run, when the next refill comes and what it adds, and each account with its bar, its refill, and its agents
+Goes to: stays
+
+## Press Pool
+Sees: the same and more, on a page
+Goes to: Usage
```

## Architecture
```mermaid
flowchart TD
  P["oneclaude/Pool: owns the reading"] -->|"the reading the page holds today"| M["PoolMeter: the week, the refill, and the pace now, in the sidebar"]
  P --> D["PoolDetails, new: what changes, in the popup"]
  S["shared/pool-bar.ts: the words and limits of a pace, and now an account's even pace"] --> M
  S --> D
  S --> U["the Usage page"]
```
No request is added. The digits are drawn by NumberFlow, `@number-flow/react`, which rolls each digit and turns that off for a person who asked their system for less motion. `evenOf`, which says how far an account's week should be, moves from the Usage page to `pool-bar.ts`, because two places use it now.

1. **One Precedent?** T3 Code's pooled limits, which show a bar and open each account's part on hover.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** Each fact has one speed. What moves slowly may stay in view, and what moves fast is shown on request.
4. **Does today's Architecture support it?** Yes. The page holds the whole reading.
5. **One simple call for each action?** Yes, none is added.

Decisions: none added. Data: none.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
- A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
- A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
- A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
- A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
- A person can see the subagents of a session under it, and open one.
- A person can look at the sessions of one project, or of one worktree, alone.
- A person can sign in to the web app once in each browser.
- A person goes to any command, channel, thread, session, project, page, mod, or file with cmd+P or cmd+K, by its name.
- A person finds words inside any post or conversation with cmd+P or cmd+K, also with a typo in them, and opens the place that holds them.
- A person searches every post, and every file in the repositories of the computer the app runs on, from a pane on the right, narrows it, and opens each place from it.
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
- A person can read cost and tokens by account, model, agent type, project, worktree, or time.
- A person can see what each day cost, split by project, worktree, model, agent type, or account.
- A person can see how much of their input came from the cache.
- A person can see how many requests each hour and each account had, and how many failed.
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

No line changes.
### Precedent
What [Precedent.md](../../../Precedent.md) says. No line changes.
### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.

No line changes.
### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

No line changes.

## Related work
Decisions: none
Designs: [the-pool-says-its-pace-in-color](../the-pool-says-its-pace-in-color/design.md), whose line under the bar this shortens.
Other projects: none. The terminal's line stays as it is.

## Overlaps
none

## Verification
- `bun run check` and `bun run test` in `cli/`.
- A headless browser points at the pool, sees the popup, moves away, sees it gone, and presses the pool, which opens Usage with no popup.

## Done when
- The sidebar's pool holds the percent, the bar, the week's pace, the next refill, and the pace now, which changes every 5 seconds and moves nothing beside it.
- The popup holds the week's pace, the agents, the pace now, the refill, and each account.

## Revisions
1. The first.
3. The refill and the pace now are back in the sidebar, as he asked, with digits that roll every 5 seconds. The popup has the week's pace too.
