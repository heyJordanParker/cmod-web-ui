# Every window of the web app is one part

## Request
> make sure our state machines & components are reused and clean too; this smells like bespoke copies of the same code
> <cite>Jordan, 12-26</cite>

- **"components are reused"**: a window is drawn by one component. `ui/dialog.tsx` is it. Seven windows used it, and six did not.
- **"bespoke copies"**: those six each wrote their own overlay, frame, and motion on a second library.

## Related requests
> okay, review the implicit state machines first & make sure there's no bespoke logic & bullshit there; This should be a simple thing, not a 300 branched monster
> <cite>Jordan, 12-26</cite>

Whether a window lies over a screen is such a state. It stays as it is here, and is a work of its own.

## Problem
A fix to a window misses six of them: cmd+P, "Message an agent", a post's menu on the phone, an open picture, a machine's window, and "Remove" in Settings.

One such fix is missing today. He writes in a box, presses ⌘K, and closes it with Esc. The cursor is gone, so what he types next goes nowhere. T3 Code fixed that in its window, and ours never got it.

### Cause
**Root cause:** when `ui/dialog.tsx` came in on 12-17, its design did not ask which windows existed already, so it replaced none. "Message an agent" then copied the old way on 12-26.
**Proof:** `grep -r "@radix-ui/react-dialog" cli/src/app` finds six files.
**Decided by:** the cmod-web-ui orchestrator.

## Why
A fix to a window reaches every window, and the next one has a single part to copy.

## Goal
none

## Current state
Two libraries draw windows, with two sets of motion and styles.

## Solution
The six use `ui/dialog.tsx`. It gains `solid`, the look those windows have today, and T3 Code's own fix for the cursor. The second library and its styles go.

## Ways
A moves the six onto the part and gives them its glass look. B moves them and keeps their look as one variant of the part. C leaves them and shares the class names.

| What has to hold | A | B | C |
|---|---|---|---|
| "components are reused" | yes | yes | no |
| Each window looks as today | no | yes | yes |
| A fix to a window reaches all | yes | yes | no |

A was built and seen: ⌘K turned black over a blurred page, which he never asked for.

## User's perspective
Each window stands where it stood, looks as it did, and closes the same way. When it closes, the cursor is back where he was writing.

## UX
He writes a message, presses ⌘K, and presses Esc. He types on, and the letters land in his message.

- **The cursor comes back**, after each of the six. It is a side effect he did not ask for, copied from T3 Code.
- No window moves, and no control changes.

```diff
+## Close a window
+Sees: what it covered, with the cursor where it was before
+Goes to: stays
```

## Architecture
```mermaid
flowchart TD
  W["Thirteen windows: each owns its content and its place"] -->|"Dialog, DialogPopup"| D["ui/dialog.tsx: owns the overlay, the frame, the motion, and the cursor"]
  D --> B["Base UI: owns the focus trap, Esc, and a press outside"]
  R["Radix Dialog: gone"]
```

A window says what it holds and where it stands. The part does the rest.

1. **One Precedent?** T3 Code's `ui/dialog.tsx`.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** One fact: a window is open or not, held by who opened it.
4. **Does today's Architecture support it?** Yes. The six went around it.
5. **One simple call for each action?** `<Dialog open onOpenChange>` for every window.

Data: none. Decisions: none added. No check refuses an agent anything.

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
```

No line changes.
### Precedent
What [Precedent.md](../../../Precedent.md) says. No line changes.
### API
```diff
 - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
 - `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
 - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
 - `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
 - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```

No line changes.
### Depends on
What [Module.md](../../../Module.md) says. No line changes.

## Related work
Decisions: none
Designs: none
Other projects: none

## Overlaps
none

## Verification
- A headless browser opens each of the six in 1.85.1 and in the new build, on a Mac and a phone, and reads its place, its size, its cursor, and what Esc and a press outside do.
- The same browser picks a thread in ⌘K and types. The words land in that thread's box.
- `bun run check` and `bun run test` pass in `cli/`.

## Done when
- Each of the six stands and closes as in 1.85.1.
- `grep -r "@radix-ui/react-dialog" cli/src/app cli/package.json` finds nothing.

## Revisions
1. The first.
