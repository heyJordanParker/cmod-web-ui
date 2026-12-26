# A busy Mac fails no correct test of the web app

## Request
> I want to time everything in processor seconds, not clock seconds. In all proejcts.
>
> I do NOT want to hear any more excuses that "the mac is overloaded". Shit should be fast & not accumulate.
> <cite>Jordan, 12-26</cite>

- **"time everything in processor seconds"**: a test that judges speed reads the processor time of its own work.
- **"not clock seconds"**: bun's limit of 5 clock seconds no longer decides alone that a test failed.

## Related requests
none

## Problem
An agent that builds the web app runs the suite. On 12-26 it failed 7 tests in one run and 4 in another, and the same tests passed when run again. Each false failure costs a second run of half the suite, 30 to 35 seconds.

### Cause
1. bun stops a test after 5 clock seconds. The stopped tests start git, and used about one processor second.
2. `package.json` runs `bun test` as it comes, so that limit is the verdict. Two tests of ours read the clock in the same way.
3. The tests that start git wait for a processor and for nothing else: 24 tests gave theirs up 7,400 times because their share was over, and about 500 times by themselves.
4. A third of their own work was not theirs. An agent's session hands git a hook, `cmod telemetry commit`, so each commit of a test started cmod, which records nothing for a repository in a temporary folder.

**Root cause:** nobody decided what a stopped test means, so the clock decided it.
**Also causes:** the limits of 1,000 and 200 clock ms in `mentions.test.ts` and `silent-machine.test.ts`.
**Proof:** with a limit of 150 ms, 4 tests of three files are stopped, and all pass when they run again. Without the hook, the three files that start git use 1.4 processor seconds, and 2.2 with it.
**Decided by:** cmod-web-ui

## Why
A failed suite means the web app is broken, so nobody runs it again to find out.

## Goal
none

## Current state
A stopped test fails the suite, and the agent runs it again by hand.

## Solution
`bun run test` runs the suite, then runs each file that held a stopped test once more, with two minutes for a test. That is the way /optimize holds for every project. Its tests run without the session's git hook.

## User's perspective
The agent runs one command and trusts its exit code. A test that waits for what never comes still fails, two minutes later. So does one that hangs only sometimes.

## UX
none

## Architecture
```mermaid
flowchart TD
  T["cli/test.ts, new"] -->|runs| B["bun test, 5 seconds for a test"]
  B -->|its JUnit report| T
  T -->|only the files with a stopped test| A["bun test, two minutes for a test"]
```

- **A whole file runs again**, because bun also stops the setup of a file, and then none of its tests ran.
- **A test that failed for any other reason** fails the suite, whatever the second run says.
- **A test that passes the second time** passes the suite when the other tests of its file slowed as much the first time, because a busy computer slows them all. When it slowed alone, it waits for something, so the suite fails and names it.
- **`mentions.test.ts`** compares the processor time of the one search that froze the page on 12-25 with one second.
- **`silent-machine.test.ts`** reads no time. The read never answers, so the answer it gets proves that the wait ended.

1. **One Precedent?** Yes, bun's own runner and its report.
2. **Do the Modules' Precedents hold?** Yes, no screen changes.
3. **First principles?** A test passed, failed, or was stopped. bun's report holds which.
4. **Does today's Architecture support it?** Yes, bun writes the report.
5. **One simple call for each action?** Yes, `bun run test`.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
No line changes.
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can see what each session does now, such as working, done, or needing them, and counts of that for each project.
 - A person can find the sessions they pinned, snoozed, settled, or deleted, each kind apart.
 - A person can see the subagents of a session under it, and open one.
 - A person can look at the sessions of one project, or of one worktree, alone.
 - A person can sign in to the web app once in each browser.
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person can read what a session ran, read, and edited, and what each call gave back.
 - A person can copy any message of a session, or a link to it.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person starts a session as any agent a folder has, on any machine, with a prompt.
 - A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
 - A person can see on every screen that the page has stopped updating, and have it try again.
 - A person gets a browser notification when a session starts to need them.
 - A person can get a browser notification when a snoozed thread comes back.
 - A person can pause every notification until a time they pick.
 - A person can set how much each channel notifies them.
 - A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
 - A person can add an account to the pool, and sign in to one again.
 - A person can use a reset an account has, and retry one the pool refused.
 - A person can read cost and tokens by account, model, agent type, project, or time.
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
 - A person finds what they pick most and latest first in the @, /, and # menus, on every device.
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
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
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
 - A person reacts to a message, replies in its thread or right under it, marks it unread, or has it come back later.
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

### Precedent
T3 Code's web app. No deviation is added.
### API
No line changes.

- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: [0001](../../architecture/decisions/0001-no-browser-test-suite.md) keeps the suite free of a browser, and that stays.
Designs: none
Other projects: the shared Skills say how work is timed and when a stopped test runs again.

## Overlaps
none

## Verification
- A test that never ends, and one that hangs only the first time: each exits 1.
- A file whose tests are all eight times slower the first time: it exits 0.
- `bun test tests/mentions.test.ts` with a slow matcher: it fails.

## Done when
- `bun run test` passes on a busy Mac in one run.
- No test compares clock times.

## Revisions
2. Names what the git tests wait for, and takes the session's hook out of them. A test that hangs only sometimes fails.
1. The first design.
