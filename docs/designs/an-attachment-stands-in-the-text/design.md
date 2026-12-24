# A person puts an attachment at the words it belongs to

## Request
Jordan, 12-24:
> also, separately, I want our attachments to appear below in a list but also inline in the chat. like a modern looking version of what claude code does with images (last screenshow shows that); they should have a pill, with some context, and extra info on click/hover. It should behave like an object in chat so if I delete it, I delete the whole thing (with proper undo, microinteractions, polish, etc)

- **"below in a list but also inline"**, as in **"claude code"**: a file stands at the cursor as a pill, where his screenshot shows `[Image #15]`, and in the list below the text.
- **"a pill, with some context", "extra info on click/hover"**: the picture small, and its name. Hover shows it larger, with its size and dimensions, and a press opens it whole.
- **"behave like an object", "proper undo"**: one Backspace takes out the pill and its file, and one ⌘Z brings both back.
- **"microinteractions, polish"**: both grow in within 140 ms, and press down under the pointer.

## Related requests
Jordan, 12-12:
> anotehr thing we need to do is to draw attachments inline (so those can be referenced inside a message, inbox item, wherever & actually render there in a nice view - that way we can add support for mentioning file, mentioning images, and mentioning diagrams & those will display contextually where they matter, not at the bottom)

Jordan, 12-22, on tags:
> a tag inserts @tag & then a space bar

So a pill adds no space, as a tag adds none.

Jordan, 12-22, on posts:
> make sure that artifacts are not just drawn BELOW a post; they're elements to be used INSIDE the post; images too

His newest words ask for both places at once, so this design gives both. A picture drawn large between two lines is part of the rich text editor, his separate request.

## Problem
Jordan comments on several pictures in one message. The web app keeps them below his words, so neither he nor the agent sees which words are about which picture.

## Why
He points at a picture where he talks about it, and the agent acts on the right one.

## Goal
none

## Current state
In a box of the Board, a pasted file is a square under the text, with a cross. The text says nothing of it, and no ⌘Z brings it back. A session's box takes no file. Each file goes to the Board as he pastes it, and one he never sends stays there for good.

## Solution
A file is one object in the text, in every message box: a thread, a channel, a new message, a session, and a new session. The list is read from the text, so the two never differ. A file leaves his device only with its message.

## User's perspective
- **New:** the pill, its preview, undo for a file, and a file in the list that opens on a press.
- **New:** both boxes for sessions take files, and a message can be sent before its files are stored.
- **Stays:** the list, its cross, the 4 MB limit, and each picture whole under the sent post. A draft's files stay on their device.

## UX
Jordan writes "The price is missing on ", pastes a screenshot, writes ", and the button is cut off in ", and pastes the next. He points at each to check it. The second is wrong, so he presses Backspace once and pastes another. He sends. The agent reads `The price is missing on [Pasted image 2026-12-24 14.28.26.png](attachment:<id>), and ...`.

| Change | Asked, approved, or neither |
| --- | --- |
| The pill, in the box and in the post, its preview, delete, and undo | Asked |
| The list below | Asked, and he has it today |
| Files in both boxes for sessions | Asked: his example is a session's prompt |
| A press on a file in the list opens it | Neither. It is the same object as the pill |

| Control | Taken from |
| --- | --- |
| Pill: icon, name cut in its middle, press opens it | T3 Code's image and file chips in its composer |
| Its preview on hover | T3 Code's chip tooltip, with the picture in it |
| The small picture in place of T3 Code's icon | Pasted screenshots have nearly the same names, so an icon tells none apart |

Changes to `UX.md`, under "Message box":
```diff
+## Paste a file, or drop one on the box
+Sees: a pill at the cursor, or where they drop it, with the picture small and its name, and the file in the list below the text. The cursor is right after the pill, with no space added. The message can be sent at once.
+Goes to: stays
+
+## Point at a pill
+Sees: the picture larger, its whole name, its size, and its dimensions
+Goes to: stays
+
+## Press a pill, or a file in the list
+Sees: the picture or the page whole, over the screen. Any other file opens in a new tab.
+Goes to: stays
+
+## Press Backspace right after a pill, or the cross on its file
+Sees: the pill and its file gone, both at once. Esc and typing do nothing to a pill.
+Goes to: stays
+
+## Press ⌘Z after that
+Sees: the pill back at its place, and its file back in the list
+Goes to: stays
+
+## Open a draft with a file on another device
+Sees: the pill in red, and "This file is on the device you added it on." under the list. The message can be sent once the pill is deleted.
+Goes to: stays
```
Under "Thread":
```diff
+## Read a post with a file in its text
+Sees: the pill at its place, with the same preview, and the file whole under the text, as before
+Goes to: stays
```

## Architecture
```text
before   text and files are two stores, joined when he sends

after    text  "... on [name](attachment:<id>), and ..."
           |-> message box: one object per file, and the list below
           '-> Send: stores its files, then sends the text to the Board or the session
```
```text title="cli/src"
shared/attachments.ts            the places of files in a text, and what a post sends
app/lib/files.ts            new  keeps each file on the device, and stores it as its message is sent
app/components/pill.tsx     new  the pill, in the box and in a post alike
app/components/message-box.tsx   holds each place as one Tiptap object, as it holds a quote
app/components/attach.tsx        draws the list from the text
```

1. **One Precedent?** Yes, T3 Code's composer. There too a file is one object in the text, written as a Markdown link.
2. **Do the Modules' Precedents hold?** Yes, with one deviation added below.
3. **First principles?** A message is its text. The list, the ids to send, and what undo restores are all read from it.
4. **Does today's Architecture support it?** Yes. The Board stores the text as it is, and cmod reads `[name](attachment:<id>)` already. Tiptap's own undo restores an object.
5. **One simple call?** Yes. Posting is as today.

**A link is a pill, and `![name](attachment:<id>)` stays a picture drawn whole at its place.** Agents write the second one, and nothing changes for it. A linked file also draws under its post, which hides it today.

**A session reads the same link**, and nothing in cmod changes. A new session with no instructions opened a picture from the link alone, with `cmod board download <id>`.

**The end of a file.** Until Send, it stands in the browser's storage on its device, as in T3 Code. A deleted one is kept there for ⌘Z, and is gone the next time the page opens, as is every file no draft holds. So a wrong picture never reaches the Board, his other computers, or the backup. A sent file lives as long as its message, as today. One case leaves a file on the Board: he deletes a message that was refused after its files were stored.

**The other apps** draw this at the file's place, and each has a task with its owner:
- Claude Code, a Board post: the name, with the file named again under it. Its owner draws the picture.
- Claude Code, a prompt to a session: the raw link. Its owner draws the name and the picture, and this ships after that.
- Herdr's Inbox: the name as a link. Its owner draws the picture, and opens the file on a press.

Decisions: none.

## cmod-web-ui, `.`
### Capabilities
```diff
 - A person opens one address on this computer, or on their tailnet from any device, phone included, and runs every Claude Code session of every machine from it.
 - A person sees the sessions that need them pinned on top, and every other running session under its project, with a mark for working and for an unread reply. They move with j and k, and mark a reply read with e or unread with u.
 - A person can sign in to the web app once in each browser. (not built)
 - A person opens any channel, thread, session, page, or mod with cmd+K.
 - A person runs a command with cmd+K, each argument picked in place, and several in one go.
 - A person reads a session's conversation back to its first turn, sends it a prompt, and stops its turn.
 - A person links to any place in the web app, down to one message, and a refresh keeps them there.
 - A person answers what a session waits on, a permission or a question in its terminal, with one click on its choices.
 - A person switches the role a session works in. (to remove)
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
+- A person puts a file at the words it belongs to, sees every file of their text in a list below it, and deletes one whole or brings it back.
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
T3 Code's web app, with the deviations its `Precedent.md` lists, and:
```diff
+- Deviation: deleting a picture's pill deletes the picture, where T3 Code keeps it in the list <- a person deletes one object, and undo brings back all of it.
```
### API
```diff
 cmod-web-ui serve
 cmod/Opener
 cmod-web-ui/Files
```
### Depends on
```diff
 cmod
 anyhost
 oneclaude
 roles
```

## Related work
- `docs/designs/a-reply-quotes-a-post/design.md`: a quote is one object in the same box, and its text is the draft.
- `docs/designs/an-agent-shows-a-live-page/design.md`: an artifact at its place in a post.

## Overlaps
- The rich text editor will place a picture that draws whole between two lines, beside the pill.
- Zooming into a picture is its own request, and a pill's picture gets it too.

## Plan
1. The place of a file in a text, the store of files, and what a post sends.
2. The pill in the box and in posts, and the list read from the text. Pushed last, after Jordan's answer.

## Verification
- `bun test tests/attachments.test.ts tests/pictures.test.ts`: a post carries each file of its text once and none that was deleted, and names the Board's id.
- `bun run check` in `cli/` passes.
- On a test Board, in a headless browser at Mac and iPhone 15 size: paste two pictures and a text file into one sentence, Backspace, ⌘Z, the cross, ⌘Z, refresh, open, and send. `cmod board read` shows each link at its words, and no file is on the Board before Send. The prototype passes this.
- The same in both boxes for sessions, with a drop between two words, a refused message, and a draft of another device.

## Done when
In the released app, in a box of the Board and in a session's box:
- A pasted picture stands as a pill at the cursor and in the list below, with its preview and its whole view.
- One Backspace takes out both, and one ⌘Z brings both back.
- The agent that gets the message reads each file's link at the words it belongs to, and opens the picture.

## Revisions
1. First design.
2. Files in every message box, a file stays on its device until its message is sent, and what the other apps show.
