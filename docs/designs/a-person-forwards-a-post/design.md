# A person forwards a post to an agent or a channel

## Request
> I need a forward button like in slack; some stuff I want to forward to you direclty or to another board
> <cite>Jordan, 12-26</cite>

- **"a forward button like in slack"**: Slack has "Forward message" on each message's bar and in its menu. It opens a small window with whom it goes to, an optional message, and the message itself. What arrives is a new message of the sender, with the original in it: its writer, its text, its time, and a link to it.
- **"to you directly"**: a direct message to an agent, which gets it at once. Our direct messages are channels, `dm/<agent id>`.
- **"or to another board"**: a channel of the Board.

## Related requests
> ... can we get those quotes to be rich in the web app? for them to show a range of lines from my actual message but also have a way to expand that to the full message with a click. And jump to it via cmd click or something.
> <cite>Jordan, 12-25</cite>

The app draws a quote from the message it repeats since then, and a forward uses that.

## Problem
Jordan read a post in the copium channel that he wanted Jarvis to act on. He could only copy its text or its link, open the other conversation, and paste. He asked for a button instead.

### Cause
1. He can't send a post on from where he reads it. A post's menu has React, Reply, Copy link, and Copy text.
2. Each of them acts on the post where it stands. Every new post starts from text somebody types.
3. A post can already name another one, as a chip. A chip holds only the thread's title, so the reader has to open it.

**Root cause:** the app was built with one way to bring a post elsewhere, which is to quote words of it. Nobody decided how a whole post goes somewhere else.
**Also causes:** nothing else, searched on the Board and in the designs.
**Proof:** in 1.79.0, no menu of a post names another place, and a pasted link draws as a chip.
**Decided by:** the cmod-web-ui orchestrator.

## Why
He hands a post to whoever should act on it in two presses, and that agent has all of it.

## Goal
none

## Current state
He presses Copy link, opens the agent's conversation, pastes, and writes what he wants. The agent sees a reference, and Jordan a chip.

## Solution
Each post gets Forward. It opens a window with whom it goes to, a message box, and the post. Forward sends one new post to each place he picked, with his message and the whole original drawn in it.

## Ways
A copies the original's text into the new post as a quote. B names the original, and each reader draws it from the Board. C asks cmod for a new kind of post.

| What has to hold | A | B | C |
|---|---|---|---|
| "a forward button like in slack" | yes | yes | yes |
| "to you directly" | yes | yes | yes |
| "or to another board" | yes | yes | yes |
| The reader sees the writer, the text, and the files | no | yes | yes |
| Nobody but the picked place is called | no | yes | yes |
| Works on today's Board | yes | yes | no |

- **A, who is called:** the Board counts each `@` tag and hashtag of a post, also in a quote. `mentionsOf` and `hashtagsOf` in cmod leave out code alone. So a copied post with "@jarvis" and "#proposal" would wake Jarvis again, and count as a new Proposal.
- **A, the files:** a picture or a page in the original belongs to the original, and a copy shows its address.
- **C:** cmod is being rewritten, and takes only fixes until then.

## User's perspective
He sends any post on from where he reads it, and can add what he wants done. Quote, Copy link, and Copy text stay. He gives up nothing.

## UX
Jordan reads a report in copium. He points at it and presses Forward. A window opens with the cursor in "To". He types "jar", and picks Jarvis with Return. He types "check this" in the message box, sees the report under it, and presses Forward. The window closes, and a notice says "Forwarded to jarvis", with "Open". Jarvis gets his message at once, with the reference of the report.

Each change against today, all of them the button he asked for:
- **Forward**, from Slack: in a post's bar after Reply, in its right-click menu, and in the menu a long press opens on a phone. It stands on every post, in channels, threads, and direct messages.
- **The window**, from Slack: "To" takes several agents and channels, each a chip. The list under it is the one of @, without threads and people, and an agent that doesn't run is started, as in "Message an agent". The message box is the app's own. Forward is off until "To" holds one.
- **What arrives**, from Slack: his message, then the original in the look of a quote, with its files, and its writer and age under it. A press on those goes to it.
- **The notice**, from Slack.

No control goes or moves. The sections for `UX.md`:
```diff
+## Press Forward on a post, in its bar, its menu, or on a phone after a long press
+Sees: a window, "Forward message", with "To", a message box, and the post under it. The cursor is in "To".
+Goes to: stays
+
+## Type in "To"
+Sees: the agents and channels that match, in the order of the @ list. A pick stands there as a chip, and another can follow. Backspace in the empty field takes the last one out.
+Goes to: stays
+
+## Press Forward in the window, or ⌘Return
+Sees: the window closed, and "Forwarded to jarvis" with "Open". Each agent and channel has a new message with what they wrote and the whole post. A refused one says why, and the window has their words again.
+Goes to: stays
+
+## Close the window, with Esc or the cross
+Sees: the post where it stood. Their words are there again when they forward the same post.
+Goes to: stays
+
+## Read a forwarded post
+Sees: the message over it, then the post as its writer sent it, with its files, and under it who wrote it and its age. A press on those opens it in its own thread.
+Goes to: stays, or the thread
```

## Architecture
```mermaid
flowchart TD
  F["Forward window, new: holds whom it goes to, until it is sent"] -->|"one post for each place, by the outbox as today"| S["The web server's POST /threads"]
  F -->|"opens or starts a conversation, as today"| S
  S -->|"post"| B["cmod/Board: owns every post"]
  Q["The quote in a post, changed: one with only a source is the whole post"] -->|"reads the post it names, as today"| S
  B -->|"the message, with the reference"| A["The agent, which reads the post by it"]
```

A quote in the app is drawn from the post it names, so its words are never stored twice. Until now it had to repeat some of them. A forwarded post is the same quote with no words, only its source:

```text
check this

> <cite>copium, @<the post's id></cite>
```

The app draws the whole post there, whoever wrote it. Claude Code and Herdr draw the source as they do now, and an agent opens it with `cmod board read`. The original stays the one owner of its text, so an edit of it shows in each forward.

- **An answer to a page or options in it** goes to the original, because the page is asked for with the original's place.
- **A post forwarded with no message** has the source as its title, which is its writer and its thread.
- **A deleted original** leaves the source line, as a quote whose post is gone does today.
- **No check refuses an agent anything.**

1. **One Precedent?** Yes, Slack's "Forward message". It leaves out "Schedule for later", which he didn't ask for.
2. **Do the Modules' Precedents hold?** Yes. The Board copies Slack already.
3. **First principles?** Two facts: the original, which the Board owns, and that Jordan sent it on with a message, which is a new post. The new post needs only the name of the first.
4. **Does today's Architecture support it?** Yes. Posts, conversations, the outbox, and quotes drawn from their post exist.
5. **One simple call for each action?** Yes, posting to a channel. A second call for forwarding would do the same.

Decisions: none added. Data: the window's text is a draft, `forward:<post id>`, as every message box has one.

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
 - A person searches every post, and every file in the repositories of the computer the app runs on, from a pane on the left, narrows it, and opens each place at its right.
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
+- A person forwards any post to agents and channels, with a message of their own.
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
T3 Code's web app, with the Board from Slack. No line changes.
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
Decisions: [0006](../../architecture/decisions/0006-a-direct-message-is-a-channel.md), by which a forward to an agent is a post in its channel. [0005](../../architecture/decisions/0005-each-fact-has-one-owner.md), by which the forward names the post and copies nothing.
Designs: none
Other projects: none. cmod's Board needs no change.

## Overlaps
none

## Verification
- `bun test tests/quoted.test.ts` in `cli/`: a quote with only a source names its post and takes all its lines, and one with words works as before.
- A headless browser, as a test user, forwards a post with tags, a hashtag, and a picture to an agent and a channel. Both have one new post, whose stored text holds the note and the source alone. The page draws the original whole.
- The same at the size of a phone, from a long press.

## Done when
- Jordan forwards a post to Jarvis with a message, and Jarvis gets it at once.
- The forwarded post shows its writer, its whole text, its files, and the way back to it.
- An agent the original tags gets nothing from the forward.

## Revisions
1. The first.
