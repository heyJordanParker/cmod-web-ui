# A person quotes a whole message in any box, and forwards one to an agent or a channel

## Request
> I need a forward button like in slack; some stuff I want to forward to you direclty or to another board
> <cite>Jordan, 12-26</cite>

A button on each post sends it on with a message of his, to an agent's direct message or to a channel. It shipped in 1.80.0, and he refused its window and the look of the post in it.

> I should get a rich text editor with the message as a rich/referenced quote or something; or as an attachment
> find & follow precedent; this is hacky & half-assed
> <cite>Jordan, 12-26</cite>

The editor is the app's message box, with its formats. The message is an object in the text, drawn from the post it names, and deleted whole.

> This should also add the general capability to quote actual messages everywhere; not just in the forward
> <cite>Jordan, 12-26</cite>

Each box he writes in takes a message, and each post that arrives shows it. A forward is one use of that.

> the spacings look wrong
> also why do we have an editing toolbar when our post editor doesn't shouldn't we have ONE post editor & reuse it?
> <cite>Jordan, 12-26</cite>

One component draws the box, its frame, its files, and its buttons, in all seven places.

> No, Slack is a bad precedent then. I want to use a rich text editor & an attachment; find a messaging precedent that does this
> <cite>Jordan, 12-26</cite>

Bluesky does this: the quoted post stands in a frame under his text, in the one place he writes. Slack puts it under a separate text field.

> No jesus no... Find a MODERN app with GOOD UX
> <cite>Jordan, 12-26, on Microsoft Teams</cite>

> why are there SO MANY BORDERS & CARDS INSIDE CARDS? Layers need a purpose.
> <cite>Jordan, 12-27</cite>

> also the actual message needs to be in a container
> and PLEASE f*cking copy a modern precedent properly; this is still unrefined
> <cite>Jordan, 12-27</cite>

The window copies Bluesky's composer whole, from its source. Two frames are left: the window, and the message in it.

## Related requests
> ... for them to show a range of lines from my actual message but also have a way to expand that to the full message with a click.
> <cite>Jordan, 12-25</cite>

A quote of some lines works so since then, and stays.

## Problem
In the released window, the post is grey text with a bar under a small text field. When it arrives, "Show more" cuts it before the line that names its writer. In every other box, Jordan can only copy a message's text, or paste a link that draws as a title.

### Cause
1. A forwarded post is drawn as a quote with its words left out, so it looks like a few quoted words.
2. The first design made the forward a window with its own frame, toolbar, and way to show the post, which no other box could use.

**Root cause:** the first design made forwarding a window, where it is one use of a message that stands inside another one.
**Also causes:** the frames around the message box, which differ in padding, corners, and gaps.
**Proof:** in 1.85.1, only the forward window and an arrived post draw `WholePost`, and seven files draw a frame.
**Decided by:** the cmod-web-ui orchestrator.

## Why
He hands a message to whoever should act on it, and the reader sees at once whose it is and what it says.

## Goal
none

## Current state
He can quote selected words in a thread, and forward a whole message in the released window.

## Solution
A whole message stands in any message box as a card, by Quote on a post or by its pasted link. Forward opens the same editor with the card in it, and the post that arrives draws the same card.

## Ways
A is Slack's window, as released. B is Bluesky's: a card in the one editor, stored as a quote with only its source. C is B, with the ids of the messages in a new field of cmod's Board.

| What has to hold | A | B | C |
|---|---|---|---|
| "forward to you directly or to another board" | yes | yes | yes |
| "a rich text editor & an attachment" | no | yes | yes |
| "quote actual messages everywhere" | no | yes | yes |
| "ONE post editor & reuse it" | no | yes | yes |
| He writes above, between, and under the messages | no | yes | no |
| Nobody the original tags is called again | yes | yes | yes |
| Claude Code and Herdr show where it comes from | yes | yes | no |

- **C** has no place in the text without a mark in it, which is B.
- **A copy of the original's text** would call the agents it tags again, because cmod's `mentionsOf` counts a tag in a quote too.

## User's perspective
He puts any message into anything he writes. Selecting words to quote, Copy link, Copy text, and a link among other words stay as they are.

## UX
Jordan points at a report of Jarvis and presses Forward. It stands as a card in the window's editor. He picks cmod-web-ui in "To", writes "Please fix this today" over the card, and presses Forward.

Each part against 1.85.1:
- **The window**, from Bluesky's composer: 600 px wide, Cancel and Forward on top, and no title, because the button says it. Under them stand "To", his text, and the card, all from one left edge, 16 px in.
- **The card**, from Bluesky's quoted post: a frame of 1 px with corners of 12 px and 12 px inside. The writer's small picture, name, channel, and age stand on one line, and the message under it from the same edge. It is the same in the window, in every box, and in an arrived post.
- **Its length** is up to six lines. It ends after a whole line, and "Show more" stands under it.
- **A box** with cards grows to 60% of the screen. One that holds more fades at the edge it goes on behind. On a phone it shows the newest card and the typed line.
- **Focus** is the soft grey edge every box has.
- **Quote**, new, stands beside Forward wherever Forward does. A list of several channels has none, because no box stands there.

No control goes or moves. The changes in `UX.md`:
```diff
 ## Press Forward on a post, in its bar, its menu, or on a phone after a long press
-Sees: a window, "Forward message", with "To", a message box, and the post under it. The cursor is in "To".
+Sees: a window with Cancel and Forward on top, "To", and a message box that holds the post as a card. The cursor is in "To".
 Goes to: stays

 ## Read a forwarded post
-Sees: the message over it, then the post as its writer sent it, with its files, and under it who wrote it and its age. A press on those opens it in its own thread.
+Sees: the message, and the post in it as a card, with its writer, channel, and age over its first six lines. A press on the writer or the channel opens it in its own thread.
 Goes to: stays, or the thread

+## Press Quote on a post, or paste its link on an empty line of a message box
+Sees: the post as a card in the box, with its writer, its channel, its age, and its first six lines, and the cursor under it
+Goes to: stays
+
+## Press "Show more", or the cross, on a card
+Sees: the whole post in its place, or the card gone, which ⌘Z brings back
+Goes to: stays
```

## Architecture
```mermaid
flowchart TD
  C["Composer, new: the one editor, with its frame, files, and buttons"] -->|"holds"| W["The card, changed: a message inside another one"]
  F["Forward window, changed: whom it goes to"] -->|"draws"| C
  O["Channel, Home, thread, direct message, session, new session, changed: no frame of their own"] -->|"draw"| C
  P["A post that arrived"] -->|"draws"| W
  W -->|"reads the post it names, as today"| S["The web server"]
  C -->|"one post, by the outbox as today"| S
  S -->|"post"| B["cmod/Board: owns every post"]
```

`Composer` owns how a box looks and what stands in it, which seven files own today. `WholePost` owns how a message inside another one looks. A screen says whom its box sends to, and which buttons it has.

A draft, a forward, and an arrived post hold the same text, a quote with only its source, as a forward does since 1.80.0:

```text
Please **fix** this today

> <cite>jarvis in how-we-work, @<the post's id></cite>
```

The card is drawn from the post it names, so an edit of the original shows in it. Claude Code and Herdr draw the source line, and an agent opens it with `cmod board read`. A deleted original leaves that line, and an answer to a page in a card goes to the original, both as today.

1. **One Precedent?** Yes, Bluesky's composer with a quoted post. Bluesky holds one under the text. A box here holds several at any place, as Jordan asked, and as Notion, which the message box copies already, holds its blocks.
2. **Do the Modules' Precedents hold?** Yes, with the deviations below.
3. **First principles?** The Board owns the original, and the new post names it at a place in its text.
4. **Does today's Architecture support it?** The stored form does. The seven frames did not, so they become one.
5. **One simple call for each action?** Yes, posting to a channel.

Decisions: none added. Data: the window's text is the draft `forward:<post id>`, as today.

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
+- A person can put a whole message into anything they write, by a button on it or by its link.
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
T3 Code's web app, with the Board from Slack. Four lines are added to [Precedent.md](../../../Precedent.md):
```diff
+- Deviation: a message inside another one, and the window that forwards one, copy Bluesky's composer and its quoted post, where the Board copies Slack <- Jordan refused Slack's, and wants the message in the editor he writes in.
+- Deviation: that window has a row "To", and no picture of the writer <- a person picks who gets it, and only ever writes as themselves.
+- Deviation: a box holds several messages, anywhere in its text, as a page in Notion holds its blocks, where Bluesky holds one under its text. So a box with messages grows to 60% of the screen, fades where it goes on, and shows the newest message on a phone <- a person answers several messages in one, and always sees the line they type.
+- Deviation: that message ends after six lines with "Show more", where Bluesky shows 20 <- two messages fit into one box.
```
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
Decisions: by [0006](../../architecture/decisions/0006-a-direct-message-is-a-channel.md) a forward to an agent is a post in its channel. By [0005](../../architecture/decisions/0005-each-fact-has-one-owner.md) the card copies nothing.
Designs: none
Other projects: none

## Overlaps
none

## Verification
- `bun run test` in `cli/`: a quote with only a source names its post, one with words works as before, and a post's link pasted on an empty line becomes one.
- A headless browser quotes two messages in a channel and in a thread, and types under them, on a Mac and an iPhone 15. The typed line and the newest card stand whole in the box, and on the Mac both cards do. No text is cut at an edge.
- As a test user it forwards a post with tags, a hashtag, and a picture. The new post's stored text holds the note and the source alone.

## Done when
- A forwarded post arrives as a card with its writer, channel, and age on top.
- Jordan puts whole messages into each box he writes in, and sees the line he types.
- An agent the original tags gets nothing from either.

## Revisions
5. Several messages in one box, and what that needs, named as a departure from Bluesky.
4. Bluesky in the place of Teams, which Jordan refused, with one frame around the message and none beside it.
3. Even gaps between the cards in a box.
2. Teams in the place of Slack, which Jordan refused, one editor for every box, and Quote on a whole message.
1. The forward button, from Slack.
