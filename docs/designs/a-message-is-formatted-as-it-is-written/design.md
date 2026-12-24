# A person formats a message while they write it

## Request
Jordan, 12-22:
> we need fucking formatting here. I can't bold or italicize text or strikethrough or do anything.

A bar over the selected text, keys, and typed Markdown signs do these. "Or do anything" is code, lists, quotes, headings, and links.

Jordan, 12-22:
> I need a rich text editor here; I tried copying bullets & even that doesn't work

The box draws the text as the sent post does, and pasted bullets stay a list.

## Related requests
Jordan, 12-23, on quoting a post:
> Typing a quote in any message box
> YES, I REQUESTED F*CKING RICH TEXT EDITING. Why the f*ck is this HERE? why the F*CK aren't you saying "no, agent, this is already planned f*cking separately"?

It is planned here: `> ` opens a quote in all five boxes.

## Problem
Jordan writes long corrections on the Board, and the box gives him plain text. A bulleted list he copied into a reply came in as loose lines, because the box reads only the clipboard's plain text. To make one word bold he has to know Markdown's signs, and sees it only once the post is sent.

## Why
He can structure a long answer as he writes it, and sees what the agent will read before he sends it.

## Goal
none

## Current state
The box draws tags, file pills, and quotes put in by Quote. Every other sign stays text until the post is sent.

## Solution
The box draws bold, italic, struck through, code, code blocks, lists, quotes, headings, and links. All but the last two also have a key and a button in the bar. The message sent is the same Markdown as today.

## User's perspective
- **New:** he selects words and presses B, types `- `, `> `, or `# `, or pastes a list from any app. A quote in the box can be corrected.
- **Stays:** Return sends and Shift+Return starts a new line, in a list too. Tags and pills work as today, inside bold text and lists too, and so do drafts and Quote.
- **Lost:** nothing.

## UX
Jordan answers a post. He types "Three things:", starts a line with `- `, and the bullet appears. Shift+Return starts the next one, and Return does on the phone. He selects two words, the bar stands over them, and he presses B. On the phone the bar stands under them, clear of the phone's own menu.

The bar is Slack's. Its help page hides the buttons by default, and says to "highlight text in your message to automatically open the options". The bar holds Slack's buttons without Underline, which Markdown has none of, and Link, because an address pasted over the words makes one. Slack's Aa icon, which opens the buttons with nothing selected, is left out, because a sign starts a list or a quote on an empty line. On a phone Slack has the icon alone, and this bar stands there too.

It looks like the bar with Quote over a post's selection.

He asked for all of it but two details, which he has not seen: the buttons show over a selection and not in a fixed row, and a quote's words can be edited.

```diff
 UX.md, Message box
+## Select text in the box
+Sees: a bar over it, with Bold, Italic, Strikethrough, Code, Quote, Code block, Numbered list, and Bulleted list. The ones the text has are lit. On a phone the bar stands under the selection. Pointing at a button shows its name and its key: ⌘B, ⌘I, ⇧⌘S, ⌘E, ⇧⌘B, ⌥⌘C, ⇧⌘7, ⇧⌘8
+Goes to: stays
+
+## Press one, or its key
+Sees: the text drawn that way, still selected. A second press takes it back.
+Goes to: stays
+
+## Type **bold**, *italic*, ~~struck~~, or `code`
+Sees: the word drawn that way once its last sign is typed. Backspace right after it brings the signs back.
+Goes to: stays
+
+## Type "- ", "1. ", "> ", or "# " at the start of a line, or three backticks and a new line
+Sees: a bullet, a number, a quote, a heading, or a code block, with the cursor in it. "## " and "### " make smaller headings. In a list or a quote, "# " stays text.
+Goes to: stays
+
+## Paste an address over selected words, or type [words](address)
+Sees: the words as a link, in the color the post gives it. Pointing at it shows the address, and another address pasted over it takes its place.
+Goes to: stays
+
+## Start a new line, or press Tab or Shift+Tab, in a list
+Sees: the next bullet or number, or the line one level deeper or up. A new line on an empty one leaves the list, and a quote too. With the suggestion list open, Tab picks from it.
+Goes to: stays
+
+## Paste text with headings, lists, links, bold words, or code from any app
+Sees: them as they were, with nested lists nested, and a link as its words. A table comes in as its plain text.
+Goes to: stays
+
 ## Press Backspace at the start of the line under a quote
-Sees: the quote gone, and ⌘Z brings it back. The words of a quote are not edited.
+Sees: the quote gone, and ⌘Z brings it back
 Goes to: stays
```
The last section stands under Thread today. The prototype is linked in the thread.

## Architecture
```text
clipboard ─ clipboard.ts ─┐
draft (Markdown) ─────────┴─> draft.ts docOf ──> the box's document ──> draft.ts writtenIn ──> draft (Markdown) ──> sent
                              read                Tiptap, edited          write

cli/src/app/lib/draft.ts                new      a draft as the box's document, and back
cli/src/app/lib/quote.ts                deleted  draft.ts does what it did
cli/src/app/lib/clipboard.ts            new      what was copied as Markdown, and what the box copies
cli/src/app/components/format-bar.tsx   new      the eight buttons
cli/src/app/lib/named-link.ts           new      a link in the box, drawn as its words
cli/src/app/components/selection-bar.tsx new     where a bar stands beside a selection, for this bar and Quote's
cli/src/app/components/quote-bar.tsx    changed  only its buttons
cli/src/app/components/message-box.tsx  changed  Tiptap's StarterKit in place of four single extensions
cli/src/app/lib/tag.ts                  changed  finds typed names in lists, and none in code or quotes, as in the post
cli/src/shared/quotes.ts                changed  words put after a list stand apart from it
```

- **The draft stays Markdown.** No stored data changes, and an old draft opens.
- **A text the box can't write back word for word stays plain.** `docOf` reads a list or a quote, writes it again, and compares. When a word is lost, it keeps the lines as typed. A table, a picture's address, and HTML stay their Markdown, as today. So does a link with a title.
- **Nothing is escaped.** `snake_case`, `2 * 3`, and `_x_` are sent as typed, because an agent reads the raw text of a prompt.
- **One parser.** `docOf` reads with `remark`, as the posts do.
- **A quote with a table, a picture, a heading, or a callout is still one block that is not edited.**

The five questions:
1. **One Precedent?** T3 Code's message box, with three deviations. The bar is Slack's, which the Board copies already.
2. **Does the Precedent hold?** Yes.
3. **First principles?** One fact, the Markdown draft.
4. **Does today's Architecture support it?** Yes. The box is a Tiptap document already.
5. **One call for each action?** `docOf` reads and `writtenIn` writes.

The app's main file grows by about 30 KB compressed, from 720 KB. Markdown draws no italic part of a word, so the box can't send one.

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
+- A person formats a message while they write it, with headings, bold, italic, struck through, code, lists, quotes, and links, and pastes it from any app as it was.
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
+- Deviation: selected text in the message box shows a bar of formats, as in Slack, where T3 Code has keys and typed signs alone <- a person formats on the phone, and with no sign to know.
+- Deviation: a link in the message box is its words, as in Slack, where T3 Code shows its address in the text <- a person reads what they write, and not the addresses in it.
+- Deviation: a paste keeps its formats, as in Slack, where T3 Code pastes plain text <- a list copied from any app stays a list.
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
Decisions: `docs/architecture/decisions/0002-the-web-app-draws-its-own-ui.md`. `docs/architecture/decisions/0001-no-browser-test-suite.md`, so reading and writing are tested as functions, and the screen is opened once.
Designs: `docs/designs/a-reply-quotes-a-post/design.md` left typed quotes to this one. `docs/designs/an-attachment-stands-in-the-text/design.md` put the pills in the text, which stay.

## Overlaps
none

## Plan
1. `draft.ts` and `clipboard.ts` with their tests.
2. The message box on them, in all five places.
3. The bar over a selection, last.

## Verification
- `bun test` in `cli/`: `tests/draft.test.ts` reads and writes 42 drafts word for word, such as nested lists, tables, code, and `snake_case`.
- On the running app, at Mac and iPhone 15 size: every section of the UX diff, once.
- A list copied from a web page, from Google Docs, and from an app that copies only "•" is a list in the box and in the sent post.
- A tag picked in a bold word and in a bullet reaches its agent as a tag.

The prototype passed these in a headless browser, which has no iPhone keyboard or selection menu.

## Done when
- Jordan makes text bold, italic, and struck through while writing a post, and the post shows it that way.
- Jordan pastes a bulleted list into a post, and the box and the post show it as a list.
- A picture he pastes between two lines still draws between them.

## Revisions
3. What Slack's own bar holds is corrected. Nothing in the box changes.
2. Headings and links are drawn, and the bar is Slack's and no longer Notion's. Refused in 1: headings stayed signs, links went unnamed, and Notion was a third app for one control.
1. The first design.
