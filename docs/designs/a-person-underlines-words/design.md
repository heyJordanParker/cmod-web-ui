# A person underlines words in a message

## Request
> I need the option to underline
> <cite>Jordan, 12-27</cite>

- **"the option to underline"**: the message box has Bold, Italic, Link, Strikethrough, and Code, as a button and a key each. Underline becomes one more of them, on the Mac and on the phone.

## Related requests
> how does Notion do this in 2026? they're a good precedent to copy for the uX?
> <cite>Jordan, 12-25, on the bar over selected words</cite>

Notion has Underline between Italic and Link, on ⌘U.

## Problem
Jordan writes a message and wants a word underlined. The bar has no button for it, and ⌘U does nothing.

## Why
He can mark a word the way he means it.

## Goal
none

## Current state
A `<u>` typed by hand stands in the box as text, and the sent post drops it and shows the words plain.

## Root cause
1. The bar copies Notion's, and leaves out Underline "because a message can't hold it".
2. A message is Markdown, which has no sign for underline. The box offered only what Markdown has a sign for.

**Root cause:** `docs/designs/a-message-is-formatted-as-it-is-written/design.md` made Markdown's signs the limit of what a message can say. Markdown also takes HTML, and posts already draw `<mark>` and `<ins>`.
**Also causes:** underlined words that show their tags in the two other clients, because each knows HTML by a list of tags without `<u>`.
**Proof:** with `<u>` read by the box and drawn by the post, underlined words go through both.
**Decided by:** cmod-web-ui

## Solution
Underline is a format like the other five. The message says it as `<u>words</u>`, the HTML tag for it, which Notion's editor library Tiptap writes too.

## Ways
| | `<u>` | `<ins>` | `++words++` |
| --- | --- | --- | --- |
| "the option to underline" | yes | no | yes |
| Every post of today looks the same | yes | yes | no |

- `<ins>` is drawn green, as an added text.
- `++` stands in posts today, as in `C++` and in a diff's lines.

## User's perspective
He underlines words as he makes them bold. Everything else stays. Nothing is lost.

## UX
Jordan selects two words and presses ⌘U, or Underline in the bar. They are underlined, still selected, and the button is blue. The sent post shows the same. On the phone the button stands in the row under the text.

- **Underline**: Notion's button, its icon, its place between Italic and Link, and its key, on every message box. Asked for by Jordan.
- **Paste**: underlined words stay underlined. A copied link stays without a line, because pages underline every link.

The Board gives the same post to Claude Code and Herdr. Jordan sends "Read this `<u>twice</u>`", and sees there:

- **A post in Herdr's Inbox**: "twice" underlined, today already. Herdr's own text view draws `<u>`.
- **The title of a thread in Herdr**: the tags today. The words alone, once cmod-herdr-ui takes tags out of a title.
- **The line of a message in Claude Code**, such as "Message 12 from Jordan: Read this twice": the tags today. The words alone, once cmod takes tags out of that line, as it takes out the signs of bold.
- **A reply in Claude Code that repeats his words**: the tags today. "twice" underlined, once cmod-claude-code draws `<u>`.
- **The last words of a session on its card**: the tags today. The words alone, once cmod takes `<u>` out as it does `<ins>`.

Until those three ship, he sees `<u>` around the words in those four places. A post reads whole there, so the button does not wait for them.

```diff
-Sees: a bar over it, as in Notion, with Turn into, Bold, Italic, Link, Strikethrough, and Code. Turn into shows the icon of what the text is now. The formats the text has are blue. Pointing at a button shows its name and its key: ⌘B, ⌘I, ⌘K, ⇧⌘S, ⌘E
+Sees: a bar over it, as in Notion, with Turn into, Bold, Italic, Underline, Link, Strikethrough, and Code. Turn into shows the icon of what the text is now. The formats the text has are blue. Pointing at a button shows its name and its key: ⌘B, ⌘I, ⌘U, ⌘K, ⇧⌘S, ⌘E
-Sees: the text as a quote in the box they write in, with its bold, code, lists, and tables drawn as in the post, with the cursor on an empty line under it. With no box in use, a quote of the first post goes to the box at the end, and one of a reply opens the box under that reply.
+Sees: the text as a quote in the box they write in, with its bold, underline, code, lists, and tables drawn as in the post, with the cursor on an empty line under it. With no box in use, a quote of the first post goes to the box at the end, and one of a reply opens the box under that reply.

```

## Architecture
```text
key or button -> the box's document -> draft.ts written -> <u>words</u> -> sent
draft, paste, Quote -> draft.ts docOf -> the box's document
sent post -> text.ts -> drawn underlined, and plain words in titles and previews

draft.ts       changed  reads <u> and </u> as one part, and writes it outermost
text.ts        changed  keeps <u> in a post
selected.ts    changed  a quote keeps it
clipboard.ts   changed  a paste keeps it
box.ts         changed  Tiptap's own Underline is on
format-bar.tsx changed  one more button
```

Each client draws the text itself, so each needs its own change, in its own project:

```text
cmod               the line of a message, and the last words of a session, drop <u>
cmod-claude-code   a reply draws <u> underlined
cmod-herdr-ui      a thread's title drops tags
```

A `<u>` with no partner stays text, so each draft is written back as it was typed. In code it stays text too.

1. **One Precedent?** Notion for how a message is formatted, as `Precedent.md` says.
2. **Does it hold?** Yes.
3. **First principles?** One fact, the message's Markdown.
4. **Does today's Architecture support it?** Yes. `draft.ts` holds each format with its signs, and gets one more.
5. **One call for each action?** Yes, `toggleUnderline`.

No data moves, and no Decision changes.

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
 - A person can find the message they were writing on every device, until they send it.
-- A person can format a message while they write it, with headings, bold, italic, struck through, code, lists, quotes, and links.
+- A person can format a message while they write it, with headings, bold, italic, underlined, struck through, code, lists, quotes, and links.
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
T3 Code's web app, whole, with the deviations in `Precedent.md`. None changes.
### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
- `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
- `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.

Nothing changes in it.
### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session and the question it waits on, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: `docs/architecture/decisions/0001-no-browser-test-suite.md`, so reading and writing are tested as functions, and the screen is opened once.
Designs: `docs/designs/a-message-is-formatted-as-it-is-written/design.md`, whose bar gains the button it left out.
Other projects: cmod, cmod-claude-code, and cmod-herdr-ui are each asked for their line above. cmod draws nothing itself, and gives the others their short texts.

## Overlaps
none

## Verification
- `bun test tests/draft.test.ts` in `cli/`: underlined words are read and written back word for word, also in a list, a quote, and a heading.
- In the built app, at Mac and iPhone size: the button, ⌘U, the sent post, and a quote of it.
- For the other clients, "Read this `<u>twice</u>`" went through the code of each: Claude Code's reply, cmod's line and last words, and Herdr's title gave the tags back. Herdr's text view names `<u>` as underlined in its source.

## Done when
- He underlines words with the button and with ⌘U, on the Mac and the phone.
- The sent post, and a quote of it, show them underlined.

## Revisions
1. The first design.
2. Says what Jordan sees in Claude Code and Herdr, and which project draws it.
