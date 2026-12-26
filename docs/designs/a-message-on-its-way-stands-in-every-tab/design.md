# A message on its way stands in every tab

## Request
> wait my message didn't send & now it's gone; with all the screenshots?? what happened?
> <cite>Jordan, 12-26</cite>

- **"it's gone"**: the text was in no box and in no thread, for about a minute.

## Related requests
> EVERYTHING optimistic
> <cite>Jordan, 12-25</cite>

> that was a bug; I had a message pre refresh that persisted despine me sending it
> <cite>Jordan, 12-25</cite>

## Problem
Jordan sent a long answer with 14 screenshots. Then it was nowhere, and he wrote two short messages to ask where it was. He had it back about a minute later.

### Cause
1. The answer stood in no box and no thread, while his two short replies went out at once. One page sends the messages of a thread in order, so the replies came from a page that did not know of the answer. The Board also holds his 14 screenshots twice, 8 seconds apart, and one page stores each file once. So two pages of his browser held that thread.
2. A page empties the box in every tab, because drafts are shared. It draws the message only in itself, though the list of messages on their way is shared too.

**Root cause:** [each-fact-has-one-owner](../each-fact-has-one-owner/design.md) copied the outbox of T3 Code's phone app, where one page is all there is. It never said what a second tab shows.
**Also causes:** nothing somebody met. I searched the causes in the designs here, and the Board for "two tabs", "second tab", "other tab", and "on its way".
**Proof:** in 1.85.3, with two tabs on one thread and no answer to the uploads of the first, the second shows an empty box, no message, and sends a short reply ahead of it. With the change it shows the message.
**Not known:** what held the first tab's uploads back. Browsers slow a hidden tab down, and no log names that minute.
**Decided by:** the cmod-web-ui orchestrator.

## Why
Jordan sees where his words are, in whichever tab he looks.

## Goal
none

## Current state
Only the tab a message was sent from shows it, until the Board has it.

## Solution
Each tab shows and sends every message on its way from this browser. The Board posts a key once, so the first tab to reach it wins. When it is refused, each tab says so and has the text back.

## Ways
A has every tab send it. B has one tab send, and the others draw it and wait.

| What has to hold | A | B |
|---|---|---|
| "now it's gone": the message stands in each tab | yes | yes |
| It goes out while the tab it came from sleeps | yes | no |
| Each tab says why it was refused | yes | no |
| A message is posted once | yes | yes |

B waits on the sleeping tab by its design. A stores the files of a message once for each tab, as a refresh does today.

## User's perspective
Jordan sends in one tab and goes to another. The message stands in the thread there, and goes out from there.

## UX
```diff
 ## Send a post or a reply while the server does not answer, or refresh right after it
-Sees: the box empty, and the message in its thread or channel.
+Sees: the box empty, and the message in its thread or channel, in every tab of the browser.
```

## Architecture
```mermaid
flowchart TD
  A["The tab he sent from"] -->|"puts the message"| O["The browser's storage: owns what is on its way"]
  O -->|"storage event, new"| T["Every other tab"]
  A -->|"the message, under its key"| B["cmod's Board: posts a key once"]
  T -->|"the same message, same key"| B
```

1. **One Precedent?** T3 Code's outbox, as today. A refresh already sends a message again under its key.
2. **Do the Modules' Precedents hold?** Yes.
3. **First principles?** What is on its way is one fact, so each page draws it from the one list.
4. **Does today's Architecture support it?** Yes. The list and the drafts are shared by every tab already.
5. **One simple call for each action?** Yes. `sendReply` and `startThread` stay as they are.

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
Decisions: [0005-each-fact-has-one-owner](../../architecture/decisions/0005-each-fact-has-one-owner.md) holds: `send.ts` stays the one owner.
Designs: [each-fact-has-one-owner](../each-fact-has-one-owner/design.md), whose outbox this completes.
Other projects: none

## Overlaps
none

## Verification
- `bun test tests/tabs.test.ts` in `cli/`: a message of another tab stands in its thread here, and comes back to the box here when it is refused.
- Two tabs in a headless browser, the first with no answer to its uploads: the second shows the message and posts it once.
- `bun run check` and `bun run test` pass in `cli/`.

## Done when
- A message sent in one tab stands in its thread in a second tab before the Board has it.

## Revisions
1. The first.
