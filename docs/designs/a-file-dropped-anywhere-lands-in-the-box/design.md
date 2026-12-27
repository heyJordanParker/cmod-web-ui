# A file dropped anywhere in the app lands in the message box

## Request
> this is still shifting around
> also, drag & drop should work over the entire app; right now if I drop incorrectly, my browser opens the image
> <cite>Jordan, 12-27, in his direct messages with this project's agent</cite>

- **"drag & drop"**: a file dragged in from Finder. Today only a box takes it (`useAttachments`, `components/attach.tsx`). Reorder drags carry no file and stay.
- **"over the entire app"**: the sidebar, the list, a thread, a session, a pane, and an agent's page. Each takes a file.
- **"my browser opens the image"**: a drop outside a box leaves the app for the file. After this, no drop does.
- "still shifting around": the Usage table, fixed apart.

## Related requests
> pill with some context
> <cite>Jordan, 12-23, on a file in a message</cite>

The pill where a file falls stays.

## Problem
Jordan drags a screenshot from his desktop into a thread to answer a post. He lets go a little above the box, over the posts. Chrome leaves the app and shows the picture alone. He goes back, finds his thread, and drags again onto the box. It happened on 12-27, and costs him his place each time.

## Why
He drops where he looks, and no longer aims at a box.

## Goal
none

## Current state
A file dropped on a box stands as a pill where it fell. Anywhere else, frames included, the browser opens it in place of the app.

## Root cause
1. The browser opens any dropped file that no code cancels, and only a box cancels one.
2. `useAttachments` hands `onDragOver` and `onDropCapture` to each `Composer` card, so each box is its own drop zone.
3. `docs/designs/an-attachment-stands-in-the-text/design.md` put the drop beside the paste, on the box.

**Root cause:** that design made the drop a property of each box. In T3 Code the whole column takes a file and hands it to the composer.
**Also causes:** a file dropped on an artifact or a PDF leaves the app too.
**Proof:** a window capture listener takes a drop anywhere on a test page in Chrome, over a frame too once frames take no pointer (Verification).
**Decided by:** cmod-web-ui

## Solution
The window takes every dropped file and hands it to one message box: the box under the pointer, else the box of the area under it, else the box the person writes in. While they drag, that area shows T3 Code's overlay, "Drop files to attach". Where no box is in view, the file starts a new message.

## Ways
| | `CURRENT` | A: window listener beside each box's own | B: one window listener |
| --- | --- | --- | --- |
| "drag & drop should work over the entire app" | no | yes | yes |
| "if I drop incorrectly, my browser opens the image" ends | no | yes | yes |
| The person sees which box takes the file before they let go | no | yes | yes |
| A file dropped on a box stands where it fell, with undo | yes | yes | yes |
| One way to take a dropped file | yes | no | yes |
| A file pasted into a box stands at the cursor | yes | yes | yes |
| A channel, section, or project is dragged to a new place | yes | yes | yes |
| An agent's picture is dropped on its picker | yes | yes | yes |

- `CURRENT`: only the card cancels a drop.
- A: the window and each card both take files.

## User's perspective
A file dropped anywhere lands in his message, or starts one. The pill, the list, undo, paste, and every reorder stay. He gives up nothing.

## UX
Jordan has half a reply in a thread's box, and drags in a screenshot:

1. Over the posts, the thread's pane shows T3 Code's overlay, a dashed edge and a pill with a paperclip and "Drop files to attach", and the thread's box lights as it does today under a file.
2. He moves back over the thread and lets go. The pill stands at his reply's cursor, the file in the list. ⌘Z takes both out. Dropped on a box, the pill stands where it fell, as today.

- **The overlay**: T3 Code's `WorkspaceFileDropOverlay`, whole, over the pane, column, or Forward window that takes it. Neither asked for nor approved: it shows which box takes the file.
- **The lit box**: today's highlight, on the box that takes it, wherever the pointer is.
- **No box in view**, as Usage or a project's Overview: "Drop to start a new message", or "a new session" while the sidebar is on Agents, as "cmod" at the top left does. The drop opens it with the files.
- **A window with no box**, as ⌘K: nothing takes it.
- **An artifact, a PDF, or an HTML file**: frames take no pointer while a file is dragged, so it goes to the box. A drag that enters straight over a frame at the window's edge, as a PDF in the file preview, is taken once it crosses the app. An artifact's script cancels a file drop.

No control goes.

```diff
 ## Paste a file, or drop one on the box
 Sees: a pill at the cursor, or where they drop it, with the picture small and its name, and the file in the list below the text. The cursor is right after the pill, with no space added. The message can be sent at once.
 Goes to: stays
 
+## Drag a file over the app
+Sees: "Drop files to attach" over the area of the box that takes it, that box lit: the box under the pointer, else of the pane under it, else the one they write in. With none in view: "Drop to start a new message", or "a new session" on Agents. Over ⌘K, nothing.
+Goes to: stays
+
+## Drop a file anywhere in the app
+Sees: the pill at the lit box's cursor, or where it fell on a box, and the file in its list. With no box, the new message or session with it. The browser never opens it.
+Goes to: stays, or a new message, or a new session
+
```

## Architecture
Before:

```text
Finder drag -> composer card (onDragOver, onDropCapture) -> box.put(files, at)
Finder drag -> anywhere else -> the browser opens the file
```

After:

```text
Finder drag -> window capture (lib/drop.ts) -> picked box -> box.put(files, at)
                                            -> no box: a new box, given the files
artifact script -> "artifact.dragging" -> lib/drop.ts

lib/drop.ts     new  the listener, the boxes, the pick, waiting files
attach.tsx      registers its card, loses its drag handlers
composer.tsx    the card's ref and light
shell.tsx       followDrops once, DropOverlay
pane.tsx, screens, forward.tsx   data-drop-area
artifacts.ts    script tells of a file drag, cancels its drop
agent-look.tsx  data-takes-files on the picker
index.css       frames take no pointer during a file drag
```

The fault: the person drops on the window, and each box owns a drop. After this, `lib/drop.ts` alone takes dropped files, and a box only registers how it takes them. The paste stays on the box, which holds the cursor.

`lib/drop.ts` is a Zustand store, as `CLAUDE.md` says for what parts share:

```ts
type DropBox = { element: HTMLElement; add: (files: readonly File[], at?: Point) => void }
useDrop: { boxes; over: { box, area, words } | null; waiting: readonly File[] }
registerBox(box: DropBox): () => void   // also hands it waiting files
followDrops(): () => void               // once, from shell.tsx
```

The pick, on each `dragover` that carries `Files`:

```text
1 in [data-takes-files], or no Files       -> nothing: the picker and reorders keep their own
2 an open dialog with no card              -> dropEffect 'none', drop cancelled
3 the registered card under the pointer, not in [inert]
4 else the [data-drop-area] under it       -> its focused card, else focused last, else its last
5 else the focused card                    -> else the top pane's, else the main column's
6 else no box                              -> the main column, "new message" or "new session"
```

On `drop` the listener always cancels the default, then calls the box's `add`, with the point when it fell on the card, else at the cursor. With no box, the files wait in `waiting` while it opens the new box, and `registerBox` hands them over.

1. **One Precedent?** T3 Code's column drop and overlay. The pick among several boxes is ours, since T3 Code has one composer, and follows the cursor as a paste does.
2. **Does it hold?** Yes.
3. **First principles?** One fact during a drag, which box takes it, in `useDrop`. The files stay in the draft.
4. **Does today's Architecture support it?** Yes: `FileBox.put` places at a point or the cursor, and covered panes are `inert`.
5. **One call for each action?** Yes: `registerBox`, and `followDrops` once.

No data or Decision changes, and no check refuses an agent.

### Breadboard
In [breadboard.md](breadboard.md): three Places, six UI and nine code affordances, and the store `useDrop`.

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
+- A person drops a file anywhere in the app, and it lands in the message box they write in, or starts a new one.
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
T3 Code's web app, with each deviation `Precedent.md` lists. This design adds none.

### API

```diff
 - `cmod-web-ui serve`: the program cmod runs as the mod's service, serving the app at 127.0.0.1:47380 and https://macbook.tailac0786.ts.net.
 - `/sign-in/test+<name>`: signs a browser in as that test user of the Board, for an agent that tests the app.
 - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen over the `session` it names, or a file of a Board post by its `attachment` id, in the app, as the link Claude Code and Herdr follow.
 - `cmod-web-ui/Files`: reads a file or a folder of its machine, from inside a git checkout, and that checkout's files, commits, and diffs, for the file preview of the app on another machine.
 - `cmod-web-ui/Address`: gives the tailnet address of its machine, or null when another app holds that address, for the links of the app on another machine.
```

No call changes.

### Depends on
Unchanged: cmod serve, anyhost, and oneclaude, as `Module.md` lists.

## Related work
Decisions: none
Designs: `docs/designs/an-attachment-stands-in-the-text/design.md` built the pill and each box's drop. The drop moves to the window.
Other projects: none

## Overlaps
none

## Verification
A `cli/checks/` script sends real drags by CDP's `Input.dispatchDragEvent`, as a test user, writes blocked:

- Over a thread's posts, and over an artifact: one pill in the thread's box, same address.
- On the box: the pill where it fell.
- On Usage: a new message with the file.
- With ⌘K open: no pill, same address.

The spike behind it, on a test page with a frame:

```text
enters beside, drops on the frame    -> window: drop 1 at 400,350
same, frames keep the pointer        -> the frame took it
enters straight over the frame       -> window saw nothing
```

Chrome only: no headless Safari takes a file drag, so Jordan tries Safari once it ships.

In `cli/`, the type check and the suite pass, with a test of the pick.

## Done when
- A screenshot dropped anywhere over a thread stands in its box: the script above.
- No drop opens a file: the script's address checks.
- "Drop files to attach" shows before he lets go: a screenshot mid-drag in the proof.

## Revisions
- Revision 1.
