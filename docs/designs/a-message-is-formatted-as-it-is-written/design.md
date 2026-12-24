# A person formats a message while they write it

## Request
Jordan, 12-22:
> we need fucking formatting here. I can't bold or italicize text or strikethrough or do anything.

- **"I can't bold or italicize text or strikethrough"**: a bar over the selected text, the keys ⌘B, ⌘I, and ⇧⌘S, and typing the Markdown signs.
- **"or do anything"**: the same for code, code blocks, bulleted and numbered lists, and quotes.

Jordan, 12-22:
> I need a rich text editor here; I tried copying bullets & even that doesn't work

- **"a rich text editor"**: the box draws the text as the sent post does, while it is written.
- **"I tried copying bullets"**: pasted bullets stay a list, nested ones too, with their bold and italic words.

## Related requests
Jordan, 12-23, on quoting a post:
> Typing a quote in any message box
> YES, I REQUESTED F*CKING RICH TEXT EDITING. Why the f*ck is this HERE? why the F*CK aren't you saying "no, agent, this is already planned f*cking separately"?

It is planned here: `> ` opens a quote in all five boxes.

Jordan, 12-22, on tags:
> when I type backspace, we just reopen the tagging picker IF I deleted any of the tag's actual symbols.

Tags, their list, and file pills work the same inside bold text and lists.

## Problem
Jordan writes long corrections on the Board, and the box gives him plain text. He copied a bulleted list into a reply on 12-22, and it came in as loose lines. To make one word bold he has to know Markdown's signs, and sees the result only once the post is sent.

The box reads only the clipboard's plain text, where most apps write a list without its bullets.

## Why
He can structure a long answer as he writes it, and sees what the agent will read before he sends it.

## Goal
none

## Current state
The box draws tags, file pills, and quotes put in by Quote. Every other sign stays text, such as `**bold**`, until the post is sent.

## Solution
The box draws bold, italic, struck through, code, code blocks, lists, and quotes. Each is made with the bar over selected text, with a key, by typing its Markdown sign, or by pasting it. The message sent is the same Markdown as today.

## User's perspective
- **New:** select words, press B. Paste a list from any app. Type `- ` for a list and `> ` for a quote.
- **New:** a quote in the box can be corrected, because it is text like the rest.
- **Stays:** Return sends and Shift+Return starts a new line, in a list too. Tags, pills, drafts, and Quote work as today.
- **Lost:** nothing.

## UX
Jordan answers a post. He types "Three things:", starts a line with `- `, and the bullet appears. Shift+Return starts the next bullet, Tab nests it, and Shift+Return on an empty one leaves the list. He selects two words, the bar stands over them, and he presses B. On the phone, Return starts the next bullet, and the bar stands under the selection, clear of the phone's own menu.

The bar holds Bold, Italic, Strikethrough, Code, Numbered list, Bulleted list, and Quote. It is Notion's toolbar over a selection, with those of its buttons that a post can draw. It looks like the bar with Quote over a post's selection.

He asked for all of it but two details, which he has not seen: that the buttons show over a selection and not in a fixed row, and that a quote's words can now be edited. The second follows from "It will turn into a quote as you type".

```diff
 UX.md, Message box
+## Select text in the box
+Sees: a bar over it, with Bold, Italic, Strikethrough, Code, Numbered list, Bulleted list, and Quote. The ones the text has are lit. On a phone the bar stands under the selection.
+Goes to: stays
+
+## Point at a button of that bar
+Sees: its name and its key: ⌘B, ⌘I, ⇧⌘S, ⌘E, ⇧⌘7, ⇧⌘8, ⇧⌘B
+Goes to: stays
+
+## Press a button of that bar, or its key
+Sees: the selected text drawn that way at once, and still selected. A second press takes it back.
+Goes to: stays
+
+## Type **bold**, *italic*, ~~struck~~, or `code`
+Sees: the word drawn that way once its last sign is typed. Backspace right after it brings the signs back.
+Goes to: stays
+
+## Type "- ", "1. ", or "> " at the start of a line, or three backticks and a new line
+Sees: a bullet, a number, a quote, or a code block, with the cursor in it
+Goes to: stays
+
+## Start a new line in a list, a quote, or a code block
+Sees: the next bullet or number, or the next line of the quote or the code. On an empty line, the cursor leaves the list or the quote.
+Goes to: stays
+
+## Press Tab, or Shift+Tab, in a list
+Sees: the line one level deeper, or one level up. With the suggestion list open, Tab picks from it.
+Goes to: stays
+
+## Paste text with a list, bold words, or code from any app
+Sees: them as they were, with nested lists nested. A table comes in as its plain text.
+Goes to: stays
+
 ## Press Backspace at the start of the line under a quote
-Sees: the quote gone, and ⌘Z brings it back. The words of a quote are not edited.
+Sees: the quote gone, and ⌘Z brings it back
 Goes to: stays
```
The last section stands under Thread today.

The prototype is on a branch of its own, linked in the thread.

## Architecture
```text
clipboard ─ clipboard.ts ─┐
draft (Markdown) ─────────┴─> draft.ts docOf ──> the box's document ──> draft.ts writtenIn ──> draft (Markdown) ──> sent
                              read                Tiptap, edited          write

cli/src/app/lib/draft.ts                new      a draft as the box's document, and back
cli/src/app/lib/quote.ts                deleted  draft.ts does what it did
cli/src/app/lib/clipboard.ts            new      what was copied as Markdown, and what the box copies
cli/src/app/components/format-bar.tsx   new      the seven buttons
cli/src/app/components/selection-bar.tsx new     where a bar stands beside a selection, for this bar and Quote's
cli/src/app/components/quote-bar.tsx    changed  only its buttons
cli/src/app/components/message-box.tsx  changed  Tiptap's StarterKit in place of four single extensions
cli/src/app/lib/tag.ts                  changed  finds typed names in lists, and none in code or quotes
cli/src/shared/quotes.ts                changed  words put after a list stand apart from it
```

- **The draft stays Markdown.** No stored data changes, and an old draft opens.
- **A text the box can't write back word for word stays plain.** `docOf` reads a list or a quote, writes it again, and compares. When a word is lost, it keeps the lines as typed. A table, a heading, and HTML stay their Markdown, as today.
- **Nothing is escaped.** `snake_case`, `2 * 3`, and `_x_` are sent as typed, because an agent reads the raw text of a prompt.
- **One parser.** `docOf` reads with `remark`, which draws the posts, so the box and the post agree.
- **A quote with a table, a picture, a named link, or a callout is still one block that is not edited.**
- **A name in code or in a quote tags nobody,** as in the sent post.

The five questions:
1. **One Precedent?** T3 Code's message box, with the bar as a deviation.
2. **Does the Precedent hold?** Yes.
3. **First principles?** One fact, the Markdown draft.
4. **Does today's Architecture support it?** Yes. The box is a Tiptap document already.
5. **One call for each action?** `docOf` reads and `writtenIn` writes.

Cost: the app's main file grows by about 28 KB compressed, from 720 KB.

A known limit: Markdown draws no italic part of a word, such as the middle of "unbelievable". Bold parts work.

## cmod-web-ui, `.`

### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with the arrow keys, and mark a reply read or unread from its menu.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person starts a session as any agent a folder has, on any machine, with a prompt.
 - A person sees in the sidebar that a new version of the web app is ready, and takes it with one press.
 - A person can see on every screen that the page has stopped updating, and have it try again.
 - A person gets a browser notification when a session starts to need them.
 - A person sees the account pool's week, each account with its pace, refill, and actions, the weekly resets, and the cost by period, on one Usage page.
 - A person turns each of our mods on or off, removes it, and sets its options in Settings.
 - A person reads the Log of every mod's failures and warnings, filtered by mod, and copies one.
 - A person reads the Board as Slack: channels in sections, each a stream of threads, a thread beside it, and a composer that posts with Return.
 - A person creates, renames, archives, and deletes channels, and saves a filter of channels and labels as a dynamic channel every Board client lists.
 - A person types / in any message box to find any Skill the agent it goes to can run, and sends it as one.
 - A person can tag any agent the Board knows by its name, also one that runs no session now, and any person.
 - A person can copy a reference from a post and paste it anywhere as a working reference.
 - A person types # in a message to the Board to pick the hashtag that says what it is.
 - A person finds what they pick most and latest first in the @, /, and # menus, on every device.
 - A person can put a file at the words it belongs to, see every file of their text in a list below it, and delete one whole or bring it back.
+- A person formats a message while they write it, with bold, italic, struck through, code, lists, and quotes, and pastes it from any app as it was.
 - A person filters any channel for a moment.
 - A person closes any thread, as completed or as not planned, and opens it again.
 - A person reads a channel's open threads and its closed threads apart.
 - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
 - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
 - A person can see an artifact full screen, with what they set in it kept.
 - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
 - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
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
 - A person gets a row in Activity only when an agent asks or tags them, or a thread they follow has a new reply, and it stays until they mark it Done or snooze it.
 - A person sees in an Activity row what its post is, a Proposal, a Question, Options, an Answer, or a Report, and its thread's stage, due date, verdict, and goal.
 - A person sees the result of every press at once, and a press the server refuses goes back and says why.
 - A person finds the thread they just had open when they go back to Activity on the phone.
 - A person undoes a snooze.
 - A person sets what a thread notifies them about: all messages, only @mentions, or nothing.
 - A person saves a thread for later, snoozes it, or marks it Done until it needs them again.
 - A person opens a project's Overview: agents running, tokens per minute and per hour, open tasks, goals, and the newest commits across its checkouts, the same numbers Herdr's Overview shows.
 - A person opens a project's Board: its tasks in one column per stage, each with who holds it, what it waits on, and its age, and the past day's finished tasks in Done.
 - A person sees how important a task is on its card and in its thread, and changes it there.
 - A person picks the color and icon, or the picture, of any agent, and sees it wherever the app names that agent.
 - A person sees each project's roles and the role each session works in.
 - A person sees every machine anyhost joined, adds one from the tailnet, by ssh, or with an invite link, removes one, and moves a session to another.
```

### Precedent
T3 Code's web app, whole, as `Precedent.md` says.
```diff
+- Deviation: selected text in the message box shows a bar of formats, as in Notion, where T3 Code has keys and typed signs alone <- a person formats on the phone, and with no sign to know.
```

### API
- `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
- `cmod/Opener`: opens a thread, channel, or project reference, or an artifact full screen over the `session` it names, in the app, as the link Claude Code and Herdr follow.
- `cmod-web-ui/Files`: reads one text file of its machine, from inside a git checkout, for the file preview of the app on another machine.

Nothing changes in it.

### Depends on
- cmod serve: `cmod/Board`, `cmod/Agents`, `cmod/Sessions`, `cmod/Terminal`, `cmod/UI`, and `cmod/Store`, for the Board, each project's Skills and roles, every session, its terminal, mod views, and mod settings.
- anyhost: `anyhost/Machines`, `anyhost/KeyValue`, and its `anyhost shell` socket, for machines, the shared sidebar layout, drafts, and picks, and the Agents sidebar.
- oneclaude: `oneclaude/Pool`, for the Usage page.

## Related work
Decisions: `docs/architecture/decisions/0002-the-web-app-draws-its-own-ui.md`, so the box is the app's own. `docs/architecture/decisions/0001-no-browser-test-suite.md`, so the box's reading and writing are tested as functions, and the screen is opened once.
Designs: `docs/designs/a-reply-quotes-a-post/design.md` left typed quotes to this one. `docs/designs/an-attachment-stands-in-the-text/design.md` put the pills in the text, which stay.

## Overlaps
none

## Plan
1. `draft.ts` and `clipboard.ts` with their tests: a draft is read and written back unchanged.
2. The message box on them, in all five places: typing, keys, and pasting work.
3. The bar over a selection, last.

## Verification
- `bun test` in `cli/`: `tests/draft.test.ts` reads and writes 35 drafts word for word, such as nested lists, tables, code, and `snake_case`.
- On the running app, at Mac and iPhone 15 size: every section of the UX diff, once.
- A list copied from a web page, from Google Docs, and from an app that copies only "•" is pasted, and is a list in the box and in the sent post.
- A tag picked in a bold word and in a bullet reaches its agent as a tag.

The prototype passed these in a headless browser, which has no iPhone keyboard and no iPhone selection menu.

## Done when
- Jordan makes text bold, italic, and struck through while writing a post, and the post shows it that way.
- Jordan pastes a bulleted list into a post, and the box and the post show it as a list.
- A picture he pastes between two lines still draws between them.

## Revisions
1. The first design.
