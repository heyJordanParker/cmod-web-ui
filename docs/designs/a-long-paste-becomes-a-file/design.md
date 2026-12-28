# A long paste is sent whole, and stands in the message as a reference

## Request
> I can't post my long message to dent; check why (we might need to turn long pastes into artifacts & reference them like in claude code… or just allow for longer messages; but likely reference them)
> <cite>Jordan, 12-27, in his direct messages with this project's agent</cite>

- **"I can't post my long message"**: cmod's Board refuses a text over 10,000 characters (`textMax` in cmod's `cli/src/board/engine.ts`), so the send is refused and the text goes back to the box.
- **"turn long pastes into artifacts & reference them like in claude code"**: Claude Code's prompt box draws a long paste as `[Pasted text #1 +42 lines]` and gives the model the whole text inside `<pasted_content>` tags. Our artifacts are pages drawn whole between the lines, and an agent's event names only their id and title, so an artifact would hide the text from the agent. The reference is what this design copies from Claude Code: the `pasted` node and its pill.
- **"or just allow for longer messages"**: the Board takes a message of up to 4 MB of text, which cmod changes in its own work (Related work).
- **"but likely reference them"**: the box and the post draw the paste as a pill, and the message carries every word.

## Related requests
> pill with some context
> delete the whole thing (with proper undo)
> <cite>Jordan, 12-23, on a file in a message</cite>

The pasted text's pill shows its first lines, and Backspace takes it out whole with undo.

## Problem
Jordan pastes a long text, such as a log or a document, into a message to an agent. On 12-27 he pasted one into his direct message to Dent's agent, pressed Return, and the Board refused it, so the message never reached the agent. He can't send such a text at all, and splitting it by hand into posts of 10,000 characters breaks it apart.

## Why
He hands an agent the whole text it needs in one message, as he does in Claude Code.

## Goal
none

## Current state
A paste of any length lands in the box as formatted text. A message over 10,000 characters is refused at send, and its text returns to the box.

## Root cause
1. The Board refuses the message, because `textMax` in cmod's `engine.ts` caps a text at 10,000 characters.
2. Neither the code nor its history gives a reason for the number, and the Board stores a 4 MB file in the same database.
3. The box draws a paste of any length in full, so a long one would also bury the words around it.

**Root cause:** cmod set a limit on a message's text that no User needed, and the box has no form for a text too long to read in place.
**Proof:** a 102,505-character prompt with a `<pasted_content>` block reached a test session whole. It named the exact last line, counted all 2,501 lines, and treated an instruction inside the block as data.
**Decided by:** cmod, for the limit; cmod-web-ui, for the box.

## Solution
The Board takes a long message. A paste over 10,000 characters stands in the box as a pill, "Pasted text #1 +412 lines", at the cursor, and the message carries the whole text between `<pasted_content>` tags, as Claude Code sends it to its model. The agent reads every word in its event.

## Ways
| | `CURRENT` | A: the paste becomes an uploaded file | B: a long message, drawn as a reference |
| --- | --- | --- | --- |
| "I can't post my long message" ends | no | yes | yes |
| "reference them like in claude code" | no | yes | yes |
| "or just allow for longer messages" | no | no | yes |
| The agent reads the whole text with no step | no | no | yes |
| Open the paste whole, delete it whole with undo | no | yes | yes |
| A short paste keeps its formatting and chips | yes | yes | yes |
| The draft shows on every device | yes | no | yes |
| A message is sent once while the server is away | yes | yes | yes |

- A, agent: a Board event names an attachment by id, name, type, and size, and no Prompt tells an agent to download it.
- A, devices: a file stays on the device that added it until the message is sent, so another device shows a red pill.

## User's perspective
He sends a text of any length in one message, and the agent gets all of it. Under 10,000 characters a paste lands as it does today. He gives up nothing.

## UX
Jordan writes to Dent's agent and pastes a 40,000-character log:

1. A pill stands at the cursor, "Pasted text #1 +412 lines", with the cursor after it. He writes his question under it.
2. Pointing at the pill shows its first lines. Pressing it opens the whole text over the screen in monospace, with Copy.
3. He presses Return. The post shows the same pill, and the agent answers from the whole log.

- **The pill**: Claude Code's words, drawn as our file pill (`components/pill.tsx`), in every message box, in a sent post, and in a forwarded one. Neither asked for nor approved: it is the reference he named.
- **The open text**: a `DialogPopup` with the text in monospace and Copy, as a picture's pill opens whole. Neither asked for nor approved.
- **A second paste**: "Pasted text #2", counted in its message.

No control goes or moves.

```diff
 ## Paste a text
 Sees: its agents, channels, threads, Skills, and hashtags as chips
 Goes to: stays

+## Paste a text over 10,000 characters
+Sees: a pill at the cursor, "Pasted text #1 +412 lines", on a line of its own, with the cursor after it. Pointing at it shows its first lines, and a press opens the whole text over the screen, with Copy. Backspace right after it takes it out, and ⌘Z brings it back. The sent post shows the same pill, and its agent reads the whole text.
+Goes to: stays
+
```

## Architecture
Before:

```text
paste -> box.ts paste -> formatted slice -> draft text -> send -> Board refuses > 10,000
```

After:

```text
paste > 10,000 -> box.ts paste -> pasted node (text) -> draft.ts writes <pasted_content>
draft text -> send -> Board (cap 4 MB) -> event with the whole text -> agent
post text -> text.ts reads <pasted_content> -> PastedPill
titleOf, plainOf, saidIn -> "Pasted text +412 lines"
```

- `lib/box.ts` `paste`: over 10,000 characters of plain text, puts one `pasted` node at the cursor in place of the slice.
- `components/pill.tsx`: `PastedNode`, an atom block node with the attribute `text`, beside `AttachmentNode`, and `PastedPill`, which draws it in the box and in a post.
- `lib/draft.ts`: writes the node as `<pasted_content>`, a new line, the text, a new line, `</pasted_content>`, as it writes a `quote` from its `written`, and reads that back into the node.
- `lib/text.ts`: allows the tag, draws it as `PastedPill`, and gives its label to `titleOf`, `plainOf`, and `saidIn`.

The fault: the Board caps a message for no User, and the box has one form for a text of any length. After this, a long paste is one object in the box, as a file is, and text in the message, as every word is. The threshold is the Board's old limit, so every paste that works today lands as it does.

1. **One Precedent?** Claude Code's prompt box: the reference in the box, the whole text in `<pasted_content>` for the model. The pill's look is our file pill.
2. **Does it hold?** Yes. The Board copies Slack, and Slack takes 40,000 characters in a message.
3. **First principles?** The paste is part of what he says, so it is stored once, in the message. The pill is drawn from it, and its label is worked out from the text.
4. **Does today's Architecture support it?** Once cmod raises its limit, yes: drafts, send, and events carry text of any length.
5. **One call for each action?** Yes: `paste` decides the form inside, and no caller changes.

No data or Decision changes, and no check refuses an agent.

### Breadboard
In [breadboard.md](breadboard.md).

## cmod-web-ui, `.`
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
+- A person can paste a text of any length into a message, see it as a reference at the cursor, open it whole, and the agent reads all of it.
 - A person drops a file anywhere in the app, and it lands in the message box they write in, or starts a new one.
 - A person can find the message they were writing on every device, until they send it.
 - A person can format a message while they write it, with headings, bold, italic, underlined, struck through, code, lists, quotes, and links.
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
 - A person can look through the pictures of a post one by one, in the post and over the screen, with the mouse, the arrow keys, or a finger.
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
 - A person can put a whole message into anything they write, by a button on it or by its link.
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
T3 Code's web app, with its deviations in `Precedent.md`, and one more: a paste over 10,000 characters stands as Claude Code's `Pasted text` reference, where T3 Code draws it in full <- a long text stays out of the way of the words about it, and the agent still reads it whole.
### API
```diff
 - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
 - `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
 - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
 - `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
 - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```
### Depends on
cmod serve, anyhost, and oneclaude, as today.

## Related work
Decisions: none
Designs: `docs/designs/an-attachment-stands-in-the-text/design.md`, whose pill and undo the pasted pill copies.
Other projects: cmod raises the Board's limit on a message to 4 MB of text, and leaves a `<pasted_content>` block out of a thread's title (`titleOf` in cmod's `core/src/references.ts`).

## Overlaps
none

## Verification
- In `cli/`, `bun run test`: a paste of 10,001 characters gives one `pasted` node; `written` gives the tagged text, and `read` of it gives the node again; 9,999 characters give today's slice.
- In a development copy, as a test user: paste a 40,000-character text, see the pill, reload, and see it again; send it with the route aborted, and check that the request holds the whole text in the tags.
- In a development copy: keep a 200,000-character draft and type in it, each draft put under 100 ms.

## Done when
- Jordan pastes a 40,000-character text into a direct message, sees the pill, sends it, and the agent quotes its last line.
- In `cli/`, the gates `bun run check` and `bun run test` pass.

## Revisions
- rev1: first design.
