# You pick a name anywhere in a text, and every word you wrote stays

## Request
> Also @[jarvis] if I type in the web UI, go in the middle of the sentence & mention an agent, that can delete text after the sentence; traige this for root cause analysis & fixing
> <cite>Jordan, 12-26</cite>

- **"mention an agent"**: he types `@` and picks a name from the list, which puts its chip where he typed.
- **"delete text"**: the pick also replaced letters behind the caret. This design ends that for each kind of name the lists hold: agents, people, projects, channels, threads, Skills, and hashtags.

## Related requests
> An INPUT fucking field shouldn't crash the app
> <cite>Jordan, 12-25</cite>

It is about the same box. It asks for a box that holds, and this ends one way in which it loses words.

## Problem
Jordan goes back into a text, types `@`, and picks an agent. Words he wrote before are gone, and nothing tells him. In "Ask @jar|is this right?", where `|` is the caret, picking jarvis left "Ask jarvis this right?". Picking a thread named "the web app is slow" in front of " app is slow today" took three words.

### Cause
1. The pick replaced text behind the caret that he had typed himself.
2. It guessed which text there was the name's: the rest of the word at the caret, and any letters the picked name ends with.
3. A tag became editable text on 12-22. A letter deleted inside one leaves the end of its name behind the caret, and the box kept no note of which letters those were.

**Root cause:** the box works out from the letters alone what belongs to a name, and does not remember it.
**Also causes:** nothing else. I searched the designs of this project and the Board, and no other project has a copy of this code.
**Proof:** the same picks on today's code lose "is", "t", and " app is slow". With the change each keeps them.
**Decided by:** cmod-web-ui

## Why
He corrects a text and adds a name without reading all of it again.

## Goal
none

## Current state
A pick with letters right behind the caret deletes some of them. With a space behind the caret, a name whose end matches the next words deletes those.

## Solution
A pick replaces what he typed for the name, and letters behind the caret only when they are that name's own.

## Ways
| What has to hold | Take nothing behind the caret | Remember the letters of a name |
|---|---|---|
| Every word he wrote stays | yes | yes |
| A tag with a letter deleted is replaced whole | no | yes |
| "@jarv" typed in front of "is" keeps "is" | yes | yes |
| The caret inside a half typed name still takes all of it | no | yes |

The no of the first way: deleting "v" in "@jarvis" and picking jarvis again leaves "@jarvisis".

## User's perspective
He can add a name anywhere. Nothing he does today changes.

## UX
Jordan wrote "Ask is this right?", puts the caret behind "Ask ", types "@jar", and presses Return. The box shows "Ask", the chip jarvis, and "is this right?" behind it, whole.

```diff
-Sees: its name as a chip, opened by @, by / for a Skill, or by # for a hashtag, with the cursor right after it and no space added. No chip has an icon. With the cursor inside a typed name, the chip takes the place of the whole name.
+Sees: its name as a chip, opened by @, by / for a Skill, or by # for a hashtag, with the cursor right after it and no space added. No chip has an icon. With the cursor inside a typed name, the chip takes the place of the whole name. Every other letter around it stays.
```

## Architecture
```mermaid
flowchart TD
  F["freeEdited, tag.ts: an edited tag becomes plain text"] -->|new: from where to where| L["ownLetters, new: where the letters of that name stand, moved along with each edit"]
  T["A person types @, / or #"] -->|new| L
  P["A pick, message-box.tsx"] -->|which letters are the name's| L
  P -->|which of them go on with the picked name| R["restOfName, typed.ts, in place of endOfName"]
```

- **`ownLetters`** holds one fact, the place of the name typed or edited last. It lives as long as the box, as the caret does. A word that stood there before the `@` is outside of it, also when both together read as a name, as in "@jarv" typed in front of "is".
- **`restOfName`** takes letters behind the caret only when they go on with the picked name from what was typed. It decides alone for a name of a reopened draft.
- **`typedAt`** no longer counts the word behind the caret as part of the name, unless the list has a row for both together.

1. **One Precedent?** Yes, the lists of Notion and Slack replace only the typed name.
2. **Do the Modules' Precedents hold?** Yes. A tag is still edited letter by letter.
3. **First principles?** Which letters are a tag's own is known as the tag is edited, so it is kept then.
4. **Does today's Architecture support it?** Yes, the editor moves a kept place along with each edit.
5. **One simple call for each action?** Yes, one pick.

Data: none is stored.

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
 - A person goes to any command, channel, thread, session, project, page, mod, or file with cmd+P or cmd+K, by its name.
 - A person finds words inside any post or conversation with cmd+P or cmd+K, also with a typo in them, and opens the place that holds them.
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

## Related work
Decisions: none
Designs: [a-tag-is-one-word](../a-tag-is-one-word/design.md) moves by word around the same tags. [a-typed-name-is-a-tag](../a-typed-name-is-a-tag/design.md) made a whole typed name a tag.
Other projects: none

## Overlaps
none

## Verification
- `bun test tests/typed.test.ts` in `cli/`: what a pick keeps, what it takes, and the letters an edited tag leaves.
- A headless browser picks a name in the middle of a sentence, and picks again in a tag with a letter deleted.

## Done when
- "Ask |is this right?" with `@jar` typed and jarvis picked holds "is this right?" whole.
- "@jarvis" with its "v" deleted and jarvis picked again is one chip with no letters left behind it.

## Revisions
1. The first design.
