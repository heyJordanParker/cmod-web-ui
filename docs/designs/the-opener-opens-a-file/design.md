# A person opens a file of a Board post from Herdr

## Request
> anotehr thing we need to do is to draw attachments inline (so those can be referenced inside a message, inbox item, wherever & actually render there in a nice view - that way we can add support for mentioning file, mentioning images, and mentioning diagrams & those will display contextually where they matter, not at the bottom)
> <cite>Jordan, 12-12</cite>

- "inbox item, wherever": Herdr's Inbox draws the files, in cmod-herdr-ui's own design, inbox-post-files. A press there opens the file in the browser.
- "mentioning file, mentioning images": this design gives Herdr the address such a press opens.

## Related requests
> get me proposals for how do we add image support in our board (images are critical)
> <cite>Jordan, 12-18</cite>

> in the latest cmod we added inline showing of attachments; make sure we support that in the inbox & we can render all kinds of things, including images
> <cite>Jordan, 12-13</cite>

> I need hte option to be able to zoom in attached images & images in general from the web ui
> <cite>Jordan, 12-23</cite>

A press from Herdr opens the file itself in a tab, where the browser zooms it, as "Open in a new tab" does today.

## Problem
Jordan reads in Herdr's Inbox the threads that wait on him. By the Herdr design's count, ten such threads hold 15 files. Herdr will show them, and a press has nothing to open: it asks the web app's `cmod/Opener` for an address, and `hrefOf` answers null for the kind `attachment`. How often he opens a file from Herdr is unknown.

## Why
He reads a file at its full size from the post that holds it, without finding the thread again in the web app.

## Goal
none

## Current state
The web app serves each file of the Board at `/api/board/attachments/<id>`. Its own posts link there, and "Open in a new tab" on a picture does too. `cmod/Opener` opens threads, channels, projects, and artifacts, and no file.

## Solution
`cmod/Opener` opens a fifth kind, `attachment`, at the address the web app already serves that file from.

## User's perspective
- **New:** nothing in the web app. Herdr can open a file once its own design ships.
- **Stays:** the addresses of threads, channels, projects, and artifacts.
- **Lost:** nothing.

## UX
none. The press and what it shows are in Herdr's design. The browser shows the file as it does today from a post in the web app: a picture, a PDF, a text, or an HTML page in its tab, and any other file as a download.

## Architecture
```diff lang="txt" title="cli/src/"
  Herdr ── open({ kind, id }) ──> server/opener.ts
    thread, channel, project, artifact   a page of the app
+   attachment                           shared/pictures.ts attachmentHref(id)
                                           └─> /api/board/attachments/<id>, served today
```
`attachmentHref` in `cli/src/shared/pictures.ts` is the one place that writes the path, and the posts of the web app read it too. The opener puts the app's own address before it.

An id the Board does not hold gets an address that answers with an error, as a thread's id does. No read is added before a press, so the answer costs nothing.

1. It copies one system: `cmod/Opener`, which copies VS Code's opener, with one more kind.
2. The Module's Precedent holds. T3 Code opens a file in a new tab too.
3. The work needs the file's id, which the post holds, and the app's address, which the opener holds.
4. Today's Architecture supports it.
5. One call, `open`, for every kind.

Data and files: none added, moved, or deleted. Decisions: none.

## cmod-web-ui, `cmod-web-ui`
### Capabilities
No line changes. The Capability is a line of cmod-herdr-ui.
```txt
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
  - A person can format a message while they write it, with headings, bold, italic, struck through, code, lists, quotes, and links.
  - A person can paste text from any app with its formatting kept.
  - A person filters any channel for a moment.
  - A person closes any thread, as completed or as not planned, and opens it again.
  - A person reads a channel's open threads and its closed threads apart.
  - A person can arrange the channels of the Board and the projects of Agents in sections, and every machine shows the same layout.
  - A person can use a page an agent places in a post or a reply, at the line it explains, where it shows whole and changes in place when the agent changes it.
  - A person can see an artifact full screen, with what they set in it kept.
  - A person can answer with a button in an artifact, which writes the answer in their message box and sends nothing.
  - A person opens a file a post or a reply links in a file preview beside it, from whichever machine holds it.
  - A person opens any picture and zooms into it to read its details.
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
T3 Code's web app, from Precedent.md. No new deviation.
### API
```diff
  - `cmod-web-ui serve`: the program cmod runs as the mod's service.
- - `cmod/Opener`: opens a thread, channel, or project reference, or an artifact full screen
-   over the `session` it names, in the app, as the link Claude Code and Herdr follow.
+ - `cmod/Opener`: opens a thread, channel, or project reference, an artifact full screen
+   over the `session` it names, or a file of a Board post by its `attachment` id, in the
+   app, as the link Claude Code and Herdr follow.
  - `cmod-web-ui/Files`: reads one text file of its machine, for the file preview.
```
### Depends on
Unchanged: cmod serve, anyhost, and oneclaude.

## Related work
Decisions: none
Designs: [an attachment stands in the text](../an-attachment-stands-in-the-text/design.md) made `attachment:<id>` the form a post names a file by. This uses the same word for the kind.

## Overlaps
The address of a file belongs to cmod-web-ui. Herdr asks for it and never writes the path. cmod's `ReferenceKind` lists the kinds its own `open()` takes, and stays as it is, because Herdr calls `cmod/Opener` directly and Claude Code opens no file through it.

## Plan
1. The kind `attachment` in the opener, its test, and the line in Module.md. Herdr can build its press on it.

## Verification
1. `bun test tests/opener.test.ts` in `cli/`: `attachment` gives `<address>/api/board/attachments/<id>`, and the other kinds keep their addresses. Before the change it gives null.
2. `cmod/Opener` of a running copy, asked for a picture a post holds, answers an address that returns 200 with an image type.

## Done when
- Both checks hold.

## Revisions
- rev1: first design.
- rev2: his post on zooming pictures, which changes nothing in the Solution.
